// The conversation behind the test message on the start page: the first message, what each button
// and reply leads to, and the one reminder. Pure data and decisions, so it can be tested without
// sending anything; rcs.server.ts sends the content and the CMS keeps the record.
//
// The content objects follow the provider's message format (POST /rcs/2/messages, see /utvecklare).

const SITE = "https://rcsdirekt.se";
/**
 * Photos from Unsplash (free licence, which allows linking to their image server; never customers'
 * photos). Each is cropped by the image server to the size the card shows.
 */
const PHOTOS = {
  valkommen: "1758876018661-41b3c4012df8",
  snabbsvar: "1512428559087-560fa5ceab42",
  knappar: "1548345680-f5475ea5df84",
  karusell: "1441984904996-e0b6ba687e04",
  fil: "1459749411175-04bf5292ceea",
  konsert: "1470229722913-7c0e2dbbafd3",
  bokning: "1625047509248-ec889cbff17f",
  evenemang: "1463411563105-157075b06f96",
  erbjudande: "1755811248324-c70c1f10a7fd",
  pasta: "1473093226795-af9932fe5856",
  sallad: "1512621776951-a57141f2eefd",
  soppa: "1764015939059-2c5dee249315",
} as const;
export const photoUrl = (name: keyof typeof PHOTOS, width = 1200, height = 600) =>
  `https://images.unsplash.com/photo-${PHOTOS[name]}?w=${width}&h=${height}&fit=crop&crop=${name === "valkommen" ? "faces" : "entropy"}&q=80&fm=jpg`;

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
const image = (name: keyof typeof PHOTOS, height: Media["height"] = "MEDIUM"): Media =>
  ({ file: { url: height === "SHORT" ? photoUrl(name, 1200, 400) : photoUrl(name) }, height });
const small = (name: keyof typeof PHOTOS): Media => ({ file: { url: photoUrl(name, 800, 600) }, height: "MEDIUM" });
/** A link. Opening it is reported back with its postbackData and only logged. */
const link = (label: string, postbackData: string, url: string): Suggestion => ({ type: "OPEN_URL", text: label, postbackData, url });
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
/** What follows a format that has been tried, and a finished example: never more than three. */
const AFTER_FORMAT = [MORE_FORMATS, EXAMPLES, CONTACT];
const AFTER_EXAMPLE = [MORE_EXAMPLES, PRICE, CONTACT];
const PHOTO_FILE: Content = { type: "FILE", file: { url: photoUrl("konsert", 1200, 900) } };

/**
 * The message the form on the start page sends. From it the visitor can try the formats (quick
 * replies, a card with buttons for a page, a map and the calendar, a carousel and a file) or
 * examples of what businesses use RCS for. Short texts and at most three quick replies at a time,
 * so it never feels like much (the owner's wish); examples are always labelled as examples.
 */
export const firstMessage: Content = card({
  title: "Hej! Det här är RCS",
  description: "Bilder, knappar och svar i samma tråd, från en verifierad avsändare. Välj vad du vill se. Svara STOPP för att avsluta.",
  media: image("valkommen", "SHORT"),
  suggestions: [FORMATS, EXAMPLES],
});

/** The one follow-up, sent a day or two later to those who have not answered. */
export const reminderMessage: Content = text("Hej igen från rcsdirekt.se! Vill du se mer av RCS?", [FORMATS, EXAMPLES, NO_THANKS]);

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
  const done = (line: string, after: Suggestion[]): Content => text(line, after);
  return {
    pris: {
      name: "Priser",
      content: text(
        fromPrice ? `Från ${fromPrice} per meddelande, utan månadsavgift.` : "Ni betalar per meddelande, utan månadsavgift.",
        [link("Se priser", "oppnade-priser", `${SITE}/priser`), SIGN_UP, CONTACT],
      ),
    },
    kontakt: { name: "Kontakt", content: text("Tack! Vi hör av oss på det här numret.", [SIGN_UP]) },

    // The formats: one card each, a line on what it is, and a button to try it
    format: {
      name: "Formaten (karusell)",
      content: {
        type: "CAROUSEL",
        cardWidth: "MEDIUM",
        contents: [
          { title: "Snabbsvar", description: "Kunden svarar med ett tryck.", media: image("snabbsvar"), suggestions: [reply("Prova", "fmt-snabbsvar")] },
          { title: "Kort med knappar", description: "Knappar som öppnar en sida, en karta eller kalendern.", media: image("knappar"), suggestions: [reply("Prova", "fmt-kort")] },
          { title: "Karusell", description: "Flera kort att svepa mellan, som de här.", media: image("karusell"), suggestions: [reply("Prova", "fmt-karusell")] },
          { title: "Fil", description: "Bild, video eller PDF direkt i chatten.", media: image("fil"), suggestions: [reply("Prova", "fmt-fil")] },
        ],
        suggestions: [EXAMPLES, CONTACT],
      },
    },
    "fmt-snabbsvar": { name: "Format: snabbsvar", content: text("Vilken dag passar dig?", [reply("Måndag", "snabb-mandag"), reply("Onsdag", "snabb-onsdag"), reply("Fredag", "snabb-fredag")]) },
    "snabb-mandag": { name: "Snabbsvar valt", content: done("Måndag, noterat! Svaret når företagets system direkt.", AFTER_FORMAT) },
    "snabb-onsdag": { name: "Snabbsvar valt", content: done("Onsdag, noterat! Svaret når företagets system direkt.", AFTER_FORMAT) },
    "snabb-fredag": { name: "Snabbsvar valt", content: done("Fredag, noterat! Svaret når företagets system direkt.", AFTER_FORMAT) },
    "fmt-kort": {
      name: "Format: kort",
      content: card({
        title: "Prova knapparna",
        description: "En öppnar en sida, en visar kartan och en lägger en tid i din kalender.",
        media: image("bokning"),
        suggestions: [link("Öppna rcsdirekt.se", "oppnade-startsidan", SITE), place("Visa på kartan", "knapp-karta"), calendar("knapp-kalender", "Exempeltid från rcsdirekt.se"), MORE_FORMATS],
      }),
    },
    "fmt-karusell": {
      name: "Format: karusell",
      content: {
        type: "CAROUSEL",
        cardWidth: "SMALL",
        contents: [
          { title: "Pasta", description: "Dagens lunch", media: small("pasta"), suggestions: [reply("Välj", "kar-pasta")] },
          { title: "Sallad", description: "Dagens gröna", media: small("sallad"), suggestions: [reply("Välj", "kar-sallad")] },
          { title: "Soppa", description: "Dagens soppa", media: small("soppa"), suggestions: [reply("Välj", "kar-soppa")] },
        ],
      },
    },
    "kar-pasta": { name: "Karusell vald", content: done("Pasta, beställd! Så väljer kunden direkt i karusellen.", AFTER_FORMAT) },
    "kar-sallad": { name: "Karusell vald", content: done("Sallad, beställd! Så väljer kunden direkt i karusellen.", AFTER_FORMAT) },
    "kar-soppa": { name: "Karusell vald", content: done("Soppa, beställd! Så väljer kunden direkt i karusellen.", AFTER_FORMAT) },
    "fmt-fil": { name: "Format: fil", content: PHOTO_FILE, followUp: done("Det där var en bild som fil. Video och PDF fungerar likadant.", AFTER_FORMAT) },

    // Examples of what businesses use it for
    exempel: {
      name: "Exempel (karusell)",
      content: {
        type: "CAROUSEL",
        cardWidth: "MEDIUM",
        contents: [
          { title: "Bokning", description: "En påminnelse där kunden bekräftar eller bokar om.", media: image("bokning"), suggestions: [reply("Prova", "ex-bokning")] },
          { title: "Evenemang", description: "Bokning och tillägg i samma tråd.", media: image("evenemang"), suggestions: [reply("Prova", "ex-evenemang")] },
          { title: "Erbjudande", description: "Bild, karta och en påminnelse.", media: image("erbjudande"), suggestions: [reply("Prova", "ex-erbjudande")] },
        ],
        suggestions: [FORMATS, PRICE],
      },
    },
    "ex-bokning": {
      name: "Exempel: bokning",
      content: card({
        title: "Service tisdag kl. 14.00",
        description: "Exempel på en påminnelse från en verkstad.",
        media: image("bokning"),
        suggestions: [reply("Bekräfta", "bok-bekrafta"), reply("Boka om", "bok-bokaom"), calendar("bok-kalender", "Service (exempel från rcsdirekt.se)")],
      }),
    },
    "bok-bekrafta": { name: "Bokning bekräftad", content: done("Tack, vi ses på tisdag! Svaret når bokningssystemet direkt.", AFTER_EXAMPLE) },
    "bok-bokaom": { name: "Boka om", content: text("Vilken tid passar bättre?", [reply("Onsdag kl. 10.00", "tid-onsdag"), reply("Torsdag kl. 15.30", "tid-torsdag"), reply("Fredag kl. 9.00", "tid-fredag")]) },
    "tid-onsdag": { name: "Ny tid", content: done("Klart, din nya tid är onsdag kl. 10.00.", AFTER_EXAMPLE) },
    "tid-torsdag": { name: "Ny tid", content: done("Klart, din nya tid är torsdag kl. 15.30.", AFTER_EXAMPLE) },
    "tid-fredag": { name: "Ny tid", content: done("Klart, din nya tid är fredag kl. 9.00.", AFTER_EXAMPLE) },
    "ex-evenemang": {
      name: "Exempel: evenemang",
      content: card({
        title: "Bana 4, fredag kl. 19.00",
        description: "Exempel från en bowlinghall. Vill ni ha mat till sällskapet?",
        media: image("evenemang"),
        suggestions: [reply("Ja, gärna", "bowl-mat"), reply("Bara banan", "bowl-bara"), place("Hitta hit", "bowl-karta")],
      }),
    },
    "bowl-mat": { name: "Evenemang, mat", content: done("Toppen, maten står klar när ni kommer!", AFTER_EXAMPLE) },
    "bowl-bara": { name: "Evenemang, bara banan", content: done("Då ses vi på fredag!", AFTER_EXAMPLE) },
    "ex-erbjudande": {
      name: "Exempel: erbjudande",
      content: card({
        title: "Lunch för två, andra halva priset",
        description: "Exempel från en restaurang. Gäller måndag till fredag.",
        media: image("erbjudande"),
        suggestions: [place("Hitta hit", "erb-karta"), reply("Påminn mig på fredag", "erb-paminn")],
      }),
    },
    "erb-paminn": { name: "Påminnelse vald", content: done("Det här är bara ett exempel, så ingen påminnelse kommer.", AFTER_EXAMPLE) },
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
