import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import fixtures from './__fixtures__/drift.json'
import { firstAlarm, type Calibration } from './drift'

// Real per-day statistics of the ResNet-18 runs, with first alarms computed by the Python code
type Runs = { meta: { onset: number; labelDelay: number; calibration: Record<string, Calibration> }; runs: Record<string, Record<string, (number | null)[]>> }
const data = JSON.parse(readFileSync(new URL('../../public/drift/drift_runs.json', import.meta.url), 'utf-8')) as Runs

describe('CUSUM port matches the Python alarms on real runs', () => {
  for (const f of fixtures as { key: string; first: Record<string, number | null> }[]) {
    it(f.key, () => {
      for (const m of Object.keys(f.first)) {
        const lag = m === 'auroc' ? data.meta.labelDelay : 0
        expect(firstAlarm(data.runs[f.key][m], data.meta.calibration[m], data.meta.onset, lag)).toBe(f.first[m])
      }
    })
  }
})
