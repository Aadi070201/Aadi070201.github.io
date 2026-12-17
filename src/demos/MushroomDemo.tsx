import { useEffect, useMemo, useState } from 'react'
import { optionNames, predict, type Mushroom, type MushroomModel } from '../lib/mushroom'

const GROUPS: [string, string[]][] = [
  ['Cap', ['cap-diameter', 'cap-shape', 'cap-surface', 'cap-color']],
  ['Gills', ['gill-attachment', 'gill-spacing', 'gill-color', 'does-bruise-or-bleed']],
  ['Stem', ['stem-height', 'stem-width', 'stem-root', 'stem-surface', 'stem-color']],
  ['Veil and ring', ['veil-type', 'veil-color', 'has-ring', 'ring-type', 'spore-print-color']],
  ['Where and when', ['habitat', 'season']],
]
const UNITS: Record<string, string> = { 'cap-diameter': 'cm', 'stem-height': 'cm', 'stem-width': 'mm' }
const nice = (s: string) => (s === 'does-bruise-or-bleed' ? 'Bruises or bleeds' : s.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()))

export default function MushroomDemo() {
  const [m, setM] = useState<MushroomModel | null>(null)
  const [x, setX] = useState<Mushroom>({})
  const [ex, setEx] = useState(0)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}mushroom/model.json`).then(r => r.json()).then((mm: MushroomModel) => { setM(mm); setX(mm.examples[0].x) })
  }, [])

  const res = useMemo(() => (m ? predict(m, x) : null), [m, x])
  if (!m || !res) return <div className="demo"><p className="muted">Loading the model…</p></div>

  const isNum = (f: string) => m.num.some(n => n.name === f)
  const opts = (f: string) => {
    const names = optionNames(m.labels[f] ?? '')
    return (m.cat.find(c => c.name === f)?.cats ?? []).filter(c => c !== 'missing').map(c => [c, names[c] ?? `other (${c})`])
  }
  const load = (edible: number) => {
    const list = m.examples.filter(e => e.edible === edible)
    const pick = list[ex % list.length]
    setEx(ex + 1); setX(pick.x)
  }
  const edible = res.p >= 0.5
  const yes = res.votes.filter(v => v >= 0.5).length
  const top = Object.entries(m.importance).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const t = m.test

  return (
    <div className="demo">
      <div>
        <h3>Mushroom check</h3>
        <p>My Random Forest from a TU/e course project, running in your browser. Describe a mushroom and 15 decision trees vote on whether it is edible. It is the same model as in my notebook, {(t.accuracy * 100).toFixed(1)}% accurate on {t.n.toLocaleString('en')} mushrooms it never saw.</p>
        <div className="row">
          <button className="btn small" onClick={() => load(1)}>Load an edible one</button>
          <button className="btn small" onClick={() => load(0)}>Load a poisonous one</button>
          <button className="btn small" onClick={() => setX({})}>Clear</button>
        </div>
        <div className={`verdict ${edible ? 'ok' : 'bad'}`}>
          <b>{edible ? 'Edible' : 'Poisonous'}</b>
          <span>{Math.round((edible ? res.p : 1 - res.p) * 100)}% sure, {edible ? yes : 15 - yes} of 15 trees agree</span>
        </div>
        <div className="trees" aria-label={`${yes} of 15 trees vote edible`}>
          {res.votes.map((v, i) => <i key={i} className={v >= 0.5 ? 'e' : 'p'} title={`Tree ${i + 1}: ${Math.round(v * 100)}% edible`} />)}
        </div>
        <h4 className="imp-title">What the model looks at most</h4>
        <div className="imp">
          {top.map(([f, w]) => <div key={f}><span>{nice(f)}</span><i style={{ width: `${(w / top[0][1]) * 100}%` }} /></div>)}
        </div>
        <p className="note">On the test set it called {t.fp} poisonous mushrooms edible out of {t.n.toLocaleString('en')}. So never eat a wild mushroom because a model, or a website, says it is fine. Leave a field empty if you don't know it; the pipeline fills it in the same way as in training.</p>
      </div>
      <div className="card shroom">
        {GROUPS.map(([g, fs]) => (
          <fieldset key={g}>
            <legend>{g}</legend>
            {fs.map(f => (
              <label key={f} className="field">{nice(f)}{UNITS[f] ? ` (${UNITS[f]})` : ''}
                {isNum(f)
                  ? <input type="text" inputMode="decimal" value={x[f] === null || x[f] === undefined ? '' : String(x[f])} placeholder="unknown"
                      onChange={e => { const v = e.target.value.replace(',', '.'); setX({ ...x, [f]: v === '' ? null : Number.isFinite(+v) ? +v : x[f] }) }} />
                  : <select value={(x[f] as string) ?? ''} onChange={e => setX({ ...x, [f]: e.target.value || null })}>
                      <option value="">unknown</option>
                      {opts(f).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                    </select>}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </div>
  )
}
