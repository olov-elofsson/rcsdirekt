import type { AdminViewServerProps } from 'payload'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'

import { DAYS, dayKey, monthOf, pad, shift, time, weeksOf } from '../../lib/calendar'

// Planned campaigns (Kampanjer) on a month calendar, Monday first, in Swedish time. ?manad=2026-12
// picks the month; the arrows step one month.
type Campaign = { id: number | string; name: string; customer?: { name?: string } | number | null; sendAt?: string; status?: string }

export async function CampaignCalendar({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, locale, visibleEntities } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=/admin/kampanjkalender')

  const shown = monthOf(searchParams?.manad)
  const weeks = weeksOf(shown.year, shown.month)
  // A day's margin either side, so campaigns late or early in Swedish time are not missed.
  const from = new Date(`${weeks[0][0]}T00:00:00Z`)
  from.setUTCDate(from.getUTCDate() - 1)
  const to = new Date(`${weeks.at(-1)!.at(-1)}T00:00:00Z`)
  to.setUTCDate(to.getUTCDate() + 2)

  const { docs } = await req.payload.find({
    collection: 'kampanjer',
    where: { sendAt: { greater_than_equal: from.toISOString(), less_than: to.toISOString() } },
    sort: 'sendAt',
    limit: 500,
    depth: 1,
    populate: { kunder: { name: true } },
    req,
  })
  const byDay = new Map<string, Campaign[]>()
  for (const doc of docs as Campaign[]) {
    if (!doc.sendAt) continue
    const key = dayKey(new Date(doc.sendAt))
    byDay.set(key, [...(byDay.get(key) ?? []), doc])
  }
  const today = dayKey(new Date())
  const title = new Intl.DateTimeFormat('sv-SE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(shown.year, shown.month - 1, 1)))
  const thisMonth = `${shown.year}-${pad(shown.month)}`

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
      <div className="rd-calendar">
        <header className="rd-calendar__head">
          <div>
            <h1 className="rd-calendar__title">Kampanjkalender</h1>
            <p className="rd-calendar__month">{title}</p>
          </div>
          <nav className="rd-calendar__nav" aria-label="Byt månad">
            <a className="rd-calendar__step" href={`/admin/kampanjkalender?manad=${shift(shown, -1)}`} aria-label="Föregående månad">‹</a>
            <a className="rd-calendar__today" href="/admin/kampanjkalender">I dag</a>
            <a className="rd-calendar__step" href={`/admin/kampanjkalender?manad=${shift(shown, 1)}`} aria-label="Nästa månad">›</a>
            <a className="btn btn--style-primary btn--size-small rd-calendar__new" href="/admin/collections/kampanjer/create">Ny kampanj</a>
          </nav>
        </header>
        <div className="rd-calendar__grid" role="grid" aria-label={`Kampanjer i ${title}`}>
          {DAYS.map((day) => (
            <div key={day} className="rd-calendar__weekday" role="columnheader">{day}</div>
          ))}
          {weeks.flat().map((day) => {
            const items = byDay.get(day) ?? []
            const outside = !day.startsWith(thisMonth)
            return (
              <div key={day} role="gridcell" className={`rd-calendar__day${outside ? ' is-outside' : ''}${day === today ? ' is-today' : ''}`}>
                <span className="rd-calendar__date">{Number(day.slice(8))}</span>
                {items.map((item) => {
                  const customer = typeof item.customer === 'object' ? item.customer?.name : undefined
                  return (
                  <a key={item.id} href={`/admin/collections/kampanjer/${item.id}`} title={customer ? `${item.name}, ${customer}` : item.name} className={`rd-calendar__item rd-chip rd-chip--status-${item.status ?? 'idea'}`}>
                    <span className="rd-calendar__line"><span className="rd-calendar__time">{time(new Date(item.sendAt!))}</span> {item.name}</span>
                    {customer ? <span className="rd-calendar__customer">{customer}</span> : null}
                  </a>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </DefaultTemplate>
  )
}
