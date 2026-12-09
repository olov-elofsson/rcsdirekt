// The conversation behind the test message on the start page: the first message, what each button
// and reply leads to, and the one reminder. Pure data and decisions, so it can be tested without
// sending anything; rcs.server.ts sends the content and the CMS keeps the record.
//
// The content objects follow the provider's message format (POST /rcs/2/messages, see /utvecklare).

const SITE = "https://rcsdirekt.se";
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
  | { type: "CARD"; orientation: "VERTICAL"; alignment: "LEFT"; content: CardContent; suggestions?: Suggestion[] }
  | { type: "CAROUSEL"; cardWidth: "SMALL" | "MEDIUM"; contents: CardContent[]; suggestions?: Suggestion[] };

const reply = (text: string, postbackData: string): Suggestion => ({ type: "REPLY", text, postbackData });
const card = (content: CardContent, suggestions?: Suggestion[]): Content => ({ type: "CARD", orientation: "VERTICAL", alignment: "LEFT", content, ...(suggestions ? { suggestions } : {}) });
/** A picture in public/rcs-test: photos from the site's customer examples (without names or logos) and the sender's banner. */
const image = (file: string, height: Media["height"] = "MEDIUM"): Media => ({ file: { url: `${IMAGES}/${file}` }, height });
/** A link. Opening it is reported back with its postbackData (`oppnade-…` or `artikel-…`) and only logged. */
const link = (text: string, postbackData: string, url: string): Suggestion => ({ type: "OPEN_URL", text, postbackData, url });
const article = (text: string, slug: string): Suggestion => link(text, `artikel-${slug}`, `${SITE}/blogg/${slug}`);

// Button labels are at most 25 characters.
const PRICE = reply("Vad kostar det?", "pris");
const EXAMPLES = reply("Visa exempel", "exempel");
const MORE = reply("Fler exempel", "exempel");
const CONTACT = reply("Kontakta mig", "kontakt");
const NO_THANKS = reply("Nej tack", "stopp");
const SIGN_UP = link("Skapa konto", "oppnade-skapa-konto", `${SITE}/skapa-konto`);
/** What follows each finished example. */
const NEXT = [MORE, PRICE, CONTACT];

/**
 * The message the form on the start page sends. The conversation shows one thing RCS can do at a
 * time: a verified sender with a card and buttons, then a carousel with photos, then examples with
 * calendar, map and two-way replies, and each answer arrives in the same moment, as it would in a business's
 * own system. Examples are always labelled as examples.
 */
export const firstMessage: Content = card(
  {
    title: "Hej! Det här är RCS",
    description:
      "Du bad om ett test på rcsdirekt.se. Meddelandet kommer från en verifierad avsändare med namn och logotyp, och du svarar med knapparna. Välj vad du vill se. Svara STOPP om du inte vill ha fler meddelanden.",
    media: image("valkommen.jpg", "SHORT"),
    suggestions: [EXAMPLES, article("Vad är RCS?", "vad-ar-rcs")],
  },
  [PRICE, CONTACT],
);

/** The one follow-up, sent a day or two later to those who have not answered. */
export const reminderMessage: Content = {
  type: "TEXT",
  text: "Hej igen från rcsdirekt.se. Du testade RCS hos oss häromdagen. Vill du se några exempel eller veta vad det kostar?",
  suggestions: [EXAMPLES, PRICE, CONTACT, NO_THANKS],
};

/** What the customer did, as the CMS records it. */
export type EventKind = "button" | "text" | "contact" | "stop";

export type Decision = {
  kind: EventKind;
  /** What the customer pressed or wrote, for the log. */
  said: string;
  /** Our answer, if there is one. */
  answer?: Content;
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

const answers = (fromPrice: string | undefined, now: Date): Record<string, { name: string; content: Content }> => {
  const tuesday = nextTuesdayAt14(now);
  const rebooked = (day: string): Content => ({
    type: "TEXT",
    text: `Klart, din nya tid är ${day}. Så kan kunden boka om själv, utan att ringa. I ett riktigt utskick hade ert bokningssystem fått den nya tiden direkt.`,
    suggestions: NEXT,
  });
  return {
    pris: {
      name: "Priser",
      content: {
        type: "TEXT",
        text: fromPrice
          ? `Ni betalar per meddelande, utan månadsavgift. Listpriset är från ${fromPrice} per meddelande och beror på meddelandetyp och mottagarens operatör.`
          : "Ni betalar per meddelande, utan månadsavgift. Priset beror på meddelandetyp och mottagarens operatör.",
        suggestions: [link("Se priser", "oppnade-priser", `${SITE}/priser`), SIGN_UP, EXAMPLES, CONTACT],
      },
    },
    exempel: {
      name: "Exempel (karusell)",
      content: {
        type: "CAROUSEL",
        cardWidth: "MEDIUM",
        contents: [
          { title: "Bokning", description: "Påminn om tiden och låt kunden bekräfta, boka om eller spara den i kalendern.", media: image("verkstad.jpg"), suggestions: [reply("Prova bokning", "ex-bokning")] },
          { title: "Evenemang", description: "Bekräfta bokningen och låt sällskapet lägga till mer med en knapp.", media: image("bowling.jpg"), suggestions: [reply("Prova evenemang", "ex-evenemang")] },
          { title: "Erbjudande", description: "Visa erbjudandet med bild, karta och en knapp som leder vidare.", media: image("restaurang.jpg"), suggestions: [reply("Prova erbjudande", "ex-erbjudande")] },
        ],
        suggestions: [PRICE, CONTACT],
      },
    },
    "ex-bokning": {
      name: "Exempel: bokning",
      content: card({
        title: "Exempel: din bil på service tisdag kl. 14.00",
        description: "Så kan en påminnelse från en verkstad se ut. Kunden bekräftar, bokar om eller lägger tiden i sin kalender med ett tryck.",
        media: image("verkstad.jpg"),
        suggestions: [
          reply("Bekräfta", "bok-bekrafta"),
          reply("Boka om", "bok-bokaom"),
          { type: "CREATE_CALENDAR_EVENT", text: "Lägg i kalendern", postbackData: "bok-kalender", startTime: tuesday.start, endTime: tuesday.end, title: "Service (exempel från rcsdirekt.se)", description: "En påhittad tid från testet på rcsdirekt.se." },
        ],
      }),
    },
    "bok-bekrafta": {
      name: "Bokning bekräftad",
      content: { type: "TEXT", text: "Tack, vi ses på tisdag kl. 14.00! I ett riktigt utskick hade ert bokningssystem fått svaret i samma stund och markerat tiden som bekräftad.", suggestions: NEXT },
    },
    "bok-bokaom": {
      name: "Boka om",
      content: { type: "TEXT", text: "Vilken tid passar bättre?", suggestions: [reply("Onsdag kl. 10.00", "tid-onsdag"), reply("Torsdag kl. 15.30", "tid-torsdag"), reply("Fredag kl. 9.00", "tid-fredag")] },
    },
    "tid-onsdag": { name: "Ny tid", content: rebooked("onsdag kl. 10.00") },
    "tid-torsdag": { name: "Ny tid", content: rebooked("torsdag kl. 15.30") },
    "tid-fredag": { name: "Ny tid", content: rebooked("fredag kl. 9.00") },
    "ex-evenemang": {
      name: "Exempel: evenemang",
      content: card({
        title: "Exempel: banan är bokad fredag kl. 19.00",
        description: "Ni är sex personer på bana 4. Vill ni att vi förbereder mat till sällskapet?",
        media: image("bowling.jpg"),
        suggestions: [reply("Ja, lägg till mat", "bowl-mat"), reply("Bara banan", "bowl-bara")],
      }),
    },
    "bowl-mat": { name: "Evenemang, mat", content: { type: "TEXT", text: "Toppen, maten står klar när ni kommer! I ett riktigt utskick hade beställningen gått direkt till ert kassa- eller bokningssystem.", suggestions: NEXT } },
    "bowl-bara": { name: "Evenemang, bara banan", content: { type: "TEXT", text: "Då ses vi på fredag kl. 19.00! Svaret hade kommit till ert system i samma stund, så personalen vet vad som gäller.", suggestions: NEXT } },
    "ex-erbjudande": {
      name: "Exempel: erbjudande",
      content: card({
        title: "Exempel: lunch för två i veckan",
        description: "Betala för en, den andra halva priset, måndag till fredag. Så kan ett erbjudande se ut, med bild, karta och knappar.",
        media: image("restaurang.jpg"),
        suggestions: [
          { type: "SHOW_LOCATION", text: "Hitta hit", postbackData: "erb-karta", latitude: 59.3326, longitude: 18.0649, label: "Restaurangen (exempel)" },
          reply("Påminn mig på fredag", "erb-paminn"),
          article("Fler idéer per bransch", "rcs-exempel-bransch"),
        ],
      }),
    },
    "erb-paminn": {
      name: "Påminnelse vald",
      content: { type: "TEXT", text: "Det här är ett exempel, så ingen påminnelse kommer. I ett riktigt utskick hade ni schemalagt den till fredag, bara för de kunder som bad om den.", suggestions: NEXT },
    },
    kontakt: {
      name: "Kontakt",
      content: { type: "TEXT", text: "Tack! Vi hör av oss till dig på det här numret.", suggestions: [SIGN_UP, MORE] },
    },
  };
};

/** Buttons from messages sent before the flow changed, so old threads still get an answer. */
const OLD_POSTBACKS: Record<string, string> = { "exempel-svar": "bok-bekrafta" };

// The opt-out and help answers are word for word the ones in the launch application (docs/rcs-lansering.md).
const STOPPED: Content = {
  type: "TEXT",
  text: "Du är nu avregistrerad från RCS-meddelanden från rcsdirekt.se. Du kommer inte att få fler RCS-meddelanden från denna avsändare om du inte väljer att registrera dig igen.",
};
const HELP: Content = { type: "TEXT", text: "Behöver du hjälp? Kontakta rcsdirekt.se på info@rcsdirekt.se." };
const HELP_WORDS = /^(hjälp|hjalp|help)[.!? ]*$/i;
const RECEIVED: Content = { type: "TEXT", text: "Tack för ditt meddelande. Vi läser det och svarar här." };

/** Actions that open something on the phone; they are reported back, but answering would interrupt. */
const OPENED = /^(oppnade-|artikel-)|^(bok-kalender|erb-karta)$/;

/**
 * Decides what an incoming message means and what to answer.
 * `earlierTexts` is how many free-text messages the number has sent before; only the first gets
 * the automatic receipt, so a customer who keeps writing is not answered by a machine each time.
 */
export function decide(
  incoming: { text?: string | undefined; postbackData?: string | undefined },
  { earlierTexts = 0, fromPrice, now = new Date() }: { earlierTexts?: number; fromPrice?: string | undefined; now?: Date } = {},
): Decision | undefined {
  const text = (incoming.text ?? "").trim();
  const postback = (incoming.postbackData ?? "").trim();
  if (postback === "stopp" || (!postback && STOP_WORDS.test(text))) return { kind: "stop", said: text || "Nej tack", answer: STOPPED, answerName: "Avregistrerad" };
  if (!postback && HELP_WORDS.test(text)) return { kind: "button", said: text, answer: HELP, answerName: "Hjälp" };
  if (postback) {
    const said = text || postback;
    if (OPENED.test(postback)) return { kind: "button", said: `${said} (öppnade)` };
    const answer = answers(fromPrice, now)[OLD_POSTBACKS[postback] ?? postback];
    if (!answer) return { kind: "button", said };
    return { kind: postback === "kontakt" ? "contact" : "button", said, answer: answer.content, answerName: answer.name };
  }
  if (!text) return undefined;
  return earlierTexts === 0 ? { kind: "text", said: text, answer: RECEIVED, answerName: "Kvitto" } : { kind: "text", said: text };
}

/**
 * The same message as plain text with ordinary buttons, for when the provider turns down a richer
 * one (a carousel, or a calendar or map button): the customer still gets an answer.
 */
export function plainVersion(content: Content): Content | undefined {
  if (content.type === "TEXT") return undefined;
  const cards = content.type === "CARD" ? [content.content] : content.contents;
  const text = cards.map((item) => [item.title, item.description].filter(Boolean).join("\n")).join("\n\n");
  const simple = [...cards.flatMap((item) => item.suggestions ?? []), ...(content.suggestions ?? [])].filter((item) => item.type === "REPLY" || item.type === "OPEN_URL");
  return { type: "TEXT", text, ...(simple.length ? { suggestions: simple.slice(0, 11) } : {}) };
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
