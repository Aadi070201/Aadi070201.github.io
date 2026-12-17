/**
 * Browser version of the Mushroom_predit model: the project's scikit-learn pipeline
 * (median imputation + scaling for numbers, "missing" + one-hot for categories) followed by
 * its Random Forest (15 trees, depth 10), exported tree by tree and evaluated here.
 */
export type Tree = { f: number[]; t: number[]; l: number[]; r: number[]; p: number[] }
export type MushroomModel = {
  num: { name: string; median: number; mean: number; scale: number }[]
  cat: { name: string; cats: string[] }[]
  trees: Tree[]
  importance: Record<string, number>
  examples: { edible: number; x: Mushroom }[]
  labels: Record<string, string>
  test: { n: number; accuracy: number; tp: number; tn: number; fp: number; fn: number }
}
export type Mushroom = Record<string, string | number | null>

/** Same feature vector as the fitted ColumnTransformer: numeric columns first, then one-hot blocks. */
export function encode(m: MushroomModel, x: Mushroom): Float32Array {
  const out: number[] = []
  for (const n of m.num) {
    const v = x[n.name]
    const raw = typeof v === 'number' && Number.isFinite(v) ? v : n.median
    out.push((raw - n.mean) / n.scale)
  }
  for (const c of m.cat) {
    const v = x[c.name]
    const val = v === null || v === undefined || v === '' ? 'missing' : String(v)
    for (const k of c.cats) out.push(k === val ? 1 : 0) // unknown values give all zeros, like handle_unknown='ignore'
  }
  return Float32Array.from(out) // float32, as scikit-learn compares in float32
}

function leaf(t: Tree, v: Float32Array): number {
  let n = 0
  while (t.l[n] !== -1) n = v[t.f[n]] <= t.t[n] ? t.l[n] : t.r[n]
  return t.p[n]
}

/** Probability that the mushroom is edible, and each tree's own vote. */
export function predict(m: MushroomModel, x: Mushroom) {
  const v = encode(m, x)
  const votes = m.trees.map(t => leaf(t, v))
  return { p: votes.reduce((a, b) => a + b, 0) / votes.length, votes }
}

/** "bell=b, conical=c" style label strings from the dataset description, as code -> name. */
export function optionNames(label: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of label.split(',')) {
    const [name, code] = part.split('=').map(s => s.trim())
    if (name && code) out[code] = name
  }
  return out
}
