/**
 * Kuhn poker (3 cards: J < Q < K) and the PokerBot strategy from the pokerbot project (agent.py),
 * ported to TypeScript. Each player antes 1 chip and may bet 1 more.
 */
export type Card = 'J' | 'Q' | 'K' | 'A'
export type Action = 'CHECK' | 'BET' | 'CALL' | 'FOLD'
export const RANK: Record<Card, number> = { J: 0, Q: 1, K: 2, A: 3 }

export function available(history: Action[]): Action[] {
  const facing = history.length > 0 && history[history.length - 1] === 'BET'
  return facing ? ['CALL', 'FOLD'] : ['CHECK', 'BET']
}

/** Is the hand over after this history? */
export function finished(h: Action[]): boolean {
  const s = h.join(' ')
  return s === 'CHECK CHECK' || s.endsWith('CALL') || s.endsWith('FOLD')
}

/**
 * Chips won by the first player to act (negative = lost). Showdown pays 1 (no bet) or 2 (bet and call);
 * a fold loses the ante.
 */
export function payoff(h: Action[], first: Card, second: Card): number {
  const last = h[h.length - 1]
  if (last === 'FOLD') return h.length % 2 === 0 ? 1 : -1 // even length: the second player folded
  const stake = h.includes('BET') ? 2 : 1
  return RANK[first] > RANK[second] ? stake : -stake
}

export type Tendencies = { bet: number; check: number; fold: number; call: number; total: number }
export const newTendencies = (): Tendencies => ({ bet: 0, check: 0, fold: 0, call: 0, total: 0 })

/** The PokerAgent from agent.py: 3-card strategy, opponent tracking and fallback, as in the original. */
export function botAction(card: Card | null, avail: Action[], history: Action[], opp: Tendencies, rand: () => number = Math.random): { action: Action; why: string } {
  const c = card ?? '?'
  const tight = history.length > 0 && opp.total > 0 && opp.fold / opp.total > 0.6
  const aggressive = history.length > 0 && opp.total > 0 && opp.bet / opp.total > 0.5
  let want: string
  let why: string
  if (c === 'J') {
    if (avail.includes('FOLD')) {
      if (tight && rand() < 0.2) { want = 'BET'; why = 'J facing a bet, opponent looks tight, tries a 20% bluff' }
      else { want = 'FOLD'; why = 'J facing a bet, folds' }
    } else { want = 'CHECK'; why = 'J with nothing to call, checks' }
  } else if (c === 'Q') {
    if (avail.includes('BET')) {
      if (aggressive) { want = 'CHECK'; why = 'Q, opponent looks aggressive, checks' }
      else { want = 'BET'; why = 'Q, bets for value' }
    } else { want = 'CHECK'; why = 'Q facing a bet' }
  } else if (c === 'K') {
    want = avail.includes('BET') ? 'BET' : 'CHECK'; why = 'K, the best card'
  } else {
    want = avail[Math.floor(rand() * avail.length)]; why = 'card not recognised, random move'
  }
  if (!avail.includes(want as Action)) {
    // _fallback_action from agent.py
    if (c === 'A' || c === 'K') { want = avail.includes('CALL') ? 'CALL' : 'CHECK'; why += ', so it calls' }
    else if (c === 'J') { want = avail.includes('FOLD') ? 'FOLD' : 'CHECK'; why += ', so it folds' }
    else { want = avail[Math.floor(rand() * avail.length)]; why += ', no rule for this, so it picks at random' }
  }
  return { action: want as Action, why }
}

/** on_round_end in agent.py: count the opponent's last move of the round. */
export function track(opp: Tendencies, theirMoves: Action[]): Tendencies {
  const last = theirMoves[theirMoves.length - 1]
  if (!last) return opp
  const key = last.toLowerCase() as keyof Tendencies
  return { ...opp, [key]: opp[key] + 1, total: opp.total + 1 }
}
