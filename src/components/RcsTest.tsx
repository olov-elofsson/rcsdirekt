import { useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RCS_TEST_ERRORS, rcsTestSchema } from "@/lib/rcs-test/phone";

// The start page's test, in the hero: the visitor writes a mobile number and gets an RCS from our
// own sender, with buttons that answer (src/lib/rcs-test/flow.ts). The route's loader tells whether
// the test is switched on; when it is not, the hero shows its usual button instead.

type Status = "idle" | "sending" | "sent";

const heroLink = "font-semibold text-ink-foreground underline decoration-ink-foreground/40 underline-offset-4 hover:decoration-ink-foreground";

/** The number field for the Marin hero: one white pill with the field and the button in it. */
export function RcsTestForm() {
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
      <p role="status" className="flex min-h-14 items-center justify-center gap-3 text-lg font-semibold text-ink-foreground">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink-foreground text-ink"><Check aria-hidden className="size-4" /></span>
        Meddelandet är på väg från rcsdirekt.se.
      </p>
    );
  }

  const described = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": errorId(name) } : {});
  const problem = errors["phone"] ?? errors["consent"] ?? failure;

  return (
    <form noValidate onSubmit={onSubmit} className="relative mx-auto w-full max-w-md text-left">
      <Label htmlFor={fid("phone")} className="sr-only">Mobilnummer</Label>
      {/* Field and button share one white pill; the ring shows focus for the field inside it. */}
      <div className="flex items-center gap-1 rounded-full bg-background p-1.5 shadow-card transition-shadow duration-150 focus-within:ring-2 focus-within:ring-logo-blue focus-within:ring-offset-2 focus-within:ring-offset-ink">
        <Input id={fid("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Ert mobilnummer" className="h-11 min-w-0 flex-1 border-0 bg-transparent px-4 text-base text-foreground shadow-none focus-visible:ring-0 md:text-base" {...described("phone")} />
        <Button type="submit" className="shrink-0" disabled={status === "sending"} aria-busy={status === "sending"}>
          {status === "sending" ? "Skickar…" : "Skicka ett RCS"}
        </Button>
      </div>
      {/* Hidden from people; bots that fill in every field give themselves away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={fid("website")}>Webbplats</label>
        <input id={fid("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {/* The whole row is the target, so the small box is easy to hit on a phone. */}
      <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-2.5 text-sm text-ink-muted">
        <input id={fid("consent")} type="checkbox" name="consent" className="size-4 shrink-0 accent-logo-blue" {...described("consent")} />
        <span>
          Ni får skicka RCS till mitt nummer. <Link to="/integritetspolicy" target="_blank" className={heroLink}>Integritetspolicy</Link>
        </span>
      </label>
      {problem ? <p id={errors["phone"] ? errorId("phone") : errors["consent"] ? errorId("consent") : undefined} role="alert" className="mt-1 rounded-2xl bg-ink-foreground/10 px-4 py-2.5 text-center text-sm font-semibold text-pretty text-ink-foreground">{problem}</p> : null}
    </form>
  );
}
