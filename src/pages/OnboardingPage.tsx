import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Check, Upload, X } from "lucide-react";

import { NumberDrop } from "@/components/NumberDrop";
import { PageHeading } from "@/components/PageHeading";
import { IncomingRow, RcsPhone, Timestamp, Bubble } from "@/components/RcsPhone";
import { SiteFooter, SiteHeader } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { priser } from "@/content/priser";
import {
  BANNER_SIZE, FALLBACKS, GOALS, LOGO_SIZE, MEASURES, ONBOARDING_FILE_TYPES, ONBOARDING_LIMITS,
  answersToMessage, contrastWithWhite, emptyAnswers, isGroupEmail, missing, type Answers,
} from "@/lib/inquiries/onboarding";
import { cn } from "@/lib/utils";

// The start-up guide at /uppstart: the blocks one after the other, with free text for what the
// customer is unsure of, the answers kept in this browser until they are sent, and everything delivered to the CMS like the sign-up form. Recipient lists are
// not uploaded here: phone numbers are personal data and are read into the portal after login.

// Block anchors and titles; the summary lists what is missing under the same names (missing()).
const BLOCKS = [
  ["om-er", "Om er"],
  ["agent", "Agent"],
  ["listor", "Listor"],
  ["kampanj", "Kampanj"],
  ["avtal", "Pris och avtal"],
  ["skicka", "Skicka"],
] as const;
const STORAGE_KEY = "rcsdirekt-uppstart";

type Picked = { file: File; url: string; width?: number; height?: number };
type Files = { logo: Picked | null; banner: Picked | null; media: Picked[] };

const loadSaved = (): { answers: Answers; fileNames: string[] } | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { answers?: Partial<Answers>; fileNames?: string[] };
    return { answers: { ...emptyAnswers(), ...saved.answers }, fileNames: saved.fileNames ?? [] };
  } catch {
    return null;
  }
};

const imageSize = (url: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve(null);
    image.src = url;
  });

async function pick(file: File): Promise<Picked> {
  const url = URL.createObjectURL(file);
  const size = file.type.startsWith("image/") ? await imageSize(url) : null;
  return { file, url, ...(size ?? {}) };
}

// A tile with the first letter, until a logo is chosen.
const initialTile = (name: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224"><rect width="224" height="224" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : "#15115F"}"/><text x="112" y="140" font-family="Arial,sans-serif" font-size="96" font-weight="700" fill="#fff" text-anchor="middle">${(name.trim()[0] ?? "A").toUpperCase().replace(/[<&>]/g, "")}</text></svg>`)}`;
const plainBanner = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 448"><rect width="1440" height="448" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : "#15115F"}" opacity=".18"/></svg>`)}`;

function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <div className="text-xs leading-relaxed text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-xs font-semibold leading-relaxed text-foreground">
      <AlertTriangle aria-hidden className="mt-px size-3.5 shrink-0 text-logo-blue" />
      {children}
    </p>
  );
}

const inputClass = "h-12 rounded-full bg-background px-5";

function ReadMore({ links }: { links: [string, string][] }) {
  return (
    <p className="mt-8 text-sm text-muted-foreground">
      Läs mer:{" "}
      {links.map(([href, label], index) => (
        <span key={href}>
          {index ? ", " : ""}
          <a href={href} className="font-semibold text-foreground underline underline-offset-4 hover:text-logo-blue">{label}</a>
        </span>
      ))}
    </p>
  );
}

function FilePicker({ id, label, accept, multiple, onFiles, hint }: { id: string; label: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void; hint?: ReactNode }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-dashed border-input bg-background px-5 text-sm font-semibold transition-colors duration-150 hover:border-foreground/30 focus-within:ring-2 focus-within:ring-ring">
        <Upload aria-hidden className="size-4 text-logo-blue" />
        Välj {multiple ? "filer" : "fil"}
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(event) => {
            onFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </label>
    </Field>
  );
}

export function OnboardingPage() {
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [files, setFiles] = useState<Files>({ logo: null, banner: null, media: [] });
  const [forgotten, setForgotten] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed" | "files">("idle");
  const restored = useRef(false);

  // Answers from an earlier visit on this device. Files cannot be kept, so their names are shown instead.
  useEffect(() => {
    const saved = loadSaved();
    if (saved) {
      setAnswers(saved.answers);
      setForgotten(saved.fileNames);
    }
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current || status === "sent") return;
    const fileNames = [files.logo, files.banner, ...files.media].filter(Boolean).map((item) => item!.file.name);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, fileNames: fileNames.length ? fileNames : forgotten }));
    } catch {
      // Private mode or full storage: the guide still works, it just is not remembered.
    }
  }, [answers, files, forgotten, status]);

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => setAnswers((current) => ({ ...current, [key]: value }));
  const text = (key: keyof Answers & string, label: string, props: React.ComponentProps<typeof Input> = {}, hint?: ReactNode) => (
    <Field id={`u-${key}`} label={label} hint={hint}>
      <Input id={`u-${key}`} className={inputClass} value={answers[key] as string} onChange={(event) => set(key, event.target.value as never)} {...props} />
    </Field>
  );
  // A free-text box at the end of each block, for what the customer is unsure of.
  const notes = (key: "notesAgent" | "notesLists" | "notesCampaign" | "notesAgreement") => (
    <div className="mt-6">
      <Field id={`u-${key}`} label="Osäkra på något, eller vill ni lägga till något?" hint="Skriv fritt. Det ni inte vet än tar vi tillsammans.">
        <Textarea id={`u-${key}`} rows={3} className="rounded-3xl bg-background px-5 py-3" value={answers[key]} onChange={(event) => set(key, event.target.value)} />
      </Field>
    </div>
  );

  const gaps = missing(answers, { logo: Boolean(files.logo), banner: Boolean(files.banner) });
  // Only what we need to answer: who you are and where to reply. Everything else can come later.
  const canSend = Boolean(answers.company.trim() && /\S+@\S+\.\S+/.test(answers.fillerEmail));
  const allFiles: [string, Picked][] = [
    ...(files.logo ? [["Logotyp", files.logo] as [string, Picked]] : []),
    ...(files.banner ? [["Banner", files.banner] as [string, Picked]] : []),
    ...files.media.map((item) => ["Kampanj", item] as [string, Picked]),
  ];
  const totalBytes = allFiles.reduce((sum, [, item]) => sum + item.file.size, 0);
  const tooBig = totalBytes > ONBOARDING_LIMITS.totalBytes || allFiles.length > ONBOARDING_LIMITS.files;

  async function send() {
    if (!canSend || tooBig || status === "sending") return;
    setStatus("sending");
    const form = new FormData();
    form.append("company", answers.company.trim());
    form.append("name", answers.fillerName.trim() || answers.company.trim());
    form.append("email", answers.fillerEmail.trim());
    form.append("phone", "");
    form.append("message", answersToMessage(answers, allFiles.map(([purpose, item]) => ({ purpose, name: item.file.name }))));
    for (const [purpose, item] of allFiles) {
      form.append("files", item.file, item.file.name);
      form.append("purposes", purpose);
    }
    try {
      const response = await fetch("/api/onboarding", { method: "POST", body: form });
      if (response.ok) {
        setStatus("sent");
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing to clear.
        }
      } else setStatus(response.status === 502 || response.status === 400 ? "files" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  const contrast = contrastWithWhite(answers.color);
  const senderName = answers.senderName.trim() || answers.company.trim() || "Ert företag";
  const logoUrl = files.logo?.url ?? initialTile(senderName, answers.color);
  const contacts = [
    ...(answers.phone.trim() ? [{ icon: "call", value: answers.phone.trim(), label: "Telefon", href: "#" }] : []),
    ...(answers.website.trim() ? [{ icon: "globe", value: answers.website.trim().replace(/^https?:\/\//, ""), label: "Webbplats", href: "#" }] : []),
    ...(answers.email.trim() ? [{ icon: "mail", value: answers.email.trim(), label: "E-post", href: "#" }] : []),
  ];

  if (status === "sent") {
    return (
      <Shell>
        <div role="status" className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center sm:p-10">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft"><Check aria-hidden className="size-5" /></span>
          <h2 className="mt-5 text-2xl font-extrabold">Tack, vi har fått era svar</h2>
          <p className="mt-3 text-pretty text-muted-foreground">Vi registrerar er agent och hör av oss inom en arbetsdag.</p>
          <ol className="mt-7 space-y-4 text-left">
            {[
              "Vi registrerar agenten och skickar den på granskning.",
              "Kontaktpersonen ni angav får ett mejl som ska godkännas.",
              "Ni loggar in i portalen, läser in mottagarlistan och godkänner det första utskicket.",
            ].map((item, index) => (
              <li key={item} className="grid grid-cols-[2.5rem_1fr] items-center gap-3 text-sm leading-relaxed">
                <NumberDrop n={index + 1} />
                {item}
              </li>
            ))}
          </ol>
          <p className="mt-7 text-sm"><Link to="/vanliga-fragor" className="font-semibold underline underline-offset-4 hover:text-logo-blue">Vanliga frågor</Link></p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <nav aria-label="Delar i guiden" className="mx-auto max-w-4xl">
        <ol className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:justify-between sm:px-0">
          {BLOCKS.map(([id, label], index) => (
            <li key={id} className="shrink-0">
              <a href={`#${id}`} className="flex h-11 items-center gap-2 rounded-full pl-1.5 pr-4 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:bg-primary-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <NumberDrop n={index + 1} className="size-8 text-sm" />
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mx-auto mt-8 grid max-w-6xl gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-6">
          <Block id="om-er" n={1} title="Om er" intro="Det enda vi behöver för att kunna svara. Resten fyller ni i det ni vet, och skickar när ni vill.">
            <div className="grid gap-5 sm:grid-cols-2">
              {text("company", "Företagsnamn", { autoComplete: "organization", required: true })}
              {text("fillerName", "Ert namn", { autoComplete: "name" })}
              <div className="sm:col-span-2">{text("fillerEmail", "Er e-post", { type: "email", autoComplete: "email", required: true }, "Hit svarar vi.")}</div>
            </div>
          </Block>

          <Block id="agent" n={2} title="Agent" intro="Agenten är er verifierade avsändare. Godkännandet tar 1 till 3 arbetsdagar.">

              <div className="grid gap-5 sm:grid-cols-2">
                {text("senderName", "Avsändarnamn", {}, "Det namn kunderna ser i telefonen.")}
                <div className="sm:col-span-2">
                  <Field id="u-description" label="Kort beskrivning" hint="En mening om vad ni gör. Den står i er profil.">
                    <Textarea id="u-description" rows={2} maxLength={100} className="rounded-3xl bg-background px-5 py-3" value={answers.description} onChange={(event) => set("description", event.target.value)} />
                  </Field>
                </div>
                <div className="space-y-3">
                  <FilePicker id="u-logo" label="Logotyp" accept="image/png,image/jpeg,image/webp" onFiles={async ([file]) => { if (file) { const logo = await pick(file); setFiles((current) => ({ ...current, logo })); } }} hint={`${LOGO_SIZE.width} × ${LOGO_SIZE.height} px, PNG eller JPEG.`} />
                  {files.logo ? (
                    <div className="flex items-center gap-3">
                      <img src={files.logo.url} alt="Förhandsvisning av logotypen" className="size-14 rounded-[14px] object-cover ring-1 ring-border" />
                      <div className="min-w-0 space-y-1 text-xs">
                        <p className="truncate font-semibold">{files.logo.file.name}</p>
                        {files.logo.width !== LOGO_SIZE.width || files.logo.height !== LOGO_SIZE.height ? (
                          <Warning>Bilden är {files.logo.width ?? "?"} × {files.logo.height ?? "?"} px. Den ska vara {LOGO_SIZE.width} × {LOGO_SIZE.height} px.</Warning>
                        ) : <p className="text-muted-foreground">Rätt storlek.</p>}
                      </div>
                    </div>
                  ) : null}
                </div>
                <div className="space-y-3">
                  <FilePicker id="u-banner" label="Banner" accept="image/png,image/jpeg,image/webp" onFiles={async ([file]) => { if (file) { const banner = await pick(file); setFiles((current) => ({ ...current, banner })); } }} hint={`${BANNER_SIZE.width} × ${BANNER_SIZE.height} px. Visas i profilen på Android.`} />
                  {files.banner ? (
                    <div className="space-y-1 text-xs">
                      <img src={files.banner.url} alt="Förhandsvisning av bannern" className="aspect-[1440/448] w-full rounded-xl object-cover ring-1 ring-border" />
                      {files.banner.width !== BANNER_SIZE.width || files.banner.height !== BANNER_SIZE.height ? (
                        <Warning>Bilden är {files.banner.width ?? "?"} × {files.banner.height ?? "?"} px. Den ska vara {BANNER_SIZE.width} × {BANNER_SIZE.height} px.</Warning>
                      ) : <p className="text-muted-foreground">Rätt storlek.</p>}
                    </div>
                  ) : null}
                </div>
                <Field id="u-color" label="Profilfärg" hint={Number.isFinite(contrast) && contrast < 4.5 ? <Warning>Kontrasten mot vitt är {contrast.toFixed(1).replace(".", ",")}:1. Den behöver vara minst 4,5:1.</Warning> : "Används i profilen. Minst 4,5:1 i kontrast mot vitt."}>
                  <div className="flex items-center gap-3">
                    <input type="color" aria-label="Välj profilfärg" value={/^#[0-9a-f]{6}$/i.test(answers.color) ? answers.color : "#15115f"} onChange={(event) => set("color", event.target.value)} className="h-12 w-14 shrink-0 cursor-pointer rounded-full border border-input bg-background p-1" />
                    <Input id="u-color" className={inputClass} value={answers.color} onChange={(event) => set("color", event.target.value)} />
                  </div>
                </Field>
                {text("website", "Webbplats", { type: "url", placeholder: "https://", autoComplete: "url" })}
                {text("phone", "Telefon för kundkontakt", { type: "tel", autoComplete: "tel" })}
                {text("email", "E-post för kundkontakt", { type: "email" })}
                {text("privacyUrl", "Länk till integritetspolicy", { type: "url", placeholder: "https://" })}
                {text("termsUrl", "Länk till villkor", { type: "url", placeholder: "https://" })}
              </div>
              <fieldset className="mt-8 rounded-2xl bg-muted p-5">
                <legend className="sr-only">Kontaktperson som godkänner</legend>
                <p className="font-bold">Kontaktperson som godkänner</p>
                <p className="mt-1 text-sm text-muted-foreground">En anställd som får ett mejl och bekräftar att vi får sköta avsändaren åt er.</p>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  {text("approverName", "Namn", { autoComplete: "name" })}
                  {text("approverEmail", "Personlig e-post", { type: "email", autoComplete: "email" }, isGroupEmail(answers.approverEmail) ? <Warning>Det ser ut som en gruppadress. Ange en personlig adress, annars kan godkännandet fastna.</Warning> : undefined)}
                </div>
              </fieldset>
              <fieldset className="mt-8">
                <legend className="font-bold">Mobilnummer för test</legend>
                <p className="mt-1 text-sm text-muted-foreground">Upp till fem nummer som får testutskicken innan agenten är godkänd.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {answers.testNumbers.map((value, index) => (
                    <Input
                      key={index}
                      aria-label={`Testnummer ${index + 1}`}
                      type="tel"
                      placeholder="+46 70 123 45 67"
                      className={inputClass}
                      value={value}
                      onChange={(event) => set("testNumbers", answers.testNumbers.map((item, at) => (at === index ? event.target.value : item)))}
                    />
                  ))}
                </div>
              </fieldset>
              {notes("notesAgent")}
              <ReadMore links={[["/blogg/verifierad-avsandare", "Vad betyder verifierad avsändare?"]]} />
                      </Block>

          <Block id="listor" n={3} title="Mottagarlista" intro="Vi behöver veta om er mottagarlista. Själva listan läser ni in i portalen när kontot är klart.">

              <div className="grid gap-5">
                {text("recipients", "Ungefär hur många mottagare?", { inputMode: "numeric" })}
                <label htmlFor="u-consent" className="flex items-start gap-3 rounded-2xl bg-muted p-4 text-sm leading-relaxed">
                  <Checkbox id="u-consent" checked={answers.consent} onCheckedChange={(value) => set("consent", value === true)} className="mt-0.5" />
                  Mottagarna har sagt ja till utskick från oss.
                </label>
                {text("numbersFrom", "Var kommer numren ifrån?", { placeholder: "Till exempel kundklubben eller bokningar på webben" })}
              </div>
              {notes("notesLists")}
              <ReadMore links={[["/blogg/mottagarlista-rcs", "Hur ska mottagarlistan se ut?"], ["/blogg/samtycke-och-avregistrering-rcs", "Samtycke och avregistrering"]]} />
                      </Block>

          <Block id="kampanj" n={4} title="Första kampanjen" intro="Ett mål och en knapp. Vi bygger utkastet och testar på era nummer innan något skickas.">

              <div className="grid gap-6">
                <Choices legend="Mål" options={GOALS} value={answers.goal} onChange={(value) => set("goal", value)} />
                <Field id="u-offer" label="Erbjudande">
                  <Textarea id="u-offer" rows={3} className="rounded-3xl bg-background px-5 py-3" value={answers.offer} onChange={(event) => set("offer", event.target.value)} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  {text("buttonUrl", "Länk för knappen", { type: "url", placeholder: "https://" })}
                  {text("sendAt", "Önskat datum och tid", { type: "datetime-local" })}
                </div>
                <div className="space-y-3">
                  <FilePicker
                    id="u-media"
                    label="Bilder, film eller annat underlag"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/quicktime,application/pdf"
                    multiple
                    hint="Bilder, film eller PDF, till exempel ett utkast eller en brief. Högst 20 MB per fil. Större filer skickar ni till oss efteråt."
                    onFiles={async (chosen) => {
                      const picked = await Promise.all(chosen.filter((file) => ONBOARDING_FILE_TYPES.includes(file.type)).map(pick));
                      setFiles((current) => ({ ...current, media: [...current.media, ...picked].slice(0, ONBOARDING_LIMITS.files - 2) }));
                    }}
                  />
                  {files.media.length ? (
                    <ul className="space-y-2">
                      {files.media.map((item) => (
                        <li key={item.url} className="flex items-center gap-3 rounded-2xl bg-muted p-2 pr-3 text-xs">
                          {item.file.type.startsWith("image/") ? <img src={item.url} alt="" className="size-10 rounded-lg object-cover" /> : <span className="grid size-10 place-items-center rounded-lg bg-background font-semibold">Film</span>}
                          <span className="min-w-0 flex-1 truncate font-semibold">{item.file.name}</span>
                          {item.file.size > ONBOARDING_LIMITS.fileBytes ? <Warning>Över 20 MB</Warning> : null}
                          <button type="button" aria-label={`Ta bort ${item.file.name}`} onClick={() => setFiles((current) => ({ ...current, media: current.media.filter((other) => other !== item) }))} className="grid size-9 place-items-center rounded-full hover:bg-background">
                            <X aria-hidden className="size-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <Choices legend="Mottagare utan RCS" options={FALLBACKS} value={answers.fallback} onChange={(value) => set("fallback", value)} />
                {text("replyTo", "Vem svarar om någon skriver tillbaka?", { placeholder: "Namn eller e-post" })}
                <fieldset>
                  <legend className="text-sm font-semibold">Vad vill ni mäta?</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {MEASURES.map((option) => {
                      const on = answers.measure.includes(option);
                      return (
                        <label key={option} className={cn("flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring", on ? "border-primary bg-primary-soft" : "border-input bg-background hover:border-foreground/30")}>
                          <Checkbox checked={on} onCheckedChange={(value) => set("measure", value === true ? [...answers.measure, option] : answers.measure.filter((item) => item !== option))} />
                          {option}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset className="rounded-2xl bg-muted p-5">
                  <legend className="sr-only">Vem godkänner utskicket?</legend>
                  <p className="font-bold">Vem godkänner utskicket?</p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    {text("campaignApproverName", "Namn")}
                    {text("campaignApproverEmail", "E-post", { type: "email" })}
                  </div>
                </fieldset>
              </div>
              {notes("notesCampaign")}
              <ReadMore links={[["/blogg/rcs-format-bilder-knappar", "Mått för bilder och knappar"], ["/blogg/mottagare-utan-rcs", "Mottagare utan RCS"], ["/blogg/mata-rcs-utskick", "Vad kan man mäta?"]]} />
                      </Block>

          <Block id="avtal" n={5} title="Pris och avtal" intro="Ni betalar per skickat meddelande. Det finns inga månadsavgifter, startavgifter eller bindningstider.">

              <ul className="mt-5 divide-y divide-border rounded-2xl border border-border">
                {priser.plans.map((plan) => (
                  <li key={plan.slug} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
                    <span className="font-semibold">{plan.name}</span>
                    <span className="text-muted-foreground">från <span className="font-semibold text-foreground">{plan.price}</span> per meddelande</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">Exklusive moms. <Link to="/priser" className="font-semibold underline underline-offset-4 hover:text-logo-blue">Alla priser</Link></p>
              <div className="grid gap-5 sm:grid-cols-2">
                {text("orgNumber", "Organisationsnummer", { inputMode: "numeric", placeholder: "556677-8899" })}
                {text("invoiceTo", "Fakturaadress eller e-post för faktura")}
                {text("invoiceRef", "Fakturareferens")}
                <div className="sm:col-span-2">
                  <Field id="u-logins" label="Vilka ska ha inloggning till portalen?" hint="En person per rad, med namn och e-post.">
                    <Textarea id="u-logins" rows={4} className="rounded-3xl bg-background px-5 py-3" placeholder={"Anna Svensson, anna@foretag.se\nErik Berg, erik@foretag.se"} value={answers.logins} onChange={(event) => set("logins", event.target.value)} />
                  </Field>
                </div>
              </div>
              {notes("notesAgreement")}
              <ReadMore links={[["/blogg/vad-kostar-rcs", "Vad kostar RCS?"]]} />
                      </Block>

          <Block id="skicka" n={6} title="Skicka" intro="Skicka det ni har. Det som saknas kan ni skicka senare, eller ta med oss när vi hör av oss.">
            <ul className="space-y-3">
              {BLOCKS.slice(0, 5).map(([id, label]) => {
                const gap = gaps[label] ?? [];
                return (
                  <li key={id} className="flex items-start justify-between gap-3 rounded-2xl bg-muted p-4">
                    <div>
                      <p className="flex items-center gap-2 font-bold">
                        {gap.length ? <AlertTriangle aria-hidden className="size-4 text-logo-blue" /> : <Check aria-hidden className="size-4 text-logo-blue" />}
                        {label}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">{gap.length ? `Saknas: ${gap.join(", ")}.` : "Allt är ifyllt."}</p>
                    </div>
                    <a href={`#${id}`} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold underline underline-offset-4 hover:text-logo-blue">Gå dit</a>
                  </li>
                );
              })}
            </ul>
            {forgotten.length && !allFiles.length ? (
              <p className="mt-4 text-sm"><Warning>Filerna ni valde förra gången ({forgotten.join(", ")}) behöver väljas igen.</Warning></p>
            ) : null}
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              Svaren och filerna hanteras enligt vår <Link to="/integritetspolicy" className="font-semibold underline underline-offset-4">integritetspolicy</Link>. Har ni frågor? Läs <Link to="/vanliga-fragor" className="font-semibold underline underline-offset-4 hover:text-logo-blue">vanliga frågor</Link>.
            </p>
          </Block>

          {/* Always within reach, so nobody gets stuck: sends what is filled in so far. */}
          <div className="sticky bottom-4 z-10 rounded-2xl border border-border bg-background/95 p-4 shadow-card backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button
                size="lg"
                onClick={() => (canSend ? send() : document.getElementById(answers.company.trim() ? "u-fillerEmail" : "u-company")?.focus())}
                disabled={tooBig || status === "sending"}
                aria-busy={status === "sending"}
              >
                {status === "sending" ? "Skickar…" : "Skicka det vi har"}
              </Button>
              <p className="min-w-0 flex-1 text-sm text-muted-foreground" aria-live="polite">
                {status === "failed" ? <span className="font-semibold text-destructive">Det gick inte att skicka. Försök igen om en stund eller kontakta oss.</span>
                  : status === "files" ? <span className="font-semibold text-destructive">Någon av filerna gick inte att ta emot. Kontrollera format och storlek och försök igen.</span>
                  : tooBig ? <span className="font-semibold text-destructive">Filerna är större än 28 MB tillsammans. Ta bort någon film och skicka den efteråt.</span>
                  : canSend ? "Ni kan skicka nu och komplettera senare."
                  : "Fyll i företagsnamn och er e-post först, så kan ni skicka."}
              </p>
            </div>
          </div>
        </div>

        {/* How the sender looks while the customer fills it in; the profile opens from the name. */}
        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Förhandsvisning av avsändaren">
          <p className="mb-3 text-center text-sm font-semibold text-muted-foreground">Så ser avsändaren ut</p>
          <RcsPhone
            sender={senderName}
            logo={logoUrl}
            description={answers.description.trim() || "Er beskrivning visas här."}
            maxScale={0.72}
            profile={{ banner: files.banner?.url ?? plainBanner(answers.color), contacts }}
          >
            <IncomingRow>
              <Bubble>{answers.offer.trim() || "Här kommer ert första utskick."}</Bubble>
            </IncomingRow>
            <Timestamp>13:12</Timestamp>
          </RcsPhone>
          <p className="mt-3 text-center text-xs text-muted-foreground">Tryck på namnet för att se profilen. Illustration av Google Meddelanden.</p>
        </aside>
      </div>
    </Shell>
  );
}

/** One part of the guide, with its number in the drop and its anchor for the links at the top. */
function Block({ id, n, title, intro, children }: { id: string; n: number; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-rubrik`} className="scroll-mt-28 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <NumberDrop n={n} />
        <h2 id={`${id}-rubrik`} className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
      </div>
      <p className="mt-3 mb-7 text-pretty text-muted-foreground">{intro}</p>
      {children}
    </section>
  );
}

function Choices({ legend, options, value, onChange }: { legend: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div role="radiogroup" className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            onClick={() => onChange(option)}
            className={cn(
              "h-11 rounded-full border px-5 text-sm font-semibold transition-[background-color,border-color,scale] duration-150 ease-out active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              value === option ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background hover:border-foreground/30",
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="innehall" tabIndex={-1} className="flex-1 outline-none">
        <PageHeading title="Kom igång med RCS" description={<p>Fyll i det ni vet och skicka när ni vill. Svaren sparas i den här webbläsaren, så ni kan fortsätta senare.</p>} />
        <div className="px-5 pb-16 sm:pb-24 lg:px-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
