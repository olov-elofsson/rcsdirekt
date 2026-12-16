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

/**
 * What /api/rcs-test answers when it refuses, and what the form says then. Each one, with its link,
 * fits in two lines on a phone, since it takes the place of the consent row under the field.
 */
export const RCS_TEST_ERRORS: Record<string, string> = {
  invalid: "Kontrollera numret och försök igen.",
  recent: "Numret fick ett test det senaste dygnet.",
  stopped: "Numret har avregistrerat sig.",
  norcs: "Numret kan inte ta emot RCS just nu.",
  limit: "För många försök. Prova igen om en stund.",
  unavailable: "Det gick inte att skicka just nu.",
};

/** The article that explains every error message; each error links to its own section. */
export const RCS_TEST_HELP_SLUG = "testa-rcs-felmeddelanden";

/** The section and link text for each error, in the article above. */
export const RCS_TEST_HELP: Record<string, { section: string; label: string }> = {
  invalid: { section: "nummer", label: "Läs mer" },
  recent: { section: "redan-skickat", label: "Läs mer" },
  stopped: { section: "avregistrerad", label: "Läs mer" },
  norcs: { section: "kan-inte-ta-emot", label: "Så får du igång RCS" },
  limit: { section: "for-manga-forsok", label: "Läs mer" },
  unavailable: { section: "gick-inte", label: "Läs mer" },
};
