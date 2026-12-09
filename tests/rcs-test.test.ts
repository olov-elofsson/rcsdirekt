import { existsSync } from "node:fs";
import { expect, test } from "bun:test";
import { decide, firstMessage, nextTuesdayAt14, parseInbound, plainVersion, reminderMessage, type CardContent, type Content, type Suggestion } from "../src/lib/rcs-test/flow";
import { rcsTestSchema, swedishMobile } from "../src/lib/rcs-test/phone";
import { alwaysAllowed, basicPassword, sameSecret } from "../src/lib/rcs-test/rcs.server";
import { appendLog, nextStatus, startRefusal } from "../cms/src/lib/rcstest";

test("swedishMobile accepts the ways people write a Swedish mobile number", () => {
  for (const input of ["070-123 45 67", "0701234567", "+46701234567", "+46 (0)70 123 45 67", "0046701234567", "46701234567"])
    expect(swedishMobile(input)).toBe("46701234567");
  for (const input of ["", "08-123 456 78", "+4712345678", "070123456", "07012345678", "0711234567", "ring mig", "+1 415 555 0100"])
    expect(swedishMobile(input)).toBeUndefined();
});

test("the form needs a number and the one approval", () => {
  expect(rcsTestSchema.safeParse({ phone: "070 123 45 67", consent: "on" }).success).toBe(true);
  expect(rcsTestSchema.safeParse({ phone: "070 123 45 67" }).success).toBe(false);
  expect(rcsTestSchema.safeParse({ phone: "08 123 45", consent: "on" }).success).toBe(false);
});

const cardsOf = (content: Content): CardContent[] => (content.type === "CARD" ? [content.content] : content.type === "CAROUSEL" ? content.contents : []);
const inCard = (content: Content): Suggestion[] => cardsOf(content).flatMap((card) => card.suggestions ?? []);
const suggestions = (content: Content): Suggestion[] => [...inCard(content), ...(content.suggestions ?? [])];

test("every button leads somewhere and fits the limits for RCS", () => {
  const seen = new Set<string>();
  const queue: Content[] = [firstMessage, reminderMessage];
  while (queue.length) {
    const content = queue.pop()!;
    // At most three quick replies at a time, so the conversation never feels like much.
    expect((content.suggestions ?? []).length).toBeLessThanOrEqual(3);
    if (content.type === "CAROUSEL") expect(content.contents.length).toBeGreaterThanOrEqual(2);
    if (content.type === "CAROUSEL") expect(content.contents.length).toBeLessThanOrEqual(10);
    for (const card of cardsOf(content)) {
      expect((card.suggestions ?? []).length).toBeLessThanOrEqual(4);
      expect(card.title.length).toBeLessThanOrEqual(200);
      expect(card.description.length).toBeLessThanOrEqual(2000);
      if (card.media) expect(existsSync(`public/rcs-test/${card.media.file.url.split("/rcs-test/")[1]}`)).toBe(true);
    }
    if (content.type === "FILE") expect(existsSync(`public/rcs-test/${content.file.url.split("/rcs-test/")[1]}`)).toBe(true);
    for (const suggestion of suggestions(content)) {
      expect(suggestion.text.length).toBeLessThanOrEqual(25);
      if (seen.has(suggestion.postbackData)) continue;
      seen.add(suggestion.postbackData);
      const decision = decide({ text: suggestion.text, postbackData: suggestion.postbackData }, { fromPrice: "0,316 SEK" });
      expect(decision).toBeDefined();
      if (suggestion.type === "REPLY") expect(decision!.answer).toBeDefined();
      else expect(decision!.answer).toBeUndefined();
      if (decision!.answer) queue.push(decision!.answer);
      if (decision!.followUp) queue.push(decision!.followUp);
    }
  }
  // Every format and every example can be reached from the first message.
  for (const key of ["fmt-snabbsvar", "fmt-kort", "fmt-karusell", "fmt-fil", "ex-bokning", "ex-evenemang", "ex-erbjudande", "pris", "kontakt", "stopp"]) expect(seen.has(key)).toBe(true);
  // A button from the old first message still gets an answer.
  expect(decide({ postbackData: "exempel-svar" })?.answer).toBeDefined();
});

test("the calendar button books 14.00 Stockholm time on the coming Tuesday", () => {
  // Wednesday 9 December 2026 (winter time, UTC+1) → Tuesday 15 December 13.00 UTC.
  expect(nextTuesdayAt14(new Date("2026-12-09T15:00:00Z"))).toEqual({ start: "2026-12-15T13:00:00.000Z", end: "2026-12-15T13:30:00.000Z" });
  // On a Tuesday it is the week after; in summer time it is 12.00 UTC.
  expect(nextTuesdayAt14(new Date("2027-06-08T08:00:00Z")).start).toBe("2027-06-15T12:00:00.000Z");
});

test("a rich message has a plain version with ordinary buttons", () => {
  const carousel = decide({ postbackData: "exempel" })!.answer!;
  const plain = plainVersion(carousel)!;
  expect(plain.type).toBe("TEXT");
  expect(plain.suggestions?.every((item) => item.type === "REPLY" || item.type === "OPEN_URL")).toBe(true);
  expect(plainVersion(decide({ postbackData: "fmt-fil" })!.answer!)).toMatchObject({ type: "TEXT", text: expect.stringContaining("biljett.jpg") });
  expect(decide({ postbackData: "fmt-fil" })!.followUp).toMatchObject({ type: "TEXT" });
  const booking = plainVersion(decide({ postbackData: "ex-bokning" })!.answer!)!;
  expect(booking.suggestions?.map((item) => item.postbackData)).toEqual(["bok-bekrafta", "bok-bokaom"]);
  expect(plainVersion({ type: "TEXT", text: "x" })).toBeUndefined();
});

test("decide tells buttons, contact, stop and free text apart", () => {
  expect(decide({ text: "Kontakta mig", postbackData: "kontakt" })?.kind).toBe("contact");
  expect(decide({ text: "Vad kostar det?", postbackData: "pris" }, { fromPrice: "0,316 SEK" })?.answer).toMatchObject({ type: "TEXT", text: expect.stringContaining("0,316 SEK") });
  for (const word of ["STOPP", "stop", "Stopp!", "avsluta", "Nej tack"]) expect(decide({ text: word })?.kind).toBe("stop");
  expect(decide({ text: "Nej tack", postbackData: "stopp" })?.kind).toBe("stop");
  expect(decide({ text: "HJÄLP" })?.answer).toMatchObject({ text: expect.stringContaining("info@rcsdirekt.se") });
  expect(decide({ text: "Hjälp mig med priset" })?.kind).toBe("text");
  // A sentence that only contains the word is a message to read, not an opt-out.
  expect(decide({ text: "Stoppa inte utskicket på fredag" })?.kind).toBe("text");
  expect(decide({ text: "Hej, kan ni ringa?" })?.answer).toBeDefined();
  expect(decide({ text: "En sak till" }, { earlierTexts: 1 })).toEqual({ kind: "text", said: "En sak till" });
  expect(decide({ text: "okänd", postbackData: "finns-inte" })).toEqual({ kind: "button", said: "okänd" });
  expect(decide({ text: "  " })).toBeUndefined();
});

test("parseInbound reads the provider's webhook for replies and buttons", () => {
  const body = {
    results: [
      { from: "46701234567", to: "rcsdirekt", integrationType: "RCS", messageId: "a", message: { type: "SUGGESTION", text: "Vad kostar det?", postbackData: "pris" } },
      { sender: "46707654321", to: "rcsdirekt", message: { type: "TEXT", text: "Hej" } },
      { from: "46700000000", message: { type: "FILE", url: "https://example.se/bild.jpg" } },
      { from: "inte ett nummer", message: { type: "TEXT", text: "x" } },
      { from: "46701111111" },
    ],
    messageCount: 5,
  };
  expect(parseInbound(body)).toEqual([
    { phone: "46701234567", text: "Vad kostar det?", postbackData: "pris" },
    { phone: "46707654321", text: "Hej", postbackData: undefined },
    { phone: "46700000000", text: "(skickade en fil)" },
  ]);
  expect(parseInbound(null)).toEqual([]);
  expect(parseInbound({ results: "nej" })).toEqual([]);
});

test("the webhook password is read from HTTP Basic and compared whole", () => {
  expect(basicPassword(`Basic ${btoa("rcs:hemligt:ord")}`)).toBe("hemligt:ord");
  expect(basicPassword("Bearer abc")).toBeUndefined();
  expect(basicPassword("Basic %%%")).toBeUndefined();
  expect(basicPassword(null)).toBeUndefined();
  expect(sameSecret("hemligt", "hemligt")).toBe(true);
  expect(sameSecret("hemligt", "hemligT")).toBe(false);
  expect(sameSecret("", "")).toBe(false);
  expect(sameSecret(undefined, "hemligt")).toBe(false);
});

test("CMS: one test per number and day, never after a stop", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");
  const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  expect(startRefusal(undefined, now)).toBeUndefined();
  expect(startRefusal({ status: "sent", lastSentAt: hoursAgo(2) }, now)).toBe("recent");
  expect(startRefusal({ status: "replied", lastSentAt: hoursAgo(25) }, now)).toBeUndefined();
  expect(startRefusal({ status: "failed", lastSentAt: hoursAgo(1) }, now)).toBeUndefined();
  expect(startRefusal({ status: "stopped", lastSentAt: hoursAgo(900) }, now)).toBe("stopped");
});

test("CMS: a stop is final and a wish for contact is kept", () => {
  expect(nextStatus("sent", "button")).toBe("replied");
  expect(nextStatus("replied", "contact")).toBe("contact");
  expect(nextStatus("contact", "button")).toBe("contact");
  expect(nextStatus("contact", "stop")).toBe("stopped");
  expect(nextStatus("stopped", "contact")).toBe("stopped");
  expect(nextStatus("sent", "failed")).toBe("failed");
  expect(nextStatus("replied", "failed")).toBe("replied");
  expect(nextStatus("sent", "reminded")).toBe("sent");
});

test("CMS: the log keeps one line per event and drops the oldest when full", () => {
  const at = new Date("2026-12-09T11:30:00Z");
  expect(appendLog("", "Kunden skrev: hej\nigen", at)).toBe("2026-12-09 12:30  Kunden skrev: hej igen");
  let log = "";
  for (let index = 0; index < 400; index++) log = appendLog(log, `rad ${index} ${"x".repeat(80)}`, at);
  expect(log.length).toBeLessThanOrEqual(20_000);
  expect(log.startsWith("2026-12-09 12:30  rad ")).toBe(true);
  expect(log.endsWith(`rad 399 ${"x".repeat(80)}`)).toBe(true);
});

test("only the numbers in RCS_TEST_ALWAYS_ALLOW skip the limits", () => {
  const before = process.env["RCS_TEST_ALWAYS_ALLOW"];
  process.env["RCS_TEST_ALWAYS_ALLOW"] = "+46 70 123 45 67, 46709999999";
  expect(alwaysAllowed("46701234567")).toBe(true);
  expect(alwaysAllowed("46709999999")).toBe(true);
  expect(alwaysAllowed("46701111111")).toBe(false);
  process.env["RCS_TEST_ALWAYS_ALLOW"] = "";
  expect(alwaysAllowed("46701234567")).toBe(false);
  if (before === undefined) delete process.env["RCS_TEST_ALWAYS_ALLOW"];
  else process.env["RCS_TEST_ALWAYS_ALLOW"] = before;
});

test("every error message links to its own section of the help article", async () => {
  const { RCS_TEST_ERRORS, RCS_TEST_HELP } = await import("../src/lib/rcs-test/phone");
  expect(Object.keys(RCS_TEST_HELP).sort()).toEqual(Object.keys(RCS_TEST_ERRORS).sort());
  const { ARTICLES } = await import("../cms/src/migrations/20261209_150000_test_help");
  const sections = ARTICLES[0]!.sections.map((section) => section.sectionId);
  for (const { section } of Object.values(RCS_TEST_HELP)) expect(sections).toContain(section);
});
