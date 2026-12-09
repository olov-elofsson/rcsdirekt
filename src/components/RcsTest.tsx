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
    // Lower than the other bands: one line and one field, so it does not take over the page.
    <section id="testa" aria-labelledby="testa-title" className="scroll-mt-24 bg-muted" style={{ paddingBlock: "3rem" }}>
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16 lg:px-8">
        <div>
          <h2 id="testa-title" className="-ml-[0.04em] text-[1.75rem] font-extrabold leading-[1.1] text-balance sm:text-[2rem]">Testa RCS i er mobil</h2>
          <p className="mt-2 text-base leading-relaxed text-pretty text-muted-foreground">Skriv in ert nummer, så skickar vi ett meddelande.</p>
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
      <p role="status" className="flex items-center gap-3 text-base font-semibold">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft ring-1 ring-border/60"><Check aria-hidden className="size-4" /></span>
        Meddelandet är på väg från rcsdirekt.se.
      </p>
    );
  }

  const fieldError = (name: string) =>
    errors[name] ? <p id={errorId(name)} className="mt-2 text-sm font-semibold text-destructive">{errors[name]}</p> : null;
  const described = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": errorId(name) } : {});

  return (
    <form noValidate onSubmit={onSubmit} className="relative">
      <Label htmlFor={fid("phone")} className="sr-only">Mobilnummer</Label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input id={fid("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Mobilnummer" className="h-12 shrink-0 bg-background px-5 sm:flex-1" {...described("phone")} />
        <Button type="submit" size="lg" className="shrink-0" disabled={status === "sending"} aria-busy={status === "sending"}>
          {status === "sending" ? "Skickar…" : "Skicka testet"}
        </Button>
      </div>
      {fieldError("phone")}
      {/* Hidden from people; bots that fill in every field give themselves away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={fid("website")}>Webbplats</label>
        <input id={fid("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {/* The whole row is the target, so the small box is easy to hit on a phone. */}
      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted-foreground">
        <input id={fid("consent")} type="checkbox" name="consent" className="size-4 shrink-0 accent-primary" {...described("consent")} />
        <span>
          Ni får skicka RCS till mitt nummer. <Link to="/integritetspolicy" target="_blank" className={policyLink}>Integritetspolicy</Link>
        </span>
      </label>
      {errors["consent"] ? <p id={errorId("consent")} className="text-sm font-semibold text-destructive">{errors["consent"]}</p> : null}
      {failure ? <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">{failure}</p> : null}
    </form>
  );
}
