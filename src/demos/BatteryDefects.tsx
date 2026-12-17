import { useEffect, useMemo, useState } from 'react'
import { useWidth } from '../lib/useWidth'

type Item = { id: string; label: 'good' | 'bad' | 'train'; slice: string; score: number }
type Data = { auroc: number; trainGood: number; testGood: number; bad: number; maxGood: number; minBad: number; items: Item[] }

const url = (f: string) => `${import.meta.env.BASE_URL}battery/${f}`

export default function BatteryDefects() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [sel, setSel] = useState(0)
  const [alpha, setAlpha] = useState(85)
  const [thr, setThr] = useState<number | null>(null)
  const [ref, w] = useWidth<HTMLDivElement>()

  useEffect(() => {
    fetch(url('battery.json')).then(r => r.json()).then((d: Data) => {
      setData(d)
      setThr(+((d.maxGood + d.minBad) / 2).toFixed(2))
      setSel(d.items.findIndex(i => i.label === 'bad'))
    }).catch(() => setErr('Could not load the scans.'))
  }, [])

  const test = useMemo(() => (data ? data.items.filter(i => i.label !== 'train') : []), [data])
  if (err) return <p className="muted">{err}</p>
  if (!data || thr === null) return <p className="muted">Loading CT scans…</p>

  const item = data.items[sel]
  const flagged = item.score > thr
  const tp = test.filter(i => i.label === 'bad' && i.score > thr).length
  const fn = test.filter(i => i.label === 'bad' && i.score <= thr).length
  const fp = test.filter(i => i.label === 'good' && i.score > thr).length
  const tn = test.filter(i => i.label === 'good' && i.score <= thr).length
  const lo = Math.min(...test.map(i => i.score)) - 0.5, hi = Math.max(...test.map(i => i.score)) + 0.5
  const X = (s: number) => 20 + ((w - 40) * (s - lo)) / (hi - lo)

  return (
    <div className="demo">
      <div>
        <h3>Battery defect detection</h3>
        <p>Real CT slices of cylindrical EV battery cells from my internship at Inner. PaDiM only ever saw good cells. It learns what healthy windings look like and lights up wherever a scan does not fit. Click any slice to inspect it.</p>
        <div className="controls">
          <label className="field">Heatmap opacity <b>{alpha}%</b><input type="range" min={0} max={100} value={alpha} onChange={e => setAlpha(+e.target.value)} /></label>
          <label className="field">Alarm threshold <b>{thr.toFixed(2)}</b><input type="range" min={Math.floor(lo * 10)} max={Math.ceil(hi * 10)} value={Math.round(thr * 10)} onChange={e => setThr(+e.target.value / 10)} /></label>
        </div>
        <table className="cm">
          <thead><tr><th></th><th>Flagged</th><th>Passed</th></tr></thead>
          <tbody>
            <tr><th>Defect cell</th><td className="ok">{tp}</td><td className={fn ? 'bad' : ''}>{fn}</td></tr>
            <tr><th>Good cell</th><td className={fp ? 'bad' : ''}>{fp}</td><td className="ok">{tn}</td></tr>
          </tbody>
        </table>
        <p className="note">ResNet-18 features from layers 1 to 3, 100 random dimensions, a Gaussian per location. Each cell is centred on its can wall and trained with 8 rotations, and scoring covers the electrode winding only. Trained on {data.trainGood} good slices, tested on {data.testGood} held-out good slices and {data.bad} slices from a defective cell. Image AUROC {data.auroc.toFixed(2)}. The good and defective slices come from two different cells. <a href="https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/Battery_app">Project README</a></p>
      </div>
      <div className="card" ref={ref}>
        <div className="readout">
          <div>Slice<b style={{ fontSize: 22 }}>{item.label === 'bad' ? 'Cell B' : 'Cell A'} · {item.slice.slice(-3)}</b></div>
          <div>Anomaly score<b className={flagged ? 'bad' : 'ok'}>{item.score.toFixed(2)}</b></div>
          <div>Verdict<b className={flagged ? 'bad' : 'ok'}>{flagged ? 'Defect' : 'Normal'}</b></div>
          <div>Ground truth<b style={{ fontSize: 22 }}>{item.label === 'bad' ? 'defective cell' : item.label === 'train' ? 'training slice' : 'good cell'}</b></div>
        </div>
        <div className="ct">
          <img src={url(`${item.id}.jpg`)} alt={`CT slice ${item.slice.slice(-3)}`} />
          <img src={url(`${item.id}_map.png`)} alt="" style={{ opacity: alpha / 100 }} className="map" />
        </div>
        <svg height={86} aria-label="Anomaly score of every test slice">
          <line x1={20} x2={w - 20} y1={44} y2={44} stroke="var(--line)" />
          {test.map(i => {
            const k = data.items.indexOf(i)
            return <circle key={i.id} cx={X(i.score)} cy={i.label === 'bad' ? 30 : 58} r={k === sel ? 7 : 5}
              fill={i.label === 'bad' ? '#ff5a4e' : '#5fc4bf'} stroke={k === sel ? '#fff' : 'none'} strokeWidth={2}
              style={{ cursor: 'pointer' }} onClick={() => setSel(k)} />
          })}
          <line x1={X(thr)} x2={X(thr)} y1={14} y2={74} stroke="var(--gold)" strokeWidth={2} strokeDasharray="4 3" />
          <text x={20} y={12}>defective-cell slices</text>
          <text x={20} y={84}>good-cell slices · score →</text>
        </svg>
        <div className="strip">
          {data.items.map((i, k) => (
            <button key={i.id} className={k === sel ? 'on' : ''} onClick={() => setSel(k)} title={`slice ${i.slice.slice(-3)}, ${i.label}`}>
              <img src={url(`${i.id}.jpg`)} alt="" loading="lazy" />
              <span className={i.label === 'bad' ? 'bad' : 'ok'}>{i.label === 'bad' ? 'defect' : i.label === 'train' ? 'train' : 'good'}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
