import type { Payload } from 'payload'

import { loadOverview } from '../../lib/customers'

// The top of the CMS dashboard: today's date, one question and what is waiting. A server component, so the counts come straight from the database on every visit.

const dateFormat = new Intl.DateTimeFormat('sv-SE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' })

type Card = { count: string; title: string; text: string; href: string }

export async function Greeting({ payload }: { payload: Payload }) {
  const now = new Date()
  // End of today in Sweden, so a follow-up dated today counts as due all day.
  const endOfToday = new Date(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(now)}T23:59:59+01:00`)
  const [newInquiries, followUps, contactWishes, overview] = await Promise.all([
    payload.count({ collection: 'forfragningar', where: { status: { equals: 'new' } } }),
    payload.count({
      collection: 'forfragningar',
      where: { and: [{ followUp: { less_than_equal: endOfToday.toISOString() } }, { status: { not_in: ['customer', 'lost', 'done'] } }] },
    }),
    payload.count({ collection: 'rcstest', where: { status: { equals: 'contact' } } }),
    loadOverview(payload, undefined, now),
  ])
  const toPlan = overview.rows.filter((row) => row.plan.needsPlanning).length

  const cards: Card[] = [
    {
      count: String(newInquiries.totalDocs),
      title: newInquiries.totalDocs === 1 ? '1 ny förfrågan' : `${newInquiries.totalDocs} nya förfrågningar`,
      text: newInquiries.totalDocs ? 'väntar på svar' : 'allt är besvarat',
      href: '/admin/collections/forfragningar?where[status][equals]=new',
    },
    {
      count: String(followUps.totalDocs),
      title: followUps.totalDocs === 1 ? '1 att följa upp' : `${followUps.totalDocs} att följa upp`,
      text: followUps.totalDocs ? 'i dag eller tidigare' : 'inget som väntar',
      href: '/admin/collections/forfragningar?sort=followUp',
    },
    {
      count: String(contactWishes.totalDocs),
      title: contactWishes.totalDocs === 1 ? '1 vill bli kontaktad' : `${contactWishes.totalDocs} vill bli kontaktade`,
      text: 'efter testet på startsidan',
      href: '/admin/collections/rcstest?where[status][equals]=contact',
    },
    {
      count: String(toPlan),
      title: toPlan === 1 ? '1 kund att planera' : `${toPlan} kunder att planera`,
      text: toPlan ? 'har ingen kampanj på väg' : 'alla har en kampanj på väg',
      href: '/admin/kundoversikt',
    },
  ]

  const date = dateFormat.format(now)
  return (
    <section className="rd-greeting" aria-labelledby="rd-greeting-title">
      <p className="rd-greeting__date">{date.charAt(0).toUpperCase() + date.slice(1)}</p>
      <h1 id="rd-greeting-title" className="rd-greeting__title">Vad ska vi ta tag i i dag?</h1>
      <ul className="rd-greeting__cards">
        {cards.map((card) => (
          <li key={card.href}>
            <a className="rd-greeting__card" href={card.href}>
              <span className="rd-greeting__icon" aria-hidden="true">{card.count}</span>
              <span className="rd-greeting__text">
                <strong>{card.title}</strong>
                <span>{card.text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
