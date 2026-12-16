// TypeScript port of the reduced-order FFR solver and stent model from
// github.com/Aadi070201/virtual_stenting (src/vstent/physics/solver.py, src/vstent/planning/stent.py).
// Units are SI: m, Pa, m³/s. Unit tests check it against the Python implementation.

export type Physics = { mu: number; rho: number; pa_mmhg: number; pv_mmhg: number; kt: number; v_hyp: number; expansion_threshold: number }

export const DEFAULT_PHYSICS: Physics = { mu: 3.5e-3, rho: 1060, pa_mmhg: 90, pv_mmhg: 5, kt: 1.52, v_hyp: 0.35, expansion_threshold: 1.05 }
const MMHG = 133.322387415
const R_MICRO_MIN_FRACTION = 0.01

/** Cumulative Poiseuille coefficient a(s) = ∫ 8μ/(π r⁴) ds, trapezoid rule. */
export function viscous(r: ArrayLike<number>, ds: number, mu: number): Float64Array {
  const n = r.length, a = new Float64Array(n)
  const k = (4 * mu / Math.PI) * ds
  let prev = 1 / (r[0] * r[0]) ** 2
  for (let i = 1; i < n; i++) {
    const cur = 1 / (r[i] * r[i]) ** 2
    a[i] = a[i - 1] + k * (prev + cur)
    prev = cur
  }
  return a
}

/** Cumulative expansion-loss coefficient b(s): every diverging run with A_max/A_min ≥ threshold
 *  adds kt·ρ/2·(1/A_min − 1/A_max)², spread over the run by its decrease of 1/A². */
export function expansion(r: ArrayLike<number>, rho: number, kt: number, threshold: number): Float64Array {
  const n = r.length, inv = new Float64Array(n)
  for (let i = 0; i < n; i++) inv[i] = 1 / (Math.PI * r[i] * r[i])
  const contrib = new Float64Array(n) // contribution of segment i-1 -> i, stored at i
  let i = 0
  while (i < n - 1) {
    if (inv[i + 1] > inv[i]) { i++; continue } // converging segment (area decreasing): lossless
    const start = i
    let dInv = 0, dInv2 = 0
    while (i < n - 1 && inv[i + 1] <= inv[i]) { dInv += inv[i] - inv[i + 1]; dInv2 += (inv[i] - inv[i + 1]) * (inv[i] + inv[i + 1]); i++ }
    const invMin = inv[start], invMax = invMin - dInv
    if (invMin >= threshold * invMax && dInv2 > 0) {
      const scale = (0.5 * kt * rho * dInv * dInv) / dInv2
      for (let j = start; j < i; j++) contrib[j + 1] = scale * (inv[j] - inv[j + 1]) * (inv[j] + inv[j + 1])
    }
  }
  const b = new Float64Array(n)
  for (let j = 1; j < n; j++) b[j] = b[j - 1] + contrib[j]
  return b
}

export type FFRSolution = { ffr: Float64Array; q: number; rMicro: number; distal: number }

/** FFR pullback. R_micro is calibrated on the reference radius unless given (post-stent keeps it). */
export function solveFFR(r: ArrayLike<number>, ds: number, rRef: ArrayLike<number>, p: Physics = DEFAULT_PHYSICS, rMicro?: number): FFRSolution {
  const pa = p.pa_mmhg * MMHG, pv = p.pv_mmhg * MMHG
  const a = viscous(r, ds, p.mu), b = expansion(r, p.rho, p.kt, p.expansion_threshold)
  if (rMicro === undefined) {
    const qRef = p.v_hyp * Math.PI * rRef[0] ** 2
    const rTotal = (pa - pv) / qRef
    const aRef = viscous(rRef, ds, p.mu)
    rMicro = Math.max(rTotal - aRef[aRef.length - 1], R_MICRO_MIN_FRACTION * rTotal)
  }
  const n = r.length, c = a[n - 1] + rMicro, dp = pa - pv
  const q = (2 * dp) / (c + Math.sqrt(c * c + 4 * b[n - 1] * dp))
  const ffr = new Float64Array(n)
  for (let i = 0; i < n; i++) ffr[i] = 1 - (a[i] * q + b[i] * q * q) / pa
  return { ffr, q, rMicro, distal: ffr[n - 1] }
}

export type Stent = { start: number; length: number; diameter: number }
const EDGE = 1e-3

/** Lumen after stenting: widened towards the stent radius with half-cosine edges, never narrowed. */
export function stentedRadius(s0: number, ds: number, r: ArrayLike<number>, stents: Stent[]): Float64Array {
  const out = Float64Array.from(r as ArrayLike<number>)
  for (const st of stents) {
    const end = st.start + st.length, rs = st.diameter / 2
    const e = Math.min(EDGE, Math.max(st.length / 2, 1e-12))
    for (let i = 0; i < out.length; i++) {
      const s = s0 + i * ds, d = Math.min(s - st.start, end - s)
      if (d < 0) continue
      const w = 0.5 * (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, d / e))))
      out[i] = Math.max(out[i], r[i] + w * Math.max(0, rs - r[i]))
    }
  }
  return out
}

export const STENT_LENGTHS_MM = [8, 12, 15, 18, 22, 26, 30, 34, 38]
export const STENT_DIAMETERS_MM = [2.25, 2.5, 2.75, 3.0, 3.25, 3.5, 3.75, 4.0]

/** Catalogue diameter closest to the mean reference diameter over a segment. */
export function sizeStent(rRef: ArrayLike<number>, s0: number, ds: number, start: number, length: number): number {
  const i0 = Math.max(0, Math.round((start - s0) / ds)), i1 = Math.min(rRef.length - 1, Math.round((start + length - s0) / ds))
  let m = 0
  for (let i = i0; i <= i1; i++) m += rRef[i]
  const dRef = (2 * m) / (i1 - i0 + 1) * 1e3
  return STENT_DIAMETERS_MM.reduce((a, b) => (Math.abs(b - dRef) < Math.abs(a - dRef) ? b : a)) / 1e3
}

export type Case = { r: number[]; rRef: number[]; ds: number; s0: number }

/** Shortest total stent length (one or two stents) reaching the target distal FFR. */
export function plan(c: Case, target: number, p: Physics = DEFAULT_PHYSICS): { stents: Stent[]; ffr: number } | null {
  const r = c.r.map(v => v * 1e-6), rRef = c.rRef.map(v => v * 1e-6)
  const pre = solveFFR(r, c.ds, rRef, p)
  const L = c.ds * (r.length - 1)
  const eval1 = (st: Stent[]) => solveFFR(stentedRadius(c.s0, c.ds, r, st), c.ds, rRef, p, pre.rMicro).distal
  const mk = (start: number, lenMm: number): Stent => ({ start, length: lenMm / 1e3, diameter: sizeStent(rRef, c.s0, c.ds, start, lenMm / 1e3) })
  let best: { stents: Stent[]; ffr: number; total: number } | null = null
  for (const len of STENT_LENGTHS_MM)
    for (let x = 0; x + len / 1e3 <= L; x += 1e-3) {
      const st = [mk(c.s0 + x, len)], f = eval1(st)
      if (f >= target && (!best || len < best.total || (len === best.total && f > best.ffr))) best = { stents: st, ffr: f, total: len }
    }
  if (!best || best.total > 8)
    for (const l1 of STENT_LENGTHS_MM)
      for (const l2 of STENT_LENGTHS_MM) {
        if (best && l1 + l2 >= best.total) continue
        for (let x = 0; x + l1 / 1e3 <= L; x += 3e-3)
          for (let y = x + l1 / 1e3 + 1e-3; y + l2 / 1e3 <= L; y += 3e-3) {
            if (best && l1 + l2 >= best.total) break
            const st = [mk(c.s0 + x, l1), mk(c.s0 + y, l2)], f = eval1(st)
            if (f >= target) best = { stents: st, ffr: f, total: l1 + l2 }
          }
      }
  return best && { stents: best.stents, ffr: best.ffr }
}
