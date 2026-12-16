// The conversation behind the test message on the start page: the first message, what each button
// and reply leads to, and the one reminder. Pure data and decisions, so it can be tested without
// sending anything; rcs.server.ts sends the content and the CMS keeps the record.
//
// The content objects follow the provider's message format (POST /rcs/2/messages, see /utvecklare).

const SITE = "https://rcsdirekt.se";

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

const reply = (label: string, postbackData: string): Suggestion => ({ type: "REPLY", text: label, postbackData });
const text = (body: string, suggestions?: Suggestion[]): Content => ({ type: "TEXT", text: body, ...(suggestions ? { suggestions } : {}) });
/** A link. Opening it is reported back with its postbackData and only logged. */
const link = (label: string, postbackData: string, url: string): Suggestion => ({ type: "OPEN_URL", text: label, postbackData, url });

// Button labels are at most 25 characters.
const BOOK = reply("Boka en tid", "boka");
const PRICE = reply("Vad kostar det?", "pris");
const CONTACT = reply("Kontakta mig", "kontakt");
const NO_THANKS = reply("Nej tack", "stopp");
const SIGN_UP = link("Skapa konto", "oppnade-skapa-konto", `${SITE}/skapa-konto`);

/**
 * The message the form on the start page sends. Simple on purpose (the owner's wish): one card with
 * our own banner, then a booking that shows a carousel, a quick reply and a calendar button, and
 * prices or contact. Short texts, at most three quick replies at a time, and no stock photos.
 */
export const firstMessage: Content = {
  type: "CARD",
  orientation: "VERTICAL",
  alignment: "LEFT",
  content: {
    title: "Hej! Det här är RCS",
    description: "Ett meddelande med bild och knappar från en verifierad avsändare. Prova att boka en tid. Svara STOPP för att avsluta.",
    media: { file: { url: `${SITE}/rcs-test/valkommen.jpg` }, height: "SHORT" },
    suggestions: [BOOK, link("Öppna rcsdirekt.se", "oppnade-startsidan", SITE)],
  },
  suggestions: [PRICE, CONTACT],
};

/** The one follow-up, sent a day or two later to those who have not answered. */
export const reminderMessage: Content = text("Hej igen från rcsdirekt.se! Vill du prova att boka en tid med RCS?", [BOOK, PRICE, NO_THANKS]);

/** What the customer did, as the CMS records it. */
export type EventKind = "button" | "text" | "contact" | "stop";

export type Decision = {
  kind: EventKind;
  /** What the customer pressed or wrote, for the log. */
  said: string;
  /** Our answer, if there is one. */
  answer?: Content;
  /** A second message right after the answer. */
  followUp?: Content;
  /** A short name for the answer, for the log. */
  answerName?: string;
};

const STOP_WORDS = /^(stopp?|avsluta|avregistrera|avanmäl|sluta|nej tack)[.! ]*$/i;

/** The coming weekday (1 = Monday) at the given time in Stockholm, a week ahead if it is today, as UTC. */
export function nextWeekdayAt(now: Date, weekday: number, hour: number, minute = 0): { start: string; end: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", timeZoneName: "longOffset" })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  ) as Record<string, string>;
  const days = ((weekday - ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts["weekday"] ?? "") + 7) % 7) || 7;
  const offset = /GMT([+-])(\d{2}):(\d{2})/.exec(parts["timeZoneName"] ?? "");
  const offsetMinutes = offset ? (offset[1] === "-" ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) : 60;
  const start = Date.UTC(Number(parts["year"]), Number(parts["month"]) - 1, Number(parts["day"]) + days, hour, minute) - offsetMinutes * 60_000;
  return { start: new Date(start).toISOString(), end: new Date(start + 30 * 60_000).toISOString() };
}

/** The times in the booking example: label, weekday (1 = Monday), hour and minute. */
const TIMES = [
  { key: "tisdag", day: "Tisdag", weekday: 2, hour: 10, minute: 0 },
  { key: "onsdag", day: "Onsdag", weekday: 3, hour: 13, minute: 30 },
  { key: "torsdag", day: "Torsdag", weekday: 4, hour: 16, minute: 0 },
] as const;
const clock = (hour: number, minute: number) => `${hour}.${String(minute).padStart(2, "0")}`;

type Answer = { name: string; content: Content; followUp?: Content };

const answers = (fromPrice: string | undefined, now: Date): Record<string, Answer> => ({
  pris: {
    name: "Priser",
    content: text(fromPrice ? `Från ${fromPrice} per meddelande, utan månadsavgift.` : "Ni betalar per meddelande, utan månadsavgift.", [link("Se priser", "oppnade-priser", `${SITE}/priser`), SIGN_UP, CONTACT]),
  },
  kontakt: { name: "Kontakt", content: text("Tack! Vi hör av oss på det här numret.", [SIGN_UP]) },
  // A carousel of free times; each is chosen with one tap.
  boka: {
    name: "Boka (karusell)",
    content: {
      type: "CAROUSEL",
      cardWidth: "SMALL",
      contents: TIMES.map((time) => ({ title: `${time.day} ${clock(time.hour, time.minute)}`, description: "Ledig tid", suggestions: [reply("Välj", `tid-${time.key}`)] })),
    },
  },
  ...Object.fromEntries(
    TIMES.map((time) => {
      const slot = nextWeekdayAt(now, time.weekday, time.hour, time.minute);
      const when = `${time.day.toLowerCase()} kl. ${clock(time.hour, time.minute)}`;
      return [
        `tid-${time.key}`,
        {
          name: "Tid vald",
          content: text(`Klart, du har en tid ${when}. Så kan era kunder boka med ett tryck.`, [
            { type: "CREATE_CALENDAR_EVENT", text: "Lägg i kalendern", postbackData: "tid-kalender", startTime: slot.start, endTime: slot.end, title: "Exempeltid från rcsdirekt.se", description: "En påhittad tid från testet på rcsdirekt.se." },
            PRICE,
            CONTACT,
          ]),
        },
      ];
    }),
  ),
});

/** Buttons from messages sent before the flow changed, so old threads still get an answer. */
const OLD_POSTBACKS: Record<string, string> = { exempel: "boka", format: "boka", "exempel-svar": "boka" };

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
