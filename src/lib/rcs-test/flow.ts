// The conversation behind the test message on the start page: the first message, what each button
// and reply leads to, and the one reminder. Pure data and decisions, so it can be tested without
// sending anything; rcs.server.ts sends the content and the CMS keeps the record.
//
// The content objects follow the provider's message format (POST /rcs/2/messages, see /utvecklare).

const SITE = "https://rcsdirekt.se";
/** Our own pictures for the messages (drawn in the brand's colours; no customers' photos). */
const IMAGES = `${SITE}/rcs-test`;

export type Suggestion =
  | { type: "REPLY"; text: string; postbackData: string }
  | { type: "OPEN_URL"; text: string; postbackData: string; url: string }
  | { type: "SHOW_LOCATION"; text: string; postbackData: string; latitude: number; longitude: number; label: string }
  | { type: "CREATE_CALENDAR_EVENT"; text: string; postbackData: string; startTime: string; endTime: string; title: string; description: string };

type Media = { file: { url: string }; height: "SHORT" | "MEDIUM" | "TALL" };
/** A rich card's content: buttons inside the card, at most four. */
export type CardContent = { title: string; description: string; media?: Media; suggestions?: Suggestion[] };

/** Quick replies under a message (`suggestions` at the top level) are at most eleven. */
export type Content =
  | { type: "TEXT"; text: string; suggestions?: Suggestion[] }
  | { type: "FILE"; file: { url: string }; suggestions?: Suggestion[] }
  | { type: "CARD"; orientation: "VERTICAL"; alignment: "LEFT"; content: CardContent; suggestions?: Suggestion[] }
  | { type: "CAROUSEL"; cardWidth: "SMALL" | "MEDIUM"; contents: CardContent[]; suggestions?: Suggestion[] };

const reply = (text: string, postbackData: string): Suggestion => ({ type: "REPLY", text, postbackData });
const text = (body: string, suggestions?: Suggestion[]): Content => ({ type: "TEXT", text: body, ...(suggestions ? { suggestions } : {}) });
const card = (content: CardContent, suggestions?: Suggestion[]): Content => ({ type: "CARD", orientation: "VERTICAL", alignment: "LEFT", content, ...(suggestions ? { suggestions } : {}) });
const image = (file: string, height: Media["height"] = "MEDIUM"): Media => ({ file: { url: `${IMAGES}/${file}` }, height });
/** A link. Opening it is reported back with its postbackData and only logged. */
const link = (label: string, postbackData: string, url: string): Suggestion => ({ type: "OPEN_URL", text: label, postbackData, url });
const article = (label: string, slug: string): Suggestion => link(label, `artikel-${slug}`, `${SITE}/blogg/${slug}`);
/** A made-up place for the map buttons (Sergels torg in Stockholm), always labelled as an example. */
const place = (label: string, postbackData: string): Suggestion => ({ type: "SHOW_LOCATION", text: label, postbackData, latitude: 59.3326, longitude: 18.0649, label: "Exempelplats" });

// Button labels are at most 25 characters.
const PRICE = reply("Vad kostar det?", "pris");
const FORMATS = reply("Visa formaten", "format");
const MORE_FORMATS = reply("Fler format", "format");
const EXAMPLES = reply("Visa exempel", "exempel");
const MORE_EXAMPLES = reply("Fler exempel", "exempel");
const CONTACT = reply("Kontakta mig", "kontakt");
const NO_THANKS = reply("Nej tack", "stopp");
const SIGN_UP = link("Skapa konto", "oppnade-skapa-konto", `${SITE}/skapa-konto`);
/** What follows a format that has been tried, and a finished example. */
const AFTER_FORMAT = [MORE_FORMATS, EXAMPLES, PRICE, CONTACT];
const AFTER_EXAMPLE = [MORE_EXAMPLES, FORMATS, PRICE, CONTACT];
const TICKET: Content = { type: "FILE", file: { url: `${IMAGES}/biljett.jpg` } };

/**
 * The message the form on the start page sends. From it the visitor can try each format RCS has
 * (text with quick replies, card, carousel, buttons that do something, files, free text), with a
 * line on what it suits, or try examples of what businesses use it for. Examples are always
 * labelled as examples, and every answer arrives at once, as it would in the business's own system.
 */
export const firstMessage: Content = card(
  {
    title: "Hej! Det här är RCS",
    description:
      "Du bad om ett test på rcsdirekt.se. Meddelandet kommer från en verifierad avsändare med namn och logotyp. Här kan du prova formaten och se vad företag använder dem till. Svara STOPP om du inte vill ha fler meddelanden.",
    media: image("valkommen.jpg", "SHORT"),
    suggestions: [FORMATS, EXAMPLES, article("Vad är RCS?", "vad-ar-rcs")],
  },
  [PRICE, CONTACT],
);

/** The one follow-up, sent a day or two later to those who have not answered. */
export const reminderMessage: Content = text(
  "Hej igen från rcsdirekt.se. Du testade RCS hos oss häromdagen. Vill du prova formaten, se några exempel eller veta vad det kostar?",
  [FORMATS, EXAMPLES, PRICE, NO_THANKS],
);

/** What the customer did, as the CMS records it. */
export type EventKind = "button" | "text" | "contact" | "stop";

export type Decision = {
  kind: EventKind;
  /** What the customer pressed or wrote, for the log. */
  said: string;
  /** Our answer, if there is one. */
  answer?: Content;
  /** A second message right after the answer, for example an explanation after a file. */
  followUp?: Content;
  /** A short name for the answer, for the log. */
  answerName?: string;
};

const STOP_WORDS = /^(stopp?|avsluta|avregistrera|avanmäl|sluta|nej tack)[.! ]*$/i;

/** 14.00 on the coming Tuesday in Stockholm (a week ahead if today is Tuesday), as UTC. */
export function nextTuesdayAt14(now: Date): { start: string; end: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", timeZoneName: "longOffset" })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  ) as Record<string, string>;
  const days = ((2 - ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts["weekday"] ?? "") + 7) % 7) || 7;
  const offset = /GMT([+-])(\d{2}):(\d{2})/.exec(parts["timeZoneName"] ?? "");
  const offsetMinutes = offset ? (offset[1] === "-" ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) : 60;
  const start = Date.UTC(Number(parts["year"]), Number(parts["month"]) - 1, Number(parts["day"]) + days, 14, 0) - offsetMinutes * 60_000;
  return { start: new Date(start).toISOString(), end: new Date(start + 30 * 60_000).toISOString() };
}

type Answer = { name: string; content: Content; followUp?: Content };

const answers = (fromPrice: string | undefined, now: Date): Record<string, Answer> => {
  const tuesday = nextTuesdayAt14(now);
  const calendar = (postbackData: string, title: string): Suggestion => ({
    type: "CREATE_CALENDAR_EVENT", text: "Lägg i kalendern", postbackData, startTime: tuesday.start, endTime: tuesday.end, title, description: "En påhittad tid från testet på rcsdirekt.se.",
  });
  const picked = (what: string, why: string): Content => text(`${what} Svaret kom till vårt system i samma stund som du tryckte. ${why}`, AFTER_FORMAT);
  const rebooked = (day: string): Content => text(`Klart, din nya tid är ${day}. Så kan kunden boka om själv, utan att ringa. I ett riktigt utskick hade ert bokningssystem fått den nya tiden direkt.`, AFTER_EXAMPLE);
  return {
    // Prices and contact
    pris: {
      name: "Priser",
      content: text(
        fromPrice
          ? `Ni betalar per meddelande, utan månadsavgift. Listpriset är från ${fromPrice} per meddelande och beror på meddelandetyp och mottagarens operatör.`
          : "Ni betalar per meddelande, utan månadsavgift. Priset beror på meddelandetyp och mottagarens operatör.",
        [link("Se priser", "oppnade-priser", `${SITE}/priser`), SIGN_UP, FORMATS, CONTACT],
      ),
    },
    kontakt: { name: "Kontakt", content: text("Tack! Vi hör av oss till dig på det här numret.", [SIGN_UP, FORMATS]) },

    // The formats, one card each, with what they suit
    format: {
      name: "Formaten (karusell)",
      content: {
        type: "CAROUSEL",
        cardWidth: "MEDIUM",
        contents: [
          { title: "Text med snabbsvar", description: "Text med svarsknappar under. Passar när kunden väljer mellan några få svar, till exempel en dag, ja eller nej.", media: image("format-snabbsvar.jpg"), suggestions: [reply("Prova snabbsvar", "fmt-snabbsvar")] },
          { title: "Kort med bild och knappar", description: "Bild, rubrik, text och upp till fyra knappar. Passar för påminnelser, erbjudanden och bekräftelser.", media: image("format-kort.jpg"), suggestions: [reply("Prova ett kort", "fmt-kort")] },
          { title: "Karusell", description: "Upp till tio kort som kunden sveper mellan, som de här. Passar när kunden ska jämföra och välja.", media: image("format-karusell.jpg"), suggestions: [reply("Prova en karusell", "fmt-karusell")] },
          { title: "Knappar som gör något", description: "Öppna en sida, visa en plats på kartan eller lägg en tid i kalendern direkt från meddelandet.", media: image("format-knappar.jpg"), suggestions: [reply("Prova knapparna", "fmt-knappar")] },
          { title: "Bild, video och PDF", description: "Filer som visas direkt i chatten, till exempel en biljett, en meny eller ett kvitto.", media: image("format-fil.jpg"), suggestions: [reply("Prova en fil", "fmt-fil")] },
          { title: "Svar i fritext", description: "Kunden kan också skriva fritt. Svaret kommer till ert system eller er inkorg, och ni svarar i samma tråd.", media: image("format-fritext.jpg"), suggestions: [reply("Prova att skriva", "fmt-fritext")] },
        ],
        suggestions: [EXAMPLES, PRICE, CONTACT],
      },
    },
    "fmt-snabbsvar": { name: "Format: snabbsvar", content: text("Så här ser snabbsvar ut. Vilken dag passar dig bäst?", [reply("Måndag", "snabb-mandag"), reply("Onsdag", "snabb-onsdag"), reply("Fredag", "snabb-fredag")]) },
    "snabb-mandag": { name: "Snabbsvar valt", content: picked("Måndag, noterat!", "Snabbsvar passar när det finns några få svar att välja mellan.") },
    "snabb-onsdag": { name: "Snabbsvar valt", content: picked("Onsdag, noterat!", "Snabbsvar passar när det finns några få svar att välja mellan.") },
    "snabb-fredag": { name: "Snabbsvar valt", content: picked("Fredag, noterat!", "Snabbsvar passar när det finns några få svar att välja mellan.") },
    "fmt-kort": {
      name: "Format: kort",
      content: card({
        title: "Det här är ett kort",
        description: "Ett kort har en bild, en rubrik, en text och upp till fyra knappar. Bilden kan vara låg, mellanhög eller hög. Måtten står i artikeln.",
        media: image("erbjudande.jpg"),
        suggestions: [article("Mått för bilder", "rcs-format-bilder-knappar"), MORE_FORMATS, EXAMPLES],
      }),
    },
    "fmt-karusell": {
      name: "Format: karusell",
      content: {
        type: "CAROUSEL",
        cardWidth: "SMALL",
        contents: [
          { title: "Tisdag 10.00", description: "Ledig tid", media: image("tid-tisdag.jpg"), suggestions: [reply("Välj tisdag", "kar-tisdag")] },
          { title: "Onsdag 13.30", description: "Ledig tid", media: image("tid-onsdag.jpg"), suggestions: [reply("Välj onsdag", "kar-onsdag")] },
          { title: "Torsdag 16.00", description: "Ledig tid", media: image("tid-torsdag.jpg"), suggestions: [reply("Välj torsdag", "kar-torsdag")] },
        ],
        suggestions: [MORE_FORMATS],
      },
    },
    "kar-tisdag": { name: "Karusell vald", content: picked("Du valde tisdag kl. 10.00.", "En karusell passar när kunden ska jämföra och välja, till exempel lediga tider, produkter eller butiker.") },
    "kar-onsdag": { name: "Karusell vald", content: picked("Du valde onsdag kl. 13.30.", "En karusell passar när kunden ska jämföra och välja, till exempel lediga tider, produkter eller butiker.") },
    "kar-torsdag": { name: "Karusell vald", content: picked("Du valde torsdag kl. 16.00.", "En karusell passar när kunden ska jämföra och välja, till exempel lediga tider, produkter eller butiker.") },
    "fmt-knappar": {
      name: "Format: knappar",
      content: card({
        title: "Knappar som gör något",
        description: "Prova knapparna. Den första öppnar en sida, den andra visar en plats på kartan och den tredje lägger en tid i din kalender.",
        media: image("format-knappar.jpg"),
        suggestions: [link("Öppna rcsdirekt.se", "oppnade-startsidan", SITE), place("Visa på kartan", "knapp-karta"), calendar("knapp-kalender", "Exempeltid från rcsdirekt.se"), MORE_FORMATS],
      }),
    },
    "fmt-fil": {
      name: "Format: fil",
      content: TICKET,
      followUp: text("Det där var en bild som skickades som fil. På samma sätt kan ni skicka video och PDF, till exempel en biljett, en meny eller ett kvitto.", AFTER_FORMAT),
    },
    "fmt-fritext": { name: "Format: fritext", content: text("Skriv vad du vill här i chatten, till exempel en fråga om RCS. Vi läser det och svarar i samma tråd.") },

    // Examples of what businesses use it for
    exempel: {
      name: "Exempel (karusell)",
      content: {
        type: "CAROUSEL",
        cardWidth: "MEDIUM",
        contents: [
          { title: "Bokning", description: "Påminn om tiden och låt kunden bekräfta, boka om eller spara den i kalendern. Passar verkstäder, vården och alla som tar emot bokningar.", media: image("bokning.jpg"), suggestions: [reply("Prova bokning", "ex-bokning")] },
          { title: "Evenemang", description: "Bekräfta bokningen, skicka biljetten och låt sällskapet lägga till mer. Passar bowling, restauranger, kurser och konserter.", media: image("evenemang.jpg"), suggestions: [reply("Prova evenemang", "ex-evenemang")] },
          { title: "Erbjudande", description: "Visa erbjudandet med bild, karta och en knapp vidare. Passar butiker, restauranger och e-handel.", media: image("erbjudande.jpg"), suggestions: [reply("Prova erbjudande", "ex-erbjudande")] },
        ],
        suggestions: [FORMATS, PRICE, CONTACT],
      },
    },
    "ex-bokning": {
      name: "Exempel: bokning",
      content: card({
        title: "Exempel: din bil på service tisdag kl. 14.00",
        description: "Så kan en påminnelse från en verkstad se ut. Kunden bekräftar, bokar om eller lägger tiden i sin kalender med ett tryck.",
        media: image("bokning.jpg"),
        suggestions: [reply("Bekräfta", "bok-bekrafta"), reply("Boka om", "bok-bokaom"), calendar("bok-kalender", "Service (exempel från rcsdirekt.se)")],
      }),
    },
    "bok-bekrafta": { name: "Bokning bekräftad", content: text("Tack, vi ses på tisdag kl. 14.00! I ett riktigt utskick hade ert bokningssystem fått svaret i samma stund och markerat tiden som bekräftad.", AFTER_EXAMPLE) },
    "bok-bokaom": { name: "Boka om", content: text("Vilken tid passar bättre?", [reply("Onsdag kl. 10.00", "tid-onsdag"), reply("Torsdag kl. 15.30", "tid-torsdag"), reply("Fredag kl. 9.00", "tid-fredag")]) },
    "tid-onsdag": { name: "Ny tid", content: rebooked("onsdag kl. 10.00") },
    "tid-torsdag": { name: "Ny tid", content: rebooked("torsdag kl. 15.30") },
    "tid-fredag": { name: "Ny tid", content: rebooked("fredag kl. 9.00") },
    "ex-evenemang": {
      name: "Exempel: evenemang",
      content: card({
        title: "Exempel: banan är bokad fredag kl. 19.00",
        description: "Ni är sex personer på bana 4. Vill ni att vi förbereder mat till sällskapet?",
        media: image("evenemang.jpg"),
        suggestions: [reply("Ja, lägg till mat", "bowl-mat"), reply("Bara banan", "bowl-bara"), place("Hitta hit", "bowl-karta")],
      }),
    },
    "bowl-mat": { name: "Evenemang, mat", content: text("Toppen, maten står klar när ni kommer! Här är biljetten. I ett riktigt utskick hade beställningen gått direkt till ert kassasystem."), followUp: { ...TICKET, suggestions: AFTER_EXAMPLE } },
    "bowl-bara": { name: "Evenemang, bara banan", content: text("Då ses vi på fredag kl. 19.00! Här är biljetten. Svaret kom till ert system i samma stund, så personalen vet vad som gäller."), followUp: { ...TICKET, suggestions: AFTER_EXAMPLE } },
    "ex-erbjudande": {
      name: "Exempel: erbjudande",
      content: card({
        title: "Exempel: lunch för två i veckan",
        description: "Betala för en, den andra halva priset, måndag till fredag. Så kan ett erbjudande se ut, med bild, karta och knappar.",
        media: image("erbjudande.jpg"),
        suggestions: [place("Hitta hit", "erb-karta"), reply("Påminn mig på fredag", "erb-paminn"), article("Fler idéer per bransch", "rcs-exempel-bransch")],
      }),
    },
    "erb-paminn": { name: "Påminnelse vald", content: text("Det här är ett exempel, så ingen påminnelse kommer. I ett riktigt utskick hade ni schemalagt den till fredag, bara för de kunder som bad om den.", AFTER_EXAMPLE) },
  };
};

/** Buttons from messages sent before the flow changed, so old threads still get an answer. */
const OLD_POSTBACKS: Record<string, string> = { "exempel-svar": "bok-bekrafta" };

// The opt-out and help answers are word for word the ones in the launch application (docs/rcs-lansering.md).
const STOPPED: Content = text("Du är nu avregistrerad från RCS-meddelanden från rcsdirekt.se. Du kommer inte att få fler RCS-meddelanden från denna avsändare om du inte väljer att registrera dig igen.");
const HELP: Content = text("Behöver du hjälp? Kontakta rcsdirekt.se på info@rcsdirekt.se.");
const HELP_WORDS = /^(hjälp|hjalp|help)[.!? ]*$/i;
const RECEIVED: Content = text("Tack för ditt meddelande. Vi läser det och svarar här.");

/** Actions that open something on the phone; they are reported back, but answering would interrupt. */
const OPENED = /^(oppnade-|artikel-)|-(karta|kalender)$/;

/**
 * Decides what an incoming message means and what to answer.
 * `earlierTexts` is how many free-text messages the number has sent before; only the first gets
 * the automatic receipt, so a customer who keeps writing is not answered by a machine each time.
 */
export function decide(
  incoming: { text?: string | undefined; postbackData?: string | undefined },
  { earlierTexts = 0, fromPrice, now = new Date() }: { earlierTexts?: number; fromPrice?: string | undefined; now?: Date } = {},
): Decision | undefined {
  const said = (incoming.text ?? "").trim();
  const postback = (incoming.postbackData ?? "").trim();
  if (postback === "stopp" || (!postback && STOP_WORDS.test(said))) return { kind: "stop", said: said || "Nej tack", answer: STOPPED, answerName: "Avregistrerad" };
  if (!postback && HELP_WORDS.test(said)) return { kind: "button", said, answer: HELP, answerName: "Hjälp" };
  if (postback) {
    const pressed = said || postback;
    if (OPENED.test(postback)) return { kind: "button", said: `${pressed} (öppnade)` };
    const found = answers(fromPrice, now)[OLD_POSTBACKS[postback] ?? postback];
    if (!found) return { kind: "button", said: pressed };
    return { kind: postback === "kontakt" ? "contact" : "button", said: pressed, answer: found.content, ...(found.followUp ? { followUp: found.followUp } : {}), answerName: found.name };
  }
  if (!said) return undefined;
  return earlierTexts === 0 ? { kind: "text", said, answer: RECEIVED, answerName: "Kvitto" } : { kind: "text", said };
}

/**
 * The same message as plain text with ordinary buttons, for when the provider turns down a richer
 * one (a carousel, a file, or a calendar or map button): the customer still gets an answer.
 */
export function plainVersion(content: Content): Content | undefined {
  if (content.type === "TEXT") return undefined;
  const simple = (list: Suggestion[]) => list.filter((item) => item.type === "REPLY" || item.type === "OPEN_URL").slice(0, 11);
  if (content.type === "FILE") {
    const rest = simple(content.suggestions ?? []);
    return { type: "TEXT", text: `Här kommer filen: ${content.file.url}`, ...(rest.length ? { suggestions: rest } : {}) };
  }
  const cards = content.type === "CARD" ? [content.content] : content.contents;
  const body = cards.map((item) => [item.title, item.description].filter(Boolean).join("\n")).join("\n\n");
  const rest = simple([...cards.flatMap((item) => item.suggestions ?? []), ...(content.suggestions ?? [])]);
  return { type: "TEXT", text: body, ...(rest.length ? { suggestions: rest } : {}) };
}

/** One incoming message as the provider's webhook delivers it. */
export type Inbound = { phone: string; text?: string | undefined; postbackData?: string | undefined };

/**
 * Reads the provider's inbound webhook. The number is in `from` (or `sender` in older formats),
 * and `message.type` is TEXT or SUGGESTION; files and locations are noted as text.
 */
export function parseInbound(body: unknown): Inbound[] {
  const results = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  const found: Inbound[] = [];
  for (const item of results as Record<string, unknown>[]) {
    const phone = [item?.["from"], item?.["sender"]].find((value): value is string => typeof value === "string" && /^\d{6,15}$/.test(value));
    const message = item?.["message"] as Record<string, unknown> | undefined;
    if (!phone || !message) continue;
    const type = typeof message["type"] === "string" ? message["type"] : "";
    const text = typeof message["text"] === "string" ? message["text"].slice(0, 600) : undefined;
    const postbackData = typeof message["postbackData"] === "string" ? message["postbackData"].slice(0, 100) : undefined;
    if (type === "TEXT" || type === "SUGGESTION") found.push({ phone, text, postbackData });
    else if (type) found.push({ phone, text: `(${type === "FILE" ? "skickade en fil" : type === "LOCATION" ? "skickade en plats" : type.toLowerCase()})` });
  }
  return found;
}
