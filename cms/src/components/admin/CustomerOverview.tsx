import type { AdminViewServerProps } from 'payload'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'

import { time } from '../../lib/calendar'
import { APPROVE_AHEAD_DAYS, loadOverview, RHYTHMS, type OverviewCustomer } from '../../lib/customers'

// Kundöversikt: who needs a campaign planned, what is close but not approved, what is coming and
// every customer on one page. The rules for "needs planning" are in lib/customers.ts.

const UPCOMING_DAYS = 30
const DAY = 86_400_000
const dateFormat = new Intl.DateTimeFormat('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Stockholm' })
const shortDate = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', timeZone: 'Europe/Stockholm' })

const LABELS: Record<string, Record<string, string>> = {
  status: { onboarding: 'Startar', active: 'Aktiv', paused: 'Pausad', ended: 'Avslutad', idea: 'Idé', draft: 'Utkast', review: 'Hos kunden', approved: 'Godkänd', sent: 'Skickad' },
  sender: { none: 'Ej påbörjad', submitted: 'Inskickad', approved: 'Godkänd' },
  messageType: { basic: 'Basic', single: 'Single', conversation: 'Conversation' },
}

function Chip({ field, value }: { field: string; value?: string | null }) {
  if (!value) return <span className="rd-overview__muted">–</span>
  return <span className={`rd-chip rd-chip--${field}-${value}`}>{LABELS[field]?.[value] ?? value}</span>
}

const ownerName = (owner: OverviewCustomer['owner']) => (typeof owner === 'object' && owner ? owner.name || owner.email : undefined)
const day = (value?: Date | string | null) => (value ? shortDate.format(new Date(value)) : '–')

export async function CustomerOverview({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, locale, visibleEntities } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=/admin/kundoversikt')

  const now = new Date()
  const { rows, campaigns, customerId } = await loadOverview(req.payload, req, now)
  const names = new Map(rows.map((row) => [row.customer.id, row.customer.name]))
  const toPlan = rows.filter((row) => row.plan.needsPlanning).sort((a, b) => Number(a.plan.due ?? 0) - Number(b.plan.due ?? 0))
  const soon = (c: (typeof campaigns)[number], days: number) =>
    c.sendAt && c.status !== 'sent' && new Date(c.sendAt) > now && new Date(c.sendAt).getTime() - now.getTime() <= days * DAY
  const notApproved = campaigns.filter((c) => soon(c, APPROVE_AHEAD_DAYS) && c.status !== 'approved')
  const upcoming = campaigns.filter((c) => soon(c, UPCOMING_DAYS))
  const active = rows.filter((row) => row.customer.status === 'active' || row.customer.status === 'onboarding')
  const others = rows.filter((row) => !active.includes(row))

  const campaignRow = (c: (typeof campaigns)[number]) => (
    <tr key={c.id}>
      <td className="rd-overview__when">{dateFormat.format(new Date(c.sendAt!))} {time(new Date(c.sendAt!))}</td>
      <td><a href={`/admin/collections/kampanjer/${c.id}`}>{c.name}</a></td>
      <td>{names.get(customerId(c)!) ?? '–'}</td>
      <td><Chip field="messageType" value={c.messageType} /></td>
      <td><Chip field="status" value={c.status} /></td>
    </tr>
  )
  const campaignHead = (
    <thead>
      <tr><th>Skickas</th><th>Kampanj</th><th>Kund</th><th>Typ</th><th>Status</th></tr>
    </thead>
  )
  const customerTable = (list: typeof rows) => (
    <div className="rd-overview__table">
      <table>
        <thead>
          <tr><th>Kund</th><th>Status</th><th>Avsändare</th><th>Skickar</th><th>Senaste</th><th>Nästa</th><th>Ansvarig</th></tr>
        </thead>
        <tbody>
          {list.map(({ customer, plan }) => (
            <tr key={customer.id}>
              <td><a href={`/admin/collections/kunder/${customer.id}`}>{customer.name}</a></td>
              <td><Chip field="status" value={customer.status} /></td>
              <td><Chip field="sender" value={customer.sender} /></td>
              <td>{RHYTHMS.find((r) => r.value === customer.rhythm)?.label ?? '–'}</td>
              <td>{day(plan.last)}</td>
              <td className={plan.needsPlanning ? 'rd-overview__late' : undefined}>{plan.next ? day(plan.next) : plan.needsPlanning ? 'Planera' : '–'}</td>
              <td>{ownerName(customer.owner) ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <div className="rd-overview">
        <header className="rd-overview__head">
          <h1 className="rd-overview__title">Kundöversikt</h1>
          <nav className="rd-overview__actions">
            <a className="btn btn--style-secondary btn--size-small" href="/admin/collections/kunder/create">Ny kund</a>
            <a className="btn btn--style-primary btn--size-small" href="/admin/collections/kampanjer/create">Ny kampanj</a>
          </nav>
        </header>

        <section className="rd-overview__section">
          <h2>Behöver planeras <span className="rd-overview__count">{toPlan.length}</span></h2>
          {toPlan.length ? (
            <ul className="rd-overview__cards">
              {toPlan.map(({ customer, plan }) => (
                <li key={customer.id}>
                  <a className="rd-overview__card" href={`/admin/collections/kunder/${customer.id}`}>
                    <strong>{customer.name}</strong>
                    <span>{plan.reason}</span>
                    <span className="rd-overview__muted">{ownerName(customer.owner) ? `Ansvarig: ${ownerName(customer.owner)}` : 'Ingen ansvarig'}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rd-overview__empty">Alla aktiva kunder har en kampanj på väg.</p>
          )}
        </section>

        {notApproved.length ? (
          <section className="rd-overview__section">
            <h2>Inte godkända än <span className="rd-overview__count">{notApproved.length}</span></h2>
            <p className="rd-overview__hint">Skickas inom {APPROVE_AHEAD_DAYS} dagar men är inte godkända av kunden.</p>
            <div className="rd-overview__table"><table>{campaignHead}<tbody>{notApproved.map(campaignRow)}</tbody></table></div>
          </section>
        ) : null}

        <section className="rd-overview__section">
          <h2>Kommande {UPCOMING_DAYS} dagar <span className="rd-overview__count">{upcoming.length}</span></h2>
          {upcoming.length ? (
            <div className="rd-overview__table"><table>{campaignHead}<tbody>{upcoming.map(campaignRow)}</tbody></table></div>
          ) : (
            <p className="rd-overview__empty">Inga kampanjer de närmaste {UPCOMING_DAYS} dagarna. <a href="/admin/kampanjkalender">Kampanjkalendern</a></p>
          )}
        </section>

        <section className="rd-overview__section">
          <h2>Kunder <span className="rd-overview__count">{active.length}</span></h2>
          {active.length ? customerTable(active) : <p className="rd-overview__empty">Inga kunder än. En förfrågan som får status Kund läggs till här av sig själv.</p>}
          {others.length ? (
            <details className="rd-overview__others">
              <summary>Pausade och avslutade ({others.length})</summary>
              {customerTable(others)}
            </details>
          ) : null}
        </section>
      </div>
    </DefaultTemplate>
  )
}
