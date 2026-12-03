import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: five articles that the start-up guide (/uppstart) and /vanliga-fragor link to,
// on consent and opt-out, recipients without RCS, the recipient list, formats and measuring.
// The owner ordered them in December 2026. Facts were checked against Google's documentation and
// the platform's API (rcsdirekt.se/utvecklare); the platform is never named. Created once each.
const PUBLISHED = '2026-12-03'

const SOURCES = [
  {
    sourceId: 'rcsdirekt-api',
    title: 'rcsdirekt.se: RCS för utvecklare',
    url: 'https://rcsdirekt.se/utvecklare',
    finding:
      'Plattformens API skickar text, filer, kort och karuseller. När RCS inte når telefonen kan samma anrop skicka meddelandet som SMS eller MMS i stället. Leverans- och läsrapporter kommer till en webhook, och leveransrapporter går att hämta i 48 timmar.',
    implication: 'Det är plattformens egna funktioner. Fråga oss om något ni inte hittar i webbverktyget.',
  },
]

type Section = { sectionId: string; title: string; paragraphs: string[]; points: string[]; sources: string[] }
type Article = { title: string; slug: string; category: string; description: string; keywords: string[]; sections: Section[] }

const ARTICLES: Article[] = [
  {
    title: 'Hur hanteras samtycke och avregistrering i RCS?',
    slug: 'samtycke-och-avregistrering-rcs',
    category: 'Företag',
    description:
      'Ni samlar in samtycket, plattformen sparar det och stoppar utskick till alla som avregistrerat sig. Mottagaren svarar STOP, numret spärras direkt och nästa utskick går inte dit.',
    keywords: ['rcs samtycke', 'rcs avregistrering', 'rcs stop', 'avregistrera rcs', 'spärrlista rcs'],
    sections: [
      {
        sectionId: 'samtycke',
        title: 'Samtycket är ert, plattformen sparar det',
        paragraphs: [
          'Privatpersoner ska ha sagt ja innan ni skickar reklam via RCS. Det gäller även enskilda firmor. Samtycket samlar ni in själva, till exempel vid köp, i en bokning eller i ett formulär.',
          'När ni läser in en lista sparas samtycket på varje kontakt. Ni kan därmed visa vem som sagt ja om någon frågar.',
        ],
        points: [],
        sources: ['mfl-law', 'imy-legal-basis'],
      },
      {
        sectionId: 'vag-ut',
        title: 'Varje utskick får en väg ut',
        paragraphs: [
          'Varje reklammeddelande ska gå att tacka nej till. Plattformen lägger till avregistreringen automatiskt i utskicket, så ni behöver inte komma ihåg att skriva in den.',
        ],
        points: [],
        sources: ['mfl-law', 'practice'],
      },
      {
        sectionId: 'stop',
        title: 'STOP spärrar numret',
        paragraphs: ['Varje avsändare måste förstå ordet STOP, och plattformen lyssnar efter det. När en mottagare svarar STOP händer tre saker:'],
        points: [
          'Numret läggs på avsändarens spärrlista.',
          'Mottagaren får ett automatiskt svar som bekräftar avregistreringen.',
          'Kommande utskick till numret stoppas innan de skickas.',
        ],
        sources: ['launch-approval'],
      },
      {
        sectionId: 'sparrlistan',
        title: 'Spärrlistan gäller varje utskick',
        paragraphs: [
          'Spärrlistan kontrolleras inför varje utskick. Ni behöver inte rensa listan själva, och ett nummer som råkar följa med i en ny fil får ändå inget meddelande.',
          'Den som ångrar sig svarar START och tas bort från spärrlistan.',
        ],
        points: [],
        sources: ['launch-approval'],
      },
      {
        sectionId: 'sjalva',
        title: 'Det här behöver ni göra själva',
        paragraphs: ['Tre saker ligger hos er:'],
        points: [
          'Samla in samtycket på ett sätt som ni kan visa upp.',
          'Ta bort avregistrerade ur era andra register, till exempel kundklubb eller kassasystem. Spärrlistan gäller utskick via oss.',
          'Informera mottagarna om hur numret används, enligt GDPR.',
        ],
        sources: ['imy-objection', 'imy-principles', 'gdpr-art14'],
      },
      {
        sectionId: 'lagkrav',
        title: 'Lagkraven',
        paragraphs: ['Vad lagen kräver av reklam via RCS finns samlat i [Regler för RCS-utskick](/regler).'],
        points: [],
        sources: ['mfl-law', 'imy-legal-basis'],
      },
    ],
  },
  {
    title: 'Vad händer om mottagaren saknar RCS?',
    slug: 'mottagare-utan-rcs',
    category: 'Företag',
    description: 'Ni bestämmer själva. Antingen får mottagaren ett SMS i stället, eller så får den inget alls.',
    keywords: ['rcs sms reserv', 'rcs fallback', 'mottagare utan rcs', 'rcs sms fallback', 'reserv-sms'],
    sections: [
      {
        sectionId: 'reserv',
        title: 'SMS som reserv',
        paragraphs: [
          'När ni bygger utskicket kan ni lägga till en reservtext. Når RCS-meddelandet inte telefonen skickas texten som SMS. Utan reservtext får de mottagarna inget meddelande.',
          'Reserven är SMS eller MMS, inte båda.',
        ],
        points: [],
        sources: ['how-it-works', 'rcsdirekt-api'],
      },
      {
        sectionId: 'egen-text',
        title: 'Skriv en egen text för SMS',
        paragraphs: [
          'Bilder och knappar följer inte med till ett SMS. Reservtexten behöver därför fungera på egen hand: erbjudandet i en mening och en länk. Ett långt SMS delas upp i flera delar, och varje del debiteras för sig, så håll texten kort.',
        ],
        points: [],
        sources: ['bandwidth-sms', 'how-it-works'],
      },
      {
        sectionId: 'fordelning',
        title: 'Se fördelningen i förväg',
        paragraphs: [
          'Innan ni skickar kan ni se hur många i listan som kan ta emot RCS och hur många som skulle få reserven. Då vet ni både räckvidd och ungefärlig kostnad innan utskicket går.',
        ],
        points: [],
        sources: ['capabilities', 'rcsdirekt-api'],
      },
      {
        sectionId: 'varfor',
        title: 'Varför saknar vissa RCS?',
        paragraphs: ['Det finns tre vanliga orsaker:'],
        points: [
          'Operatören har inte öppnat för RCS från företag.',
          'Telefonen eller meddelandeappen stöder det inte.',
          'RCS är avstängt i telefonens inställningar.',
        ],
        sources: ['launch-overview', 'chat', 'apple'],
      },
      {
        sectionId: 'las-mer',
        title: 'Läs mer',
        paragraphs: ['Hur det ser ut hos de svenska operatörerna och på iPhone står i [Vilka svenska operatörer stöder RCS?](/blogg/rcs-sverige-operatorer) och [Vad krävs för RCS på iPhone?](/blogg/rcs-pa-iphone).'],
        points: [],
        sources: ['chat', 'apple'],
      },
    ],
  },
  {
    title: 'Hur ska mottagarlistan se ut?',
    slug: 'mottagarlista-rcs',
    category: 'Företag',
    description: 'En rad per mottagare med mobilnummer räcker. Lägg till förnamn om ni vill tilltala mottagaren personligt.',
    keywords: ['rcs mottagarlista', 'rcs lista', 'importera mottagare rcs', 'rcs telefonnummer format', 'rcs förnamn'],
    sections: [
      {
        sectionId: 'behovs',
        title: 'Det här behövs',
        paragraphs: [],
        points: [
          '**Mobilnummer** i internationellt format, till exempel 46701234567.',
          '**Förnamn**, om meddelandet ska börja med mottagarens namn. Saknas namnet på en rad används ett reservord som ni väljer, till exempel "kund".',
          '**Samtycke**. Listan får bara innehålla mottagare som sagt ja till utskick från er.',
        ],
        sources: ['rcsdirekt-api', 'mfl-law'],
      },
      {
        sectionId: 'innan',
        title: 'Innan ni skickar filen',
        paragraphs: ['Gå igenom listan innan ni läser in den:'],
        points: ['Ta bort dubbletter.', 'Ta bort fasta nummer och ofullständiga nummer.', 'Dela upp listan om olika grupper ska få olika budskap.'],
        sources: ['imy-principles'],
      },
      {
        sectionId: 'sparrade',
        title: 'Nummer som har svarat STOP',
        paragraphs: [
          'Nummer som tidigare svarat STOP behöver ni inte rensa bort. De stoppas av spärrlistan.',
          'Läs mer i [Hur hanteras samtycke och avregistrering i RCS?](/blogg/samtycke-och-avregistrering-rcs).',
        ],
        points: [],
        sources: ['launch-approval'],
      },
    ],
  },
  {
    title: 'Vilka mått gäller för bilder och knappar i RCS?',
    slug: 'rcs-format-bilder-knappar',
    category: 'Meddelandedesign',
    description:
      'Välj en av tre bildhöjder och ett bildformat som passar den, högst fyra knappar per kort och högst 25 tecken per knapp. Då ser meddelandet rätt ut på både Android och iPhone.',
    keywords: ['rcs bildstorlek', 'rcs mått', 'rcs knappar', 'rcs karusell', 'rcs bildformat', 'rich card mått'],
    sections: [
      {
        sectionId: 'kort',
        title: 'Kort',
        paragraphs: [],
        points: [
          'Ett kort har en bild, film eller pdf, en rubrik, en kort text och upp till fyra knappar.',
          'Bilden visas i en av tre höjder: låg, medel eller hög. Formatet 7:2 passar låg, 21:9 medel och 3:2 hög.',
          'Stämmer bilden inte med höjden beskärs den, och iPhone visar korten med en fast bildhöjd. Lägg därför inget viktigt nära bildens kanter.',
        ],
        sources: ['cards', 'klaviyo-ios-rcs'],
      },
      {
        sectionId: 'karusell',
        title: 'Karusell',
        paragraphs: [],
        points: [
          'Två till tio kort som mottagaren sveper mellan.',
          'Använd samma bildformat på alla kort.',
          'Alla kort får samma höjd som det högsta, och text som inte får plats kortas. Håll rubrik och text korta.',
        ],
        sources: ['cards'],
      },
      {
        sectionId: 'knappar',
        title: 'Knappar',
        paragraphs: [],
        points: [
          'Högst 25 tecken per knapp.',
          'En knapp kan öppna en länk, ringa ett nummer, visa en plats på kartan, lägga in en kalenderhändelse eller skicka ett färdigt svar.',
        ],
        sources: ['cards', 'features'],
      },
      {
        sectionId: 'filer',
        title: 'Filer',
        paragraphs: [],
        points: [
          'Bilder i JPEG, PNG eller GIF och film i MP4.',
          'En fil får vara högst 100 MB, men mindre filer laddar snabbare hos mottagaren.',
          'Bilden ska ligga på en publik https-adress. Laddar ni upp den i webbverktyget sköts det åt er.',
        ],
        sources: ['cards', 'rcsdirekt-api'],
      },
      {
        sectionId: 'pris',
        title: 'Vad kostar ett kort?',
        paragraphs: ['Ett kort med knapp räknas som Single. Se [Vad betyder Basic, Single och Conversation?](/blogg/rcs-basic-single-conversation).'],
        points: [],
        sources: ['billing-faq'],
      },
    ],
  },
  {
    title: 'Vad kan man mäta i ett RCS-utskick?',
    slug: 'mata-rcs-utskick',
    category: 'Företag',
    description: 'Ni ser hur många som fått meddelandet, hur många som läst det och vad de tryckt på.',
    keywords: ['rcs statistik', 'mäta rcs', 'rcs klick', 'rcs läsrapport', 'rcs leveransrapport'],
    sections: [
      {
        sectionId: 'matts',
        title: 'Det här mäts',
        paragraphs: [],
        points: [
          '**Levererat.** Meddelandet har nått telefonen.',
          '**Läst.** Mottagaren har öppnat meddelandet.',
          '**Klick.** Vilka knappar och länkar mottagarna tryckt på, uppdelat per länk.',
          '**Avregistrerade.** Hur många som svarat STOP.',
          '**Misslyckade.** Hur många som inte nåddes, och varför.',
        ],
        sources: ['events', 'rcsdirekt-api'],
      },
      {
        sectionId: 'last',
        title: 'Läst är inte hela sanningen',
        paragraphs: ['Mottagaren kan stänga av läskvitton i sin telefon. Antalet lästa är därför en lägsta nivå. Klick är det säkraste måttet på intresse.'],
        points: [],
        sources: ['business', 'events'],
      },
      {
        sectionId: 'efterat',
        title: 'Mät det som händer efteråt',
        paragraphs: ['Plattformen ser klicket, inte köpet. Lägg en spårningskod på länken så syns besök och köp från utskicket i ert eget analysverktyg.'],
        points: [],
        sources: ['analytics', 'features'],
      },
      {
        sectionId: 'i-tid',
        title: 'Titta i tid',
        paragraphs: ['Summerad statistik finns kvar. Detaljer per meddelande sparas i ungefär 48 timmar, så hämta dem strax efter utskicket om ni behöver dem.'],
        points: [],
        sources: ['rcsdirekt-api'],
      },
    ],
  },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  const findSource = async (id: string) =>
    (await payload.find({ collection: 'kallor', where: { sourceId: { equals: id } }, depth: 0, limit: 1, req })).docs[0]?.id
  for (const source of SOURCES) {
    if (await findSource(source.sourceId)) continue
    await payload.create({ collection: 'kallor', req, context, data: source as never })
  }
  for (const [index, article] of ARTICLES.entries()) {
    const exists = await payload.find({ collection: 'artiklar', where: { slug: { equals: article.slug } }, depth: 0, limit: 1, req })
    if (exists.docs.length) continue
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
    // The last article starts the site build; the others skip it, since one build covers all five.
    await payload.create({
      collection: 'artiklar',
      req,
      ...(index < ARTICLES.length - 1 ? { context } : {}),
      data: {
        ...article,
        published: PUBLISHED,
        author: 'Olov Elofsson',
        keywords: article.keywords.map((keyword) => ({ keyword })),
        sections,
      } as never,
    })
  }
  payload.logger.info('Migration: articles for the start-up guide created.')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: remove the articles in the CMS if they are ever not wanted.
}
