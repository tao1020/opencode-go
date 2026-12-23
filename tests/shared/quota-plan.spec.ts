import { describe, expect, it, vi } from 'vitest'
import {
  QUOTA_FRESH_MS,
  QUOTA_REFRESH_MS,
  QuotaLedger,
  planAccountOrder,
  quotaBurnRate,
  quotaReading,
  type QuotaReading,
} from '../../src/shared/quota-plan.ts'
import type { GoUsage } from '../../src/shared/contracts.ts'

const NOW = Date.parse('2026-11-26T12:00:00.000Z')
const DAY = 24 * 60 * 60_000

const windowOf = (percent: number, resetsInMs: number, now = NOW) => ({ status: 'ok' as const, percent,
  resetsAt: new Date(now + resetsInMs).toISOString() })

/** Windows far from their refill contribute almost nothing; the month drives these tests. */
const usageOf = (monthlyPercent: number, resetsInMs: number, now = NOW): GoUsage => ({
  rolling: windowOf(0, 365 * DAY, now),
  weekly: windowOf(0, 365 * DAY, now),
  monthly: windowOf(monthlyPercent, resetsInMs, now),
})

const readingOf = (monthlyPercent: number, resetsInMs: number, at = NOW): QuotaReading =>
  quotaReading(usageOf(monthlyPercent, resetsInMs, at), at)

describe('quota reading', () => {
  it('keeps every window with its remaining share and refill time', () => {
    const reading = readingOf(80, 10 * DAY)
    expect(reading.at).toBe(NOW)
    expect(reading.windows).toHaveLength(3)
    expect(reading.windows[0]).toEqual({ remaining: 0.2, resetsAt: NOW + 10 * DAY })
  })

  it('treats a rate-limited or fully spent month as empty', () => {
    const limited: GoUsage = { ...usageOf(10, 10 * DAY), monthly: { status: 'rate-limited', percent: 10,
      resetsAt: new Date(NOW + DAY).toISOString() } }
    expect(quotaReading(limited, NOW).windows[0]?.remaining).toBe(0)
    expect(readingOf(100, DAY).windows[0]?.remaining).toBe(0)
  })

  it('drops a window that already refilled instead of trusting its stale percentage', () => {
    const usage: GoUsage = { ...usageOf(80, 10 * DAY), rolling: windowOf(99, -60_000) }
    expect(quotaReading(usage, NOW).windows).toHaveLength(2)
  })

  it('reports the fastest burn any window demands', () => {
    // The month needs 20% over 20 days; the rolling window needs 100% over 5 hours.
    const usage: GoUsage = { ...usageOf(80, 20 * DAY), rolling: windowOf(0, 5 * 60 * 60_000) }
    expect(quotaBurnRate(quotaReading(usage, NOW), NOW)).toBeCloseTo(1 / (5 * 60 * 60_000))
  })
})

describe('quota-aware rotation', () => {
  const plan = (refs: string[], quota: Map<string, QuotaReading>) => planAccountOrder({ refs, quota, nowMs: NOW })

  it('keeps the rotation while an account has no reading', () => {
    expect(plan(['A', 'B'], new Map([['A', readingOf(20, 20 * DAY)]]))).toEqual(['A', 'B'])
  })

  it('keeps the rotation when readings are stale', () => {
    const stale = new Map<string, QuotaReading>([
      ['A', readingOf(20, 20 * DAY, NOW - QUOTA_FRESH_MS - 1)],
      ['B', readingOf(60, 20 * DAY, NOW - QUOTA_FRESH_MS - 1)],
    ])
    expect(plan(['A', 'B'], stale)).toEqual(['A', 'B'])
  })

  it('starts on the account whose allowance must be spent fastest', () => {
    const quota = new Map<string, QuotaReading>([['A', readingOf(80, 20 * DAY)], ['B', readingOf(40, 20 * DAY)]])
    expect(plan(['A', 'B'], quota)).toEqual(['B', 'A'])
  })

  it('leaves nearly equal accounts to the rotation', () => {
    // B burns 0.6/20d against A's 0.55/20d — a 9% lead, below the margin.
    const quota = new Map<string, QuotaReading>([['A', readingOf(40, 20 * DAY)], ['B', readingOf(45, 20 * DAY)]])
    expect(plan(['A', 'B'], quota)).toEqual(['A', 'B'])
  })

  it('spends allowance that refills soon before allowance that lasts', () => {
    // A holds 80% with two days left; B holds 40% spread over 25 days.
    const quota = new Map<string, QuotaReading>([['A', readingOf(20, 2 * DAY)], ['B', readingOf(60, 25 * DAY)]])
    expect(plan(['B', 'A'], quota)).toEqual(['A', 'B'])
  })

  it('spreads the load across windows instead of draining one account', () => {
    // A's week refills in two days with all of it left; B's week has ten days.
    const a = { ...usageOf(50, 20 * DAY), weekly: windowOf(0, 2 * DAY) }
    const b = { ...usageOf(50, 20 * DAY), weekly: windowOf(0, 10 * DAY) }
    const quota = new Map<string, QuotaReading>([['A', quotaReading(a, NOW)], ['B', quotaReading(b, NOW)]])
    expect(plan(['B', 'A'], quota)).toEqual(['A', 'B'])
  })

  it('holds back an account that is nearly empty', () => {
    const quota = new Map<string, QuotaReading>([['A', readingOf(98, 20 * DAY)], ['B', readingOf(99, 20 * DAY)],
      ['C', readingOf(50, 20 * DAY)]])
    expect(plan(['A', 'B', 'C'], quota)).toEqual(['C', 'A', 'B'])
  })

  it('keeps the rotation when every account is nearly empty', () => {
    const quota = new Map<string, QuotaReading>([['A', readingOf(99, 20 * DAY)], ['B', readingOf(98, 20 * DAY)]])
    expect(plan(['A', 'B'], quota)).toEqual(['A', 'B'])
  })

  it('keeps the rotation when it already starts on the fastest account', () => {
    const quota = new Map<string, QuotaReading>([['A', readingOf(20, 20 * DAY)], ['B', readingOf(90, 20 * DAY)]])
    expect(plan(['A', 'B'], quota)).toEqual(['A', 'B'])
  })

  it('does nothing for a single account', () => {
    expect(plan(['A'], new Map([['A', readingOf(20, 20 * DAY)]]))).toEqual(['A'])
  })
})

describe('quota ledger', () => {
  const settle = async (): Promise<void> => { await new Promise(resolve => setImmediate(resolve)) }

  it('records readings and refreshes stale accounts in the background', async () => {
    let now = NOW
    const read = vi.fn(async (ref: string) => usageOf(ref === 'A' ? 20 : 60, 20 * DAY, now))
    const ledger = new QuotaLedger(read, () => now)
    ledger.record('A', usageOf(80, 20 * DAY, now))
    expect(ledger.snapshot().get('A')?.windows[0]?.remaining).toBeCloseTo(0.2)
    ledger.refresh(['A', 'B'])
    // A is fresh, so only B is fetched; routing never waits for the result.
    expect(read).toHaveBeenCalledTimes(1)
    expect(read).toHaveBeenCalledWith('B')
    await settle()
    expect(ledger.snapshot().get('B')?.windows[0]?.remaining).toBeCloseTo(0.4)
    now += QUOTA_REFRESH_MS
    ledger.refresh(['A', 'B'])
    // Both readings aged past the refresh interval, so both are read again.
    expect(read).toHaveBeenCalledTimes(3)
    expect(read).toHaveBeenLastCalledWith('B')
    await settle()
  })

  it('retries a failed read only after the refresh interval', async () => {
    let now = NOW
    const read = vi.fn(async () => { throw new Error('offline') })
    const ledger = new QuotaLedger(read, () => now)
    ledger.refresh(['A'])
    await settle()
    ledger.refresh(['A'])
    expect(read).toHaveBeenCalledTimes(1)
    now += QUOTA_REFRESH_MS
    ledger.refresh(['A'])
    expect(read).toHaveBeenCalledTimes(2)
    await settle()
    expect(ledger.snapshot().size).toBe(0)
  })
})
