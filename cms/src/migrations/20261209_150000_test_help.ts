import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { triggerSiteRebuild } from '../lib/rebuild'

// Content change: one article that explains each error message in the RCS test on the start page,
// with an anchor per message, so the card can link straight to the right section (the owner's
// request, December 2026). The rules for the test come from the site's own code
// (src/lib/rcs-test, src/routes/api/rcs-test.ts) and are recorded as the source rcsdirekt-test.
const PUBLISHED = '2026-12-09'

export const SOURCES = [
  {
    sourceId: 'rcsdirekt-test',
    title: 'rcsdirekt.se: Testa RCS på startsidan',
    url: 'https://rcsdirekt.se/',
    finding:
      'Testet skickar ett RCS-meddelande från avsändaren rcsdirekt.se till svenska mobilnummer, ett per nummer och dygn, efter att Google har svarat att numret kan ta emot RCS. Från samma internetanslutning går det att göra fem försök i timmen och tjugo per dygn. Testet skickar inga sms. Den som svarar STOPP får inga fler meddelanden från testet, och den som inte svarar får högst en påminnelse.',
    implication: 'Det är reglerna för vårt eget test, inte för RCS i allmänhet.',
  },
]

type Section = { sectionId: string; title: string; paragraphs: string[]; points: string[]; sources: string[] }
type Article = { title: string; slug: string; category: string; description: string; keywords: string[]; sections: Section[] }

export const ARTICLES: Article[] = [
  {
    title: 'Fick du ett felmeddelande när du testade RCS hos oss?',
    slug: 'testa-rcs-felmeddelanden',
    category: 'Mobil & operatörer',
    description:
      'På startsidan kan du skriva ditt mobilnummer och få ett RCS-meddelande från oss. Här står vad varje felmeddelande betyder och vad du kan göra.',
    keywords: ['testa rcs', 'rcs test', 'numret kan inte ta emot rcs', 'fick inget rcs', 'rcsdirekt test', 'rcs felmeddelande'],
    sections: [
      {
        sectionId: 'testet',
        title: '',
        paragraphs: [
          'Innan vi skickar kontrollerar vi numret och frågar Google om telefonen kan ta emot RCS. Går något inte igenom står ett kort felmeddelande under nummerfältet, och länken bredvid leder till rätt avsnitt här.',
        ],
        points: [],
        sources: ['rcsdirekt-test', 'capabilities'],
      },
      {
        sectionId: 'nummer',
        title: 'Kontrollera numret och försök igen',
        paragraphs: [
          'Testet skickar bara till svenska mobilnummer, alltså nummer som börjar med 070, 072, 073, 076 eller 079. Skriv numret som 070 123 45 67 eller +46 70 123 45 67. Mellanslag och bindestreck går bra. Fasta nummer och utländska nummer går inte.',
        ],
        points: [],
        sources: ['rcsdirekt-test'],
      },
      {
        sectionId: 'kan-inte-ta-emot',
        title: 'Numret kan inte ta emot RCS just nu',
        paragraphs: [
          'Innan vi skickar frågar vi Google om numret kan ta emot RCS från oss. Svarar Google nej skickar vi inget, eftersom testet ska visa hur RCS ser ut. Oftast beror det på något av det här:',
        ],
        points: [
          '**RCS är avstängt.** På Android öppnar du Google Meddelanden, trycker på din profilbild och väljer Messages-inställningar och RCS-chattar. Där ska det stå Ansluten. På iPhone finns RCS-meddelanden under Inställningar, Appar och Meddelanden.',
          '**Telefonen är inte uppkopplad.** RCS går över mobildata eller wifi.',
          '**Telefonen eller operatören stöder inte RCS.** På iPhone krävs iOS 18 eller senare och en operatör som har öppnat för RCS på iPhone.',
          '**RCS har nyss slagits på.** Det tar en stund innan numret är verifierat. Vänta och försök igen senare.',
          'Fler steg för Android och iPhone står i [RCS fungerar inte: vanliga orsaker och vad du gör](/blogg/rcs-fungerar-inte).',
        ],
        sources: ['capabilities', 'google-rcs-settings', 'google-rcs-troubleshoot', 'apple'],
      },
      {
        sectionId: 'redan-skickat',
        title: 'Numret har redan fått ett test',
        paragraphs: [
          'Vi skickar ett test per nummer och dygn. Leta i Meddelanden efter en tråd från rcsdirekt.se. Där kan du trycka på knapparna igen, så svarar vi som första gången. Ett nytt test kan du göra när det har gått ett dygn.',
        ],
        points: [],
        sources: ['rcsdirekt-test'],
      },
      {
        sectionId: 'avregistrerad',
        title: 'Numret har avregistrerat sig',
        paragraphs: [
          'Har någon svarat STOPP eller Nej tack från numret skickar vi inget mer dit från testet, inte heller om numret skrivs in igen. Vill du ändå göra testet kan du skriva till info@rcsdirekt.se, så tar vi bort spärren.',
        ],
        points: [],
        sources: ['rcsdirekt-test', 'google-business-consent'],
      },
      {
        sectionId: 'for-manga-forsok',
        title: 'För många försök',
        paragraphs: [
          'Från samma internetanslutning går det att göra fem försök i timmen och tjugo per dygn. Gränsen finns så att ingen kan skicka till många nummer på kort tid. Vänta en stund och försök igen.',
        ],
        points: [],
        sources: ['rcsdirekt-test'],
      },
      {
        sectionId: 'gick-inte',
        title: 'Det gick inte att skicka just nu',
        paragraphs: [
          'Då har något gått fel hos oss eller hos vår leverantör. Prova igen om en stund. Fungerar det fortfarande inte kan du skriva till info@rcsdirekt.se.',
        ],
        points: [],
        sources: ['rcsdirekt-test'],
      },
      {
        sectionId: 'inget-kom',
        title: 'Det stod att meddelandet är på väg, men inget kom',
        paragraphs: [
          'Meddelandet kommer i telefonens vanliga meddelandeapp, i en tråd från rcsdirekt.se med vår logotyp. Det brukar ta några sekunder. Testet skickar bara RCS och aldrig sms. Har inget kommit efter några minuter, gå igenom punkterna under Numret kan inte ta emot RCS just nu.',
        ],
        points: [],
        sources: ['rcsdirekt-test', 'chat'],
      },
      {
        sectionId: 'ditt-nummer',
        title: 'Vad som händer med ditt nummer',
        paragraphs: [
          'Vi sparar numret och det du trycker på och skriver, så att vi kan svara och följa upp. Skriver du något eller ber oss kontakta dig får vi ett mejl om det. Svarar du inte kan du få en påminnelse, men aldrig fler än en. Svara STOPP när du vill, så skickar vi inget mer. Hur vi hanterar personuppgifter står i [integritetspolicyn](/integritetspolicy).',
        ],
        points: [],
        sources: ['rcsdirekt-test'],
      },
    ],
  },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  const findSource = async (id: string) =>
    (await payload.find({ collection: 'kallor', where: { sourceId: { equals: id } }, depth: 0, limit: 1, req })).docs[0]?.id
  const findArticle = async (slug: string) =>
    (await payload.find({ collection: 'artiklar', where: { slug: { equals: slug } }, depth: 0, limit: 1, req })).docs[0]
  for (const source of SOURCES) {
    if (await findSource(source.sourceId)) continue
    await payload.create({ collection: 'kallor', req, context, data: source as never })
  }

  let created = 0
  for (const article of ARTICLES) {
    if (await findArticle(article.slug)) continue
    const sections = []
    for (const section of article.sections) {
      const sources = (await Promise.all(section.sources.map(findSource))).filter((id) => id !== undefined)
      if (!sources.length) {
        payload.logger.warn(`Migration: no sources for ${article.slug}/${section.sectionId}; article skipped.`)
        sections.length = 0
        break
      }
      sections.push({ ...section, paragraphs: section.paragraphs.map((text) => ({ text })), points: section.points.map((text) => ({ text })), sources })
    }
    if (!sections.length) continue
    await payload.create({
      collection: 'artiklar',
      req,
      context,
      data: { ...article, published: PUBLISHED, author: 'Olov Elofsson', keywords: article.keywords.map((keyword) => ({ keyword })), sections } as never,
    })
    created++
  }

  // One site build for everything above.
  await triggerSiteRebuild(req, 'migration: rcs test help article')
  payload.logger.info(`Migration: ${created} article on the RCS test's error messages created.`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: remove the article in the CMS if it is ever not wanted.
}
