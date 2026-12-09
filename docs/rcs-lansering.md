# Lanseringsansökan för avsändaren rcsdirekt

Ansökan skickades in den 9 december 2026 i Infobip (konto Wigose) och har status Pending. Ärende-id: `e3367d9e-6ae2-4a9f-b137-6465cf97e310`. Avsändaren ska inte redigeras medan ansökan behandlas.

## Det som skickades in

| Fält | Värde |
| --- | --- |
| Land och operatörer | Sweden, Local, alla: Tele2, Telenor, Telia, Three |
| Brand website | `https://rcsdirekt.se` |
| Kontaktperson | Olov Elofsson, Grundare, olov@rcsdirekt.se |
| Video | `https://rcsdirekt.se/v/edf88907-9a01-458f-99fd-a1f70f6cc381.mp4` |

Videon och texterna kommer från videogeneratorn (/video-generator) med avsändarens profil ifylld och samtycket "Formulär på webbplatsen". Videon är en simulerad demonstration av generatorns standardflöde: första meddelandet om samtycke, kortet "Nyheter från rcsdirekt.se" med Kontakta mig och Läs mer, val av tid på dagen, bekräftelse, HJÄLP och STOPP.

## Skillnad mot testet på startsidan

Ansökan beskriver generatorns standardflöde. Testet på startsidan (`src/lib/rcs-test/flow.ts`) har ett annat första kort och andra knappar. Svaren på HJÄLP och STOPP är ordagrant desamma som i ansökan. Om operatörerna vill att trafiken följer ansökan helt behöver första kortet och knapparna i `flow.ts` skrivas om efter den, eller ansökan kompletteras med testets meddelanden.

## Utlovat i ansökan

- Samtycke: en okryssad ruta i ett formulär på rcsdirekt.se. Inga nyckelord för att anmäla sig.
- Avregistrering: STOPP eller STOP, med svaret "Du är nu avregistrerad från RCS-meddelanden från rcsdirekt.se. Du kommer inte att få fler RCS-meddelanden från denna avsändare om du inte väljer att registrera dig igen."
- Hjälp: HJÄLP, med svaret "Behöver du hjälp? Kontakta rcsdirekt.se på info@rcsdirekt.se."
