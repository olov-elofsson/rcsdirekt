import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { triggerSiteRebuild } from '../lib/rebuild'

// Content change: an article on RCS compared with Apple Messages for Business, so the owner can
// explain the difference to customers (December 2026). Facts from Apple's documentation, terms
// and support pages, read on 5 December 2026.
const PUBLISHED = '2026-12-05'

export const SOURCES = [
  {
    sourceId: 'apple-mfb-faq',
    title: 'Apple Messages for Business: Frequently Asked Questions',
    url: 'https://register.apple.com/resources/messages/messaging-documentation/faq',
    finding:
      'Kunden startar samtalet med en meddelandeknapp på webbplatsen, i appen, i Apple Kartor, i e-post, via QR-koder eller i Wallet. Företaget får skriva först bara till kunder som tidigare har startat ett samtal och när det är i kundens intresse, till exempel orderstatus och bokningspåminnelser. Företaget ser ett anonymt id i stället för kundens telefonnummer. Tjänsten kräver iOS 11.3 eller senare och en leverantör som Apple har godkänt, och Apple tar inget betalt men leverantören kan göra det. Gruppchattar med företag stöds inte.',
    implication: 'Apples dokumentation, version 3.1 från juli 2026.',
  },
  {
    sourceId: 'apple-mfb-policies',
    title: 'Apple Messages for Business: Policies',
    url: 'https://register.apple.com/resources/messages/messaging-documentation/policies',
    finding:
      'Företaget får inte skicka meddelanden som kunden inte har bett om, bara svara i ett pågående samtal om inte särskilda villkor uppfylls. Marknadsföring kräver att kunden uttryckligen har skrivit subscribe. Företaget måste ha handläggare tillgängliga under öppettiderna, och en lösning med bara en chattbot godkänns inte.',
    implication: 'Reglerna gör tjänsten till en kanal för kundtjänst snarare än för utskick.',
  },
  {
    sourceId: 'apple-mfb-terms',
    title: 'Apple Messages for Business: Villkor (Service Terms)',
    url: 'https://register.apple.com/tou/bca/latest/en',
    finding:
      'Företagsuppdateringar får skickas till en kund som har sagt ja vid köpet, i butiken, på webbplatsen, i appen eller i kundtjänst, och gäller bara det köpet i högst två år. Varje uppdatering ska gå att säga nej till, och bara mallar som Apple har godkänt får användas. Apple förbehåller sig rätten att ta betalt för tjänsten.',
    implication: 'Villkoren uppdaterades senast i december 2024.',
  },
  {
    sourceId: 'apple-mfb-register',
    title: 'Apple Messages for Business: Register your account',
    url: 'https://register.apple.com/resources/messages/messaging-documentation/register-your-acct',
    finding:
      'Apples granskning av ett kommersiellt konto tar normalt 1 till 3 arbetsdagar. Namnet ska vara varumärket som kunderna känner igen, utan bolagsform, och bara varumärkesägaren kan registrera sig.',
    implication: 'Före kontot granskas också hur samtalen ska se ut, vilket enligt Apple kan ta en till två veckor.',
  },
  {
    sourceId: 'apple-mfb-features',
    title: 'Apple Messages for Business: Customer journey',
    url: 'https://register.apple.com/resources/messages/messaging-documentation/customer-journey',
    finding: 'I samtalet kan företaget använda snabbsvar, listor, tidsval, Apple Pay, formulär, inloggning och förhandsvisade länkar.',
    implication: 'Funktionerna är byggda för ärenden som bokning, betalning och kundtjänst.',
  },
  {
    sourceId: 'apple-mfb-support',
    title: 'Apple: Använda Messages for Business',
    url: 'https://support.apple.com/sv-se/102053',
    finding: 'Du kan starta en konversation med ett företag via Kartor, Safari, Siri och Sökning och via deltagande företags webbplatser och appar. Det kräver en iPhone eller iPad, och du kan svara från Apple Watch eller Mac.',
    implication: 'Apples svenska hjälpsida för den som kontaktar ett företag.',
  },
  {
    sourceId: 'apple-mfb-privacy',
    title: 'Apple: Messages for Business och integritet',
    url: 'https://www.apple.com/legal/privacy/data/en/messages-for-business/',
    finding:
      'Företaget får ett sessions-id när du startar ett samtal. Företagsuppdateringar kräver att du själv lämnar ditt nummer och ditt godkännande till företaget, och de stängs av under Inställningar, Appar, Meddelanden. Meddelandena är krypterade mellan enheten och Apples servrar och vidare till företaget.',
    implication: 'Apples integritetssida från februari 2026.',
  },
]

type Section = { sectionId: string; title: string; paragraphs: string[]; points: string[]; sources: string[] }
type Article = { title: string; slug: string; category: string; description: string; keywords: string[]; replaces: string[]; sections: Section[] }

export const ARTICLES: Article[] = [
  {
    title: 'RCS eller Apple Messages for Business: vad är skillnaden?',
    slug: 'rcs-eller-apple-messages-for-business',
    category: 'Företag',
    description:
      'Med RCS skickar företaget till kundens nummer, på både Android och iPhone. Apple Messages for Business är en kanal för kundtjänst på Apple-enheter, där kunden börjar samtalet. Så skiljer de sig åt.',
    keywords: ['rcs vs apple messages for business', 'apple messages for business', 'apple business messages', 'apple business chat', 'rcs eller apple', 'apple messages for business sverige'],
    replaces: [],
    sections: [
      {
        sectionId: 'kort',
        title: '',
        paragraphs: [
          'Båda visar företagets namn och logotyp i telefonens meddelandeapp, men de används till olika saker. Med RCS skickar företaget till kundens telefonnummer, och det fungerar på både Android och iPhone. Apple Messages for Business är en kanal för kundtjänst på Apple-enheter, där kunden i regel börjar samtalet genom att trycka på en meddelandeknapp.',
        ],
        points: [],
        sources: ['business', 'apple-mfb-faq'],
      },
      {
        sectionId: 'vem-borjar',
        title: 'Vem skriver först?',
        paragraphs: [
          'Med RCS skriver företaget först, till exempel ett erbjudande, en påminnelse eller ett leveransbesked. Reklam kräver samtycke, och den som svarar STOP ska inte få fler utskick.',
          'I Apple Messages for Business får företaget inte skicka meddelanden som kunden inte har bett om. Företaget svarar i samtal som kunden har startat, och får bara skriva först till kunder som tidigare har startat ett samtal, när det är i kundens intresse: orderstatus, leveransbesked, bokningspåminnelser eller aviseringar som kunden har valt. Reklam kräver att kunden uttryckligen har anmält sig.',
          'Apple har också Företagsuppdateringar, besked om ett köp till ett nummer som kunden har lämnat. Kunden måste ha sagt ja vid köpet, i butiken, på webbplatsen, i appen eller i kundtjänst. Företaget använder mallar som Apple har godkänt, marknadsföring är förbjuden och varje meddelande ska gå att säga nej till.',
        ],
        points: [],
        sources: ['google-aup', 'apple-mfb-policies', 'apple-mfb-faq', 'apple-mfb-terms'],
      },
      {
        sectionId: 'hitta',
        title: 'Var kunden hittar företaget',
        paragraphs: [
          'I Apple Messages for Business börjar samtalet med en meddelandeknapp: på företagets webbplats eller i dess app, i Apple Kartor, i Safari, Siri och Sökning, i e-post, via QR-koder eller i Wallet. Med RCS behövs ingen knapp, eftersom meddelandet kommer direkt i kundens vanliga meddelandeapp.',
        ],
        points: [],
        sources: ['apple-mfb-faq', 'apple-mfb-support', 'business'],
      },
      {
        sectionId: 'telefoner',
        title: 'Vilka telefoner når du?',
        paragraphs: [
          'Apple Messages for Business kräver en iPhone eller iPad, och du kan svara från Apple Watch eller Mac. Den som har Android når du inte där. RCS fungerar på Android och på iPhone hos de operatörer som har öppnat för det, och den som saknar RCS kan få sms i stället. I våra egna utskick i början av december 2026 levererades drygt fyra av tio meddelanden som RCS.',
        ],
        points: [],
        sources: ['apple-mfb-support', 'chat', 'capabilities', 'rcsdirekt-statistik'],
      },
      {
        sectionId: 'integritet',
        title: 'Vad företaget ser om kunden',
        paragraphs: [
          'I Apple Messages for Business ser företaget ett anonymt id i stället för kundens telefonnummer, e-post eller Apple-konto, om inte kunden själv delar sina uppgifter. Med RCS skickar företaget till ett telefonnummer det redan har, så numret är känt från början.',
        ],
        points: [],
        sources: ['apple-mfb-faq', 'apple-mfb-privacy', 'send'],
      },
      {
        sectionId: 'funktioner',
        title: 'Funktioner',
        paragraphs: [],
        points: [
          '**Apple Messages for Business:** snabbsvar, listor och tidsval, betalning med Apple Pay, formulär och inloggning direkt i samtalet.',
          '**RCS:** kort och karuseller med bilder och knappar, svarsförslag, en verifieringsbock efter företagets namn och sms som reserv.',
          '**Gruppchatt:** fungerar inte med företag i någon av dem.',
        ],
        sources: ['apple-mfb-features', 'apple-mfb-faq', 'cards', 'business'],
      },
      {
        sectionId: 'kostnad',
        title: 'Kostnad och uppstart',
        paragraphs: [
          'Apple tar inget betalt för Apple Messages for Business, men förbehåller sig rätten att göra det. Företaget kopplar in tjänsten via en leverantör som Apple har godkänt, och leverantören kan ta betalt. Apple kräver att det finns handläggare under öppettiderna, så en lösning med bara en chattbot godkänns inte. Apples granskning av kontot tar normalt 1 till 3 arbetsdagar.',
          'RCS betalas per meddelande, och priset beror på meddelandetyp och mottagarens operatör. Google godkänner en avsändare normalt på 1 till 3 arbetsdagar när underlaget finns. Listpriserna står på [prissidan](/priser).',
        ],
        points: [],
        sources: ['apple-mfb-faq', 'apple-mfb-terms', 'apple-mfb-policies', 'apple-mfb-register', 'launch-approval', 'rcsdirekt-prices'],
      },
      {
        sectionId: 'sverige',
        title: 'Finns det i Sverige?',
        paragraphs: [
          'Apples svenska hjälpsidor beskriver tjänsten och inställningen Företagsuppdateringar, men vi har inte hittat någon lista från Apple över vilka länder företag kan använda tjänsten i. Fråga leverantören innan du planerar för den. RCS från företag skickas i Sverige i dag.',
        ],
        points: [],
        sources: ['apple-mfb-support', 'apple-filter-messages', 'rcsdirekt-statistik'],
      },
      {
        sectionId: 'forklara',
        title: 'Så förklarar du skillnaden',
        paragraphs: [
          'RCS är till för att nå kunderna, med erbjudanden, påminnelser och besked, på både Android och iPhone. Apple Messages for Business är till för när kunderna vill nå företaget, med frågor och ärenden från en iPhone. Ett företag kan ha nytta av båda, men det är RCS med sms som reserv som når alla med ett utskick.',
        ],
        points: [],
        sources: ['business', 'apple-mfb-policies', 'capabilities'],
      },
    ],
  },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  const findSource = async (id: string) =>
    (await payload.find({ collection: 'kallor', where: { sourceId: { equals: id } }, depth: 0, limit: 1, req })).docs[0]?.id
  const findArticle = async (slug: string) =>
    (await payload.find({ collection: 'artiklar', where: { slug: { equals: slug } }, depth: 0, limit: 1, req })).docs[0] as
      | { id: number; archived?: boolean }
      | undefined
  for (const source of SOURCES) {
    if (await findSource(source.sourceId)) continue
    await payload.create({ collection: 'kallor', req, context, data: source as never })
  }

  let created = 0
  for (const { replaces, ...article } of ARTICLES) {
    let doc = await findArticle(article.slug)
    if (!doc) {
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
      doc = (await payload.create({
        collection: 'artiklar',
        req,
        context,
        data: { ...article, published: PUBLISHED, author: 'Olov Elofsson', keywords: article.keywords.map((keyword) => ({ keyword })), sections } as never,
      })) as never
      created++
    }
    for (const slug of replaces) {
      const old = await findArticle(slug)
      if (old?.archived) await payload.update({ collection: 'artiklar', id: old.id, req, context, data: { replacedBy: doc!.id } as never })
    }
  }

  // One site build for everything above.
  await triggerSiteRebuild(req, 'migration: apple messages article')
  payload.logger.info(`Migration: ${created} article on Apple Messages for Business created.`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: remove the articles in the CMS if they are ever not wanted.
}
