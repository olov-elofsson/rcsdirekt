import { describe, expect, test } from 'bun:test'

import { plan } from '../cms/src/lib/customers'

const now = new Date('2026-12-16T12:00:00Z')
const day = (d: string) => `${d}T09:00:00Z`

describe('plan', () => {
  test('a new customer without campaigns needs planning', () => {
    expect(plan({ status: 'onboarding', rhythm: 'month' }, [], now).needsPlanning).toBe(true)
  })
  test('an upcoming campaign means nothing to plan', () => {
    const p = plan({ status: 'active', rhythm: 'week' }, [{ sendAt: day('2026-12-20'), status: 'draft' }], now)
    expect(p.needsPlanning).toBe(false)
    expect(p.next?.toISOString()).toBe(day('2026-12-20').replace('Z', '.000Z'))
  })
  test('monthly customer is due within two weeks', () => {
    const p = plan({ status: 'active', rhythm: 'month' }, [{ sendAt: day('2026-11-20'), status: 'sent' }], now)
    expect(p.needsPlanning).toBe(true)
    expect(p.reason).toContain('varje månad')
  })
  test('quarterly customer recently sent is fine', () => {
    expect(plan({ status: 'active', rhythm: 'quarter' }, [{ sendAt: day('2026-12-01'), status: 'sent' }], now).needsPlanning).toBe(false)
  })
  test('cancelled campaigns and paused customers are ignored', () => {
    expect(plan({ status: 'active', rhythm: 'week' }, [{ sendAt: day('2026-12-20'), status: 'cancelled' }], now).needsPlanning).toBe(true)
    expect(plan({ status: 'paused', rhythm: 'week' }, [], now).needsPlanning).toBe(false)
  })
  test('ad hoc customer that has sent needs nothing', () => {
    expect(plan({ status: 'active', rhythm: 'adhoc' }, [{ sendAt: day('2026-10-01'), status: 'sent' }], now).needsPlanning).toBe(false)
  })
})
