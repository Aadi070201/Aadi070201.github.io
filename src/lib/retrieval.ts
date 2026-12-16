// Retrieval step of github.com/Aadi070201/Nutrition_chatbot, in the browser:
// TF-IDF cosine similarity, top 20 candidates, then maximal marginal relevance (lambda 0.65).

export type Chunk = [topic: string, text: string]
type Vec = Record<string, number>

const STOP = new Set('the and for with are from that this not but can your you how what does much many per day more less than into also may have has its use their when which who'.split(' '))
export const tokenize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(ies|es|s)$/, ''))

export function buildIndex(kb: Chunk[]) {
  const docs = kb.map(([t, x]) => tokenize(t + ' ' + x))
  const df: Record<string, number> = {}
  docs.forEach(d => new Set(d).forEach(w => (df[w] = (df[w] || 0) + 1)))
  const vec = (d: string[]): Vec => {
    const v: Vec = {}
    d.forEach(w => (v[w] = (v[w] || 0) + 1))
    let n = 0
    for (const w in v) { v[w] *= Math.log(1 + kb.length / (df[w] || 1)); n += v[w] ** 2 }
    n = Math.sqrt(n) || 1
    for (const w in v) v[w] /= n
    return v
  }
  return { kb, vec, dv: docs.map(vec) }
}

const cos = (a: Vec, b: Vec) => { let s = 0; for (const w in a) if (b[w]) s += a[w] * b[w]; return s }

export function search(index: ReturnType<typeof buildIndex>, query: string, k = 4, lambda = 0.65) {
  const q = index.vec(tokenize(query))
  const cand = index.dv.map((d, i) => ({ i, score: cos(q, d) })).sort((a, b) => b.score - a.score).slice(0, 20).filter(c => c.score > 0)
  const picked: typeof cand = []
  while (picked.length < k && cand.length) {
    let bi = 0, bs = -Infinity
    cand.forEach((c, j) => {
      const red = picked.length ? Math.max(...picked.map(p => cos(index.dv[c.i], index.dv[p.i]))) : 0
      const s = lambda * c.score - (1 - lambda) * red
      if (s > bs) { bs = s; bi = j }
    })
    picked.push(cand.splice(bi, 1)[0])
  }
  return picked.map(p => ({ topic: index.kb[p.i][0], text: index.kb[p.i][1], score: p.score }))
}
