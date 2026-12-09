// The conversation behind the test message on the start page: the first message, what each button
// and reply leads to, and the one reminder. Pure data and decisions, so it can be tested without
// sending anything; rcs.server.ts sends the content and the CMS keeps the record.
//
// The content objects follow the provider's message format (POST /rcs/2/messages, see /utvecklare).

const SITE = "https://rcsdirekt.se";

export type Suggestion =
  | { type: "REPLY"; text: string; postbackData: string }
  | { type: "OPEN_URL"; text: string; postbackData: string; url: string };

export type Content =
  | { type: "TEXT"; text: string; suggestions?: Suggestion[] }
  | {
      type: "CARD";
      orientation: "VERTICAL";
      alignment: "LEFT";
      /** Buttons inside the card, at most four. */
      content: { title: string; description: string; media?: { file: { url: string }; height: "SHORT" | "MEDIUM" | "TALL" }; suggestions?: Suggestion[] };
      /** Quick replies under the card, at most eleven. */
      suggestions?: Suggestion[];
    };

const reply = (text: string, postbackData: string): Suggestion => ({ type: "REPLY", text, postbackData });

// Button labels are at most 25 characters.
const PRICE = reply("Vad kostar det?", "pris");
const EXAMPLE = reply("Visa ett exempel", "exempel");
const CONTACT = reply("Kontakta mig", "kontakt");
const NO_THANKS = reply("Nej tack", "stopp");

/** A button that opens one of our articles. Opening it is reported back as `artikel-<slug>` and only logged. */
const article = (text: string, slug: string): Suggestion => ({ type: "OPEN_URL", text, postbackData: `artikel-${slug}`, url: `${SITE}/blogg/${slug}` });

/** The message the form on the start page sends. */
export const firstMessage: Content = {
  type: "CARD",
  orientation: "VERTICAL",
  alignment: "LEFT",
  content: {
    title: "Så här ser RCS ut",
    description: "Ni bad om ett test på rcsdirekt.se. Läs mer om RCS här, eller välj ett svar nedanför, så svarar vi direkt. Svara STOPP om ni inte vill ha fler meddelanden.",
    media: { file: { url: `${SITE}/og.png` }, height: "MEDIUM" },
    suggestions: [article("Vad är RCS?", "vad-ar-rcs"), article("RCS eller sms?", "rcs-vs-sms"), article("Exempel per bransch", "rcs-exempel-bransch")],
  },
  suggestions: [PRICE, EXAMPLE, CONTACT],
};

/** The one follow-up, sent a day later to those who ticked the box and have not answered. */
export const reminderMessage: Content = {
  type: "TEXT",
  text: "Hej igen från rcsdirekt.se. Ni testade RCS hos oss nyligen. Vill ni veta mer?",
  suggestions: [PRICE, CONTACT, NO_THANKS],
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

const answers = (fromPrice?: string): Record<string, { name: string; content: Content }> => ({
  pris: {
    name: "Priser",
    content: {
      type: "TEXT",
      text: fromPrice
        ? `Ni betalar per meddelande. Listpriset är från ${fromPrice} per meddelande och beror på meddelandetyp och mottagarens operatör.`
        : "Ni betalar per meddelande. Priset beror på meddelandetyp och mottagarens operatör.",
      suggestions: [{ type: "OPEN_URL", text: "Se priser", postbackData: "oppnade-priser", url: `${SITE}/priser` }, EXAMPLE, CONTACT],
    },
  },
  exempel: {
    name: "Exempel",
    content: {
      type: "CARD",
      orientation: "VERTICAL",
      alignment: "LEFT",
      content: {
        title: "Exempel: er tid på tisdag",
        description: "Så kan en bokningsbekräftelse se ut. Kunden svarar med en knapp i stället för att ringa.",
        suggestions: [reply("Bekräfta", "exempel-svar"), reply("Boka om", "exempel-svar")],
      },
    },
  },
  "exempel-svar": {
    name: "Exempel, svar",
    content: {
      type: "TEXT",
      text: "I ett riktigt utskick hade ert system fått svaret i samma stund. Det var hela exemplet.",
      suggestions: [PRICE, CONTACT],
    },
  },
  kontakt: {
    name: "Kontakt",
    content: { type: "TEXT", text: "Tack. Vi hör av oss till er på det här numret." },
  },
});

// The opt-out and help answers are word for word the ones in the launch application (docs/rcs-lansering.md).
const STOPPED: Content = {
  type: "TEXT",
  text: "Du är nu avregistrerad från RCS-meddelanden från rcsdirekt.se. Du kommer inte att få fler RCS-meddelanden från denna avsändare om du inte väljer att registrera dig igen.",
};
const HELP: Content = { type: "TEXT", text: "Behöver du hjälp? Kontakta rcsdirekt.se på info@rcsdirekt.se." };
const HELP_WORDS = /^(hjälp|hjalp|help)[.!? ]*$/i;
const RECEIVED: Content = { type: "TEXT", text: "Tack för ert meddelande. Vi läser det och svarar här." };

/**
 * Decides what an incoming message means and what to answer.
 * `earlierTexts` is how many free-text messages the number has sent before; only the first gets
 * the automatic receipt, so a customer who keeps writing is not answered by a machine each time.
 */
export function decide(
  incoming: { text?: string | undefined; postbackData?: string | undefined },
  { earlierTexts = 0, fromPrice }: { earlierTexts?: number; fromPrice?: string | undefined } = {},
): Decision | undefined {
  const text = (incoming.text ?? "").trim();
  const postback = (incoming.postbackData ?? "").trim();
  if (postback === "stopp" || (!postback && STOP_WORDS.test(text))) return { kind: "stop", said: text || "Nej tack", answer: STOPPED, answerName: "Avregistrerad" };
  if (!postback && HELP_WORDS.test(text)) return { kind: "button", said: text, answer: HELP, answerName: "Hjälp" };
  if (postback) {
    const said = text || postback;
    // Opening a link is reported back too; it is worth a line in the log but needs no answer.
    if (postback === "oppnade-priser") return { kind: "button", said: "Se priser (öppnade prissidan)" };
    if (postback.startsWith("artikel-")) return { kind: "button", said: `${text || postback} (öppnade artikeln)` };
    const answer = answers(fromPrice)[postback];
    if (!answer) return { kind: "button", said };
    return { kind: postback === "kontakt" ? "contact" : "button", said, answer: answer.content, answerName: answer.name };
  }
  if (!text) return undefined;
  return earlierTexts === 0 ? { kind: "text", said: text, answer: RECEIVED, answerName: "Kvitto" } : { kind: "text", said: text };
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
