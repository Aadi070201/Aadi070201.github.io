import { useEffect, useRef, useState } from 'react'
import type { GraphModel } from '@tensorflow/tfjs'
import { available, botAction, finished, newTendencies, payoff, track, type Action, type Card, type Tendencies } from '../lib/kuhn'

type Meta = { ranks: Card[]; levels: number[]; cols: number; labels: Card[]; testAccuracy: number; perNoise: Record<string, number> }
type Read = { label: Card; p: number }
type Hand = {
  you: Card; bot: Card; first: 'you' | 'bot'; history: Action[]; whys: string[]
  img: { row: number; col: number }; read: Read | null; result: number | null
}

const base = import.meta.env.BASE_URL
let modelPromise: Promise<GraphModel> | null = null
async function getModel() {
  const tf = await import('@tensorflow/tfjs')
  modelPromise ??= tf.loadGraphModel(`${base}poker/model/model.json`)
  return { tf, model: await modelPromise }
}

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
const who = (h: Hand, i: number) => ((i % 2 === 0) === (h.first === 'you') ? 'You' : 'Bot')

function PlayingCard({ rank, hidden, children }: { rank?: Card; hidden?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`pcard${hidden ? ' back' : ''}`}>
      {hidden ? <span aria-label="Face-down card" /> : <><b>{rank}</b><i>{rank}</i></>}
      {children}
    </div>
  )
}

export default function PokerDemo() {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [noise, setNoise] = useState(2)
  const [hand, setHand] = useState<Hand | null>(null)
  const [score, setScore] = useState({ chips: 0, hands: 0, reads: 0, right: 0 })
  const [opp, setOpp] = useState<Tendencies>(newTendencies)
  const [status, setStatus] = useState('')
  const sheet = useRef<HTMLCanvasElement | null>(null)
  const seen = useRef<HTMLCanvasElement>(null)
  const firstNext = useRef<'you' | 'bot'>('you')

  useEffect(() => {
    fetch(`${base}poker/cards.json`).then(r => r.json()).then(setMeta)
    const img = new Image()
    img.src = `${base}poker/cards.png`
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
      c.getContext('2d')!.drawImage(img, 0, 0); sheet.current = c
    }
  }, [])

  async function readCard(row: number, col: number): Promise<Read | null> {
    if (!sheet.current || !meta) return null
    const px = sheet.current.getContext('2d')!.getImageData(col * 32, row * 32, 32, 32).data
    const x = new Float32Array(32 * 32)
    for (let i = 0; i < x.length; i++) x[i] = px[i * 4] / 255
    try {
      const { tf, model } = await getModel()
      const p = tf.tidy(() => (model.predict(tf.tensor4d(x, [1, 32, 32, 1])) as import('@tensorflow/tfjs').Tensor).dataSync())
      let k = 0
      p.forEach((v, i) => { if (v > p[k]) k = i })
      return { label: meta.labels[k], p: p[k] }
    } catch { return null }
  }

  // the bot moves whenever it is its turn
  function botMove(h: Hand): Hand {
    const { action, why } = botAction(h.read?.label ?? null, available(h.history), h.history, opp)
    return { ...h, history: [...h.history, action], whys: [...h.whys, why] }
  }

  function settle(h: Hand): Hand {
    if (!finished(h.history)) return h
    const firstCard = h.first === 'you' ? h.you : h.bot, secondCard = h.first === 'you' ? h.bot : h.you
    const pay = payoff(h.history, firstCard, secondCard)
    const mine = h.first === 'you' ? pay : -pay
    const yourMoves = h.history.filter((_, i) => who(h, i) === 'You')
    setOpp(o => track(o, yourMoves))
    setScore(s => ({ chips: s.chips + mine, hands: s.hands + 1, reads: s.reads + 1, right: s.right + (h.read?.label === h.bot ? 1 : 0) }))
    return { ...h, result: mine }
  }

  async function deal() {
    if (!meta) return
    const [you, bot] = shuffle<Card>(['J', 'Q', 'K'])
    const first = firstNext.current
    firstNext.current = first === 'you' ? 'bot' : 'you'
    const row = meta.ranks.indexOf(bot) * meta.levels.length + noise
    const col = Math.floor(Math.random() * meta.cols)
    let h: Hand = { you, bot, first, history: [], whys: [], img: { row, col }, read: null, result: null }
    setHand(h)
    if (!modelPromise) setStatus('Loading the card reader (0.6 MB, first time only)…')
    const read = await readCard(row, col)
    setStatus(read ? '' : 'The card reader could not run in this browser, so the bot sees its real card.')
    h = { ...h, read: read ?? { label: bot, p: 1 } }
    if (first === 'bot') h = settle(botMove(h))
    setHand(h)
  }

  function act(a: Action) {
    if (!hand || hand.result !== null) return
    let h: Hand = { ...hand, history: [...hand.history, a], whys: [...hand.whys, ''] }
    if (!finished(h.history)) h = botMove(h)
    setHand(settle(h))
  }

  useEffect(() => {
    if (!hand || hand.result === null || !seen.current || !sheet.current) return
    const ctx = seen.current.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(sheet.current, hand.img.col * 32, hand.img.row * 32, 32, 32, 0, 0, 96, 96)
  }, [hand])

  const yourTurn = hand && hand.result === null && hand.read && who(hand, hand.history.length) === 'You'
  const level = meta ? meta.levels[noise] : 0
  return (
    <div className="demo">
      <div>
        <h3>Kuhn poker bot</h3>
        <p>Play against the bot my TU/e team built for a poker tournament. There are three cards, J, Q and K. You both put in 1 chip, then you can check or bet 1 more. The higher card wins at the showdown.</p>
        <p>The bot gets its card as a noisy image. A small CNN reads it right here in your browser, then the bot plays the strategy from our agent.py. Turn up the noise and it starts to misread its own card.</p>
        <div className="controls">
          <label className="field">Card image noise <b>{Math.round(level * 100)}% of pixels</b>
            <input type="range" min={0} max={(meta?.levels.length ?? 6) - 1} value={noise} onChange={e => setNoise(+e.target.value)} />
          </label>
        </div>
        <div className="readout">
          <div>Your chips<b className={score.chips > 0 ? 'ok' : score.chips < 0 ? 'bad' : ''}>{score.chips > 0 ? '+' : ''}{score.chips}</b></div>
          <div>Hands<b>{score.hands}</b></div>
          <div>Cards read right<b>{score.reads ? `${score.right}/${score.reads}` : '–'}</b></div>
        </div>
        <p className="note">Group project for a TU/e course. The card reader is our CNN (two conv blocks, then dense layers), trained here with our own code and card generator because the trained weights were not in the repo. It reads every card right up to 40% noise, and {meta ? Math.round(meta.perNoise['0.8'] * 100) : 93}% at 80%.</p>
      </div>
      <div className="card poker">
        <div className="seat">
          <span className="who">Bot</span>
          {hand && hand.result !== null
            ? <PlayingCard rank={hand.bot}><figure className="seen"><canvas ref={seen} width={96} height={96} /><figcaption>It saw this, read it as <b className={hand.read?.label === hand.bot ? 'ok' : 'bad'}>{hand.read?.label}</b> ({Math.round((hand.read?.p ?? 0) * 100)}%)</figcaption></figure></PlayingCard>
            : <PlayingCard hidden={!!hand} rank={hand ? undefined : 'K'} />}
        </div>
        <ol className="moves">
          {hand?.history.map((a, i) => (
            <li key={i}><b>{who(hand, i)}</b> {a.toLowerCase()}{hand.result !== null && hand.whys[i] ? <span className="why">, {hand.whys[i]}</span> : null}</li>
          ))}
          {hand && hand.result !== null && (
            <li className={`res ${hand.result > 0 ? 'ok' : 'bad'}`}>{hand.result > 0 ? `You win ${hand.result}` : `The bot wins ${-hand.result}`} {Math.abs(hand.result) === 1 ? 'chip' : 'chips'}</li>
          )}
          {!hand && <li className="muted">Deal a hand to start. You and the bot take turns going first.</li>}
        </ol>
        <div className="seat you">
          {hand ? <PlayingCard rank={hand.you} /> : <PlayingCard hidden />}
          <span className="who">You</span>
          <div className="row">
            {yourTurn
              ? available(hand!.history).map(a => <button key={a} className={`btn small${a === 'BET' || a === 'CALL' ? ' primary' : ''}`} onClick={() => act(a)}>{a[0] + a.slice(1).toLowerCase()}</button>)
              : <button className="btn small primary" onClick={deal} disabled={!meta || (!!hand && hand.result === null)}>{hand ? 'Deal next hand' : 'Deal a hand'}</button>}
          </div>
          {status && <p className="small muted">{status}</p>}
        </div>
      </div>
    </div>
  )
}
