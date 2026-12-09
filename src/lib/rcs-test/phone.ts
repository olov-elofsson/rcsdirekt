// The test message on the start page: the form's rules, shared by the form (instant feedback)
// and /api/rcs-test (the real check).
import { z } from "zod";

/**
 * A Swedish mobile number as the API wants it: country code, no plus, no leading zero
 * ("070-123 45 67" → "46701234567"). Undefined for anything else; the test is only sent in Sweden.
 */
export function swedishMobile(input: string): string | undefined {
  const digits = input.replace(/[\s()-]/g, "");
  if (!/^\+?\d+$/.test(digits)) return undefined;
  const national = digits.replace(/^(\+46|0046|46)/, "").replace(/^0/, "");
  return /^7[02369]\d{7}$/.test(national) ? `46${national}` : undefined;
}

export const rcsTestSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Fyll i ditt mobilnummer")
    .max(30)
    .refine((value) => swedishMobile(value) !== undefined, "Ange ett svenskt mobilnummer, till exempel 070 123 45 67"),
  // One approval covers the test, the answers to the buttons and the one reminder.
  consent: z.literal("on", { errorMap: () => ({ message: "Kryssa i att vi får skicka" }) }),
});

/** What /api/rcs-test answers when it refuses, and what the form says then. Each fits in two lines on a phone, since it takes the place of the line under the heading. */
export const RCS_TEST_ERRORS: Record<string, string> = {
  invalid: "Kontrollera numret och försök igen.",
  recent: "Vi har redan skickat ett test hit det senaste dygnet. Titta bland dina meddelanden.",
  stopped: "Numret har avregistrerat sig, så vi skickar inget dit.",
  norcs: "Numret kan inte ta emot RCS. Är RCS påslaget i telefonen?",
  limit: "För många försök. Prova igen om en stund.",
  unavailable: "Det gick inte att skicka just nu. Prova igen om en stund.",
};
