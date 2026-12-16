import { describe, expect, it } from 'vitest'
import { dice, drr, makeTree, mask, occlude, poseError, register, wrap, type Pose } from './registration'
import { rng } from './random'

const N = 64

function run(seed: number, withOcclusion: boolean) {
  const R = rng(seed * 7 + 1)
  const tree = makeTree(seed)
  const gt: Pose = [(R() - 0.5) * 60, (R() - 0.5) * 60, (R() - 0.5) * 60]
  const start = gt.map(v => v + (R() < 0.5 ? -1 : 1) * (6 + R() * 12)) as Pose
  let target = drr(tree, gt, N)
  if (withOcclusion) target = occlude(target, N, seed).img
  let last = start
  for (const s of register(tree, target, N, start)) last = s.pose
  const err = poseError(last, gt)
  return { err: (err[0] + err[1] + err[2]) / 3, dice: dice(mask(drr(tree, gt, N)), mask(drr(tree, last, N))) }
}

describe('2D/3D registration demo', () => {
  it('wraps angles like the periodic loss', () => {
    expect(wrap(179 - -179)).toBe(-2)
    expect(Math.abs(wrap(-358))).toBe(2)
  })

  it('occludes about a quarter of the vessel', () => {
    const img = drr(makeTree(3), [10, -20, 5], N)
    const before = mask(img).reduce((a, b) => a + b, 0)
    const { removed } = occlude(img, N, 3)
    const gone = removed.reduce((a, b) => a + b, 0)
    expect(gone / before).toBeGreaterThan(0.15)
    expect(gone / before).toBeLessThan(0.6)
  })

  it('recovers the pose on most cases, also with an occlusion', () => {
    const plain = Array.from({ length: 12 }, (_, i) => run(i + 1, false))
    const occl = Array.from({ length: 12 }, (_, i) => run(i + 1, true))
    const ok = (r: { err: number }[]) => r.filter(x => x.err < 2).length / r.length
    expect(ok(plain)).toBeGreaterThanOrEqual(0.75)
    expect(ok(occl)).toBeGreaterThanOrEqual(0.6)
    const meanDice = occl.reduce((a, b) => a + b.dice, 0) / occl.length
    expect(meanDice).toBeGreaterThan(0.6)
  })
})
