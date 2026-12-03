import { expect, test } from "bun:test";
import { answersToMessage, contrastWithWhite, emptyAnswers, isGroupEmail, missing, onboardingSchema } from "../src/lib/inquiries/onboarding";

test("kontrast mot vitt följer WCAG", () => {
  expect(contrastWithWhite("#000000")).toBeCloseTo(21, 0);
  expect(contrastWithWhite("#ffffff")).toBeCloseTo(1, 5);
  expect(contrastWithWhite("#15115F")).toBeGreaterThan(4.5);
  expect(contrastWithWhite("#2F7BFF")).toBeLessThan(4.5);
  expect(contrastWithWhite("blå")).toBeNaN();
});

test("gruppadresser känns igen, personliga adresser inte", () => {
  expect(isGroupEmail("info@foretag.se")).toBe(true);
  expect(isGroupEmail(" Kontakt@foretag.se")).toBe(true);
  expect(isGroupEmail("anna.svensson@foretag.se")).toBe(false);
});

test("sammanfattningen listar det som saknas och svaren blir ett meddelande", () => {
  const answers = { ...emptyAnswers(), company: "Testbolaget AB", consent: true, measure: ["Klick", "Köp"], notesLists: "Vet inte hur många än." };
  const gaps = missing(answers, { logo: false, banner: true });
  expect(gaps["Agent"]).toContain("Logotyp");
  expect(gaps["Om er"]).toEqual(["Er e-post"]);
  expect(gaps["Listor"]).not.toContain("Bekräftelse om samtycke");
  const message = answersToMessage(answers, [{ purpose: "Logotyp", name: "logo.png" }]);
  expect(message).toContain("Företagsnamn: Testbolaget AB");
  expect(message).toContain("Mottagarna har sagt ja: Ja");
  expect(message).toContain("Mäta: Klick, Köp");
  expect(message).toContain("Övrigt: Vet inte hur många än.");
  expect(message).toContain("Logotyp: logo.png");
  expect(onboardingSchema.safeParse({ company: "A", name: "B", email: "b@a.se", phone: "", message }).success).toBe(true);
  expect(onboardingSchema.safeParse({ company: "", name: "B", email: "b@a.se", phone: "", message }).success).toBe(false);
});
