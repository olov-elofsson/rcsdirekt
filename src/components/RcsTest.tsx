import { useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Check, CircleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RCS_TEST_ERRORS, RCS_TEST_HELP, RCS_TEST_HELP_SLUG, rcsTestSchema } from "@/lib/rcs-test/phone";

// The start page's test: the visitor writes a mobile number and gets an RCS from our own sender,
// with buttons that answer (src/lib/rcs-test/flow.ts). It is a white card that hangs over the
// hero's lower edge, so it is the first thing after the heading. The route's loader tells whether
// the test is switched on; when it is not, the card is not rendered.

type Status = "idle" | "sending" | "sent";

/** A problem under the field; help links to its section in the article on the test's error messages. */
type Problem = { text: string; help?: { section: string; label: string } | undefined };

const policyLink = "font-semibold text-foreground underline underline-offset-4 hover:text-logo-blue";

/** How far the card hangs below the hero; the spacer after the hero is as tall. */
export const RCS_TEST_OVERHANG = "2.75rem";

/** The card itself: what you get on the left, the field and the button on the right. */
export function RcsTestCard() {
  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl px-5 lg:px-8" style={{ marginBottom: `-${RCS_TEST_OVERHANG}` }}>
      <div className="grid items-center gap-x-8 gap-y-3 rounded-[1.25rem] border border-border bg-card px-5 pt-4 pb-2.5 text-left text-foreground shadow-card sm:px-6 sm:pt-5 sm:pb-3 lg:grid-cols-[1fr_minmax(0,23rem)]">
        <div>
          <h2 className="text-lg font-extrabold leading-[1.2] text-balance sm:text-xl">Upplev RCS i din mobil</h2>
          <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">Ange ditt mobilnummer, så skickar vi ett meddelande.</p>
        </div>
        <RcsTestForm />
      </div>
    </div>
  );
}

// A problem shows right under the field, in the row the consent box uses, so the card never grows.
// A missing tick turns the consent row itself red; any other problem takes the row's place until
// the number is changed (the box stays in the form, still ticked).
function RcsTestForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<Problem>();
  const onProblem = setProblem;
  const problemId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const uid = useId();
  const fid = (name: string) => `${uid}-${name}`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const result = rcsTestSchema.safeParse(data);
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      const text = next["phone"] ?? next["consent"];
      onProblem(text ? { text } : undefined);
      // Focus moves to the first field with an error, so it is read out and visible.
      const first = Object.keys(next)[0];
      if (first) document.getElementById(fid(first))?.focus();
      return;
    }
    setErrors({});
    onProblem(undefined);
    setStatus("sending");
    try {
      const response = await fetch("/api/rcs-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      if (response.ok) return setStatus("sent");
      const answer = (await response.json().catch(() => null)) as { error?: string } | null;
      const code = answer?.error ?? "";
      const known = code in RCS_TEST_ERRORS ? code : "unavailable";
      onProblem({ text: RCS_TEST_ERRORS[known] ?? "", help: RCS_TEST_HELP[known] });
    } catch {
      onProblem({ text: RCS_TEST_ERRORS["unavailable"] ?? "", help: RCS_TEST_HELP["unavailable"] });
    }
    setStatus("idle");
  }

  if (status === "sent") {
    return (
      <p role="status" className="flex min-h-[5.25rem] items-center gap-3 text-[15px] font-semibold text-foreground">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft ring-1 ring-border/60"><Check aria-hidden className="size-4" /></span>
        Meddelandet är på väg från rcsdirekt.se.
      </p>
    );
  }

  const consentProblem = problem !== undefined && errors["consent"] !== undefined && errors["phone"] === undefined;
  const fieldProblem = problem !== undefined && !consentProblem;
  const described = (name: string) => (errors[name] || (name === "phone" && fieldProblem) ? { "aria-invalid": true, "aria-describedby": problemId } : {});
  // Changing the number clears the problem, so the consent row comes back.
  const clear = () => {
    if (problem) setProblem(undefined);
    if (Object.keys(errors).length) setErrors({});
  };

  return (
    <form noValidate onSubmit={onSubmit} className="relative w-full">
      <Label htmlFor={fid("phone")} className="sr-only">Mobilnummer, till exempel 070 123 45 67</Label>
      {/* Field and button share one pill; the ring shows focus for the field inside it. */}
      <div className="flex items-center gap-1 rounded-full border border-input bg-background p-1 transition-[border-color,box-shadow] duration-150 ease-out focus-within:border-logo-blue focus-within:ring-2 focus-within:ring-logo-blue/30">
        <Input id={fid("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="070 123 45 67" onChange={clear} className="h-11 min-w-0 flex-1 border-0 bg-transparent px-4 text-base shadow-none focus-visible:ring-0 md:text-[15px]" {...described("phone")} />
        <Button type="submit" className="shrink-0" disabled={status === "sending"} aria-busy={status === "sending"}>
          {status === "sending" ? "Skickar…" : "Skicka ett RCS"}
        </Button>
      </div>
      {/* Hidden from people; bots that fill in every field give themselves away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={fid("website")}>Webbplats</label>
        <input id={fid("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {fieldProblem ? (
        <p id={problemId} role="alert" className="flex min-h-11 items-center gap-1.5 pl-2 text-[13px] leading-snug font-semibold text-pretty text-destructive">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          <span>
            {problem.text}
            {problem.help ? (
              <>
                {" "}
                <Link to="/blogg/$slug" params={{ slug: RCS_TEST_HELP_SLUG }} hash={problem.help.section} target="_blank" className={`${policyLink} whitespace-nowrap`}>{problem.help.label}</Link>
              </>
            ) : null}
          </span>
        </p>
      ) : null}
      {/* The whole row is the target, so the small box is easy to hit on a phone. */}
      <label hidden={fieldProblem} className={`flex min-h-11 cursor-pointer items-center gap-2 pl-2 text-[13px] leading-snug ${consentProblem ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
        <input id={fid("consent")} type="checkbox" name="consent" onChange={() => consentProblem && clear()} className="size-3.5 shrink-0 accent-primary" {...described("consent")} />
        <span id={consentProblem ? problemId : undefined}>
          {consentProblem ? <CircleAlert aria-hidden className="mr-1 inline size-3.5 -translate-y-px" /> : null}
          Ni får skicka RCS till mitt nummer. <Link to="/integritetspolicy" target="_blank" className={policyLink}>Integritetspolicy</Link>
        </span>
      </label>
    </form>
  );
}
