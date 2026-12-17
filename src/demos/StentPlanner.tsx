import { useEffect, useMemo, useRef, useState } from 'react'
import { sizeStent, solveFFR, STENT_LENGTHS_MM, stentedRadius, type Case, type Stent } from '../lib/ffr'
import { useWidth } from '../lib/useWidth'

type RealCase = Case & { id: string; source: string; path: [number, number][]; pathS: number[]; boxes: number[][]; maxDS: number; mld: number; lengthMm: number; ffrSolver: number }
const url = (f: string) => `${import.meta.env.BASE_URL}stent/${f}`

// FFR colour along the vessel: teal when healthy, gold in the grey zone, red below 0.80
const ffrColor = (f: number) => (f >= 0.9 ? '#5fc4bf' : f >= 0.8 ? '#ffb04e' : '#ff5a4e')

export default function StentPlanner() {
  const [cases, setCases] = useState<RealCase[]>([])
  const [id, setId] = useState('12')
  const [stents, setStents] = useState<Stent[]>([])
  const [target, setTarget] = useState(80)
  const [len, setLen] = useState(22)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [ref, w] = useWidth<HTMLDivElement>()
  const worker = useRef<Worker | null>(null)
  const drag = useRef<{ k: number; x0: number; p0: number } | null>(null)

  useEffect(() => {
    fetch(url('cases.json')).then(r => r.json()).then(d => setCases(d.cases))
    return () => worker.current?.terminate()
  }, [])

  const c = cases.find(x => x.id === id)
  const si = useMemo(() => (c ? { r: c.r.map(v => v * 1e-6), rRef: c.rRef.map(v => v * 1e-6) } : null), [c])
  const pre = useMemo(() => (c && si ? solveFFR(si.r, c.ds, si.rRef) : null), [c, si])
  const rs = useMemo(() => (c && si ? stentedRadius(c.s0, c.ds, si.r, stents) : null), [c, si, stents])
  const post = useMemo(() => (c && si && rs && pre ? solveFFR(rs, c.ds, si.rRef, undefined, pre.rMicro) : null), [c, si, rs, pre])

  if (!c || !si || !pre || !post || !rs) return <p className="muted">Loading angiograms…</p>

  const n = c.r.length, L = c.ds * (n - 1), tg = target / 100
  const pick = (nid: string) => { setId(nid); setStents([]); setMsg('') }
  const runPlan = () => {
    worker.current?.terminate()
    worker.current = new Worker(new URL('../lib/planWorker.ts', import.meta.url), { type: 'module' })
    setBusy(true); setMsg('')
    worker.current.onmessage = (e: MessageEvent<{ stents: Stent[]; ffr: number } | null>) => {
      setBusy(false)
      if (e.data) setStents(e.data.stents)
      else { setStents([]); setMsg('No plan with up to two stents reaches the target. Diffuse disease like this is usually a bypass discussion.') }
    }
    worker.current.postMessage({ c: { r: c.r, rRef: c.rRef, ds: c.ds, s0: c.s0 }, target: tg })
  }

  // ---------- profile chart ----------
  const pad = 40, H = 360, top = 18, dH = 130, fTop = 190, fH = 140
  const X = (i: number) => pad + ((w - pad - 10) * i) / (n - 1)
  const XS = (s: number) => pad + ((w - pad - 10) * (s - c.s0)) / L
  const dMax = Math.max(...c.rRef, ...c.r) * 2e-3 * 1.1
  const YD = (rUm: number) => top + dH - ((rUm * 2e-3) / dMax) * dH
  const YF = (f: number) => fTop + ((1 - Math.max(0.4, f)) / 0.6) * fH
  const line = (vals: ArrayLike<number>, y: (v: number) => number, step = 2) => {
    let s = ''
    for (let i = 0; i < n; i += step) s += `${X(i)},${y(vals[i])} `
    return s
  }
  const addAt = (clientX: number, rect: DOMRect) => {
    const s = c.s0 + ((clientX - rect.left - pad) / (rect.width - pad - 10)) * L
    const length = len / 1e3, start = Math.max(c.s0, Math.min(c.s0 + L - length, s - length / 2))
    setStents(st => [...st.slice(-1), { start, length, diameter: sizeStent(si.rRef, c.s0, c.ds, start, length) }])
    setMsg('')
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const st = stents[d.k]
    const start = Math.max(c.s0, Math.min(c.s0 + L - st.length, d.p0 + ((e.clientX - d.x0) / (w - pad - 10)) * L))
    setStents(s => s.map((x, i) => (i === d.k ? { ...x, start, diameter: sizeStent(si.rRef, c.s0, c.ds, start, x.length) } : x)))
  }

  // ---------- angiogram overlay: the analysed path coloured by FFR at each point ----------
  const ffrAt = (s: number) => post.ffr[Math.min(n - 1, Math.max(0, Math.round((s - c.s0) / c.ds)))]
  const segs = c.path.slice(1).map((p, i) => ({ a: c.path[i], b: p, f: ffrAt(c.pathS[i + 1]) }))

  return (
    <div className="demo">
      <div>
        <h3>Virtual stenting on real angiograms</h3>
        <p>Real coronary angiograms from the public ARCADE dataset. My U-Net segments the vessels, QCA measures the lumen along the longest vessel path, and the flow solver turns that into FFR. The vessel is coloured by FFR (red below 0.80), and the dashed orange boxes are stenoses marked by ARCADE's experts.</p>
        <div className="cases">
          {cases.map(k => (
            <button key={k.id} className={k.id === id ? 'on' : ''} onClick={() => pick(k.id)} title={`case ${k.id}, FFR ${k.ffrSolver.toFixed(2)}`}>
              <img src={url(`${k.id}.jpg`)} alt="" loading="lazy" /><span>FFR {k.ffrSolver.toFixed(2)}</span>
            </button>
          ))}
        </div>
        <div className="controls">
          <label className="field">Target FFR <b>{tg.toFixed(2)}</b><input type="range" min={75} max={92} value={target} onChange={e => setTarget(+e.target.value)} /></label>
          <label className="field">Stent length for manual placement (mm)
            <select value={len} onChange={e => setLen(+e.target.value)}>{STENT_LENGTHS_MM.map(l => <option key={l} value={l}>{l}</option>)}</select>
          </label>
        </div>
        <div className="row">
          <button className="btn primary" onClick={runPlan} disabled={busy}>{busy ? 'Searching…' : 'Suggest shortest plan'}</button>
          <button className="btn" onClick={() => { setStents([]); setMsg('') }}>Remove stents</button>
        </div>
        <p className="note">Click the diameter chart to place a stent and drag it to move. The diameter is picked from a stent catalogue to match the local reference. The solver is a TypeScript port of my Python code, unit-tested to give the same FFR on these cases. ARCADE images are CC BY 4.0, 0.3 mm/px calibration is assumed. Research prototype, not for clinical use. <a href="https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/virtual_stenting">Project README</a></p>
      </div>
      <div className="card" ref={ref}>
        <div className="readout">
          <div>Distal FFR now<b className={post.distal < 0.8 ? 'bad' : 'ok'}>{post.distal.toFixed(2)}</b></div>
          <div>Before stenting<b className={pre.distal < 0.8 ? 'bad' : 'ok'}>{pre.distal.toFixed(2)}</b></div>
          <div>Max narrowing<b>{Math.round(c.maxDS)}%</b></div>
          <div>Path<b>{Math.round(c.lengthMm)} mm</b></div>
        </div>
        <p className="small" style={{ minHeight: 22 }}>{msg || (stents.length ? stents.map(s => `${Math.round(s.length * 1e3)} × ${(s.diameter * 1e3).toFixed(2)} mm stent at ${Math.round((s.start - c.s0) * 1e3)} mm`).join(' + ') : 'No stent placed yet')}</p>
        <div className="angio-grid">
          <svg viewBox="0 0 512 512" className="angio" aria-label={`ARCADE angiogram ${c.id} with the analysed vessel`}>
            <image href={url(`${c.id}.jpg`)} width={512} height={512} />
            {c.boxes.map((b, i) => <rect key={i} x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke="#ffb04e" strokeWidth={2} strokeDasharray="6 4" />)}
            {segs.map((g, i) => <line key={i} x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} stroke={ffrColor(g.f)} strokeWidth={5} strokeLinecap="round" />)}
            {stents.map((s, i) => {
              const pts = c.path.filter((_, k) => c.pathS[k] >= s.start && c.pathS[k] <= s.start + s.length)
              return <polyline key={i} points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={10} strokeOpacity={0.8} strokeLinecap="round" />
            })}
            <circle cx={c.path[0][0]} cy={c.path[0][1]} r={7} fill="#fff" stroke="#0b171c" strokeWidth={2} />
          </svg>
          <svg height={H} aria-label="Lumen diameter and FFR along the vessel"
            onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
            <rect x={pad} y={top} width={w - pad - 10} height={dH} fill="transparent" style={{ cursor: 'copy' }}
              onClick={e => addAt(e.clientX, (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect())} />
            <text x={0} y={top + 4}>{dMax.toFixed(1)}</text><text x={0} y={top + dH}>0 mm</text>
            <polyline points={line(c.rRef, YD)} fill="none" stroke="var(--soft)" strokeDasharray="5 4" style={{ pointerEvents: 'none' }} />
            <polyline points={line(Array.from(rs, v => v * 1e6), YD)} fill="none" stroke="#ffb04e" strokeWidth={2} style={{ pointerEvents: 'none' }} />
            <polyline points={line(c.r, YD)} fill="none" stroke="#5fc4bf" strokeWidth={2} style={{ pointerEvents: 'none' }} />
            {stents.map((s, i) => (
              <rect key={i} x={XS(s.start)} y={top} width={XS(s.start + s.length) - XS(s.start)} height={dH} fill="rgba(255,176,78,.14)" stroke="#ffb04e"
                style={{ cursor: 'grab' }} onPointerDown={e => { drag.current = { k: i, x0: e.clientX, p0: s.start }; (e.currentTarget as Element).setPointerCapture(e.pointerId) }} />
            ))}
            <text x={pad} y={top + dH + 16}>{w < 520 ? 'diameter · tap to place a stent' : 'diameter: measured (teal), reference (dashed), after stent (gold) · click to place a stent'}</text>
            {[1, 0.9, 0.8, 0.7, 0.6, 0.5].map(v => <g key={v}><line x1={pad} x2={w - 10} y1={YF(v)} y2={YF(v)} stroke="var(--line)" /><text x={0} y={YF(v) + 4}>{v.toFixed(1)}</text></g>)}
            <line x1={pad} x2={w - 10} y1={YF(tg)} y2={YF(tg)} stroke="var(--teal)" strokeDasharray="5 5" />
            <polyline points={line(pre.ffr, YF)} fill="none" stroke="var(--soft)" strokeWidth={2} strokeDasharray="6 4" />
            <polyline points={line(post.ffr, YF)} fill="none" stroke="#ff5a4e" strokeWidth={3} />
            <text x={pad} y={H - 2}>{w < 520 ? `FFR, 0 to ${Math.round(L * 1e3)} mm` : `FFR along the vessel, 0 to ${Math.round(L * 1e3)} mm from the white dot · dashed: before stenting`}</text>
          </svg>
        </div>
      </div>
    </div>
  )
}
