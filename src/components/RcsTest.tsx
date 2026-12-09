import { useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RCS_TEST_ERRORS, rcsTestSchema } from "@/lib/rcs-test/phone";

// The start page's test: the visitor writes a mobile number and gets an RCS from our own sender,
// with buttons that answer (src/lib/rcs-test/flow.ts). It is a white card that hangs over the
// hero's lower edge, so it is the first thing after the heading. The route's loader tells whether
// the test is switched on; when it is not, the card is not rendered.

type Status = "idle" | "sending" | "sent";

const policyLink = "font-semibold text-foreground underline underline-offset-4 hover:text-logo-blue";

/** How far the card hangs below the hero; the spacer after the hero is as tall. */
export const RCS_TEST_OVERHANG = "3.5rem";

/** The card itself: what you get on the left, the field and the button on the right. */
export function RcsTestCard() {
  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-5 lg:px-8" style={{ marginBottom: `-${RCS_TEST_OVERHANG}` }}>
      <div className="grid items-center gap-x-10 gap-y-4 rounded-3xl border border-border bg-card px-5 pt-5 pb-4 text-left text-foreground shadow-card sm:px-8 sm:pt-7 sm:pb-6 lg:grid-cols-[1fr_minmax(0,27rem)]">
        <div>
          <h2 className="text-[1.375rem] font-extrabold leading-[1.15] text-balance sm:text-[1.75rem]">Upplev RCS i er egen mobil</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-pretty text-muted-foreground sm:mt-2 sm:text-base">Ange ert nummer, så får ni ett meddelande med knappar att trycka på.</p>
        </div>
        <RcsTestForm />
      </div>
    </div>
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
      <p role="status" className="flex min-h-14 items-center gap-3 text-base font-semibold text-foreground">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft ring-1 ring-border/60"><Check aria-hidden className="size-4" /></span>
        Meddelandet är på väg från rcsdirekt.se.
      </p>
    );
  }

  const described = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": errorId(name) } : {});
  const problem = errors["phone"] ?? errors["consent"] ?? failure;

  return (
    <form noValidate onSubmit={onSubmit} className="relative w-full">
      <Label htmlFor={fid("phone")} className="sr-only">Mobilnummer</Label>
      {/* Field and button share one pill; the ring shows focus for the field inside it. */}
      <div className="flex items-center gap-1 rounded-full border border-input bg-background p-1.5 shadow-sm transition-[border-color,box-shadow] duration-150 ease-out focus-within:border-logo-blue focus-within:ring-2 focus-within:ring-logo-blue/30">
        <Input id={fid("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Mobilnummer" className="h-11 min-w-0 flex-1 border-0 bg-transparent px-4 text-base shadow-none focus-visible:ring-0 md:text-base" {...described("phone")} />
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
      <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-2.5 pl-2 text-sm leading-snug text-muted-foreground">
        <input id={fid("consent")} type="checkbox" name="consent" className="size-4 shrink-0 accent-primary" {...described("consent")} />
        <span>
          Ni får skicka RCS till mitt nummer. <Link to="/integritetspolicy" target="_blank" className={policyLink}>Integritetspolicy</Link>
        </span>
      </label>
      {problem ? <p id={errors["phone"] ? errorId("phone") : errors["consent"] ? errorId("consent") : undefined} role="alert" className="mt-1 rounded-2xl bg-destructive/10 px-4 py-2.5 text-sm font-semibold text-pretty text-destructive">{problem}</p> : null}
    </form>
  );
}
