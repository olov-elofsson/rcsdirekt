import type { Payload } from 'payload'

// The top of the CMS dashboard: today's date, one question and what is waiting. A server component, so the counts come straight from the database on every visit.

const dateFormat = new Intl.DateTimeFormat('sv-SE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' })
const shortDate = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' })

type Card = { count: string; title: string; text: string; href: string }

export async function Greeting({ payload }: { payload: Payload }) {
  const now = new Date()
  // End of today in Sweden, so a follow-up dated today counts as due all day.
  const endOfToday = new Date(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(now)}T23:59:59+01:00`)
  const [newInquiries, followUps, contactWishes, campaigns] = await Promise.all([
    payload.count({ collection: 'forfragningar', where: { status: { equals: 'new' } } }),
    payload.count({
      collection: 'forfragningar',
      where: { and: [{ followUp: { less_than_equal: endOfToday.toISOString() } }, { status: { not_in: ['customer', 'lost', 'done'] } }] },
    }),
    payload.count({ collection: 'rcstest', where: { status: { equals: 'contact' } } }),
    payload.find({
      collection: 'kampanjer',
      where: { and: [{ sendAt: { greater_than_equal: now.toISOString() } }, { status: { not_in: ['sent', 'cancelled'] } }] },
      sort: 'sendAt',
      limit: 1,
      depth: 0,
    }),
  ])
  const next = campaigns.docs[0] as { id: number; sendAt?: string; name?: string; customer?: string } | undefined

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
      count: next?.sendAt ? shortDate.format(new Date(next.sendAt)).split(' ')[0] : '–',
      title: next?.sendAt ? `Nästa kampanj ${shortDate.format(new Date(next.sendAt))}` : 'Ingen kampanj planerad',
      text: next ? [next.name, next.customer].filter(Boolean).join(', ') : 'lägg till en under Kampanjer',
      href: next ? `/admin/collections/kampanjer/${next.id}` : '/admin/kampanjkalender',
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
