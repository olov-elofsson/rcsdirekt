# Lanseringsansökan för avsändaren rcsdirekt

Underlag till formuläret Request sender launch i Infobip (konto Wigose, avsändare `rcsdirekt`). Val i första steget: Sweden, Local, All available Providers/Carriers (Tele2, Telenor, Telia, Three).

Ansökan kan inte skickas in förrän videon finns. Videon ska visa hela flödet i en riktig telefon, så testet måste först fungera mot en testenhet (se `docs/rcs-test.md`).

## Fält som ägaren fyller i

| Fält | Värde |
| --- | --- |
| Brand website | `https://rcsdirekt.se` |
| Brand's contact person | Fullständigt namn på den som svarar för varumärket |
| Brand's contact person role | Personens roll, till exempel VD |
| Brand's contact email | Personens egen e-post, inte info@ |
| Sender launch video URL | Publik länk till skärminspelningen |

## Opt-in details

Users opt in on our website, https://rcsdirekt.se. On the start page there is a form with the heading "Testa RCS i er mobil". The user types their own mobile number and must tick the checkbox "Ni får skicka RCS till mitt nummer" before the form can be sent. The checkbox is not pre-ticked and links to our privacy policy, https://rcsdirekt.se/integritetspolicy. Without the ticked box no message is sent. We store the number and the time of the consent. We send one test per number and day. There are no opt-in keywords; consent is only given through the web form.

## Opt-out details

Users opt out by replying STOPP or STOP in the conversation, or by tapping the suggested reply "Nej tack" in the follow-up message. The first message also tells the user to reply STOPP. Supported keywords: STOPP, STOP, AVSLUTA, AVREGISTRERA. The number is then blocked in our system: it receives a confirmation and after that no more messages, and the web form refuses to send a new test to it.

## Opt-out response message

Ni får inga fler meddelanden från oss här.

## Campaign description

rcsdirekt.se is a Swedish service that lets companies send RCS messages from the web or through an API. This sender is our own. It is used for two things.

1. A test message that a visitor requests on our website. The visitor enters their own number and consents, and receives one rich card with three suggested replies. Each reply gets an automatic answer in the conversation: our list price, an example of a booking confirmation, or a confirmation that we will contact them. This is a requested, transactional message.
2. One follow-up message, sent about 24 hours later between 09:00 and 19:00 to users who consented in the form and have not replied. It asks whether they want to know more. This is promotional.

Users who write free text get one automatic receipt, and a person at our company then answers in the conversation. Volumes are low: one conversation per visitor who requests the test.

## Campaign message example

Transactional, the requested test (rich card with image https://rcsdirekt.se/og.png):

- Title: "Så här ser RCS ut"
- Text: "Ni bad om ett test på rcsdirekt.se. Tryck på en knapp, så svarar vi direkt. Svara STOPP om ni inte vill ha fler meddelanden."
- Suggested replies: "Vad kostar det?", "Visa ett exempel", "Kontakta mig"

Answer to "Vad kostar det?":

- Text: "Ni betalar per meddelande. Listpriset är från 0,316 SEK per meddelande och beror på meddelandetyp och mottagarens operatör."
- Suggested action: "Se priser", opens https://rcsdirekt.se/priser
- Suggested replies: "Visa ett exempel", "Kontakta mig"

Answer to "Visa ett exempel" (rich card without image):

- Title: "Exempel: er tid på tisdag"
- Text: "Så kan en bokningsbekräftelse se ut. Kunden svarar med en knapp i stället för att ringa."
- Suggested replies: "Bekräfta", "Boka om"
- Answer to either: "I ett riktigt utskick hade ert system fått svaret i samma stund. Det var hela exemplet."

Answer to "Kontakta mig":

- Text: "Tack. Vi hör av oss till er på det här numret."

Receipt for free text:

- Text: "Tack för ert meddelande. Vi läser det och svarar här."

Promotional, the follow-up:

- Text: "Hej igen från rcsdirekt.se. Ni testade RCS hos oss nyligen. Vill ni veta mer?"
- Suggested replies: "Vad kostar det?", "Kontakta mig", "Nej tack"

Opt-out confirmation:

- Text: "Ni får inga fler meddelanden från oss här."

Priset i exemplet ska vara det som står i prislistan den dag ansökan skickas in.

## Videon

Spela in skärmen på en testenhet och visa i tur och ordning: formuläret på startsidan med kryssrutan, första meddelandet, de tre knapparna med sina svar, ett fritextsvar, och till sist STOPP med bekräftelsen. Påminnelsen kommer först efter ett dygn; visa den i en separat inspelning eller klipp ihop dem. Lägg videon på en publik adress.
