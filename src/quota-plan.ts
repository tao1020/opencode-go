/**
 * Quota-aware rotation: spend every allowance at the pace its own refill
 * deadline demands, so no window is wasted and none runs dry early.
 */
import { type GoUsage } from './contracts.ts'

/** A reading older than this is not trusted for routing. */
export const QUOTA_FRESH_MS = 15 * 60_000
/** Refresh a reading at most this often; routing never waits for a refresh. */
export const QUOTA_REFRESH_MS = 5 * 60_000
/** An account whose tightest window is this empty is held back. */
export const QUOTA_LOW = 0.05
/** Override the rotation only when the better account burns this much faster. */
export const QUOTA_RATE_MARGIN = 1.15

/** One metered window of an official usage response. */
export interface QuotaWindowReading {
  /** Spendable share of this window, `0..1`. */
  remaining: number
  /** When this window refills, in epoch milliseconds. */
  resetsAt: number
}

export interface QuotaReading {
  /** Windows that had not refilled when this reading was taken, soonest refill first. */
  windows: readonly QuotaWindowReading[]
  /** When this reading was taken, in epoch milliseconds. */
  at: number
}

/** Reduce an official usage response to the windows routing compares. */
export function quotaReading(usage: GoUsage, at: number): QuotaReading {
  const windows: QuotaWindowReading[] = []
  for (const window of [usage.rolling, usage.weekly, usage.monthly]) {
    const resetsAt = Date.parse(window.resetsAt)
    // A window that already refilled carries a stale percentage; the next
    // reading reports the fresh allowance.
    if (!Number.isFinite(resetsAt) || resetsAt <= at) continue
    const spent = window.status === 'rate-limited' || window.percent >= 100
    const remaining = spent ? 0 : Math.max(0, 100 - window.percent) / 100
    windows.push({ remaining, resetsAt })
  }
  windows.sort((left, right) => left.resetsAt - right.resetsAt)
  return { windows, at }
}

/**
 * Share of one allowance that must be spent per millisecond to empty a window
 * exactly at its refill; the tightest window wins. Spending the account with
 * the highest rate first drains every allowance in time for its own deadline.
 */
export function quotaBurnRate(reading: QuotaReading, nowMs: number): number {
  let rate = 0
  for (const window of reading.windows) {
    const left = window.resetsAt - nowMs
    if (left > 0) rate = Math.max(rate, window.remaining / left)
  }
  return rate
}

/**
 * Order the accounts a new conversation may start on: highest burn rate first,
 * so the allowance that must be spent fastest to refill on time goes first and
 * the rest are left for later. An account below `QUOTA_LOW` in any window
 * sinks to the end.
 *
 * The rotation order only changes when the leading account burns at least
 * `QUOTA_RATE_MARGIN` faster than the account the rotation picked, so near-equal
 * accounts keep alternating and a conversation does not jump for noise. Fewer
 * than two fresh readings for the whole set keeps the rotation untouched.
 */
export function planAccountOrder(input: {
  refs: readonly string[]
  quota: ReadonlyMap<string, QuotaReading>
  nowMs?: number
}): string[] {
  const { refs, quota, nowMs = Date.now() } = input
  const order = [...refs]
  if (order.length < 2) return order
  const fresh = (ref: string): QuotaReading | undefined => {
    const reading = quota.get(ref)
    return reading !== undefined && nowMs - reading.at <= QUOTA_FRESH_MS ? reading : undefined
  }
  // Partial data would silently favor the accounts that answered: rank only
  // when every account has a recent reading.
  const readings = order.map(ref => fresh(ref))
  if (readings.some(reading => reading === undefined)) return order
  // A window that refilled between the reading and this request no longer
  // constrains the account; the next reading reports the fresh allowance.
  const live = (reading: QuotaReading): readonly QuotaWindowReading[] =>
    reading.windows.filter(window => window.resetsAt > nowMs)
  const lowest = (reading: QuotaReading): number => {
    const windows = live(reading)
    return windows.length === 0 ? 1 : Math.min(...windows.map(window => window.remaining))
  }
  const low = (reading: QuotaReading): boolean => lowest(reading) < QUOTA_LOW
  const rate = (reading: QuotaReading): number => quotaBurnRate({ ...reading, windows: live(reading) }, nowMs)
  const ranked = order
    .filter((_, index) => !low(readings[index]!))
    .sort((left, right) => {
      const a = rate(fresh(left)!)
      const b = rate(fresh(right)!)
      if (a !== b) return b - a
      return order.indexOf(left) - order.indexOf(right)
    })
  if (ranked.length === 0) return order
  const best = ranked[0]!
  if (best === order[0]) return order
  const pick = fresh(order[0]!)!
  // Keep the rotation's pick unless the leading account must spend clearly
  // faster to empty its own window on time.
  if (!low(pick) && rate(fresh(best)!) < rate(pick) * QUOTA_RATE_MARGIN) return order
  for (const ref of order) if (!ranked.includes(ref)) ranked.push(ref)
  return ranked
}

/** Latest official reading per account, fed by every usage fetch the Host makes. */
export class QuotaLedger {
  private readonly readings = new Map<string, QuotaReading>()
  private readonly attempts = new Map<string, number>()

  constructor(private readonly read: (ref: string) => Promise<GoUsage>, private readonly now: () => number = Date.now) {}

  record(ref: string, usage: GoUsage): void {
    this.readings.set(ref, quotaReading(usage, this.now()))
  }

  snapshot(): ReadonlyMap<string, QuotaReading> { return this.readings }

  /** Refresh stale readings in the background; a failing account retries after the interval. */
  refresh(refs: readonly string[]): void {
    const now = this.now()
    for (const ref of refs) {
      const reading = this.readings.get(ref)
      if (reading !== undefined && now - reading.at < QUOTA_REFRESH_MS) continue
      const attempt = this.attempts.get(ref)
      if (attempt !== undefined && now - attempt < QUOTA_REFRESH_MS) continue
      this.attempts.set(ref, now)
      void this.read(ref).then(usage => this.record(ref, usage), () => { /* the next request tries again */ })
    }
  }
}
