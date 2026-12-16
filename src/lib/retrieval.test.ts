import { describe, expect, it } from 'vitest'
import kb from '../data/kb.json'
import { buildIndex, search, type Chunk } from './retrieval'

const index = buildIndex(kb as Chunk[])

describe('retrieval', () => {
  it('finds protein guidance for athletes', () => {
    const hits = search(index, 'how much protein do athletes need')
    expect(hits[0].text.toLowerCase()).toContain('protein')
  })
  it('returns nothing for an off-topic question', () => {
    expect(search(index, 'zzzz qqqq')).toHaveLength(0)
  })
})
