import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { triggerSiteRebuild } from '../lib/rebuild'

// Content change: nine articles for what people type into Google about RCS (the owner's mapping
// from Google's search suggestions, December 2026): business messages seen by the recipient,
// troubleshooting, turning RCS off, cost, changing phone, symbols, iMessage, mass sending and
// content rules. Facts come from Google's, Apple's and the carriers' help pages, read on
// 5 December 2026. Hidden articles on the same topics now lead to the new ones.
const PUBLISHED = '2026-12-05'

export const SOURCES = [
  {
    sourceId: 'google-rcs-settings',
    title: 'Google Messages: Inställningar för RCS-chattar',
    url: 'https://support.google.com/messages/answer/7189714?hl=sv',
    finding:
      'RCS slås av och på under Messages-inställningar och RCS-chattar. Statusen är Ansluten, Ansluter, Problem med att ansluta eller Stöds inte. Google avråder från att slå av och på RCS ofta, eftersom du då tas bort från gruppchattar, och har en webbportal för att stänga av RCS för ett nummer när telefonen inte finns kvar.',
    implication: 'Det är Googles egna steg för Android. Menyernas namn kan skilja sig något mellan versioner av appen.',
  },
  {
    sourceId: 'google-rcs-troubleshoot',
    title: 'Google Messages: Felsöka RCS-chattar',
    url: 'https://support.google.com/messages/answer/9363493?hl=sv',
    finding:
      'För RCS ska Google Meddelanden vara standardapp och uppdaterad, och datauppkopplingen ska fungera. RCS kräver Android 5.0 eller senare, och alla i ett samtal måste ha RCS påslaget.',
    implication: 'De flesta problem med RCS på Android gäller inställningar, uppkoppling eller operatören.',
  },
  {
    sourceId: 'google-business-contact',
    title: 'Google Messages: Kontakta företag i RCS-chattar',
    url: 'https://support.google.com/messages/answer/17044825?hl=sv',
    finding:
      'Företagets telefonnummer, e-post och webbplats visas när du trycker på företagets namn och logotyp. RCS-chattar med företag finns bara i appen Google Meddelanden och kräver att operatören stöder dem.',
    implication: 'Den som undrar om ett meddelande är äkta kan kontrollera företagets uppgifter i profilen.',
  },
  {
    sourceId: 'google-business-consent',
    title: 'Google Messages: Samtycke till RCS-meddelanden från företag',
    url: 'https://support.google.com/messages/answer/17045422?hl=sv',
    finding:
      'Företag måste ha ditt uttryckliga samtycke för att skicka RCS-meddelanden till dig, och meddelanden utan samtycke kan rapporteras som spam. Alla företag tar inte emot svar.',
    implication: 'Googles regel gäller utöver marknadsföringslagen.',
  },
  {
    sourceId: 'google-delete',
    title: 'Google Messages: Arkivera eller radera konversationer',
    url: 'https://support.google.com/messages/answer/7028817?hl=sv',
    finding: 'Du raderar en konversation genom att trycka länge på den och välja Radera. Enligt sidan går det inte att återställa.',
    implication: 'En annan hjälpsida från Google beskriver en papperskorg med 30 dagar, så det beror på appens version.',
  },
  {
    sourceId: 'google-trash',
    title: 'Google Messages: Papperskorgen',
    url: 'https://support.google.com/messages/answer/16962293?hl=sv',
    finding: 'En konversation som flyttas till papperskorgen kan återställas i 30 dagar innan Google Meddelanden raderar den för gott.',
    implication: 'Gäller de versioner av appen som har papperskorgen.',
  },
  {
    sourceId: 'google-e2ee',
    title: 'Google Messages: End-to-end-kryptering',
    url: 'https://support.google.com/messages/answer/10262381?hl=sv',
    finding:
      'När ett samtal är end-to-end-krypterat står det RCS-chatt med och kontaktens namn, och ett lås visas på skicka-knappen och vid tidsstämpeln. Sidan säger att bara Google Meddelanden har stöd för end-to-end-krypterad RCS.',
    implication: 'Apples sidor beskriver krypterad RCS på iPhone från iOS 26.5, så Googles sida är äldre på den punkten.',
  },
  {
    sourceId: 'google-sms-mms-rcs',
    title: 'Google Messages: Sms, mms och RCS',
    url: 'https://support.google.com/messages/answer/13508703?hl=sv',
    finding: 'Sms går via operatörens nät och inte via mobildata eller wifi. Mms använder mobildata och fungerar inte över wifi. RCS går över wifi och mobildata.',
    implication: 'Därför följer kostnaden för RCS din data och inte ditt sms-pris.',
  },
  {
    sourceId: 'google-iphone-to-android',
    title: 'Google Messages: Byta från iPhone till Android',
    url: 'https://support.google.com/messages/answer/6156081?hl=sv',
    finding: 'Stäng av iMessage innan du tar ut SIM-kortet ur din iPhone, annars kan sms och mms fortsätta att gå till den gamla iPhonen.',
    implication: 'Gäller den som byter från iPhone till Android.',
  },
  {
    sourceId: 'google-switch-app',
    title: 'Google Messages: Byta meddelandeapp eller operativsystem',
    url: 'https://support.google.com/messages/answer/10252671?hl=sv',
    finding:
      'När du eller kontakten byter meddelandeapp eller operativsystem kan vissa meddelanden först saknas eller komma fram oläsliga och krypterade. Har du bytt app och inte får meddelanden kan du behöva stänga av RCS-chattar.',
    implication: 'Problemet brukar gå över när bytet är klart, men RCS kan behöva stängas av i den gamla appen.',
  },
  {
    sourceId: 'google-dual-sim',
    title: 'Google Messages: Byta SIM-kort i en konversation',
    url: 'https://support.google.com/messages/answer/17389269?hl=sv',
    finding: 'I en telefon med två SIM-kort byter du SIM-kort i ett samtal genom att trycka länge på textrutan och välja Byt SIM-kort.',
    implication: 'Gäller telefoner med två SIM-kort.',
  },
  {
    sourceId: 'google-samsung',
    title: 'Google Messages: RCS på Samsung-telefoner',
    url: 'https://support.google.com/messages/answer/10324785?hl=sv',
    finding: 'Google Meddelanden erbjuder RCS-chattar på Samsung-telefoner och är förinstallerad och standardapp på utvalda Samsung-modeller.',
    implication: 'Vilka modeller som har appen som standard framgår inte av sidan.',
  },
  {
    sourceId: 'apple-rcs-encryption',
    title: 'Apple: iMessage, RCS och sms på iPhone',
    url: 'https://support.apple.com/sv-se/104972',
    finding:
      'iMessage har bland annat dokument, tapback, texteffekter och meddelandeeffekter och visas i blå bubblor. RCS har foton och videor i hög upplösning, länkar, leveranskvitton, läskvitton och skrivindikator och visas i gröna bubblor. End-to-end-krypterad RCS (beta) finns från iOS 26.5 när alla i samtalet har operatörer som stöder det. Aktiveringen av RCS kan dröja några timmar.',
    implication: 'Apples sida är uppdaterad i maj 2026 och nyare än Googles om kryptering mellan iPhone och Android.',
  },
  {
    sourceId: 'apple-imessage-deregister',
    title: 'Apple: Avregistrera iMessage',
    url: 'https://support.apple.com/sv-se/102455',
    finding: 'Har du bytt till en telefon som inte är från Apple och inte får sms eller mms kan du behöva avregistrera numret från iMessage, vilket går att göra på Apples webbplats.',
    implication: 'Sidan gäller bara iMessage. Apple har ingen motsvarande sida för RCS.',
  },
  {
    sourceId: 'apple-delete',
    title: 'Apple: Radera meddelanden och konversationer på iPhone',
    url: 'https://support.apple.com/sv-se/guide/iphone/iph2c9c4bfcb/ios',
    finding: 'Du raderar en konversation genom att hålla på den och trycka på Radera. Det påverkar bara dina Apple-enheter med samma Apple-konto, och det raderade ligger kvar i Senast raderade i upp till 30 dagar.',
    implication: 'Att radera tar inte bort meddelandet hos den du skrev med.',
  },
  {
    sourceId: 'apple-unsend',
    title: 'Apple: Ångra och redigera meddelanden på iPhone',
    url: 'https://support.apple.com/sv-se/guide/iphone/iphe67195653/ios',
    finding: 'Sms, mms och RCS-meddelanden går inte att redigera eller dra tillbaka.',
    implication: 'Det gäller bara iMessage att ett meddelande kan ångras.',
  },
  {
    sourceId: 'apple-spam',
    title: 'Apple: Blockera och rapportera meddelanden på iPhone',
    url: 'https://support.apple.com/sv-se/guide/iphone/iph3f94d910d/ios',
    finding: 'Skräp rapporteras med Rapportera spam och Radera och rapportera spam, men inte efter att du har svarat. En avsändare blockeras under Information och Blockera kontakt, och den blockerade får inte veta det.',
    implication: 'För sms, mms och RCS kan uppgifter delas med operatören, beroende på operatör och land.',
  },
  {
    sourceId: 'apple-read-receipts',
    title: 'Apple: Läskvittenser på iPhone',
    url: 'https://support.apple.com/sv-se/guide/iphone/iph5e713a045/ios',
    finding: 'Läskvittenser slås av och på under Inställningar, Appar, Meddelanden och Skicka läskvittenser, och kan också ställas in för en enskild kontakt.',
    implication: 'Inställningen gäller meddelanden på iPhone i allmänhet.',
  },
  {
    sourceId: 'hallon-rcs',
    title: 'Hallon: RCS',
    url: 'https://www.hallon.se/rcs',
    finding: 'RCS skickas via internet och använder wifi eller mobildata. Det tillkommer ingen separat avgift för RCS.',
    implication: 'Gäller Hallons abonnemang.',
  },
  {
    sourceId: 'hallon-villkor',
    title: 'Hallon: Villkor för RCS, från 9 december 2026',
    url: 'https://www.hallon.se/cms/media/c5qkf1cg/hallon_tjanstevillkor_tillganglig.pdf',
    finding:
      'RCS-meddelanden använder data ur din dataplan om inte annat framgår av prislistan, och meddelanden som går som sms eller mms debiteras som sådana.',
    implication: 'Villkoren gäller från 9 december 2026.',
  },
  {
    sourceId: 'google-card-reference',
    title: 'Google RCS for Business: Fält i meddelanden',
    url: 'https://developers.google.com/business-communications/rcs-business-messaging/reference/rest/v1/phones.agentMessages',
    finding: 'Ett korts rubrik får vara högst 200 tecken och beskrivningen högst 2 000 tecken. Ett kort har högst fyra förslag.',
    implication: 'Det är tekniska gränser. Kortare text fungerar oftast bättre i mobilen.',
  },
  {
    sourceId: 'rbm-troubleshooting',
    title: 'Google RCS for Business: Felsökning',
    url: 'https://developers.google.com/business-communications/rcs-business-messaging/support/overview/troubleshooting',
    finding:
      'Ändras visningsnamn, beskrivning, färg, logotyp, banner, kontaktuppgifter eller länkar till integritetspolicy och villkor tar Googles support avsändaren ur drift tills den har skickats in igen. Debiteringskategori, användningsfall och varumärke ändras av Googles support.',
    implication: 'Planera ändringar i avsändarens profil, eftersom avsändaren inte kan skicka medan den granskas igen.',
  },
  {
    sourceId: 'pts-2026',
    title: 'PTS: Nya regler ska stoppa sms- och telefonbedrägerier',
    url: 'https://www.pts.se/nyheter-och-pressmeddelanden/nya-regler-ska-stoppa-sms--och-telefonbedragerier/',
    finding:
      'Riksdagen beslutade den 11 juni 2026 att operatörer ska stoppa samtal och meddelanden som kan antas användas för bedrägerier, bedömt på trafikmönster och inte på innehållet. Lagen gäller från 1 augusti 2026, och PTS tar fram föreskrifter för sms med målet att de ska börja gälla i början av 2027.',
    implication: 'Reglerna riktar sig mot operatörerna. Företag som skickar sms påverkas genom att avvikande trafik kan stoppas.',
  },
]

type Section = { sectionId: string; title: string; paragraphs: string[]; points: string[]; sources: string[] }
type Article = { title: string; slug: string; category: string; description: string; keywords: string[]; replaces: string[]; sections: Section[] }

export const ARTICLES: Article[] = [
  {
    title: 'Fick du ett RCS-meddelande från ett företag? Så vet du att det är äkta',
    slug: 'rcs-fran-foretag-akta',
    category: 'Grunder',
    description:
      'Ett äkta RCS-meddelande från ett företag visar företagets namn, logotyp och en verifieringsbock i stället för ett telefonnummer. Så kontrollerar du avsändaren, svarar STOP eller blockerar den.',
    keywords: ['rcs meddelande från företag', 'rcs business messages', 'rcs företagsmeddelande', 'är rcs meddelande bluff', 'rcs business chat', 'stänga av rcs företagsmeddelanden'],
    replaces: ['rcs-foretagsmeddelanden-iphone', 'rcs-blockera-foretag'],
    sections: [
      {
        sectionId: 'kanns-igen',
        title: '',
        paragraphs: [
          'Ett RCS-meddelande från ett företag kommer i telefonens vanliga meddelandeapp men ser annorlunda ut än ett sms. Överst i samtalet står företagets namn och logotyp, och efter namnet finns en bock som visar att avsändaren är verifierad. Där ett sms visar ett nummer eller ett avsändarnamn visar RCS företagets namn och en kort beskrivning.',
        ],
        points: [],
        sources: ['business'],
      },
      {
        sectionId: 'kontrollera',
        title: 'Så kontrollerar du avsändaren',
        paragraphs: [
          'I Google Meddelanden visar bocken att Google, din operatör eller en annan leverantör har bekräftat företagets identitet. Tryck på företagets namn och sedan på Information för att se profilen. Där står Verifierad, och där finns företagets telefonnummer, e-post och webbplats, integritetspolicy och användarvillkor.',
        ],
        points: [
          'Saknas bocken, eller står ett telefonnummer där företagets namn borde stå, är det inte en verifierad avsändare.',
          'Ett företag kan inte vara med i en gruppchatt. En gruppinbjudan som påstår sig komma från ett företag är troligen ett bedrägeriförsök.',
          'Ber meddelandet om betalning eller kortuppgifter, gå hellre in på företagets egen webbplats eller app.',
        ],
        sources: ['business', 'google-business-contact'],
      },
      {
        sectionId: 'samtycke',
        title: 'Måste företaget ha ditt samtycke?',
        paragraphs: [
          'Ja. Google kräver att företaget har ditt uttryckliga samtycke för att skicka RCS-meddelanden till dig, och reklam till privatpersoner kräver i regel samtycke enligt marknadsföringslagen. Har du köpt något av företaget får det skicka reklam om egna, liknande produkter utan särskilt samtycke, men bara om du enkelt och utan kostnad kan säga nej i varje meddelande. Får du meddelanden du inte har bett om kan du rapportera dem som spam.',
        ],
        points: [],
        sources: ['google-business-consent', 'mfl-law'],
      },
      {
        sectionId: 'sluta',
        title: 'Så slutar du få meddelanden från ett företag',
        paragraphs: [
          'Svara STOP i samtalet. Googles regler kräver att företaget tar emot det, bekräftar att du är avregistrerad och sedan slutar skicka. I några länder har Google Meddelanden en knapp för att säga upp prenumerationen, men Sverige är inte ett av dem, så här skriver du STOP själv. Enligt Google kan du ändå få meddelanden du själv har begärt, till exempel engångskoder och besked om en beställning.',
        ],
        points: [
          '**Blockera i Google Meddelanden:** tryck på Blockera och rapportera under samtalet, eller på Mer och Blockera och rapportera spam. Kryssar du i Rapportera som spam får Google, och kanske din operatör, avsändarens uppgifter och upp till de tio senaste meddelandena.',
          '**Stäng av företagsmeddelanden på iPhone:** öppna Inställningar, Appar, Meddelanden och RCS-meddelanden och stäng av RCS-företagsmeddelanden.',
          '**Rapportera på iPhone:** tryck på Rapportera skräp i samtalet och sedan på Radera och rapportera skräp. Det går inte efter att du har svarat.',
        ],
        sources: ['google-aup', 'launch-approval', 'business', 'apple', 'apple-spam'],
      },
      {
        sectionId: 'last',
        title: 'Företaget ser när du har läst',
        paragraphs: [
          'När du läser ett meddelande från ett företag får företaget ett läskvitto. Meddelanden från företag är inte end-to-end-krypterade, så skriv inte personnummer, kortnummer eller lösenord i chatten. Mer om det står i [Är RCS från företag säkert?](/blogg/ar-rcs-fran-foretag-sakert).',
        ],
        points: [],
        sources: ['business'],
      },
    ],
  },
  {
    title: 'RCS fungerar inte: vanliga orsaker och vad du gör',
    slug: 'rcs-fungerar-inte',
    category: 'Mobil & operatörer',
    description:
      'Fungerar inte RCS beror det oftast på att RCS är avstängt, att numret inte är verifierat, att operatören inte stöder det eller att mottagaren saknar RCS. Så felsöker du på Android och iPhone.',
    keywords: ['rcs fungerar inte', 'rcs chatt fungerar inte', 'rcs chatt funkar inte', 'rcs väntar på nytt försök', 'rcs stöds inte', 'rcs android till iphone fungerar inte', 'rcs iphone fungerar inte'],
    replaces: ['rcs-saknad-installning', 'rcs-vissa-kontakter', 'rcs-fastnar-verifiering'],
    sections: [
      {
        sectionId: 'krav',
        title: '',
        paragraphs: [
          'RCS kräver att både du och mottagaren har RCS påslaget och en operatör som stöder det. Saknas något av det skickas meddelandet som sms eller mms i stället, om telefonen är inställd på det. Börja med att se vad telefonen säger om RCS.',
        ],
        points: [],
        sources: ['chat', 'google-rcs-troubleshoot'],
      },
      {
        sectionId: 'status',
        title: 'Kontrollera statusen på Android',
        paragraphs: ['Öppna Google Meddelanden, tryck på din profilbild och välj Messages-inställningar och RCS-chattar. Där står en av fyra statusar:'],
        points: [
          '**Ansluten:** RCS fungerar.',
          '**Ansluter:** numret verifieras. Vänta en stund.',
          '**Problem med att ansluta. Väntar på nytt försök:** Google har problem att verifiera numret. Tar det mer än 30 minuter, tryck på Information och Skicka feedback.',
          '**Stöds inte:** RCS fungerar inte just nu. Kontrollera internetanslutningen. Står det att RCS-chattar har inaktiverats av operatören behöver du kontakta operatören.',
        ],
        sources: ['google-rcs-settings', 'chat'],
      },
      {
        sectionId: 'android',
        title: 'Fler saker att kontrollera på Android',
        paragraphs: [],
        points: [
          'Google Meddelanden ska vara standardapp för sms och vara uppdaterad i Play Butik.',
          'Mobildata eller wifi ska fungera, eftersom RCS går över internet.',
          'Telefonen måste kunna ta emot sms, eftersom Google verifierar numret med ett sms. Du kan starta verifieringen själv med Verifiera ditt nummer under RCS-chattar.',
          'Har telefonen två SIM-kort ska SIM-kortet för samtal också vara data-SIM. Det ställer du in under Inställningar och Nätverk och internet.',
          'Hittar du inte RCS-chattar i inställningarna, leta efter Chattfunktioner. Finns inget av dem är RCS kanske inte tillgängligt på telefonen eller hos operatören.',
        ],
        sources: ['google-rcs-troubleshoot', 'chat', 'business'],
      },
      {
        sectionId: 'iphone',
        title: 'På iPhone',
        paragraphs: [
          'Öppna Inställningar, Appar och Meddelanden och kontrollera att RCS-meddelanden är påslaget. Finns inställningen inte alls är RCS inte tillgängligt för ditt abonnemang. Apple anger att RCS kräver iOS 18 och en operatör som stöder RCS på iPhone, medan Tele2 och Comviq skriver att det krävs iOS 27 eller senare hos dem, så uppdatera till den senaste versionen.',
          'Första gången du slår på RCS kan det dröja några timmar innan det fungerar. Går meddelandena fortfarande som sms efter det är det oftast operatören som avgör, och då är det dit du vänder dig.',
        ],
        points: [],
        sources: ['apple', 'apple-rcs-encryption', 'tele2-rcs', 'comviq-rcs'],
      },
      {
        sectionId: 'vissa',
        title: 'Fungerar det med vissa men inte med alla?',
        paragraphs: [
          'RCS används bara när alla i samtalet har det. Skriver du med någon som har en äldre telefon, har stängt av RCS eller har en operatör som inte har öppnat för det, blir det sms. Det gäller både mellan två Android-telefoner och mellan Android och iPhone. Läs mer i [Vilka svenska operatörer stöder RCS?](/blogg/rcs-sverige-operatorer).',
        ],
        points: [],
        sources: ['chat', 'google-rcs-troubleshoot'],
      },
      {
        sectionId: 'utskick',
        title: 'Samma sak när företag skickar',
        paragraphs: [
          'När ett företag skickar RCS märks samma sak från andra hållet. I våra egna utskick i början av december 2026 kunde knappt sex av tio meddelanden inte tas emot som RCS, oftast för att numret inte kunde nås med RCS just då. Därför skickar de flesta företag sms till dem som saknar RCS.',
        ],
        points: [],
        sources: ['rcsdirekt-statistik'],
      },
    ],
  },
  {
    title: 'Så stänger du av RCS eller tar bort en RCS-chatt',
    slug: 'stang-av-rcs',
    category: 'Mobil & operatörer',
    description:
      'På Android stänger du av RCS under Messages-inställningar och RCS-chattar, och på iPhone under Inställningar, Appar, Meddelanden och RCS-meddelanden. Så gör du, och det här händer med dina samtal.',
    keywords: ['stänga av rcs', 'rcs chatt stänga av', 'stäng av rcs chatt samsung', 'rcs meddelande ta bort', 'hur ta bort rcs', 'ta bort rcs chatt', 'rcs meddelande stänga av'],
    replaces: ['rcs-avaktivera'],
    sections: [
      {
        sectionId: 'vad-hander',
        title: '',
        paragraphs: [
          'Stänger du av RCS skickas dina meddelanden som sms och mms igen, och läskvitton och skrivindikator försvinner. Google avråder från att slå av och på RCS ofta, eftersom du då tas bort från gruppchattar.',
        ],
        points: [],
        sources: ['google-rcs-settings', 'security'],
      },
      {
        sectionId: 'android',
        title: 'Stäng av RCS på Android',
        paragraphs: [
          'Öppna Google Meddelanden, tryck på din profilbild eller initial uppe till höger och välj Messages-inställningar och RCS-chattar. Stäng av Aktivera RCS-chattar. Hittar du inte RCS-chattar, leta efter Chattfunktioner.',
          'Google Meddelanden är förinstallerad och standardapp på utvalda Samsung-telefoner, och då gäller samma steg. Har du inte telefonen kvar, till exempel om den är borttappad, kan du stänga av RCS tillfälligt för ditt nummer i Googles webbportal för inaktivering av RCS-chattar.',
        ],
        points: [],
        sources: ['google-rcs-settings', 'business', 'google-samsung'],
      },
      {
        sectionId: 'iphone',
        title: 'Stäng av RCS på iPhone',
        paragraphs: [
          'Öppna Inställningar och tryck på Appar, Meddelanden och RCS-meddelanden. Stäng av RCS-meddelanden. Vill du bara slippa meddelanden från företag kan du i stället stänga av RCS-företagsmeddelanden i samma meny.',
        ],
        points: [],
        sources: ['apple'],
      },
      {
        sectionId: 'radera',
        title: 'Ta bort en RCS-chatt',
        paragraphs: [],
        points: [
          '**Android:** tryck länge på samtalet och välj Radera. I nyare versioner av appen hamnar samtalet först i papperskorgen, där det kan återställas i 30 dagar. Utan papperskorgen är det borta direkt.',
          '**iPhone:** håll på samtalet och tryck på Radera. Det raderade ligger kvar i Senast raderade i upp till 30 dagar.',
          'Att radera tar bara bort samtalet hos dig. RCS-meddelanden går inte heller att dra tillbaka eller ändra när de väl är skickade.',
        ],
        sources: ['google-delete', 'google-trash', 'apple-delete', 'apple-unsend'],
      },
      {
        sectionId: 'blockera',
        title: 'Räcker det att blockera?',
        paragraphs: [
          'Är det ett företag du vill slippa räcker det oftast att svara STOP eller blockera avsändaren, så behåller du RCS för allt annat. Hur det går till står i [Fick du ett RCS-meddelande från ett företag?](/blogg/rcs-fran-foretag-akta).',
        ],
        points: [],
        sources: ['business', 'google-aup'],
      },
    ],
  },
  {
    title: 'Är RCS gratis? Så fungerar data, wifi och kostnad',
    slug: 'ar-rcs-gratis',
    category: 'Mobil & operatörer',
    description:
      'RCS går över wifi eller mobildata. På ett gratis wifi kostar det inget, och över mobildata räknas det mot din datamängd. Tele2, Comviq och Hallon tar ingen extra avgift för RCS.',
    keywords: ['är rcs gratis', 'är rcs meddelande gratis', 'kostar rcs meddelande', 'rcs mobildata', 'rcs wifi', 'rcs utomlands', 'rcs utan data'],
    replaces: ['rcs-wifi-mobildata', 'rcs-kontantkort'],
    sections: [
      {
        sectionId: 'internet',
        title: '',
        paragraphs: [
          'RCS skickas över internet och inte som sms. Det är därför RCS kan visa bilder i hög kvalitet och läskvitton, och därför följer kostnaden din data. Ett sms går via operatörens nät och kostar enligt ditt abonnemang.',
        ],
        points: [],
        sources: ['chat', 'google-sms-mms-rcs'],
      },
      {
        sectionId: 'kostnad',
        title: 'Vad kostar det?',
        paragraphs: [
          'Enligt Google är det gratis att skicka och ta emot RCS så länge du är på ett kostnadsfritt wifi. Över mobildata följer kostnaden ditt abonnemang. Apple skriver att operatörsavgifter kan tillkomma och hänvisar till operatören. Så här skriver operatörerna:',
        ],
        points: [
          '**Tele2:** RCS ingår i abonnemanget och använder din vanliga datatrafik.',
          '**Comviq:** RCS kostar inget extra och använder din vanliga datatrafik.',
          '**Hallon:** ingen separat avgift för RCS. Enligt villkoren som gäller från 9 december 2026 räknas RCS mot din datamängd, och meddelanden som går som sms eller mms debiteras som sådana.',
          '**Telia, Telenor och Tre:** vi hittade ingen egen sida om RCS hos dem när vi kontrollerade i december 2026.',
        ],
        sources: ['chat', 'apple', 'tele2-rcs', 'comviq-rcs', 'hallon-rcs', 'hallon-villkor'],
      },
      {
        sectionId: 'utan-data',
        title: 'Om du saknar data',
        paragraphs: [
          'Har du ingen data, eller är mottagaren inte uppkopplad, kan Google Meddelanden skicka meddelandet som sms eller mms i stället. Inställningen heter Skicka om automatiskt som sms/mms och finns under RCS-chattar. Ett meddelande som inte har skickats kan du också växla till sms genom att trycka på tidsstämpeln och välja Växla till text (sms/mms).',
        ],
        points: [],
        sources: ['chat', 'google-rcs-settings'],
      },
      {
        sectionId: 'utomlands',
        title: 'Utomlands',
        paragraphs: [
          'Eftersom RCS använder data kostar det utomlands det som din operatör tar för data i landet. Vi har inte hittat några särskilda regler för RCS vid resor hos de svenska operatörerna, så kontrollera dataprisen innan du reser. På wifi fungerar RCS som hemma.',
        ],
        points: [],
        sources: ['chat', 'tele2-rcs'],
      },
      {
        sectionId: 'foretag',
        title: 'Meddelanden från företag',
        paragraphs: [
          'Ett RCS-meddelande från ett företag kostar dig bara den data det tar att ta emot. Det är företaget som betalar för utskicket, per meddelande. Mer om det står i [Vad kostar RCS?](/blogg/vad-kostar-rcs).',
        ],
        points: [],
        sources: ['billing-faq', 'chat'],
      },
    ],
  },
  {
    title: 'Bytt nummer eller telefon? Så får du RCS att fungera',
    slug: 'rcs-byta-nummer-telefon',
    category: 'Mobil & operatörer',
    description:
      'Byter du telefon, nummer eller från iPhone till Android behöver du ibland stänga av RCS eller iMessage först, annars kan meddelanden gå fel. Så gör du.',
    keywords: ['rcs byta telefon', 'rcs byta nummer', 'rcs chatt fel nummer', 'ändra rcs nummer', 'rcs gammalt nummer', 'rcs iphone till android', 'rcs dubbla sim'],
    replaces: ['rcs-flytta-telefon', 'rcs-sim-byte', 'rcs-operator-byte', 'rcs-dubbla-sim'],
    sections: [
      {
        sectionId: 'nummer',
        title: '',
        paragraphs: [
          'RCS är kopplat till ditt telefonnummer. Byter du telefon eller app medan numret fortfarande är registrerat för RCS kan meddelanden fortsätta att gå till den gamla telefonen, eller komma fram oläsliga i början.',
        ],
        points: [],
        sources: ['google-rcs-settings', 'google-switch-app'],
      },
      {
        sectionId: 'utan-rcs',
        title: 'Byter du till en telefon utan RCS eller har tappat bort telefonen',
        paragraphs: [
          'Stäng av RCS i den gamla telefonen innan du byter: Messages-inställningar, RCS-chattar och Aktivera RCS-chattar. Har du inte kvar telefonen kan du stänga av RCS tillfälligt för numret i Googles webbportal för inaktivering av RCS-chattar. Har du tagit ut SIM-kortet kan RCS fortsätta att fungera i ungefär åtta dagar, så det löser sig inte direkt av sig självt.',
        ],
        points: [],
        sources: ['google-rcs-settings', 'security'],
      },
      {
        sectionId: 'iphone-android',
        title: 'Från iPhone till Android',
        paragraphs: [
          'Stäng av iMessage innan du tar ut SIM-kortet ur din iPhone. Annars kan sms och mms fortsätta att gå till den gamla iPhonen. Har du redan bytt kan du avregistrera numret från iMessage på Apples webbplats. Apple har ingen motsvarande sida för RCS, så stäng också av RCS-meddelanden under Inställningar, Appar och Meddelanden innan du byter.',
        ],
        points: [],
        sources: ['google-iphone-to-android', 'apple-imessage-deregister', 'apple'],
      },
      {
        sectionId: 'app',
        title: 'Byter du app eller operativsystem',
        paragraphs: [
          'Byter du, eller den du skriver med, meddelandeapp eller operativsystem kan en del meddelanden först saknas eller komma fram krypterade och oläsliga. Får du inga meddelanden efter att ha bytt app kan du behöva stänga av RCS-chattar i den gamla appen.',
        ],
        points: [],
        sources: ['google-switch-app'],
      },
      {
        sectionId: 'nytt-nummer',
        title: 'Nytt nummer',
        paragraphs: [
          'Ett nytt nummer behöver verifieras för RCS. På Android öppnar du Messages-inställningar och RCS-chattar och trycker på Verifiera ditt nummer. Google skickar ett sms till numret, så telefonen måste kunna ta emot sms. På iPhone slår du på RCS-meddelanden igen om det har stängts av. Det kan dröja några timmar innan RCS fungerar.',
        ],
        points: [],
        sources: ['chat', 'apple', 'apple-rcs-encryption'],
      },
      {
        sectionId: 'tva-sim',
        title: 'Två SIM-kort',
        paragraphs: [
          'Har telefonen två SIM-kort ska SIM-kortet för samtal vara inställt som data-SIM för att RCS ska fungera. I ett samtal byter du SIM-kort genom att trycka länge på textrutan och välja Byt SIM-kort.',
        ],
        points: [],
        sources: ['chat', 'google-dual-sim'],
      },
    ],
  },
  {
    title: 'Vad betyder symbolerna i en RCS-chatt?',
    slug: 'rcs-symboler',
    category: 'Mobil & operatörer',
    description:
      'En bock betyder att meddelandet har skickats, två bockar att det har levererats och två ifyllda bockar att det har lästs. Här är symbolerna och texterna i Google Meddelanden och på iPhone.',
    keywords: ['rcs chatt symboler', 'rcs symboler', 'rcs bockar', 'rcs läskvitto', 'rcs skrivindikator', 'rcs lås', 'rcs meddelande betyder'],
    replaces: ['begrepp-skrivindikator', 'begrepp-laskvitto', 'begrepp-leveranskvittens'],
    sections: [
      {
        sectionId: 'bara-rcs',
        title: '',
        paragraphs: ['Symbolerna visas bara när samtalet går som RCS. I ett vanligt sms eller mms finns de inte.'],
        points: [],
        sources: ['chat'],
      },
      {
        sectionId: 'bockar',
        title: 'Bockarna i Google Meddelanden',
        paragraphs: [],
        points: [
          '**En timer:** meddelandet skickas.',
          '**En bock:** meddelandet har skickats.',
          '**Två bockar:** meddelandet har levererats.',
          '**Två ifyllda bockar:** meddelandet har lästs.',
        ],
        sources: ['chat'],
      },
      {
        sectionId: 'skrivfaltet',
        title: 'Texten i skrivfältet och låset',
        paragraphs: [],
        points: [
          '**RCS-meddelande:** meddelandet skickas som RCS.',
          '**Sms:** meddelandet skickas som sms eller mms genom operatören.',
          '**Ett lås på skicka-knappen:** samtalet är end-to-end-krypterat. Det står då också RCS-chatt med och kontaktens namn eller nummer, och låset visas vid meddelandets tidsstämpel.',
        ],
        sources: ['security', 'google-e2ee'],
      },
      {
        sectionId: 'iphone',
        title: 'På iPhone',
        paragraphs: [
          'RCS-meddelanden visas i gröna bubblor, precis som sms och mms, så färgen säger inget om kanalen. Texten i skrivfältet visar om meddelandet går som RCS. RCS på iPhone har leveranskvitton, läskvitton och skrivindikator, och ett krypterat samtal visas med ett lås överst. Mer om texten i skrivfältet står i [Vad betyder Textmeddelande • RCS på iPhone?](/blogg/textmeddelande-rcs-iphone).',
        ],
        points: [],
        sources: ['apple', 'apple-rcs-encryption', 'tele2-rcs'],
      },
      {
        sectionId: 'stang-av',
        title: 'Stäng av läskvitton och skrivindikator',
        paragraphs: [],
        points: [
          '**Android:** Messages-inställningar, RCS-chattar och Skicka läskvitton eller Visa inmatningsindikatorer.',
          '**iPhone:** Inställningar, Appar, Meddelanden och Skicka läskvittenser. Det går också att ställa in för en enskild kontakt.',
          'Stänger du av RCS helt försvinner även läskvitton och skrivindikator.',
        ],
        sources: ['google-rcs-settings', 'apple-read-receipts', 'security'],
      },
      {
        sectionId: 'foretag',
        title: 'Meddelanden från företag',
        paragraphs: [
          'Bocken efter ett företags namn betyder att avsändaren är verifierad. Företaget får ett läskvitto när du läser dess meddelanden, och du kan inte reagera med en emoji på ett företags meddelanden.',
        ],
        points: [],
        sources: ['business'],
      },
    ],
  },
  {
    title: 'RCS eller iMessage: vad är skillnaden?',
    slug: 'rcs-eller-imessage',
    category: 'Grunder',
    description:
      'iMessage fungerar bara mellan Apple-enheter och visas i blå bubblor. RCS fungerar mellan iPhone och Android, visas i gröna bubblor och har bilder i hög kvalitet, läskvitton och skrivindikator.',
    keywords: ['rcs vs imessage', 'rcs eller imessage', 'skillnad rcs imessage', 'rcs imessage iphone', 'är rcs krypterat iphone', 'rcs vs imessage 2026'],
    replaces: [],
    sections: [
      {
        sectionId: 'valet',
        title: '',
        paragraphs: [
          'Din iPhone väljer själv. Skriver du med någon som har iMessage går meddelandet som iMessage. Annars går det som RCS om båda har det, och som sms om inte.',
        ],
        points: [],
        sources: ['apple-channels', 'apple-rcs-encryption'],
      },
      {
        sectionId: 'bada',
        title: 'Det här har båda',
        paragraphs: [
          'Med båda kan du skicka text, foton och videor i hög upplösning och länkar, och se leveranskvitton, läskvitton och när den andra skriver. Båda går över wifi eller mobildata.',
        ],
        points: [],
        sources: ['apple-rcs-encryption', 'apple'],
      },
      {
        sectionId: 'imessage',
        title: 'Det här har iMessage',
        paragraphs: [
          'iMessage fungerar bara mellan Apple-enheter och visas i blå bubblor. Enligt Apples egna listor har iMessage också dokument, tapback, texteffekter, animerade märken och meddelandeeffekter, som inte nämns för RCS. RCS visas i gröna bubblor och fungerar även med Android.',
        ],
        points: [],
        sources: ['apple-rcs-encryption'],
      },
      {
        sectionId: 'kryptering',
        title: 'Kryptering',
        paragraphs: [
          'Från iOS 26.5 kan RCS mellan iPhone och Android vara end-to-end-krypterat, i en betaversion och bara när alla i samtalet har operatörer som stöder det. På Apples lista över operatörer i Europa från december 2026 är Tele2 den enda svenska operatören med krypterad RCS. Saknas låset är RCS-meddelandena inte skyddade mot läsning av en tredje part. Googles hjälpsidor säger ännu att RCS med iPhone inte är end-to-end-krypterat.',
        ],
        points: [],
        sources: ['apple-rcs-encryption', 'apple-carriers', 'chat'],
      },
      {
        sectionId: 'foretag',
        title: 'Meddelanden från företag',
        paragraphs: [
          'Företag kan skicka RCS med namn, logotyp och knappar till både iPhone och Android. Apple har dessutom en egen tjänst för företag, Messages for Business, med en egen inställning för företagsuppdateringar. Hur RCS från företag ser ut på de två systemen står i [Hur ser RCS från företag ut på iPhone och Android?](/blogg/rcs-iphone-android-skillnader).',
        ],
        points: [],
        sources: ['apple', 'apple-filter-messages'],
      },
      {
        sectionId: 'valja',
        title: 'Behöver du välja?',
        paragraphs: [
          'Nej. Telefonen tar iMessage när det går och RCS när du skriver med Android. Vill du att det ska bli RCS i stället för sms, se till att RCS-meddelanden är påslaget under Inställningar, Appar och Meddelanden.',
        ],
        points: [],
        sources: ['apple'],
      },
    ],
  },
  {
    title: 'Massutskick av sms och RCS: så gör du det rätt',
    slug: 'massutskick-sms-rcs',
    category: 'Företag',
    description:
      'För ett massutskick behöver du mottagare som har sagt ja, en registrerad avsändare och en text som fungerar både som RCS och sms. Här är reglerna och stegen.',
    keywords: ['massutskick sms', 'skicka massutskick sms', 'massutskick sms företag', 'sms utskick företag', 'skicka sms till många', 'massutskick rcs', 'sms tjänst företag'],
    replaces: [],
    sections: [
      {
        sectionId: 'vad',
        title: '',
        paragraphs: [
          'Ett massutskick är samma meddelande till många mottagare, till exempel ett erbjudande, en påminnelse eller ett besked. Ett företag skickar det från en tjänst på webben eller via ett API, med en lista över mottagarna, och kan skicka RCS till dem som har det och sms till resten.',
        ],
        points: [],
        sources: ['rcsdirekt-api', 'capabilities'],
      },
      {
        sectionId: 'sms-rcs',
        title: 'Sms eller RCS?',
        paragraphs: [
          'Ett sms når nästan alla telefoner men visar bara text och ett avsändarnamn. RCS visar företagets namn, logotyp och en verifieringsbock och kan ha bilder och knappar. Alla kan inte ta emot RCS ännu: i våra egna utskick i början av december 2026 levererades drygt fyra av tio meddelanden som RCS. Därför skickar de flesta RCS först och sms till resten.',
        ],
        points: [],
        sources: ['business', 'rcsdirekt-statistik', 'capabilities'],
      },
      {
        sectionId: 'lagen',
        title: 'Det här säger lagen',
        paragraphs: [
          'Sms och RCS räknas som elektronisk post i marknadsföringslagen. Reklam till privatpersoner kräver då samtycke i förväg. Undantaget är befintliga kunder: har du fått numret när kunden köpte något får du skicka reklam om egna, liknande produkter, om kunden inte har sagt nej och enkelt och utan kostnad kan säga nej när numret samlas in och i varje meddelande. Varje reklammeddelande ska också ha en adress dit mottagaren kan skicka en begäran om att det ska upphöra, även när det går till företag. Mer finns på [Regler](/regler).',
        ],
        points: [],
        sources: ['mfl-law', 'ny-juridik-elektronisk-post', 'google-aup'],
      },
      {
        sectionId: 'steg',
        title: 'Så går det till',
        paragraphs: [],
        points: [
          '**Mottagarlistan:** en rad per mottagare med mobilnummer, och bara de som har sagt ja eller är kunder enligt undantaget. Läs mer i [Hur ska mottagarlistan för RCS se ut?](/blogg/mottagarlista-rcs).',
          '**Avsändaren:** för RCS registreras och verifieras företagets avsändare före första utskicket. Google godkänner normalt på 1 till 3 arbetsdagar när allt underlag finns.',
          '**Texten:** skriv RCS-versionen med bild och knappar och en kort sms-version till dem som saknar RCS.',
          '**Avregistrering:** den som svarar STOP ska få en bekräftelse och inga fler utskick. Spara vilka som har avregistrerat sig.',
          '**Test:** skicka till dina egna testnummer innan du skickar till alla.',
        ],
        sources: ['launch-approval', 'google-aup', 'practice', 'test-devices'],
      },
      {
        sectionId: 'bedragerier',
        title: 'Falska avsändarnamn och nya regler',
        paragraphs: [
          'Avsändarnamnet i ett sms kan förfalskas, och det används i bedrägerier. Sedan 1 augusti 2026 ska operatörerna stoppa samtal och meddelanden som kan antas användas för bedrägerier, bedömt på trafikmönster och inte på innehållet. PTS tar fram föreskrifter för hur det ska gå till för sms, med målet att de ska gälla i början av 2027. En verifierad RCS-avsändare visar redan vem som skickar.',
        ],
        points: [],
        sources: ['pts-2026', 'business'],
      },
      {
        sectionId: 'pris',
        title: 'Vad kostar ett massutskick?',
        paragraphs: [
          'Du betalar per meddelande, och priset beror på meddelandetyp och mottagarens operatör. Räkna med sms-pris för dem som får sms. Hos rcsdirekt.se finns ingen startavgift och ingen bindningstid, och listpriserna står på [prissidan](/priser).',
        ],
        points: [],
        sources: ['rcsdirekt-prices'],
      },
    ],
  },
  {
    title: 'Vad får du skriva i ett RCS-meddelande? Regler för innehåll',
    slug: 'rcs-regler-innehall',
    category: 'Meddelandedesign',
    description:
      'Google granskar RCS-avsändaren när den lanseras. Sedan styr avsändarens användningsfall vad du får skicka, och vissa ämnen är förbjudna eller kräver mer. Här är reglerna och gränserna.',
    keywords: ['rcs mallar regler', 'rcs template guidelines', 'rcs regler innehåll', 'vad får man skicka rcs', 'rcs förbjudet innehåll', 'rcs teckengräns', 'rcs template approval'],
    replaces: [],
    sections: [
      {
        sectionId: 'granskning',
        title: '',
        paragraphs: [
          'Enligt Googles dokumentation granskas avsändaren när den lanseras: varumärket verifieras, profilen bedöms och du beskriver vad som ska skickas och vad som utlöser meddelandena. Vi har inte hittat något om att varje enskilt meddelande granskas i förväg. Du ansvarar alltså själv för att utskicken håller sig inom det som godkändes.',
        ],
        points: [],
        sources: ['launch-approval', 'google-aup'],
      },
      {
        sectionId: 'anvandningsfall',
        title: 'Användningsfallet styr',
        paragraphs: ['Varje avsändare registreras för ett användningsfall, och det avgör vad den får skicka:'],
        points: [
          '**Engångskoder:** koder för att logga in eller bekräfta en transaktion, aldrig erbjudanden.',
          '**Transaktioner:** besked om kundens befintliga tjänster och köp, utan erbjudanden eller uppgraderingar.',
          '**Marknadsföring:** erbjudanden och kampanjer till nya och befintliga kunder, till exempel en påminnelse om en varukorg, men inte koder för inloggning.',
          '**Blandad användning:** samtal som innehåller både transaktioner och marknadsföring. Sverige hör inte till länderna där en sådan avsändare får börja med bara det ena.',
        ],
        sources: ['use-cases'],
      },
      {
        sectionId: 'forbjudet',
        title: 'Det här är förbjudet eller kräver mer',
        paragraphs: [
          'Googles regler förbjuder bland annat politiskt innehåll, som att stödja eller motarbeta en politiker eller ett parti eller göra opinionsundersökningar, och innehåll som är vilseledande, hatiskt, sexuellt eller våldsamt. Tobak är förbjudet. Alkohol, spel, hälsovård och fyrverkerier räknas som reglerade varor och tjänster, och där kan det krävas mer innan meddelandena får skickas.',
        ],
        points: [],
        sources: ['google-aup'],
      },
      {
        sectionId: 'stop',
        title: 'Samtycke och STOP',
        paragraphs: [
          'Mottagaren ska ha fått information och sagt ja innan du skriver. Avsändaren måste klara ordet STOP: den som skriver det ska få en bekräftelse på att avregistreringen är gjord och sedan inga fler meddelanden, tills mottagaren anmäler sig igen. Listan över dem som har avregistrerat sig ansvarar du själv för.',
        ],
        points: [],
        sources: ['google-aup', 'launch-approval', 'practice'],
      },
      {
        sectionId: 'granser',
        title: 'Gränser för text, kort och knappar',
        paragraphs: [],
        points: [
          '**Text:** högst 3 072 tecken. Ett meddelande på högst 160 tecken räknas som Basic.',
          '**Kort:** rubrik högst 200 tecken, beskrivning högst 2 000 tecken och högst fyra knappar.',
          '**Karusell:** två till tio kort.',
          '**Knappar och svarsförslag:** högst 25 tecken var, och högst elva på ett textmeddelande.',
          '**Filer:** högst 100 MiB, och ett kort eller en karusell högst 250 KiB.',
          'Hur bilderna ska vara beskurna står i [Vilka mått gäller för bilder och knappar i RCS?](/blogg/rcs-format-bilder-knappar).',
        ],
        sources: ['send', 'google-card-reference', 'practice'],
      },
      {
        sectionId: 'andringar',
        title: 'Ändringar efter lanseringen',
        paragraphs: [
          'Du får ändra innehållet så länge det håller sig inom användningsfallet och mottagarnas samtycke, men den som godkände avsändaren ska få veta om ändringarna först. Ändrar du namn, beskrivning, färg, logotyp, banner, kontaktuppgifter eller länkar till integritetspolicy och villkor tas avsändaren ur drift tills den har godkänts igen. Användningsfall, varumärke och debiteringskategori ändras av Googles support.',
        ],
        points: [],
        sources: ['google-aup', 'rbm-troubleshooting'],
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
  await triggerSiteRebuild(req, 'migration: search articles')
  payload.logger.info(`Migration: ${created} articles for common searches created.`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: remove the articles in the CMS if they are ever not wanted.
}
