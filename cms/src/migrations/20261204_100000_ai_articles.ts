import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Content change: eight articles that answer the questions AI search tools get about RCS in
// Sweden (the owner's mapping, December 2026), with three new sources. One of them is our own
// delivery statistics from the platform, aggregated and without customer names. Hidden articles
// on the same topics now lead to the new ones, and the news on iPhone gets the date it was last
// checked. Each step is skipped if it has already been done.
const PUBLISHED = '2026-12-04'

const SOURCES = [
  {
    sourceId: 'rcsdirekt-statistik',
    title: 'rcsdirekt.se: Leveransstatistik för RCS, december 2026',
    url: 'https://rcsdirekt.se/blogg/rcs-statistik-sverige',
    finding:
      'Från 30 november till 2 december 2026 gick 218 RCS-meddelanden via rcsdirekt.se till giltiga svenska mobilnummer. 95 levererades som RCS (44 procent) och 123 kunde inte tas emot som RCS. Av de levererade öppnades 59 (62 procent), och 5 mottagare tryckte på en länk.',
    implication:
      'Det är egna mätningar från ett litet underlag, nästan helt ett och samma utskick. Siffrorna visar en storleksordning, inte hur det ser ut för alla svenska mobiler.',
  },
  {
    sourceId: 'klaviyo-rcs',
    title: 'Klaviyo: Komma igång med RCS',
    url: 'https://help.klaviyo.com/hc/sv-se/articles/41066240307483',
    finding:
      'När en RCS-agent är aktiv i Klaviyo blir RCS standardformatet för textmeddelanden i de länder där agenten finns. Mottagare som inte kan ta emot RCS får ett sms i stället, och en egenskap för RCS-kapacitet gör det möjligt att skapa ett segment med bara RCS-mottagare.',
    implication: 'Använder ni redan Klaviyo för sms går RCS genom samma kampanjer och flöden. Kontrollera vilka länder ert konto har en aktiv agent i.',
  },
  {
    sourceId: 'rule-refunder',
    title: 'Rule: Refunder sent one of Sweden\'s largest RCS campaigns',
    url: 'https://www.rule.io/?p=81547',
    finding:
      'Refunder skickade över 100 000 meddelanden under Black Friday 2025 via Rule. Mottagare med stöd för RCS fick ett RCS-meddelande med flera erbjudanden, bilder och knappar, och övriga fick sms. Rule redovisar en öppningsgrad på 90 procent.',
    implication: 'Siffrorna kommer från leverantören, inte från en oberoende mätning. Exemplet visar ändå att RCS med sms som reserv används för stora svenska utskick.',
  },
]

type Section = { sectionId: string; title: string; paragraphs: string[]; points: string[]; sources: string[] }
type Article = { title: string; slug: string; category: string; description: string; keywords: string[]; sections: Section[]; replaces: string[] }

const ARTICLES: Article[] = [
  {
    title: 'Vad är RCS Business Messaging (RBM)?',
    slug: 'vad-ar-rcs-business-messaging',
    category: 'Företag',
    description:
      'RCS Business Messaging, eller RBM, är RCS från företag: meddelanden från en registrerad och verifierad avsändare med namn, logotyp, bilder och knappar. Google kallar tjänsten RCS for Business, och den når kunder med Android och med iPhone från iOS 18.',
    keywords: ['rcs business messaging', 'rbm', 'rcs for business', 'vad är rbm', 'rcs från företag', 'rcs business'],
    replaces: ['begrepp-rbm'],
    sections: [
      {
        sectionId: 'forklaring',
        title: '',
        paragraphs: [
          'Vanlig RCS är chatt mellan privatpersoner. RBM är när ett företag skickar: en orderbekräftelse, en bokningspåminnelse eller ett erbjudande. Meddelandet kommer från en avsändare som Google kallar agent, med företagets namn och logotyp i stället för ett telefonnummer.',
          'Företaget skickar genom en partner, som är registrerad hos Google och har avtal med operatörerna. Kunden läser meddelandet i telefonens vanliga meddelandeapp och kan svara direkt i tråden.',
        ],
        points: [],
        sources: ['how-it-works', 'partner-registration', 'business'],
      },
      {
        sectionId: 'skillnad',
        title: 'Vad skiljer RBM från vanlig RCS?',
        paragraphs: [],
        points: [
          'Avsändaren är ett verifierat företag, och kunden ser namn, logotyp och en bock.',
          'Meddelanden kan ha kort, karuseller och knappar som öppnar en länk, ringer eller lägger in en kalenderhändelse.',
          'Ett företag kan aldrig vara med i en gruppchatt.',
          'Företagsmeddelanden är krypterade på vägen men inte end-to-end-krypterade, som privata RCS-chattar kan vara.',
        ],
        sources: ['business', 'features', 'security'],
      },
      {
        sectionId: 'kom-igang',
        title: 'Vad behövs för att skicka?',
        paragraphs: [
          'Avsändaren registreras med namn, logotyp och användningsfall, verifieras av varumärket och lanseras hos varje operatör. Först därefter når den kunder utanför testnumren. Hur det går till står i [Vad får en RCS-avsändare skicka, och hur registreras den?](/blogg/rcs-avsandare-anvandningsfall-registrering).',
        ],
        points: [],
        sources: ['agent', 'launch-overview', 'verification'],
      },
      {
        sectionId: 'pris',
        title: 'Vad kostar det?',
        paragraphs: [
          'Operatörerna debiterar per meddelande, efter vad meddelandet innehåller och om kunden svarar. Nivåerna heter Basic, Single och Conversation. Läs mer i [Vad betyder Basic, Single och Conversation?](/blogg/rcs-basic-single-conversation) och se listpriserna på [Priser](/priser).',
        ],
        points: [],
        sources: ['billing-faq', 'rcsdirekt-prices'],
      },
      {
        sectionId: 'ord',
        title: 'Ord som är bra att känna till',
        paragraphs: [],
        points: [
          '**RBM** och **RCS for Business**: två namn på samma sak, RCS från företag.',
          '**Agent**: företagets registrerade avsändare.',
          '**Partner**: företaget som är registrerat hos Google och skickar åt varumärket.',
          '**Lansering**: godkännandet hos en operatör, som krävs innan avsändaren når dess kunder.',
          '**A2P och P2A**: meddelanden som företaget startar, och samtal som kunden startar.',
        ],
        sources: ['partner-registration', 'launch-approval'],
      },
    ],
  },
  {
    title: 'Vad ska du jämföra när du väljer RCS-leverantör?',
    slug: 'valja-rcs-leverantor',
    category: 'Företag',
    description:
      'Jämför pris per meddelande och nivå, fasta avgifter, vilka svenska operatörer avsändaren är lanserad hos, hur sms-reserven fungerar och vad som ingår i registreringen. Här är frågorna att ställa innan du väljer.',
    keywords: ['rcs leverantör', 'välja rcs leverantör', 'rcs leverantör sverige', 'jämföra rcs', 'rcs pris jämförelse', 'bästa rcs'],
    replaces: ['rcs-upphandling-fragor'],
    sections: [
      {
        sectionId: 'pris',
        title: 'Pris',
        paragraphs: ['RCS debiteras per meddelande, och priset beror på nivå och mottagarens operatör. Be om priset per nivå, inte bara ett pris "från".'],
        points: [
          'Vad kostar Basic, Single och Conversation hos varje svensk operatör?',
          'Finns det månadsavgift, startavgift eller bindningstid?',
          'Vad kostar ett sms som skickas som reserv, och hur räknas långa sms?',
        ],
        sources: ['billing-faq', 'bandwidth-sms'],
      },
      {
        sectionId: 'rackvidd',
        title: 'Räckvidd',
        paragraphs: ['En avsändare når bara kunder hos de operatörer där den är lanserad. Vissa operatörer sköter lanseringen själva och kan kräva ett eget avtal med leverantören.'],
        points: [
          'Hos vilka svenska operatörer kan leverantören lansera avsändaren?',
          'Går det att se i förväg hur många i en lista som kan ta emot RCS?',
          'Skickas ett sms automatiskt till den som saknar RCS?',
        ],
        sources: ['launch-overview', 'capabilities'],
      },
      {
        sectionId: 'registrering',
        title: 'Registrering och avsändare',
        paragraphs: ['Användningsfallet och regionen där avsändaren lagrar sina data går inte att ändra i efterhand, så de ska väljas rätt från början.'],
        points: [
          'Ingår registrering, verifiering och lansering, och hur lång tid brukar det ta?',
          'I vilken region lagras avsändarens data?',
          'Vem äger avsändaren om ni byter leverantör?',
        ],
        sources: ['agent', 'verification', 'use-cases'],
      },
      {
        sectionId: 'verktyg',
        title: 'Verktyg och data',
        paragraphs: [],
        points: [
          'Finns ett webbverktyg för den som inte vill programmera, och ett API för den som vill?',
          'Kommer leveransrapporter, läsrapporter och kundsvar till en webhook?',
          'Hur länge sparas detaljer per meddelande, och vilken statistik finns kvar efteråt?',
          'Finns ett personuppgiftsbiträdesavtal, och var behandlas uppgifterna?',
        ],
        sources: ['webhooks', 'rcsdirekt-api', 'imy-legal-basis'],
      },
    ],
  },
  {
    title: 'Hur använder företag RCS? Exempel per bransch',
    slug: 'rcs-exempel-bransch',
    category: 'Företag',
    description:
      'Företag använder RCS för besked kunden väntar på, som orderbekräftelser och påminnelser, och för erbjudanden med bild och knapp. Här är exempel från e-handel, restaurang och nöje, utbildning och verkstad.',
    keywords: ['rcs exempel', 'rcs kampanj', 'rcs marknadsföring', 'rcs e-handel', 'rcs restaurang', 'rcs användningsområden'],
    replaces: ['rcs-marknadsforing', 'rcs-e-handel', 'rcs-kampanjplan', 'rcs-restaurang-cafe', 'rcs-bokningspaminnelser', 'rcs-leveransnotiser'],
    sections: [
      {
        sectionId: 'oversikt',
        title: '',
        paragraphs: [
          'Två sorters utskick återkommer. Det ena är besked om något kunden redan har gjort, som ett köp eller en bokning. Det andra är erbjudanden till kunder som har sagt ja till reklam. Avsändaren registreras för det ena, det andra eller båda.',
        ],
        points: [],
        sources: ['use-cases'],
      },
      {
        sectionId: 'e-handel',
        title: 'E-handel',
        paragraphs: [],
        points: [
          'Orderbekräftelse med en knapp för att följa leveransen.',
          'Påminnelse om en övergiven varukorg med bild på varan.',
          'Kampanj med flera varor i en karusell, ett kort per vara.',
        ],
        sources: ['use-cases', 'cards'],
      },
      {
        sectionId: 'kampanj',
        title: 'Ett svenskt exempel: Black Friday',
        paragraphs: [
          'Refunder skickade över 100 000 meddelanden under Black Friday 2025. Den som kunde ta emot RCS fick ett meddelande med flera erbjudanden, bilder och knappar, och övriga fick sms. Leverantören Rule redovisar en öppningsgrad på 90 procent, en siffra som kommer från leverantören och inte från en oberoende mätning.',
        ],
        points: [],
        sources: ['rule-refunder'],
      },
      {
        sectionId: 'restaurang',
        title: 'Restaurang, nöje och bokning',
        paragraphs: [],
        points: [
          'Bokningsbekräftelse med knappar för att lägga in tiden i kalendern och visa vägen.',
          'Påminnelse dagen före, med svarsknappar för att bekräfta eller boka om.',
          'Veckans erbjudande till kundklubben, med en kod att visa i kassan.',
        ],
        sources: ['features', 'use-cases'],
      },
      {
        sectionId: 'utbildning',
        title: 'Utbildning',
        paragraphs: [
          'Ett utbildningsföretag kan skicka ett kundcase som ett kort, med svarsknappar för att få ett liknande upplägg, se liknande kurser eller bli kontaktad. Kursutbudet visas som en karusell, och svaren kommer direkt till säljarna.',
        ],
        points: [],
        sources: ['cards', 'features'],
      },
      {
        sectionId: 'verkstad',
        title: 'Verkstad och service',
        paragraphs: [],
        points: [
          'Tjänster som en karusell, med en knapp för att boka tid.',
          'Besked när bilen är klar, med en knapp för att ringa verkstaden.',
          'Påminnelse om service eller däckbyte vid rätt tid på året.',
        ],
        sources: ['features', 'cards'],
      },
      {
        sectionId: 'prova',
        title: 'Prova själv',
        paragraphs: ['På startsidan finns [exempel du kan trycka dig igenom](/#exempel), byggda på våra kunders upplägg.'],
        points: [],
        sources: ['features'],
      },
    ],
  },
  {
    title: 'Kan du skicka RCS från ditt e-handels- eller CRM-system?',
    slug: 'rcs-klaviyo-rule-shopify',
    category: 'Teknik',
    description:
      'Flera system för e-post och sms har lagt till RCS, till exempel Klaviyo och Rule. Har ditt system inte stöd kopplar du in det via ett API och webhooks.',
    keywords: ['rcs klaviyo', 'rcs rule', 'rcs shopify', 'rcs crm', 'rcs integration', 'skicka rcs från system'],
    replaces: [],
    sections: [
      {
        sectionId: 'forklaring',
        title: '',
        paragraphs: [
          'Det beror på vilket system du har. En del system för marknadsföring har RCS inbyggt, med sms som reserv. Andra system kopplas till en RCS-leverantör via ett API, så att utskicken startar när något händer i systemet.',
        ],
        points: [],
        sources: ['klaviyo-rcs', 'rcsdirekt-api'],
      },
      {
        sectionId: 'klaviyo',
        title: 'Klaviyo',
        paragraphs: [
          'När en RCS-agent är aktiv i Klaviyo blir RCS standard för textmeddelanden i de länder där agenten finns, i både kampanjer och flöden. Den som inte kan ta emot RCS får sms i stället, och det går att skapa ett segment med bara RCS-mottagare.',
        ],
        points: [],
        sources: ['klaviyo-rcs'],
      },
      {
        sectionId: 'rule',
        title: 'Rule',
        paragraphs: [
          'Rule skickar RCS med sms som reserv och har gjort det för stora svenska utskick, till exempel Refunders under Black Friday 2025.',
        ],
        points: [],
        sources: ['rule-refunder'],
      },
      {
        sectionId: 'api',
        title: 'Webbutik, bokningssystem och egna system',
        paragraphs: [
          'Har systemet inget inbyggt stöd för RCS, till exempel en webbutik eller ett bokningssystem, kopplar du in det via API. Systemet skickar ett anrop när en order läggs eller en tid bokas, och leveransrapporter, läsrapporter och kundens svar kommer tillbaka till en webhook. Hur det fungerar står på sidan [För utvecklare](/utvecklare).',
        ],
        points: [],
        sources: ['rcsdirekt-api', 'webhooks'],
      },
      {
        sectionId: 'tank-pa',
        title: 'Det här är bra att tänka på',
        paragraphs: [],
        points: [
          'Avsändaren registreras för ett användningsfall. Ska ett system skicka reklam och ett annat orderbesked behöver användningsfallet täcka båda.',
          'Bestäm vilket system som äger samtycket och avregistreringarna, så att den som svarar STOP inte får meddelanden från ett annat system.',
          'Kunden kan svara i tråden. Bestäm vem som läser svaren.',
        ],
        sources: ['use-cases', 'launch-approval', 'receive'],
      },
    ],
  },
  {
    title: 'Är RCS dyrare än SMS?',
    slug: 'ar-rcs-dyrare-an-sms',
    category: 'Företag',
    description:
      'Ett RCS-meddelande kan kosta mer än ett kort sms, men ett långt sms delas upp i flera delar som var och en kostar. Vad som blir billigast beror på hur långa och rika meddelandena är.',
    keywords: ['är rcs dyrare än sms', 'rcs pris jämfört med sms', 'rcs vs sms kostnad', 'kostar rcs mer än sms', 'rcs eller sms pris'],
    replaces: ['rcs-kostnad-reservkanal'],
    sections: [
      {
        sectionId: 'forklaring',
        title: '',
        paragraphs: [
          'RCS och sms räknas olika. Ett sms debiteras per del om 160 tecken, och ett långt sms blir flera delar. Ett RCS-meddelande debiteras per meddelande, efter nivå, oavsett hur långt det är inom nivån.',
        ],
        points: [],
        sources: ['bandwidth-sms', 'billing-faq'],
      },
      {
        sectionId: 'nivaer',
        title: 'Så räknas RCS',
        paragraphs: ['Listpriserna står på [Priser](/priser).'],
        points: [
          '**Basic**: ren text upp till 160 tecken.',
          '**Single**: bild, knappar eller längre text, som ett enda meddelande.',
          '**Conversation**: när kunden svarar, och sedan alla meddelanden i 24 timmar.',
        ],
        sources: ['billing-faq', 'rcsdirekt-prices'],
      },
      {
        sectionId: 'sms',
        title: 'Så räknas sms',
        paragraphs: [
          'Ett sms rymmer 160 tecken, eller 70 om texten har emojier eller andra tecken utanför den vanliga teckenuppsättningen. Ett längre meddelande delas upp i delar om 153 respektive 67 tecken, och varje del debiteras.',
        ],
        points: [],
        sources: ['bandwidth-sms'],
      },
      {
        sectionId: 'rakna',
        title: 'Räkna på ditt utskick',
        paragraphs: ['Gör en jämförelse med era egna meddelanden och priser:'],
        points: [
          'Hur långa är meddelandena, och hur många sms-delar blir de?',
          'Vilken RCS-nivå blir det: Basic, Single eller Conversation?',
          'Hur stor andel av mottagarna kan ta emot RCS? Resten får sms som reserv, och de betalar du som sms.',
        ],
        sources: ['bandwidth-sms', 'billing-faq', 'capabilities'],
      },
      {
        sectionId: 'mer',
        title: 'Läs mer',
        paragraphs: ['Mer om priserna i [Vad kostar RCS?](/blogg/vad-kostar-rcs), och om reserven i [Vad händer om mottagaren saknar RCS?](/blogg/mottagare-utan-rcs).'],
        points: [],
        sources: ['rcsdirekt-prices'],
      },
    ],
  },
  {
    title: 'Är RCS från företag säkert?',
    slug: 'ar-rcs-fran-foretag-sakert',
    category: 'Grunder',
    description:
      'Ett RCS-meddelande från ett verifierat företag visar namn, logotyp och en bock, och bocken går inte att förfalska. Meddelandet är krypterat på vägen men inte end-to-end-krypterat, så känsliga uppgifter hör inte hemma där.',
    keywords: ['är rcs säkert', 'rcs säkerhet', 'rcs bedrägeri', 'rcs kryptering företag', 'falska rcs meddelanden'],
    replaces: ['ar-rcs-sakert'],
    sections: [
      {
        sectionId: 'verifiering',
        title: 'Verifieringen visar vem som skriver',
        paragraphs: [
          'En verifierad avsändare har en bock efter namnet, och i profilen står vem som har verifierat den. Bocken går inte att lägga till för hand. Ett vanligt sms visar ingen verifiering alls, och avsändarnamnet i ett sms kan förfalskas.',
        ],
        points: [],
        sources: ['business', 'verification'],
      },
      {
        sectionId: 'kryptering',
        title: 'Krypterat på vägen, men inte end-to-end',
        paragraphs: [
          'Meddelanden från företag är krypterade mellan företaget och Googles servrar och mellan servrarna och telefonen. Google söker igenom dem efter skadligt innehåll, och leverantören och ibland operatören kan komma åt innehållet. Privata RCS-chattar kan däremot vara end-to-end-krypterade.',
        ],
        points: [],
        sources: ['how-it-works', 'business', 'security'],
      },
      {
        sectionId: 'kanna-igen',
        title: 'Så känner du igen ett falskt meddelande',
        paragraphs: [],
        points: [
          'Saknas bocken, eller står ett telefonnummer i stället för företagets namn, är det inte en verifierad avsändare.',
          'Ett företag kan aldrig vara med i en gruppchatt. En gruppinbjudan som påstår sig komma från ett företag är troligen ett bedrägeriförsök.',
          'Be om betalning eller kortuppgifter i ett meddelande? Kontrollera hellre på företagets webbplats eller i dess app.',
          'Avsändaren kan blockeras och rapporteras som skräp direkt i meddelandeappen.',
        ],
        sources: ['business', 'apple'],
      },
      {
        sectionId: 'foretag',
        title: 'För dig som skickar',
        paragraphs: [
          'Skicka aldrig lösenord, personnummer eller hälsouppgifter i ett RCS-meddelande. Länka i stället till inloggade sidor. Använd samma namn som kunden känner igen från butiken eller webbplatsen, så att verifieringen gör nytta.',
        ],
        points: [],
        sources: ['business', 'practice'],
      },
    ],
  },
  {
    title: 'Hur många når RCS i Sverige? Siffror från våra utskick',
    slug: 'rcs-statistik-sverige',
    category: 'Företag',
    description:
      'I våra utskick i början av december 2026 levererades 44 procent av meddelandena till giltiga svenska nummer som RCS. 62 procent av de levererade öppnades. Underlaget är litet, och vi uppdaterar siffrorna när det växer.',
    keywords: ['rcs statistik sverige', 'hur många har rcs', 'rcs räckvidd sverige', 'andel rcs sverige', 'rcs öppningsgrad', 'rcs leveransgrad'],
    replaces: [],
    sections: [
      {
        sectionId: 'siffrorna',
        title: 'Siffrorna',
        paragraphs: [
          'Från 30 november till 2 december 2026 gick 218 RCS-meddelanden via rcsdirekt.se till giltiga svenska mobilnummer, nästan alla i ett utskick den 1 december. Meddelanden som stoppades av fel i vår egen uppsättning, avbröts eller gick till ogiltiga nummer är inte med.',
        ],
        points: [
          '**Levererade som RCS:** 95 av 218, alltså 44 procent.',
          '**Kunde inte tas emot som RCS:** 123 av 218, alltså 56 procent.',
          '**Öppnade:** 59 av de 95 levererade, alltså 62 procent.',
          '**Tryckte på en länk:** 5 av de 95 levererade, alltså 5 procent.',
        ],
        sources: ['rcsdirekt-statistik'],
      },
      {
        sectionId: 'tolka',
        title: 'Så ska siffrorna läsas',
        paragraphs: [
          'Underlaget är litet och kommer nästan helt från ett och samma utskick, så siffrorna visar en storleksordning och inte läget för alla svenska mobiler. Mottagarna i ett annat utskick kan ha andra telefoner och operatörer.',
          'Att ett meddelande inte kunde tas emot som RCS betyder att numret inte kunde nås med RCS från avsändaren just då. Det kan bero på att telefonen saknar RCS, att RCS är avstängt eller att avsändaren inte är lanserad hos mottagarens operatör.',
          'Andelen öppnade är en lägsta nivå, eftersom mottagaren kan stänga av läskvitton.',
        ],
        points: [],
        sources: ['rcsdirekt-statistik', 'events', 'business'],
      },
      {
        sectionId: 'varfor',
        title: 'Varför når RCS inte alla?',
        paragraphs: [
          'På iPhone kräver RCS iOS 18 och en operatör som har öppnat för det. I december 2026 har Tele2 och Comviq öppnat för RCS på iPhone, medan Tre och Hallon bara har det i en testversion och Telia och Telenor inte har bekräftat något. Läs mer i [RCS på iPhone i Sverige](/blogg/svenska-operatorer-oppnar-rcs-pa-iphone).',
        ],
        points: [],
        sources: ['apple', 'tele2-rcs', 'comviq-rcs', 'tre-hallon-ios-27-3'],
      },
      {
        sectionId: 'betyder',
        title: 'Vad det betyder för dig som skickar',
        paragraphs: [
          'Räkna med att en stor del av mottagarna inte nås med RCS i dag. Lägg till sms som reserv om alla ska få beskedet, och kontrollera listan i förväg för att se fördelningen.',
        ],
        points: [],
        sources: ['capabilities', 'rcsdirekt-api'],
      },
    ],
  },
  {
    title: 'Vad betyder Textmeddelande • RCS på iPhone?',
    slug: 'textmeddelande-rcs-iphone',
    category: 'Mobil & operatörer',
    description:
      'Det betyder att samtalet går via RCS. Står det Textmeddelande • SMS går det som vanligt sms, och står det iMessage går det via Apples egen tjänst.',
    keywords: ['textmeddelande rcs', 'textmeddelande • rcs', 'textmeddelande rcs iphone', 'vad betyder rcs på iphone', 'rcs meddelande iphone'],
    replaces: ['rcs-meddelandekanal', 'rcs-iphone-grona-bubblor'],
    sections: [
      {
        sectionId: 'forklaring',
        title: '',
        paragraphs: [
          'Texten står i skrivfältet längst ned i samtalet och visar vilken kanal meddelandet skickas med. RCS och sms visas båda i gröna bubblor, så färgen säger inget om kanalen. Blå bubblor är iMessage, som bara fungerar mellan Apple-enheter.',
        ],
        points: [],
        sources: ['apple-channels'],
      },
      {
        sectionId: 'kanaler',
        title: 'De tre kanalerna',
        paragraphs: [],
        points: [
          '**iMessage**: blå bubblor, mellan Apple-enheter.',
          '**Textmeddelande • RCS**: gröna bubblor, med bilder i bättre kvalitet, läskvitton och skrivindikator.',
          '**Textmeddelande • SMS**: gröna bubblor, vanliga sms och mms.',
        ],
        sources: ['apple-channels', 'apple'],
      },
      {
        sectionId: 'sms-i-stallet',
        title: 'Varför står det SMS i stället för RCS?',
        paragraphs: [],
        points: [
          'RCS är avstängt. Slå på det under Inställningar, Appar, Meddelanden och RCS-meddelanden.',
          'Telefonen har en äldre iOS än version 18.',
          'Din eller mottagarens operatör har inte öppnat för RCS på iPhone.',
          'Mottagaren saknar RCS, till exempel på en äldre telefon.',
        ],
        sources: ['apple', 'apple-carriers'],
      },
      {
        sectionId: 'foretag',
        title: 'Meddelanden från företag',
        paragraphs: [
          'Ett företag som skickar RCS visas med namn och logotyp överst i samtalet. Det går att stänga av RCS-meddelanden från företag under samma inställning. Mer om hur de ser ut står i [Vad skiljer RCS från företag på iPhone och Android?](/blogg/rcs-iphone-android-skillnader).',
        ],
        points: [],
        sources: ['apple'],
      },
    ],
  },
  {
    title: 'Vad är RCS-chatt, och hur slår du på det?',
    slug: 'rcs-chatt',
    category: 'Grunder',
    description:
      'RCS-chatt är det som Google Meddelanden kallar RCS: chatt via wifi eller mobildata, med bilder i bättre kvalitet, läskvitton och skrivindikator. Du slår på det under RCS-chattar i appens inställningar, och på iPhone under RCS-meddelanden.',
    keywords: ['rcs chatt', 'rcs-chatt', 'rsc chatt', 'vad är rcs chatt', 'aktivera rcs chatt', 'rcs chattar'],
    replaces: ['aktivera-rcs', 'begrepp-rcs-chatt'],
    sections: [
      {
        sectionId: 'forklaring',
        title: '',
        paragraphs: [
          'RCS-chattar fungerar bara när alla i samtalet har RCS. Annars skickas meddelandet som sms eller mms. Chattarna tillhandahålls av Google eller av din operatör.',
        ],
        points: [],
        sources: ['chat'],
      },
      {
        sectionId: 'android',
        title: 'Slå på RCS-chatt på Android',
        paragraphs: [],
        points: [
          'Öppna Google Meddelanden.',
          'Tryck på din profilbild och välj Messages-inställningar.',
          'Tryck på RCS-chattar och slå på Aktivera RCS-chattar.',
        ],
        sources: ['business', 'chat'],
      },
      {
        sectionId: 'iphone',
        title: 'Slå på RCS på iPhone',
        paragraphs: [
          'Öppna Inställningar, välj Appar, Meddelanden och RCS-meddelanden, och slå på det. Det kräver iOS 18 och en operatör som har öppnat för RCS på iPhone. Det kan dröja en stund innan det fungerar.',
        ],
        points: [],
        sources: ['apple'],
      },
      {
        sectionId: 'status',
        title: 'Vad betyder statusen?',
        paragraphs: [],
        points: [
          '**Ansluten**: RCS-chatt fungerar.',
          '**Stöds inte av operatören**: din operatör har inte öppnat för RCS.',
          '**Väntar på nytt försök** i mer än 30 minuter: Google har problem att verifiera ditt nummer.',
        ],
        sources: ['chat'],
      },
      {
        sectionId: 'mer',
        title: 'Läs mer',
        paragraphs: ['Hur det ser ut hos de svenska operatörerna står i [Vilka svenska operatörer stöder RCS?](/blogg/rcs-sverige-operatorer).'],
        points: [],
        sources: ['chat'],
      },
    ],
  },
]

// The news on iPhone: the date it was last checked (nothing had changed since November), and the
// text an iPhone shows in the input field, as screenshots from iOS 26 show it.
const NEWS_SLUG = 'svenska-operatorer-oppnar-rcs-pa-iphone'
const NEWS_REPLACEMENTS: [string, string][] = [
  [
    'Sammanställningen gäller november 2026 och uppdateras när fler operatörer öppnar för RCS.',
    'Sammanställningen kontrollerades senast den 4 december 2026 och uppdateras när fler operatörer öppnar för RCS.',
  ],
  ['där det står RCS-meddelande när samtalet går som RCS.', 'där det står Textmeddelande • RCS när samtalet går som RCS.'],
]
const fixNews = (text: string) => NEWS_REPLACEMENTS.reduce((acc, [from, to]) => acc.split(from).join(to), text)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  const findSource = async (id: string) =>
    (await payload.find({ collection: 'kallor', where: { sourceId: { equals: id } }, depth: 0, limit: 1, req })).docs[0]?.id
  const findArticle = async (slug: string) =>
    (await payload.find({ collection: 'artiklar', where: { slug: { equals: slug } }, depth: 0, limit: 1, req })).docs[0] as
      | { id: number; archived?: boolean; sections: { paragraphs?: { text: string }[] }[] }
      | undefined
  for (const source of SOURCES) {
    if (await findSource(source.sourceId)) continue
    await payload.create({ collection: 'kallor', req, context, data: source as never })
  }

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
    }
    for (const slug of replaces) {
      const old = await findArticle(slug)
      if (old?.archived) await payload.update({ collection: 'artiklar', id: old.id, req, context, data: { replacedBy: doc!.id } as never })
    }
  }

  // Last, without skipRebuild, so one site build picks up everything above.
  const news = await findArticle(NEWS_SLUG)
  if (news) {
    const sections = news.sections.map((section) => ({
      ...section,
      paragraphs: (section.paragraphs ?? []).map((row) => ({ ...row, text: fixNews(row.text) })),
    }))
    await payload.update({ collection: 'artiklar', id: news.id, req, data: { sections } as never })
  }
  payload.logger.info('Migration: articles for AI search created.')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: remove the articles in the CMS if they are ever not wanted.
}
