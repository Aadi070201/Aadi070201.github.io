// Alarm logic ported from github.com/Aadi070201/Drift-monitor (src/drift_monitor/alarms.py):
// one two-sided CUSUM on statistics standardised with the no-drift mean and std,
// thresholds calibrated so there is about one false alarm per 60 days.

export type Calibration = { mu: number; sigma: number; k: number; h: number }

export function cusumAlarms(stats: (number | null)[], cal: Calibration): number[] {
  let hi = 0, lo = 0
  const alarms: number[] = []
  stats.forEach((v, t) => {
    if (v === null || Number.isNaN(v)) return
    const z = (v - cal.mu) / cal.sigma
    hi = Math.max(0, hi + z - cal.k)
    lo = Math.max(0, lo - z - cal.k)
    if (hi > cal.h || lo > cal.h) { alarms.push(t); hi = lo = 0 }
  })
  return alarms
}

/** First alarm on or after onset, shifted by the label delay for label-based monitors. */
export function firstAlarm(stats: (number | null)[], cal: Calibration, onset: number, lag = 0): number | null {
  const post = cusumAlarms(stats, cal).map(a => a + lag).filter(a => a >= onset && a < stats.length)
  return post.length ? post[0] : null
}
