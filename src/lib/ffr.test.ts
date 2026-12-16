import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import fixtures from './__fixtures__/stent.json'
import { plan, solveFFR, stentedRadius, type Case } from './ffr'

// Real ARCADE cases exported by scripts/export_stent_cases.py with the Python solver results
const data = JSON.parse(readFileSync(new URL('../../public/stent/cases.json', import.meta.url), 'utf-8')) as { cases: (Case & { id: string; ffrSolver: number })[] }
const si = (c: Case) => ({ r: c.r.map(v => v * 1e-6), rRef: c.rRef.map(v => v * 1e-6) })

describe('FFR solver port matches the Python implementation on real angiograms', () => {
  for (const f of fixtures) {
    const c = data.cases.find(x => x.id === f.id)!
    it(`case ${f.id}: pre-stent distal FFR`, () => {
      const { r, rRef } = si(c)
      expect(solveFFR(r, c.ds, rRef).distal).toBeCloseTo(f.pre, 3)
    })
    it(`case ${f.id}: post-stent distal FFR with the same microvascular resistance`, () => {
      const { r, rRef } = si(c)
      const pre = solveFFR(r, c.ds, rRef)
      expect(pre.rMicro / f.rMicro).toBeCloseTo(1, 3)
      const rs = stentedRadius(c.s0, c.ds, r, [f.stent])
      expect(solveFFR(rs, c.ds, rRef, undefined, pre.rMicro).distal).toBeCloseTo(f.post, 3)
    })
  }
})

describe('planner', () => {
  it('fixes a focal lesion with a single stent (case 12)', () => {
    const c = data.cases.find(x => x.id === '12')!
    const p = plan(c, 0.85)
    expect(p).not.toBeNull()
    expect(p!.stents).toHaveLength(1)
    expect(p!.ffr).toBeGreaterThanOrEqual(0.85)
  })
  it('every returned plan really reaches its target', () => {
    for (const c of data.cases) {
      const p = plan(c, 0.8)
      if (p) expect(p.ffr).toBeGreaterThanOrEqual(0.8)
    }
  }, 60000)
})
