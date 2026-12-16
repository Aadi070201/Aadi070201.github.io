/**
 * In-browser version of the 2D/3D registration loop from the Philips project.
 *
 *   render  DRR_k = P(theta_k, M)
 *   compare with the target X-ray
 *   correct theta_{k+1} = theta_k + d_theta_k
 *
 * In the paper a trained network predicts d_theta. Here an image-similarity optimiser
 * (normalised cross-correlation, numerical gradient) stands in for it, so the loop can run
 * without the model weights. The 3D tree is generated, shaped like a left and right coronary tree.
 */
import { rng } from './random'

export type V3 = [number, number, number]
export type Vessel = { pts: V3[]; r: number[] }
export type Pose = V3 // Euler angles in degrees (alpha about x, beta about y, gamma about z)

const D2R = Math.PI / 180

/** Periodic angle difference in (-180, 180], as in the paper's periodic MSE. */
export const wrap = (d: number) => { const x = ((d + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x }
export const poseError = (a: Pose, b: Pose) => a.map((v, i) => Math.abs(wrap(v - b[i]))) as V3

function catmull(ctrl: V3[], per: number): V3[] {
  const out: V3[] = []
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]]
  for (let i = 1; i < P.length - 2; i++) {
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t
      out.push([0, 1, 2].map(d => 0.5 * ((2 * P[i][d]) + (-P[i - 1][d] + P[i + 1][d]) * t
        + (2 * P[i - 1][d] - 5 * P[i][d] + 4 * P[i + 1][d] - P[i + 2][d]) * t2
        + (-P[i - 1][d] + 3 * P[i][d] - 3 * P[i + 1][d] + P[i + 2][d]) * t3)) as V3)
    }
  }
  out.push(ctrl[ctrl.length - 1])
  return out
}

/** A coronary-like tree: left main, LAD with diagonals, LCx with marginals, RCA with branches. */
export function makeTree(seed: number): Vessel[] {
  const R = rng(seed)
  const j = (p: V3, s = 5): V3 => [p[0] + (R() - 0.5) * 2 * s, p[1] + (R() - 0.5) * 2 * s, p[2] + (R() - 0.5) * 2 * s]
  const vessels: Vessel[] = []
  const add = (ctrl: V3[], r0: number, r1: number) => {
    const pts = catmull(ctrl, 10)
    vessels.push({ pts, r: pts.map((_, i) => r0 + (r1 - r0) * (i / (pts.length - 1))) })
    return pts
  }
  const lmEnd = j([12, 32, 18], 2)
  add([[4, 40, 10], lmEnd], 2.3, 2.1)
  const lad = add([lmEnd, j([12, 12, 32]), j([4, -14, 36]), j([-6, -38, 24])], 1.9, 0.8)
  const lcx = add([lmEnd, j([30, 26, 2]), j([36, 12, -18]), j([26, -2, -34])], 1.7, 0.8)
  const rca = add([j([-8, 38, 14], 2), j([-32, 24, 10]), j([-40, 4, -8]), j([-28, -12, -28]), j([-6, -22, -36])], 2.0, 0.9)
  const branch = (parent: V3[], t: number, d: V3, r0: number) => {
    const s = parent[Math.floor(t * (parent.length - 1))]
    const mid: V3 = [s[0] + d[0] * 0.45, s[1] + d[1] * 0.45, s[2] + d[2] * 0.45]
    add([s, j(mid, 3), j([s[0] + d[0], s[1] + d[1], s[2] + d[2]], 4)], r0, 0.5)
  }
  for (const t of [0.22, 0.42, 0.62]) branch(lad, t + (R() - 0.5) * 0.06, [24 + R() * 6, -18 - R() * 6, -4 - R() * 6], 1.1)
  for (const t of [0.4, 0.7]) branch(lcx, t, [6 + R() * 4, -26 - R() * 6, -4], 1.0)
  branch(rca, 0.45, [-2, -24 - R() * 6, 12], 1.0)
  branch(rca, 0.75, [10, -18, -8], 0.9)
  return vessels
}

export function rotate(p: V3, [a, b, g]: Pose): V3 {
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(a * D2R), Math.sin(a * D2R), Math.cos(b * D2R), Math.sin(b * D2R), Math.cos(g * D2R), Math.sin(g * D2R)]
  let [x, y, z] = p
  ;[y, z] = [y * ca - z * sa, y * sa + z * ca] // about x
  ;[x, z] = [x * cb + z * sb, -x * sb + z * cb] // about y
  ;[x, y] = [x * cg - y * sg, x * sg + y * cg] // about z
  return [x, y, z]
}

const EXTENT = 62 // world units shown across half the detector

/**
 * Digitally reconstructed radiograph: every vessel sample adds attenuation proportional to the
 * chord through the vessel, splatted as a Gaussian on an n x n detector. Returns 1 - exp(-sum).
 * `blur` widens the splat, which smooths the similarity landscape for the coarse iterations.
 */
export function drr(tree: Vessel[], pose: Pose, n: number, blur = 1): Float32Array {
  const acc = new Float32Array(n * n), s = n / (2 * EXTENT)
  for (const v of tree) {
    for (let i = 0; i < v.pts.length - 1; i++) {
      const a = rotate(v.pts[i], pose), b = rotate(v.pts[i + 1], pose)
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * s
      const steps = Math.max(1, Math.ceil(len / 0.5))
      const r = v.r[i] * s, sig = Math.max(0.55, r * 0.9) * blur, rad = Math.ceil(sig * 2.2)
      const amp = (0.9 * r * (len / steps)) / Math.max(0.6, blur)
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps
        const px = (a[0] + (b[0] - a[0]) * t) * s + n / 2, py = -(a[1] + (b[1] - a[1]) * t) * s + n / 2
        const x0 = Math.max(0, Math.floor(px - rad)), x1 = Math.min(n - 1, Math.ceil(px + rad))
        const y0 = Math.max(0, Math.floor(py - rad)), y1 = Math.min(n - 1, Math.ceil(py + rad))
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - px, dy = y + 0.5 - py
          acc[y * n + x] += amp * Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig))
        }
      }
    }
  }
  for (let i = 0; i < acc.length; i++) acc[i] = 1 - Math.exp(-acc[i])
  return acc
}

/** Box-blur an image (used to blur the target for coarse iterations). */
export function blurImg(img: Float32Array, n: number, r: number): Float32Array {
  if (r < 1) return img
  const tmp = new Float32Array(img.length), out = new Float32Array(img.length)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, c = 0
    for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < n) { s += img[y * n + xx]; c++ } }
    tmp[y * n + x] = s / c
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, c = 0
    for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < n) { s += tmp[yy * n + x]; c++ } }
    out[y * n + x] = s / c
  }
  return out
}

export function ncc(a: Float32Array, b: Float32Array): number {
  let ma = 0, mb = 0
  for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i] }
  ma /= a.length; mb /= b.length
  let sab = 0, saa = 0, sbb = 0
  for (let i = 0; i < a.length; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y }
  return sab / Math.sqrt(saa * sbb + 1e-12)
}

export const mask = (img: Float32Array, thr = 0.25) => Uint8Array.from(img, v => (v > thr ? 1 : 0))

export function dice(a: Uint8Array, b: Uint8Array): number {
  let inter = 0, sa = 0, sb = 0
  for (let i = 0; i < a.length; i++) { inter += a[i] & b[i]; sa += a[i]; sb += b[i] }
  return (2 * inter) / Math.max(1, sa + sb)
}

/**
 * Simulated total occlusion, as in the paper: start at a random vessel pixel and random-walk
 * through neighbouring vessel pixels for 25% of the vessel's pixel count, blacking them out.
 * Returns the occluded image and the mask of removed pixels.
 */
export function occlude(img: Float32Array, n: number, seed: number, frac = 0.25) {
  const R = rng(seed), m = mask(img), vessel: number[] = []
  m.forEach((v, i) => { if (v) vessel.push(i) })
  const out = img.slice(), removed = new Uint8Array(img.length)
  if (!vessel.length) return { img: out, removed }
  let p = vessel[Math.floor(R() * vessel.length)]
  const steps = Math.round(vessel.length * frac)
  for (let k = 0; k < steps; k++) {
    removed[p] = 1
    const x = p % n, y = (p - x) / n, nb: number[] = []
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy
      if ((dx || dy) && xx >= 0 && yy >= 0 && xx < n && yy < n && m[yy * n + xx]) nb.push(yy * n + xx)
    }
    if (!nb.length) break
    const fresh = nb.filter(q => !removed[q])
    const pool = fresh.length ? fresh : nb
    p = pool[Math.floor(R() * pool.length)]
  }
  // widen by one pixel so the whole vessel cross-section disappears, like a real occlusion
  const grown = removed.slice()
  removed.forEach((v, i) => {
    if (!v) return
    const x = i % n, y = (i - x) / n
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy
      if (xx >= 0 && yy >= 0 && xx < n && yy < n && m[yy * n + xx]) grown[yy * n + xx] = 1
    }
  })
  grown.forEach((v, i) => { if (v) out[i] = 0 })
  return { img: out, removed: grown }
}

export type Step = { pose: Pose; score: number }

/**
 * One registration run: coarse to fine, each iteration renders the DRR at the current pose and
 * six neighbours, then moves the pose along the similarity gradient by a shrinking step.
 */
export function* register(tree: Vessel[], target: Float32Array, n: number, start: Pose, iters = 40): Generator<Step> {
  let pose = [...start] as Pose
  const levels = [{ blur: 3, tb: 3 }, { blur: 2, tb: 2 }, { blur: 1, tb: 0 }]
  for (let k = 0; k < iters; k++) {
    const lv = levels[Math.min(levels.length - 1, Math.floor((k / iters) * levels.length))]
    const tgt = blurImg(target, n, lv.tb)
    const f = (p: Pose) => ncc(blurImg(drr(tree, p, n, lv.blur), n, lv.tb), tgt)
    const h = 1.5, g: number[] = []
    for (let d = 0; d < 3; d++) {
      const up = [...pose] as Pose, dn = [...pose] as Pose
      up[d] += h; dn[d] -= h
      g.push((f(up) - f(dn)) / (2 * h))
    }
    const norm = Math.hypot(...g) || 1
    const step = Math.max(0.25, 7 * Math.pow(0.88, k))
    const cand = pose.map((v, d) => v + (step * g[d]) / norm) as Pose
    const s0 = f(pose), s1 = f(cand)
    if (s1 >= s0) pose = cand
    else { // back off: try half a step, otherwise stay and let the step shrink
      const half = pose.map((v, d) => v + (0.5 * step * g[d]) / norm) as Pose
      if (f(half) > s0) pose = half
    }
    yield { pose: [...pose] as Pose, score: Math.max(s0, s1) }
  }
}
