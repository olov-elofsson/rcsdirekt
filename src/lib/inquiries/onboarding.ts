// The start-up guide at /uppstart: its answers, the checks it shows while the customer fills it
// in, and how the answers become one inquiry in the CMS (/api/onboarding). The limits match
// createOnboarding in cms/src/lib/leads.ts.
import { z } from "zod";

export const ONBOARDING_LIMITS = { files: 8, fileBytes: 20 * 1024 * 1024, totalBytes: 28 * 1024 * 1024 };
// PDF for briefs and drafts; never spreadsheets or text files, so no recipient lists come this way.
export const ONBOARDING_FILE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/quicktime", "application/pdf"];
export const LOGO_SIZE = { width: 224, height: 224 };
export const BANNER_SIZE = { width: 1440, height: 448 };

export const GOALS = ["Köp", "Bokning", "Besök", "Annat"] as const;
export const FALLBACKS = ["SMS i stället", "Inget"] as const;
export const MEASURES = ["Klick", "Köp", "Bokningar"] as const;

export type Answers = {
  fillerName: string;
  fillerEmail: string;
  company: string;
  senderName: string;
  description: string;
  color: string;
  website: string;
  phone: string;
  email: string;
  privacyUrl: string;
  termsUrl: string;
  approverName: string;
  approverEmail: string;
  testNumbers: string[];
  recipients: string;
  consent: boolean;
  numbersFrom: string;
  goal: string;
  offer: string;
  buttonUrl: string;
  sendAt: string;
  fallback: string;
  replyTo: string;
  measure: string[];
  campaignApproverName: string;
  campaignApproverEmail: string;
  orgNumber: string;
  invoiceTo: string;
  invoiceRef: string;
  logins: string;
  /** Free text per block, for what the customer is unsure of or wants to add. */
  notesAgent: string;
  notesLists: string;
  notesCampaign: string;
  notesAgreement: string;
};

export const emptyAnswers = (): Answers => ({
  fillerName: "", fillerEmail: "", notesAgent: "", notesLists: "", notesCampaign: "", notesAgreement: "",
  company: "", senderName: "", description: "", color: "#15115F", website: "", phone: "", email: "",
  privacyUrl: "", termsUrl: "", approverName: "", approverEmail: "", testNumbers: ["", "", "", "", ""],
  recipients: "", consent: false, numbersFrom: "", goal: "", offer: "", buttonUrl: "", sendAt: "",
  fallback: "", replyTo: "", measure: [], campaignApproverName: "", campaignApproverEmail: "",
  orgNumber: "", invoiceTo: "", invoiceRef: "", logins: "",
});

/** What the server checks before the answers go on to the CMS. */
export const onboardingSchema = z.object({
  company: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).regex(/^[+\d\s-]*$/),
  message: z.string().trim().max(8000),
});

/** WCAG contrast between a colour and white; NaN for anything that is not #rrggbb. */
export function contrastWithWhite(hex: string): number {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return Number.NaN;
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = parseInt(match[1]!.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05);
}

// Shared mailboxes that cannot answer Google's approval e-mail as one person.
const GROUP_MAILBOXES = new Set(["info", "kontakt", "hej", "support", "kundtjanst", "kundservice", "order", "post", "office", "admin", "sales", "noreply", "no-reply"]);
export const isGroupEmail = (email: string) => GROUP_MAILBOXES.has(email.trim().toLowerCase().split("@")[0] ?? "");

type FileNote = { purpose: string; name: string };

/** Each step's fields that are still empty, as the summary lists them. */
export function missing(answers: Answers, files: { logo: boolean; banner: boolean }): Record<string, string[]> {
  const empty = (value: string) => !value.trim();
  const list = (pairs: [boolean, string][]) => pairs.filter(([isMissing]) => isMissing).map(([, label]) => label);
  return {
    "Om er": list([
      [empty(answers.company), "Företagsnamn"],
      [!/\S+@\S+\.\S+/.test(answers.fillerEmail), "Er e-post"],
    ]),
    Agent: list([
      [empty(answers.senderName), "Avsändarnamn"],
      [empty(answers.description), "Beskrivning"],
      [!files.logo, "Logotyp"],
      [!files.banner, "Banner"],
      [empty(answers.website), "Webbplats"],
      [empty(answers.phone) && empty(answers.email), "Telefon eller e-post för kundkontakt"],
      [empty(answers.privacyUrl), "Integritetspolicy"],
      [empty(answers.termsUrl), "Villkor"],
      [empty(answers.approverName) || empty(answers.approverEmail), "Kontaktperson som godkänner"],
      [answers.testNumbers.every(empty), "Mobilnummer för test"],
    ]),
    Listor: list([
      [empty(answers.recipients), "Antal mottagare"],
      [!answers.consent, "Bekräftelse om samtycke"],
      [empty(answers.numbersFrom), "Var numren kommer ifrån"],
    ]),
    Kampanj: list([
      [empty(answers.goal), "Mål"],
      [empty(answers.offer), "Erbjudande"],
      [empty(answers.buttonUrl), "Länk för knappen"],
      [empty(answers.sendAt), "Datum och tid"],
      [empty(answers.fallback), "Mottagare utan RCS"],
      [empty(answers.replyTo), "Vem som svarar"],
      [empty(answers.campaignApproverName) || empty(answers.campaignApproverEmail), "Vem som godkänner utskicket"],
    ]),
    "Pris och avtal": list([
      [empty(answers.orgNumber), "Organisationsnummer"],
      [empty(answers.invoiceTo), "Fakturaadress eller e-post"],
      [empty(answers.logins), "Inloggningar till portalen"],
    ]),
  };
}

/** The answers as plain text for the inquiry in the CMS, one line per field. */
export function answersToMessage(answers: Answers, files: FileNote[]): string {
  const line = (label: string, value: string | boolean | string[]) => {
    const text = Array.isArray(value) ? value.filter(Boolean).join(", ") : typeof value === "boolean" ? (value ? "Ja" : "Nej") : value.trim();
    return `${label}: ${text || "–"}`;
  };
  return [
    "OM ER",
    line("Företagsnamn", answers.company),
    line("Ifyllt av", `${answers.fillerName} ${answers.fillerEmail}`),
    "",
    "AGENT",
    line("Avsändarnamn", answers.senderName),
    line("Beskrivning", answers.description),
    line("Profilfärg", answers.color),
    line("Webbplats", answers.website),
    line("Telefon för kundkontakt", answers.phone),
    line("E-post för kundkontakt", answers.email),
    line("Integritetspolicy", answers.privacyUrl),
    line("Villkor", answers.termsUrl),
    line("Godkänner", `${answers.approverName} ${answers.approverEmail}`),
    line("Testnummer", answers.testNumbers),
    line("Övrigt", answers.notesAgent),
    "",
    "LISTOR",
    line("Antal mottagare", answers.recipients),
    line("Mottagarna har sagt ja", answers.consent),
    line("Numren kommer från", answers.numbersFrom),
    line("Övrigt", answers.notesLists),
    "",
    "KAMPANJ",
    line("Mål", answers.goal),
    line("Erbjudande", answers.offer),
    line("Länk för knappen", answers.buttonUrl),
    line("Datum och tid", answers.sendAt.replace("T", " ")),
    line("Mottagare utan RCS", answers.fallback),
    line("Svarar på svar", answers.replyTo),
    line("Mäta", answers.measure),
    line("Godkänner utskicket", `${answers.campaignApproverName} ${answers.campaignApproverEmail}`),
    line("Övrigt", answers.notesCampaign),
    "",
    "PRIS OCH AVTAL",
    line("Organisationsnummer", answers.orgNumber),
    line("Faktura till", answers.invoiceTo),
    line("Fakturareferens", answers.invoiceRef),
    line("Inloggningar", answers.logins.split("\n").map((row) => row.trim()).filter(Boolean).join("; ")),
    line("Övrigt", answers.notesAgreement),
    "",
    "FILER",
    ...(files.length ? files.map((file) => `${file.purpose}: ${file.name}`) : ["–"]),
  ].join("\n").slice(0, 8000);
}
