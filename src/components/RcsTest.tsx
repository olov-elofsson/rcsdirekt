import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RCS_TEST_ERRORS, rcsTestSchema } from "@/lib/rcs-test/phone";

// The start page's test: the visitor writes a mobile number and gets an RCS from our own sender,
// with buttons that answer (src/lib/rcs-test/flow.ts). The section is only there when the server
// says the test is switched on, so it never promises a message that cannot be sent.

type Status = "idle" | "sending" | "sent";

const policyLink = "font-semibold text-foreground underline underline-offset-4 hover:text-logo-blue";

export function RcsTest() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/rcs-test")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { enabled?: boolean } | null) => { if (alive && data?.enabled) setEnabled(true); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (!enabled) return null;
  return (
    <section id="testa" aria-labelledby="testa-title" className="scroll-mt-24 bg-muted">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-20 lg:px-8">
        <div>
          <h2 id="testa-title" className="-ml-[0.04em] max-w-3xl text-[2.1rem] font-extrabold leading-[1.1] text-balance sm:text-[2.65rem]">Få ett RCS till er egen mobil</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-[17px]">
            Skriv in ert nummer, så skickar vi ett meddelande med knappar. Tryck på dem och se hur en kund kan svara er.
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-pretty text-muted-foreground">
            Testet går till svenska mobilnummer där RCS är påslaget. <Link to="/blogg/$slug" params={{ slug: "rcs-pa-iphone" }} className={policyLink}>Så fungerar RCS på iPhone</Link>
          </p>
        </div>
        <RcsTestForm />
      </div>
    </section>
  );
}

function RcsTestForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState<string>();
  const uid = useId();
  const fid = (name: string) => `${uid}-${name}`;
  const errorId = (name: string) => `${fid(name)}-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const result = rcsTestSchema.safeParse(data);
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      // Focus moves to the first field with an error, so it is read out and visible.
      const first = Object.keys(next)[0];
      if (first) document.getElementById(fid(first))?.focus();
      return;
    }
    setErrors({});
    setFailure(undefined);
    setStatus("sending");
    try {
      const response = await fetch("/api/rcs-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      if (response.ok) return setStatus("sent");
      const answer = (await response.json().catch(() => null)) as { error?: string } | null;
      setFailure(RCS_TEST_ERRORS[answer?.error ?? ""] ?? RCS_TEST_ERRORS["unavailable"]);
    } catch {
      setFailure(RCS_TEST_ERRORS["unavailable"]);
    }
    setStatus("idle");
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-2xl border border-border bg-card p-8 text-center sm:p-10">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft ring-1 ring-border/60"><Check aria-hidden className="size-5" /></span>
        <h3 className="mt-5 text-2xl font-extrabold">Meddelandet är på väg</h3>
        <p className="mt-3 text-pretty text-muted-foreground">Öppna meddelandeappen i mobilen. Avsändaren heter rcsdirekt.se.</p>
      </div>
    );
  }

  const fieldError = (name: string) =>
    errors[name] ? <p id={errorId(name)} className="text-sm font-semibold text-destructive">{errors[name]}</p> : null;
  const described = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": errorId(name) } : {});
  // The whole row is the target, so the small box is easy to hit on a phone.
  const checkRow = "flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm leading-relaxed text-muted-foreground";

  return (
    <form noValidate onSubmit={onSubmit} className="relative space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="space-y-2">
        <Label htmlFor={fid("phone")}>Mobilnummer</Label>
        <Input id={fid("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="070 123 45 67" className="h-12 bg-background px-5" {...described("phone")} />
        {fieldError("phone")}
      </div>
      {/* Hidden from people; bots that fill in every field give themselves away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={fid("website")}>Webbplats</label>
        <input id={fid("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label className={checkRow}>
          <input id={fid("consent")} type="checkbox" name="consent" className="mt-1 size-4 shrink-0 accent-primary" {...described("consent")} />
          <span>Numret är mitt eget och jag vill ha testmeddelandet.</span>
        </label>
        {fieldError("consent")}
        <label className={checkRow}>
          <input id={fid("remind")} type="checkbox" name="remind" className="mt-1 size-4 shrink-0 accent-primary" />
          <span>Skicka gärna en påminnelse om jag inte svarar.</span>
        </label>
      </div>
      <p className="text-xs leading-relaxed text-pretty text-muted-foreground">
        Vi sparar numret och det ni svarar för att kunna följa upp. Svara STOPP i chatten för att slippa fler meddelanden. Läs mer i vår{" "}
        <Link to="/integritetspolicy" target="_blank" className={policyLink}>integritetspolicy</Link>.
      </p>
      {failure ? <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">{failure}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={status === "sending"} aria-busy={status === "sending"}>
        {status === "sending" ? "Skickar…" : "Skicka testet"}
      </Button>
    </form>
  );
}
