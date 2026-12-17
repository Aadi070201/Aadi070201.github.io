import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { available, botAction, finished, newTendencies, payoff, type Action } from './kuhn'
import { predict, type Mushroom, type MushroomModel } from './mushroom'
import fixture from './__fixtures__/mushroom.json'

describe('Kuhn poker', () => {
  it('pays the right amounts', () => {
    expect(payoff(['CHECK', 'CHECK'], 'K', 'J')).toBe(1)
    expect(payoff(['BET', 'CALL'], 'J', 'Q')).toBe(-2)
    expect(payoff(['BET', 'FOLD'], 'J', 'K')).toBe(1)
    expect(payoff(['CHECK', 'BET', 'FOLD'], 'K', 'J')).toBe(-1)
    expect(payoff(['CHECK', 'BET', 'CALL'], 'K', 'Q')).toBe(2)
  })

  it('knows when a hand is over and what is legal', () => {
    const open: Action[][] = [[], ['CHECK'], ['BET'], ['CHECK', 'BET']]
    for (const h of open) expect(finished(h)).toBe(false)
    expect(available(['CHECK', 'BET'])).toEqual(['CALL', 'FOLD'])
    expect(available(['CHECK'])).toEqual(['CHECK', 'BET'])
  })

  it('plays like agent.py', () => {
    const o = newTendencies()
    expect(botAction('K', ['CHECK', 'BET'], [], o).action).toBe('BET')
    expect(botAction('K', ['CALL', 'FOLD'], ['BET'], o).action).toBe('CALL')
    expect(botAction('J', ['CALL', 'FOLD'], ['BET'], o).action).toBe('FOLD')
    expect(botAction('J', ['CHECK', 'BET'], [], o).action).toBe('CHECK')
    expect(botAction('Q', ['CHECK', 'BET'], [], o).action).toBe('BET')
    const q = botAction('Q', ['CALL', 'FOLD'], ['BET'], o, () => 0.9).action
    expect(['CALL', 'FOLD']).toContain(q)
  })
})

describe('Mushroom model', () => {
  const m = JSON.parse(readFileSync('public/mushroom/model.json', 'utf8')) as MushroomModel

  it('gives the same probabilities as scikit-learn', () => {
    for (const f of fixture as { x: Mushroom; p: number }[]) expect(predict(m, f.x).p).toBeCloseTo(f.p, 4)
  })

  it('has 15 trees and the notebook accuracy', () => {
    expect(m.trees).toHaveLength(15)
    expect(m.test.accuracy).toBeCloseTo(0.9709, 3)
  })
})
