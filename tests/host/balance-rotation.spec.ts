import { describe, expect, it, vi } from 'vitest'
import { GoAccountManager } from '../../src/host/accounts/sessions.ts'
import { accountGateway, GoAccountHealth } from '../../src/host/accounts/health.ts'
import { PlainConfig } from '../../src/host/config.ts'
import { quotaReading, type QuotaReading } from '../../src/shared/quota-plan.ts'
import type { GoUsage } from '../../src/shared/usage.ts'

const HOUR = 60 * 60_000
const DAY = 24 * HOUR

const config = PlainConfig({
  baseURL: 'https://gateway.example/v1',
  apiKeyEnv: 'ACCOUNT_A',
  balanceAccounts: true,
  accounts: [
    { id: 'a', name: 'A', apiKeyEnv: 'ACCOUNT_A' },
    { id: 'b', name: 'B', apiKeyEnv: 'ACCOUNT_B' },
  ],
})

function usageOf(percent: number, resetsInMs: number, at: number): GoUsage {
  const window = { status: 'ok' as const, percent, resetsAt: new Date(at + resetsInMs).toISOString() }
  const far = { status: 'ok' as const, percent: 0, resetsAt: new Date(at + 365 * DAY).toISOString() }
  return { rolling: window, weekly: far, monthly: far }
}

describe('balanced new-conversation rotation', () => {
  it('binds a new conversation to the account with the highest quota burn rate', () => {
    const now = Date.now()
    // A has more allowance left but 10h to spend it; B must burn 0.5/h to
    // refill in 1h, faster than A's 0.2/10h, so B starts the conversation.
    const readings = new Map<string, QuotaReading>([
      ['ACCOUNT_A', quotaReading(usageOf(80, 10 * HOUR, now), now)],
      ['ACCOUNT_B', quotaReading(usageOf(50, 1 * HOUR, now), now)],
    ])
    const refresh = vi.fn()
    const manager = new GoAccountManager(() => config, { warn: () => {} }, new GoAccountHealth(), undefined, undefined, {
      quota: () => readings,
      refresh,
    })
    expect(manager.bindPoolSession('new-conversation').ref).toBe('ACCOUNT_B')
    expect(refresh).toHaveBeenCalled()
  })

  it('does not prefer a cooled account even when its reading burns faster', () => {
    const now = Date.now()
    const readings = new Map<string, QuotaReading>([
      ['ACCOUNT_A', quotaReading(usageOf(80, 10 * HOUR, now), now)],
      ['ACCOUNT_B', quotaReading(usageOf(50, 1 * HOUR, now), now)],
    ])
    const health = new GoAccountHealth()
    health.remember('ACCOUNT_B', health.version('ACCOUNT_B'), accountGateway(config), 60_000, 'rate-limit')
    const manager = new GoAccountManager(() => config, { warn: () => {} }, health, undefined, undefined, {
      quota: () => readings,
    })
    expect(manager.bindPoolSession('cooled-conversation').ref).toBe('ACCOUNT_A')
  })

  it('clears a manual pick cooldown without invalidating the credential version', () => {
    const health = new GoAccountHealth()
    const gateway = accountGateway(config)
    const version = health.version('ACCOUNT_A')
    health.remember('ACCOUNT_A', version, gateway, 60_000, 'rate-limit')
    expect(health.poolCooldown('ACCOUNT_A', gateway, Date.now())).toMatchObject({ reason: 'rate-limit' })
    health.clearCooldown('ACCOUNT_A')
    expect(health.poolCooldown('ACCOUNT_A', gateway, Date.now())).toBeUndefined()
    expect(health.isCurrent('ACCOUNT_A', version)).toBe(true)
  })
})
