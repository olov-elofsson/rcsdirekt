import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: Dotgo's screenshots of the same RCS messages on iPhone and Android confirm the
// illustrations in rcs-iphone-android-skillnader and adjust two details in the text: a single
// button on a carousel card is a grey pill on iPhone, and a link preview on iPhone may need a tap
// to load. Dotgo is added as a source to the sections the pictures follow. Sentences that have
// already been edited in the CMS are left alone.

const SLUG = 'rcs-iphone-android-skillnader'

const SOURCE = {
  sourceId: 'dotgo-ios-android',
  title: 'Dotgo: Bridging the RCS iOS-Android Divide',
  url: 'https://www.dotgo.com/blog/bridging-the-rcs-ios-android-divide-how-to-deliver-consistent-rcs-messaging-experiences-across-platforms/',
  finding:
    'Skärmdumpar från iOS 18 och Google Meddelanden visar att iPhone kortar kortets rubrik och text, visar knappen som en grå kapsel och förslagen på svar i en egen bubbla under kortet, staplar karusellens kort med en räknare ovanför och ersätter en länk sist i texten med en förhandsvisning som kunden behöver trycka på för att läsa in. Android visar hela texten, knapparna i kortet och korten i en rad.',
  implication:
    'Skärmdumparna är från en leverantör och visar en viss version av iOS och Google Meddelanden. Dotgo rekommenderar högst tre rader text och en knapp per kort.',
}

const REPLACE: [string, string][] = [
  [
    'På iPhone staplas korten, och knapparna nås under Alternativ på varje kort.',
    'På iPhone staplas korten, ett i taget med en räknare ovanför. En knapp visas som en grå kapsel i kortet, och fler knappar samlas under Alternativ.',
  ],
  [
    'kan på iPhone bli en egen bubbla, och Klaviyo föreslår',
    'kan på iPhone bli en egen bubbla med en förhandsvisning, som kunden kan behöva trycka på för att läsa in. Klaviyo föreslår',
  ],
]

const ADD: Record<string, string[]> = {
  knappar: ['dotgo-ios-android'],
  bilder: ['dotgo-ios-android'],
}

type Rows = { id?: string; text: string }[]
type StoredSection = { sectionId?: string | null; paragraphs?: Rows; sources?: (number | { id: number })[] }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const findSource = async (id: string) =>
    (await payload.find({ collection: 'kallor', where: { sourceId: { equals: id } }, depth: 0, limit: 1, req })).docs[0]?.id as
      | number
      | undefined
  if (!(await findSource(SOURCE.sourceId))) {
    await payload.create({ collection: 'kallor', req, context: { skipRebuild: true }, data: SOURCE as never })
  }
  const found = await payload.find({ collection: 'artiklar', where: { slug: { equals: SLUG } }, depth: 0, limit: 1, req })
  const article = found.docs[0] as unknown as { id: number; sections: StoredSection[] } | undefined
  if (!article) {
    payload.logger.warn(`Migration: article ${SLUG} not found; skipped.`)
    return
  }
  let changed = false
  const sections: StoredSection[] = []
  for (const section of article.sections) {
    let next = section
    if (section.paragraphs) {
      const paragraphs = section.paragraphs.map((row) => {
        let text = row.text
        for (const [from, to] of REPLACE) if (text.includes(from)) text = text.replace(from, to)
        if (text !== row.text) changed = true
        return { ...row, text }
      })
      next = { ...next, paragraphs }
    }
    const extra = section.sectionId ? ADD[section.sectionId] : undefined
    if (extra) {
      const current = (section.sources ?? []).map((source) => (typeof source === 'number' ? source : source.id))
      const ids = (await Promise.all(extra.map(findSource))).filter((id): id is number => id !== undefined && !current.includes(id))
      if (ids.length) {
        changed = true
        next = { ...next, sources: [...current, ...ids] }
      }
    }
    sections.push(next)
  }
  if (!changed) return
  // No skipRebuild here, so the site is rebuilt with the updated article.
  await payload.update({ collection: 'artiklar', id: article.id, req, data: { sections } as never })
  payload.logger.info('Migration: Dotgo added to the iPhone and Android article.')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the text and source can be edited in the CMS if they are not wanted.
}
