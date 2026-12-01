import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: rcs-iphone-android-skillnader matches screenshots of Nercia's real RCS messages
// on an iPhone with iOS 26 (December 2026). Under a card the suggestions are a list in a bubble of
// their own, the chosen one is shown as a grey bubble marked "Markerat alternativ", and the
// profile names who verified the sender. Only the exact old wording is replaced.
const SLUG = 'rcs-iphone-android-skillnader'

const REPLACEMENTS: [string, string][] = [
  [
    'och fler åtgärder och förslag på svar samlas under Alternativ.',
    'och förslagen på svar visas i en egen bubbla under kortet eller under Alternativ.',
  ],
  [
    'Fler åtgärder och förslagen samlas i en lista som heter Alternativ under meddelandet, och förslagen ligger kvar där även efter att kunden har svarat.',
    'Under ett kort visas förslagen som en lista i en egen bubbla, och under ett vanligt textmeddelande samlas de under Alternativ. Förslagen ligger kvar efter att kunden har svarat, och svaret visas som en grå bubbla med texten Markerat alternativ.',
  ],
  [
    'På iPhone visas bannern inte i profilen, och avsändarens id kan i vissa fall stå i stället för namnet.',
    'På iPhone visas bannern inte i profilen. Där står i stället vem som har verifierat avsändaren, till exempel Verifierad av tre.se, och i vissa fall kan avsändarens id stå i stället för namnet.',
  ],
]

const replace = (text: string) => REPLACEMENTS.reduce((acc, [from, to]) => acc.split(from).join(to), text)

type Row = { text: string }
type Section = { paragraphs?: Row[]; points?: Row[] }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const article = (await payload.find({ collection: 'artiklar', where: { slug: { equals: SLUG } }, depth: 0, limit: 1, req })).docs[0] as
    | { id: number; description: string; sections: Section[] }
    | undefined
  if (!article) return
  const fix = replace
  const fixRows = (rows: Row[] = []) => rows.map((row) => ({ ...row, text: fix(row.text) }))
  const sections = article.sections.map((section) => ({ ...section, paragraphs: fixRows(section.paragraphs), points: fixRows(section.points) }))
  const description = fix(article.description)
  if (description === article.description && JSON.stringify(sections) === JSON.stringify(article.sections)) return
  await payload.update({ collection: 'artiklar', id: article.id, req, data: { description, sections } as never })
  payload.logger.info('Migration: iPhone article matches the iOS 26 screenshots.')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the old wording is not restored.
}
