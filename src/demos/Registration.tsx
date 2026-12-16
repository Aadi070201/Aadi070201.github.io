import { useEffect, useMemo, useRef, useState } from 'react'
import { dice, drr, makeTree, mask, ncc, occlude, poseError, register, rotate, wrap, type Pose, type Vessel } from '../lib/registration'

const N = 64, ND = 160
const fig = (f: string) => `${import.meta.env.BASE_URL}philips/${f}`
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a
const round = (p: Pose) => p.map(v => Math.round(wrap(v) * 10) / 10) as Pose

function newCase(seed: number) {
  const gt: Pose = [rnd(30), rnd(30), rnd(30)]
  const start = gt.map(v => v + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 12)) as Pose
  return { seed, gt, start }
}

/** Target X-ray (white) with the projection at the current pose on top (red). Hidden segment found again in yellow. */
function drawXray(cv: HTMLCanvasElement, target: Float32Array, removed: Uint8Array | null, cur: Float32Array, showRecovered: boolean) {
  const cx = cv.getContext('2d')!, img = cx.createImageData(ND, ND), k = ND / N
  for (let y = 0; y < ND; y++) for (let x = 0; x < ND; x++) {
    const i = y * ND + x, j = Math.floor(y / k) * N + Math.floor(x / k)
    const gone = removed?.[j] === 1
    const t = gone ? 0 : target[i], c = cur[i]
    let r = 255 * t, g = 255 * t, b = 255 * t
    if (gone && showRecovered && c > 0.25) { r = 255; g = 212; b = 0 }
    else { const a = Math.min(1, c * 0.9); r = r * (1 - a) + 232 * a; g = g * (1 - a) + 40 * a; b = b * (1 - a) + 70 * a }
    img.data.set([r, g, b, 255], i * 4)
  }
  cx.putImageData(img, 0, 0)
}

/** The 3D tree at the current pose, seen from the side so you can tell it is 3D. */
function draw3d(cv: HTMLCanvasElement, tree: Vessel[], pose: Pose, view: number) {
  const cx = cv.getContext('2d')!, W = cv.width, s = W / 130
  cx.fillStyle = '#0a141b'; cx.fillRect(0, 0, W, W)
  const segs: { a: number[]; b: number[]; r: number; z: number }[] = []
  for (const v of tree) for (let i = 0; i < v.pts.length - 1; i++) {
    const a = rotate(rotate(v.pts[i], pose), [0, view, 0]), b = rotate(rotate(v.pts[i + 1], pose), [0, view, 0])
    segs.push({ a, b, r: v.r[i], z: (a[2] + b[2]) / 2 })
  }
  segs.sort((p, q) => p.z - q.z)
  cx.lineCap = 'round'
  for (const g of segs) {
    const shade = 0.55 + 0.45 * Math.max(0, Math.min(1, (g.z + 50) / 100))
    cx.strokeStyle = `rgb(${Math.round(240 * shade)},${Math.round(150 * shade)},${Math.round(50 * shade)})`
    cx.lineWidth = Math.max(1.2, g.r * s * 1.6)
    cx.beginPath(); cx.moveTo(W / 2 + g.a[0] * s, W / 2 - g.a[1] * s); cx.lineTo(W / 2 + g.b[0] * s, W / 2 - g.b[1] * s); cx.stroke()
  }
}

export default function Registration() {
  const [c, setC] = useState(() => newCase(11))
  const [pose, setPose] = useState<Pose>(c.start)
  const [occl, setOccl] = useState(true)
  const [running, setRunning] = useState(false)
  const [hist, setHist] = useState<number[]>([])
  const [view, setView] = useState(35)
  const xray = useRef<HTMLCanvasElement>(null), model = useRef<HTMLCanvasElement>(null)
  const stop = useRef(false)

  const tree = useMemo(() => makeTree(c.seed), [c.seed])
  const full64 = useMemo(() => drr(tree, c.gt, N), [tree, c.gt])
  const occ = useMemo(() => occlude(full64, N, c.seed), [full64, c.seed])
  const target64 = occl ? occ.img : full64
  const fullD = useMemo(() => drr(tree, c.gt, ND), [tree, c.gt])
  const cur64 = useMemo(() => drr(tree, pose, N), [tree, pose])
  const curD = useMemo(() => drr(tree, pose, ND), [tree, pose])

  const err = poseError(pose, c.gt), mean = (err[0] + err[1] + err[2]) / 3
  const d = dice(mask(full64), mask(cur64))
  const done = mean < 2

  useEffect(() => { if (xray.current) drawXray(xray.current, fullD, occl ? occ.removed : null, curD, done) }, [fullD, curD, occl, occ, done])
  useEffect(() => { if (model.current) draw3d(model.current, tree, pose, view) }, [tree, pose, view])
  useEffect(() => () => { stop.current = true }, [])

  const run = () => {
    if (running) return
    stop.current = false; setRunning(true); setHist([mean])
    const it = register(tree, target64, N, pose, 40)
    const tick = () => {
      if (stop.current) { setRunning(false); return }
      const s = it.next()
      if (s.done) { setRunning(false); return }
      setPose(s.value.pose)
      const e = poseError(s.value.pose, c.gt)
      setHist(h => [...h, (e[0] + e[1] + e[2]) / 3])
      setTimeout(tick, 45)
    }
    setTimeout(tick, 45)
  }
  const fresh = () => { stop.current = true; const n = newCase(c.seed + 1); setC(n); setPose(n.start); setHist([]) }
  const reset = () => { stop.current = true; setPose(c.start); setHist([]) }
  const nudge = (i: number, v: number) => { stop.current = true; const p = [...pose] as Pose; p[i] = v; setPose(p) }

  // drag the 3D view sideways to look around the tree
  const drag = useRef<number | null>(null)

  const hw = 260, hh = 80, hmax = Math.max(20, ...hist)
  const path = hist.map((v, i) => `${i ? 'L' : 'M'}${(i / 40) * hw} ${hh - (Math.min(v, hmax) / hmax) * hh}`).join('')

  return (
    <>
      <div className="demo">
        <div>
          <h3>2D/3D coronary registration</h3>
          <p>At Philips we lined up a 3D coronary tree from CT with the live 2D X-ray, so the cardiologist can see vessels the X-ray cannot show. This is the core loop. Render the tree at a guessed angle, compare it with the X-ray, correct the angle, repeat.</p>
          <p>The white image is the target X-ray and the red overlay is the 3D tree at the current guess. With the occlusion on, a quarter of one vessel is blacked out, like a chronic total occlusion. Registration uses only what is still visible, and the hidden part comes back in yellow.</p>
          <div className="controls">
            <label className="field check"><input type="checkbox" checked={occl} onChange={e => { setOccl(e.target.checked); setHist([]) }} /> Simulate a total occlusion</label>
            {(['α, about x', 'β, about y', 'γ, about z'] as const).map((l, i) => (
              <label key={l} className="field">Rotation {l} <b>{pose[i].toFixed(1)}°</b>
                <input type="range" min={-90} max={90} step={0.5} value={wrap(pose[i])} disabled={running} onChange={e => nudge(i, +e.target.value)} />
              </label>
            ))}
          </div>
          <div className="row">
            <button className="btn small primary" onClick={run} disabled={running}>{running ? 'Registering…' : 'Register'}</button>
            <button className="btn small" onClick={reset} disabled={running}>Reset</button>
            <button className="btn small" onClick={fresh}>New case</button>
          </div>
          <p className="note">In the project a trained network predicts each correction. Here an image-similarity optimiser does that step, so it runs without the model. The 3D tree is generated in your browser, because the ImageCAS trees we trained on cannot be shared. Rotation only, three angles, as in the paper. Team project, I co-authored the paper.</p>
        </div>
        <div className="card reg">
          <div className="readout">
            <div>Angle error<b className={done ? 'ok' : ''}>{mean.toFixed(1)}°</b></div>
            <div>Overlap (Dice)<b>{d.toFixed(2)}</b></div>
            <div>Image match<b>{ncc(cur64, target64).toFixed(2)}</b></div>
          </div>
          <div className="reg-views">
            <figure>
              <canvas ref={xray} width={ND} height={ND} aria-label="Target X-ray with the projected 3D tree on top" />
              <figcaption>X-ray (white), projection (red){occl ? ', recovered segment (yellow)' : ''}</figcaption>
            </figure>
            <figure>
              <canvas
                ref={model} width={320} height={320} aria-label="The 3D coronary tree at the current pose. Drag to look around."
                onPointerDown={e => { drag.current = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId) }}
                onPointerMove={e => { if (drag.current !== null) { setView(v => v + (e.clientX - drag.current!) * 0.6); drag.current = e.clientX } }}
                onPointerUp={() => { drag.current = null }}
              />
              <figcaption>3D tree at the current guess, drag to turn it</figcaption>
            </figure>
          </div>
          {hist.length > 1 && (
            <svg className="chart" viewBox={`-30 -8 ${hw + 40} ${hh + 30}`} style={{ maxWidth: 420 }} aria-label="Angle error per iteration">
              <line x1={0} x2={hw} y1={hh - (2 / hmax) * hh} y2={hh - (2 / hmax) * hh} stroke="var(--teal)" strokeDasharray="4 4" />
              <path d={path} fill="none" stroke="var(--red)" strokeWidth={2} />
              <text x={-28} y={6}>{Math.round(hmax)}°</text><text x={-20} y={hh}>0°</text>
              <text x={hw - 70} y={hh - (2 / hmax) * hh - 5} style={{ fill: 'var(--teal)' }}>2° target</text>
              <text x={0} y={hh + 20}>angle error per iteration</text>
            </svg>
          )}
          <p className="small muted">Ground truth {round(c.gt).join('°, ')}°. Try it by hand with the sliders first, it is harder than it looks.</p>
        </div>
      </div>

      <div className="paper">
        <h4>From the paper</h4>
        <div className="figs">
          <figure className="wide"><img src={fig('ct_seg.jpg')} alt="CTA slices before and after coronary segmentation" loading="lazy" /><figcaption>Segmentation. A 3D U-Net finds the coronaries in each CT slice (raw left, segmented right).</figcaption></figure>
          <figure><img src={fig('mesh.jpg')} alt="Template sphere mesh with 160 nodes" loading="lazy" /><figcaption>A graph network deforms this 160-node sphere into the coronary tree, so the vessels stay connected.</figcaption></figure>
          <figure><img src={fig('tree3d.jpg')} alt="3D coronary artery model" loading="lazy" /><figcaption>A 3D coronary tree from ImageCAS. Ray casting through it gave 5,000 synthetic X-rays with exact pose.</figcaption></figure>
          <figure><img src={fig('reg_before.jpg')} alt="Projection at the initial pose in blue over the target" loading="lazy" /><figcaption>Before registration. Target in white, initial pose in blue.</figcaption></figure>
          <figure><img src={fig('reg_after.jpg')} alt="Registered projection in red over the target" loading="lazy" /><figcaption>After. 1.7° mean error, 64% of cases within 2°.</figcaption></figure>
          <figure><img src={fig('cto_occl.jpg')} alt="X-ray with a simulated occlusion" loading="lazy" /><figcaption>Simulated occlusion, a quarter of a vessel removed.</figcaption></figure>
          <figure><img src={fig('cto_reg.jpg')} alt="Registered tree drawing the occluded segment" loading="lazy" /><figcaption>The registered tree draws the missing segment back.</figcaption></figure>
        </div>
      </div>
    </>
  )
}
