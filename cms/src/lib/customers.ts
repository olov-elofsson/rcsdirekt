import type { Payload, PayloadRequest } from 'payload'

// Which customers need a campaign planned (Kundöversikt). Pure, so tests/customers.test.ts can check it.

export const RHYTHMS = [
  { label: 'Varje vecka', value: 'week', days: 7 },
  { label: 'Varannan vecka', value: 'twoWeeks', days: 14 },
  { label: 'Varje månad', value: 'month', days: 30 },
  { label: 'Varje kvartal', value: 'quarter', days: 91 },
  { label: 'Vid behov', value: 'adhoc', days: 0 },
] as const

/** A customer shows up under "Behöver planeras" this many days before the next send is due. */
export const PLAN_AHEAD_DAYS = 14
/** A campaign this close that is not yet approved shows up under "Inte godkända än". */
export const APPROVE_AHEAD_DAYS = 7

const DAY = 86_400_000

export type PlanCustomer = { status?: string | null; rhythm?: string | null }
export type PlanCampaign = { sendAt?: string | null; status?: string | null }
export type Plan = { last?: Date; next?: Date; due?: Date; needsPlanning: boolean; reason?: string }

const short = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' })

export function plan(customer: PlanCustomer, campaigns: PlanCampaign[], now: Date): Plan {
  const live = campaigns.filter((c) => c.status !== 'cancelled')
  const dated = live.filter((c) => c.sendAt).map((c) => ({ at: new Date(c.sendAt!), status: c.status }))
  const past = dated.filter((c) => c.at <= now || c.status === 'sent').map((c) => c.at)
  const future = dated.filter((c) => c.at > now && c.status !== 'sent').map((c) => c.at)
  const last = past.length ? new Date(Math.max(...past.map(Number))) : undefined
  const next = future.length ? new Date(Math.min(...future.map(Number))) : undefined
  const undated = live.some((c) => !c.sendAt && c.status !== 'sent')

  if (customer.status !== 'active' && customer.status !== 'onboarding') return { last, next, needsPlanning: false }
  if (next) return { last, next, needsPlanning: false }

  const days = RHYTHMS.find((r) => r.value === customer.rhythm)?.days ?? 0
  const idea = undated ? ' Det finns en idé utan datum.' : ''
  if (!last) {
    // A new customer always needs a first send; one sending "vid behov" only when they have none yet.
    return { needsPlanning: true, due: now, reason: `Inget utskick planerat än.${idea}` }
  }
  if (!days) return { last, needsPlanning: false }
  const due = new Date(last.getTime() + days * DAY)
  if (due.getTime() - now.getTime() > PLAN_AHEAD_DAYS * DAY) return { last, due, needsPlanning: false }
  const rhythm = RHYTHMS.find((r) => r.value === customer.rhythm)!.label.toLowerCase()
  const when = due <= now ? `skulle ha gått ${short.format(due)}` : `bör gå runt ${short.format(due)}`
  return { last, due, needsPlanning: true, reason: `Skickar ${rhythm}. Nästa ${when}.${idea}` }
}

export type OverviewCustomer = {
  id: number
  name: string
  status?: string | null
  sender?: string | null
  rhythm?: string | null
  owner?: { name?: string | null; email?: string } | number | null
}
export type OverviewCampaign = {
  id: number
  name: string
  sendAt?: string | null
  status?: string | null
  messageType?: string | null
  customer?: number | { id: number } | null
}

/** Every customer with its plan, and every campaign not cancelled, for Kundöversikt and the dashboard. */
export async function loadOverview(payload: Payload, req?: PayloadRequest, now = new Date()) {
  // shortcut: loads all customers and campaigns at once; page through them past a few thousand.
  const [customers, campaigns] = await Promise.all([
    payload.find({ collection: 'kunder', limit: 1000, depth: 1, joins: false, sort: 'name', populate: { users: { name: true, email: true } }, req }),
    payload.find({ collection: 'kampanjer', where: { status: { not_equals: 'cancelled' } }, limit: 5000, depth: 0, sort: 'sendAt', req }),
  ])
  const all = campaigns.docs as unknown as OverviewCampaign[]
  const customerId = (c: OverviewCampaign) => (typeof c.customer === 'object' ? c.customer?.id : c.customer)
  const rows = (customers.docs as unknown as OverviewCustomer[]).map((customer) => ({
    customer,
    plan: plan(customer, all.filter((c) => customerId(c) === customer.id), now),
  }))
  return { rows, campaigns: all, customerId }
}
