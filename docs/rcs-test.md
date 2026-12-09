# Testmeddelandet på startsidan

Besökaren skriver sitt mobilnummer på startsidan och får ett RCS från avsändaren `rcsdirekt`. Knapparna i meddelandet får automatiska svar, och allt kunden svarar sparas i CMS:et under Kunder, RCS-test.

## Så hänger det ihop

| Del | Fil | Vad den gör |
| --- | --- | --- |
| Formuläret | `src/components/RcsTest.tsx` | Ett vitt kort som hänger över hjältens nederkant på startsidan. Visas bara när testet är påslaget (loadern i `src/routes/index.tsx`); annars ser hjälten ut som förut. |
| Skicka | `src/routes/api/rcs-test.ts` | Kontrollerar numret, att det kan ta emot RCS och att det inte fått ett test det senaste dygnet. Skickar sedan första meddelandet. |
| Ta emot svar | `src/routes/api/rcs-inbound.ts` | Leverantörens webhook. Sparar svaret och skickar det automatiska svaret. |
| Påminnelse | `src/routes/api/rcs-reminders.ts` | Anropas en gång i timmen. Skickar en påminnelse till den som fick testet för ett dygn sedan och inte har svarat. Bara mellan 9 och 19. |
| Meddelandena | `src/lib/rcs-test/flow.ts` | Första meddelandet, svaren per knapp och påminnelsen. Ändra texterna här. |
| Registret | `cms/src/lib/rcstest.ts`, `cms/src/collections/RcsTests.ts` | Ett nummer per rad med status och händelselogg. Mejlar när någon skriver eller trycker på Kontakta mig. |

Status i CMS:et: Skickat, Har svarat, Vill bli kontaktad, Hanterad, Avregistrerad, Gick inte att skicka. Sätt Hanterad när ni har hört av er.

Den som skriver fritt i chatten får ett kvitto första gången. Svara sedan själva från leverantörens portal; sajten svarar inte på fritext.

## Uppsättning

1. **API-nyckel.** Skapa en nyckel i Infobip-kontot Wigose (Developer Tools, API Keys) som får skicka RCS och kontrollera nummer. Lägg den i Secret Manager.
2. **Miljövariabler på Cloud Run-tjänsten `rcsdirekt`:**

   | Variabel | Värde |
   | --- | --- |
   | `RCS_API_BASE_URL` | Kontots API-adress, `https://<id>.api.infobip.com` |
   | `RCS_API_KEY` | Nyckeln från steg 1 (hemlighet) |
   | `RCS_TEST_SENDER` | `rcsdirekt` (förvalt) |
   | `RCS_WEBHOOK_SECRET` | Ett långt slumpat lösenord för webhooken (hemlighet) |
   | `RCS_CRON_SECRET` | Ett långt slumpat lösenord för påminnelserna (hemlighet) |
   | `RCS_TEST_ALWAYS_ALLOW` | Våra egna testnummer, kommaseparerade. De får testet hur ofta som helst, men aldrig efter STOPP. |
   | `RCS_TEST_ENABLED` | `1` när allt nedan är klart. Utan den syns inte formuläret. |

   `LEAD_API_KEY` och `CMS_URL` finns redan för de andra formulären.
3. **Mejl från CMS:et.** Aviseringarna går till `RCS_TEST_NOTIFY_EMAIL` på tjänsten `rcsdirekt-cms` (annars `EMAIL_FROM`, annars info@rcsdirekt.se). De skickas bara om `SMTP_HOST`, `SMTP_USER` och `SMTP_PASS` är satta där; annars skrivs de i loggen.
4. **Webhook för svar.** I Infobip: Developer Tools, Subscriptions Management. Skapa en prenumeration för RCS, händelsen Inbound message, med adressen `https://rcsdirekt.se/api/rcs-inbound`, säkerhet Basic, valfritt användarnamn och `RCS_WEBHOOK_SECRET` som lösenord. Välj sedan Follow subscription i avsändarens Inbound configuration.
5. **Påminnelser.** Ett jobb i Cloud Scheduler:

   ```sh
   gcloud scheduler jobs create http rcs-test-reminders \
     --project rcsdirekt --location europe-west1 \
     --schedule "5 * * * *" --time-zone "Europe/Stockholm" \
     --uri https://rcsdirekt.se/api/rcs-reminders --http-method POST \
     --headers "Authorization=Bearer <RCS_CRON_SECRET>"
   ```
6. **Testa.** Lägg till er egen mobil som testenhet på avsändaren (Test devices). Före lansering når avsändaren bara testenheter, så formuläret svarar alla andra att numret inte kan ta emot RCS.
7. **Lansera.** Begär lansering av avsändaren hos de svenska operatörerna (Request launch). Sätt `RCS_TEST_ENABLED=1` när den är godkänd, eller tidigare om bara testenheter ska kunna prova.

## Regler som koden håller

- Ett test per nummer och dygn, och fem försök i timmen per besökare (samma spärr som formulären).
- Bara svenska mobilnummer, och bara om numret kan ta emot RCS från avsändaren. Inget SMS skickas i stället.
- Formuläret har ett godkännande: att vi får skicka RCS till numret. Det täcker testet, svaren på knapparna och en påminnelse.
- Den som svarar STOPP (eller trycker Nej tack) får en bekräftelse och sedan inga fler meddelanden, inte heller ett nytt test.
- Integritetspolicyn behöver nämna att numret och svaren sparas för uppföljning. Den ändras i CMS-globalen Juridiskt.
