// The questions on /vanliga-fragor: a short answer each and the article that explains more.
// The answers say only what the linked articles and their sources say; change them together.
export type Faq = { question: string; answer: string; links: [href: string, label: string][] };

export const FAQ: Faq[] = [
  {
    question: "Vad är RCS?",
    answer: "En modernare variant av SMS: meddelanden med bilder, knappar och verifierad avsändare, direkt i telefonens vanliga meddelandeapp.",
    links: [["/blogg/vad-ar-rcs", "Vad är RCS?"]],
  },
  {
    question: "Vad skiljer RCS från SMS?",
    answer: "RCS visar ert namn och er logotyp, kan innehålla bilder och knappar och ger besked om leverans och läsning.",
    links: [["/blogg/rcs-vs-sms", "Vad skiljer RCS från SMS och MMS?"]],
  },
  {
    question: "Vad kostar det?",
    answer: "Ni betalar per skickat meddelande. Det finns inga månadsavgifter, startavgifter eller bindningstider.",
    links: [["/blogg/vad-kostar-rcs", "Vad kostar RCS?"], ["/priser", "Priser"]],
  },
  {
    question: "Vad betyder Basic, Single och Conversation?",
    answer: "Tre nivåer som operatörerna debiterar efter, per meddelande: kort text, rikt innehåll eller dialog.",
    links: [["/blogg/rcs-basic-single-conversation", "Vad betyder Basic, Single och Conversation?"]],
  },
  {
    question: "Vilka operatörer stöder RCS?",
    answer: "Hos Tele2 och Comviq fungerar RCS på både iPhone och Android. Hos andra operatörer beror det på abonnemang och telefon.",
    links: [["/blogg/rcs-sverige-operatorer", "Vilka svenska operatörer stöder RCS?"]],
  },
  {
    question: "Fungerar RCS på iPhone?",
    answer: "Ja, från iOS 18 och hos de operatörer som har öppnat för det.",
    links: [["/blogg/rcs-pa-iphone", "Vad krävs för RCS på iPhone?"]],
  },
  {
    question: "Vad händer om mottagaren saknar RCS?",
    answer: "Ni väljer själva: ett SMS i stället, eller inget alls.",
    links: [["/blogg/mottagare-utan-rcs", "Vad händer om mottagaren saknar RCS?"]],
  },
  {
    question: "Hur registreras avsändaren, och hur lång tid tar det?",
    answer: "Ni lämnar namn, logotyp och beskrivning, och en kontaktperson hos er godkänner. Godkännandet tar normalt 1 till 3 arbetsdagar.",
    links: [["/blogg/verifierad-avsandare", "Vad betyder verifierad avsändare?"]],
  },
  {
    question: "Kan vi testa innan vi skickar?",
    answer: "Ja. Innan avsändaren är godkänd når den bara era testnummer.",
    links: [["/blogg/rcs-avsandare-anvandningsfall-registrering", "Vad får en RCS-avsändare skicka, och hur registreras den?"]],
  },
  {
    question: "Hur hanteras samtycke och avregistrering?",
    answer: "Ni samlar in samtycket. Den som svarar STOP avregistreras och ska inte få fler utskick.",
    links: [["/blogg/samtycke-och-avregistrering-rcs", "Hur hanteras samtycke och avregistrering i RCS?"]],
  },
  {
    question: "Hur ska mottagarlistan se ut?",
    answer: "En rad per mottagare med mobilnummer, gärna med förnamn.",
    links: [["/blogg/mottagarlista-rcs", "Hur ska mottagarlistan se ut?"]],
  },
  {
    question: "Vilka mått gäller för bilder och knappar?",
    answer: "Bilden i ett kort visas i en av tre höjder, ett kort har högst fyra knappar och en knapp högst 25 tecken.",
    links: [["/blogg/rcs-format-bilder-knappar", "Vilka mått gäller för bilder och knappar i RCS?"]],
  },
  {
    question: "Vad kan vi mäta?",
    answer: "Hur många meddelanden som levererats och lästs, och vilka knappar och länkar mottagarna tryckt på.",
    links: [["/blogg/mata-rcs-utskick", "Vad kan man mäta i ett RCS-utskick?"]],
  },
  {
    question: "Kan mottagaren svara?",
    answer: "Ja. Mottagaren kan skriva fritt eller trycka på ett svarsförslag, och svaret kommer till er.",
    links: [["/blogg/rcs-basic-single-conversation", "Vad betyder Basic, Single och Conversation?"]],
  },
  {
    question: "Kan vi koppla vårt eget system?",
    answer: "Ja, via vårt API och webhooks.",
    links: [["/blogg/rcs-api-webhooks", "Hur fungerar RCS API och webhooks?"], ["/utvecklare", "För utvecklare"]],
  },
];
