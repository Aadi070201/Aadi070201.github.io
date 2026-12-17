import { useEffect, useState } from 'react'
import { firstAlarm, type Calibration } from '../lib/drift'
import { useWidth } from '../lib/useWidth'

type Runs = {
  meta: { onset: number; days: number; labelDelay: number; seeds: number[]; calibration: Record<string, Calibration> }
  runs: Record<string, Record<string, (number | null)[]>>
}
const url = (f: string) => `${import.meta.env.BASE_URL}drift/${f}`

const SCENARIOS: [string, string][] = [
  ['noise', 'Image noise (new detector)'], ['contrast_shift', 'Contrast / exposure change'], ['blur_resolution', 'Blur, lower resolution'],
  ['compression', 'Heavy JPEG compression'], ['prevalence_shift', 'More sick patients (harmless)'], ['none', 'Nothing changes'],
]
const MONITORS: { key: string; label: string; color: string; lag: boolean }[] = [
  { key: 'ks_score', label: 'Score distribution (KS)', color: '#ff5a4e', lag: false },
  { key: 'embedding_maha', label: 'Feature embedding', color: '#ffb04e', lag: false },
  { key: 'auroc', label: 'AUROC from labels, 7 days late', color: '#5fc4bf', lag: true },
]

export default function DriftMonitor() {
  const [data, setData] = useState<Runs | null>(null)
  const [scenario, setScenario] = useState('noise')
  const [sev, setSev] = useState(3)
  const [gradual, setGradual] = useState(false)
  const [seed, setSeed] = useState(0)
  const [patient, setPatient] = useState<'pneumonia' | 'normal'>('pneumonia')
  const [ref, w] = useWidth<HTMLDivElement>()

  useEffect(() => { fetch(url('drift_runs.json')).then(r => r.json()).then(setData) }, [])
  if (!data) return <p className="muted">Loading the real runs…</p>

  const sevName = ['', 'low', 'medium', 'high'][sev]
  const key = scenario === 'none' ? `none|high|abrupt|${seed}` : `${scenario}|${sevName}|${gradual ? 'gradual' : 'abrupt'}|${seed}`
  const run = data.runs[key] ?? data.runs[Object.keys(data.runs).find(k => k.startsWith('none'))!]
  const { onset, days, labelDelay, calibration } = data.meta
  const alarms = MONITORS.map(m => ({ ...m, day: firstAlarm(run[m.key], calibration[m.key], onset, m.lag ? labelDelay : 0) }))
  const au = run.auroc.map(v => v ?? NaN)
  const base = au.slice(0, onset).filter(Number.isFinite)
  const after = au.slice(-10).filter(Number.isFinite)
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length

  const pad = 36, H = 300
  const X = (t: number) => pad + ((w - pad - 8) * t) / (days - 1)
  const Y = (v: number) => 20 + ((1 - Math.max(0.5, v)) / 0.5) * 200
  const img = scenario === 'none' || scenario === 'prevalence_shift' ? `xray_${patient}_none.png` : `xray_${patient}_${scenario}_${sevName}.png`
  const fmt = (d: number | null) => (d === null ? 'never' : `day ${d} (+${d - onset})`)

  return (
    <div className="demo">
      <div>
        <h3>Clinical AI drift monitor</h3>
        <p>Real results from my study. A ResNet-18 pneumonia classifier (AUROC 0.985) reads 200 chest X-rays a day from PneumoniaMNIST for 60 days. On day {onset} the hospital changes something. Which monitor notices first?</p>
        <div className="controls">
          <label className="field">What changes on day {onset}
            <select value={scenario} onChange={e => setScenario(e.target.value)}>{SCENARIOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <label className="field">Severity <b>{sevName}</b><input type="range" min={1} max={3} value={sev} disabled={scenario === 'none'} onChange={e => setSev(+e.target.value)} /></label>
          <label className="field">Onset
            <select value={gradual ? 'g' : 'a'} disabled={scenario === 'none'} onChange={e => setGradual(e.target.value === 'g')}><option value="a">Abrupt</option><option value="g">Gradual over 10 days</option></select>
          </label>
          <label className="field">Simulated deployment <b>#{seed + 1} of {data.meta.seeds.length}</b><input type="range" min={0} max={data.meta.seeds.length - 1} value={seed} onChange={e => setSeed(+e.target.value)} /></label>
        </div>
        <p className="note">Every number here comes from the real experiment: model outputs on real X-rays, with your choice of drift applied by the project's own code. All monitors use the same two-sided CUSUM, calibrated to about one false alarm per 60 days. The site's alarm code is a port of the Python and is tested against it. <a href="https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/Drift-monitor">Project README</a></p>
      </div>
      <div className="card" ref={ref}>
        <div className="drift-top">
          <figure>
            <img src={url(img)} alt={`chest X-ray (${patient}) after the selected change`} />
            <figcaption>
              <button className={patient === 'pneumonia' ? 'on' : ''} onClick={() => setPatient('pneumonia')}>pneumonia</button>
              <button className={patient === 'normal' ? 'on' : ''} onClick={() => setPatient('normal')}>normal</button>
            </figcaption>
          </figure>
          <div className="readout alarms">
            {alarms.map(a => <div key={a.key}><span style={{ color: a.color }}>{a.label}</span><b>{fmt(a.day)}</b></div>)}
            <div>AUROC before → last 10 days<b>{mean(base).toFixed(3)} → {mean(after).toFixed(3)}</b></div>
          </div>
        </div>
        <svg height={H} aria-label="Daily AUROC of the model with monitor alarms">
          {[1, 0.9, 0.8, 0.7, 0.6, 0.5].map(v => <g key={v}><line x1={pad} x2={w - 8} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={0} y={Y(v) + 4}>{v.toFixed(1)}</text></g>)}
          <line x1={X(onset)} x2={X(onset)} y1={10} y2={230} stroke="var(--soft)" strokeDasharray="4 4" />
          <text x={X(onset) + 6} y={14}>change on day {onset}</text>
          <polyline fill="none" stroke="var(--ink)" strokeWidth={2.4} points={au.map((v, t) => (Number.isFinite(v) ? `${X(t)},${Y(v)}` : '')).join(' ')} />
          {alarms.map((a, i) => a.day === null ? null : (
            <g key={a.key}><line x1={X(a.day)} x2={X(a.day)} y1={20} y2={230} stroke={a.color} strokeWidth={3} />
              <circle cx={X(a.day)} cy={244 + i * 16} r={5} fill={a.color} /></g>
          ))}
          <text x={pad} y={H - 4}>{w < 520 ? 'true AUROC per day and alarms' : 'true AUROC per day (white) and the day each monitor raised its alarm'}</text>
        </svg>
      </div>
    </div>
  )
}
