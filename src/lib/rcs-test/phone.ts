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
    .min(1, "Fyll i ert mobilnummer")
    .max(30)
    .refine((value) => swedishMobile(value) !== undefined, "Ange ett svenskt mobilnummer, till exempel 070 123 45 67"),
  // The message is only sent to the person who asks for it, so the box is required.
  consent: z.literal("on", { errorMap: () => ({ message: "Kryssa i att numret är ert eget" }) }),
  remind: z.literal("on").optional(),
});

/** What /api/rcs-test answers when it refuses, and what the form says then. */
export const RCS_TEST_ERRORS: Record<string, string> = {
  invalid: "Kontrollera numret och försök igen.",
  recent: "Vi har redan skickat ett test till det här numret det senaste dygnet. Titta i era meddelanden.",
  stopped: "Det här numret har avregistrerat sig från våra meddelanden, så vi skickar inget dit.",
  norcs: "Numret kan inte ta emot RCS från oss just nu. Det kan bero på telefonen, operatören eller att RCS är avstängt.",
  limit: "Det har kommit många försök härifrån. Försök igen om en stund.",
  unavailable: "Det gick inte att skicka just nu. Försök igen om en stund.",
};
