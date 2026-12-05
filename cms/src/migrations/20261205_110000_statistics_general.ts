import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: the statistics article and its source speak in general shares instead of exact
// message counts (the owner's call, December 2026). Only exact old texts are replaced, so later
// edits in the CMS are kept.
export const REPLACE: [from: string, to: string][] = [
  [
    'I våra utskick i början av december 2026 levererades 44 procent av meddelandena till giltiga svenska nummer som RCS. 62 procent av de levererade öppnades. Underlaget är litet, och vi uppdaterar siffrorna när det växer.',
    'I våra utskick i början av december 2026 levererades drygt fyra av tio meddelanden till giltiga svenska nummer som RCS, och ungefär sex av tio av dem öppnades. Underlaget är litet, och vi uppdaterar siffrorna när det växer.',
  ],
  [
    'Från 30 november till 2 december 2026 gick 218 RCS-meddelanden via rcsdirekt.se till giltiga svenska mobilnummer, nästan alla i ett utskick den 1 december. Meddelanden som stoppades av fel i vår egen uppsättning, avbröts eller gick till ogiltiga nummer är inte med.',
    'Siffrorna gäller RCS-meddelanden som gick via rcsdirekt.se till giltiga svenska mobilnummer i början av december 2026, nästan alla i ett och samma utskick. Meddelanden som stoppades av fel i vår egen uppsättning, avbröts eller gick till ogiltiga nummer är inte med.',
  ],
  ['**Levererade som RCS:** 95 av 218, alltså 44 procent.', '**Levererade som RCS:** drygt fyra av tio meddelanden.'],
  ['**Kunde inte tas emot som RCS:** 123 av 218, alltså 56 procent.', '**Kunde inte tas emot som RCS:** knappt sex av tio.'],
  ['**Öppnade:** 59 av de 95 levererade, alltså 62 procent.', '**Öppnade:** ungefär sex av tio av de levererade.'],
  ['**Tryckte på en länk:** 5 av de 95 levererade, alltså 5 procent.', '**Tryckte på en länk:** omkring en av tjugo av de levererade.'],
  [
    'Från 30 november till 2 december 2026 gick 218 RCS-meddelanden via rcsdirekt.se till giltiga svenska mobilnummer. 95 levererades som RCS (44 procent) och 123 kunde inte tas emot som RCS. Av de levererade öppnades 59 (62 procent), och 5 mottagare tryckte på en länk.',
    'I början av december 2026 levererades drygt fyra av tio RCS-meddelanden som gick via rcsdirekt.se till giltiga svenska mobilnummer som RCS. Resten kunde inte tas emot som RCS. Ungefär sex av tio av de levererade öppnades, och omkring en av tjugo ledde till ett tryck på en länk.',
  ],
]
const fix = (text: string) => REPLACE.find(([from]) => from === text)?.[1] ?? text

type Row = { text: string }
type Doc = { id: number; description: string; sections: { paragraphs?: Row[]; points?: Row[] }[] }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const source = (await payload.find({ collection: 'kallor', where: { sourceId: { equals: 'rcsdirekt-statistik' } }, depth: 0, limit: 1, req })).docs[0] as
    | { id: number; finding: string }
    | undefined
  if (source && fix(source.finding) !== source.finding) {
    await payload.update({ collection: 'kallor', id: source.id, req, context: { skipRebuild: true }, data: { finding: fix(source.finding) } as never })
  }
  const article = (await payload.find({ collection: 'artiklar', where: { slug: { equals: 'rcs-statistik-sverige' } }, depth: 0, limit: 1, req })).docs[0] as unknown as Doc | undefined
  if (!article) return
  const rows = (list: Row[] = []) => list.map((row) => ({ ...row, text: fix(row.text) }))
  const sections = article.sections.map((section) => ({ ...section, paragraphs: rows(section.paragraphs), points: rows(section.points) }))
  // This save starts the one site build.
  await payload.update({ collection: 'artiklar', id: article.id, req, data: { description: fix(article.description), sections } as never })
  payload.logger.info('Migration: statistics article now uses general shares.')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the exact counts are not restored.
}
