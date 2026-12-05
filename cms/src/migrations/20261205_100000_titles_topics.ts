import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: titles and topics reviewed (December 2026). RCS on iPhone moves to the topic it is
// about (Basic, Single and Conversation stays where it is, the owner's call), and five titles get clearer: one was ambiguous, one said "man" where the blog says
// "du", and three lacked the word RCS. Link texts that repeat an old title follow. Only exact old
// values are changed, so later edits in the CMS are kept.
const TITLES: [slug: string, from: string, to: string][] = [
  ['rcs-iphone-android-skillnader', 'Vad skiljer RCS från företag på iPhone och Android?', 'Hur ser RCS från företag ut på iPhone och Android?'],
  ['rcs-api-webhooks', 'Hur fungerar RCS API och webhooks?', 'Hur fungerar RCS-API och webhooks?'],
  ['verifierad-avsandare', 'Vad betyder verifierad avsändare?', 'Vad betyder verifierad avsändare i RCS?'],
  ['mottagarlista-rcs', 'Hur ska mottagarlistan se ut?', 'Hur ska mottagarlistan för RCS se ut?'],
  ['mata-rcs-utskick', 'Vad kan man mäta i ett RCS-utskick?', 'Vad kan du mäta i ett RCS-utskick?'],
]
const TOPICS: [slug: string, from: string, to: string][] = [
  ['rcs-pa-iphone', 'Grunder', 'Mobil & operatörer'],
]
const linkText = (text: string) => TITLES.reduce((acc, [, from, to]) => acc.split(`[${from}](`).join(`[${to}](`), text)

type Row = { text: string }
type Doc = { id: number; slug: string; title: string; category: string; sections: { paragraphs?: Row[]; points?: Row[] }[] }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const { docs } = await payload.find({ collection: 'artiklar', depth: 0, limit: 0, pagination: false, req })
  const articles = docs as unknown as Doc[]
  const changes: { id: number; data: Record<string, unknown> }[] = []
  for (const article of articles) {
    const data: Record<string, unknown> = {}
    const title = TITLES.find(([slug, from]) => slug === article.slug && article.title === from)
    if (title) data.title = title[2]
    const topic = TOPICS.find(([slug, from]) => slug === article.slug && article.category === from)
    if (topic) data.category = topic[2]
    const fixRows = (rows: Row[] = []) => rows.map((row) => ({ ...row, text: linkText(row.text) }))
    const sections = article.sections.map((section) => ({ ...section, paragraphs: fixRows(section.paragraphs), points: fixRows(section.points) }))
    if (JSON.stringify(sections) !== JSON.stringify(article.sections)) data.sections = sections
    if (Object.keys(data).length) changes.push({ id: article.id, data })
  }
  // One site build for all of them: only the last save starts it.
  for (const [index, change] of changes.entries()) {
    await payload.update({ collection: 'artiklar', id: change.id, req, ...(index < changes.length - 1 ? { context: { skipRebuild: true } } : {}), data: change.data as never })
  }
  payload.logger.info(`Migration: titles and topics updated in ${changes.length} articles.`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the old titles are not restored.
}
