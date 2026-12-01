import { useEffect, useRef, useState, type ReactNode } from "react";

import { PhoneIcon, RcsStyles, VerifiedMark } from "@/components/RcsPhone";
import { icon } from "@/lib/rcs-video/engine";
import courseUrl from "@/assets/foto-utbildning-800.webp";
import { rcsDirektSender } from "@/data/rcs-sender";

/**
 * Side-by-side illustrations of how the same RCS message from a company looks on iPhone and on
 * Android, for the article rcs-iphone-android-skillnader. Android is drawn with the site's phone
 * classes (RCSV_CSS); iPhone with its `.rcsv.ios` variant. Each picture is a slice of the screen,
 * 360 px wide in the screen's own pixels and zoomed as a whole to fit its column.
 * Based on Voxtelesys' and Klaviyo's descriptions of iOS rendering, on Dotgo's, Text-Em-All's
 * and Postscript's screenshots (sources in the article), and on screenshots of Nercia's real RCS
 * messages on an iPhone with iOS 26 in Sweden (December 2026), which the iPhone side follows.
 */

const SCREEN_W = 360;

function useFitZoom(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.88);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setZoom(Math.min(1, el.clientWidth / SCREEN_W));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, zoom];
}

function Slice({ platform, children }: { platform: "ios" | "android"; children: ReactNode }) {
  const [ref, zoom] = useFitZoom();
  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-foreground">
        {platform === "ios" ? "iPhone" : "Android"}
        <span className="font-normal text-muted-foreground"> · {platform === "ios" ? "Meddelanden" : "Google Meddelanden"}</span>
      </p>
      <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-background">
        {/* zoom scales the layout box too, so the slice takes the space it shows */}
        <div className={`rcsv crop${platform === "ios" ? " ios" : ""}`} style={{ width: SCREEN_W, zoom }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Figure({ caption, ios, android }: { caption: ReactNode; ios: ReactNode; android: ReactNode }) {
  return (
    <figure className="my-10" aria-label="Illustration av skillnaden mellan iPhone och Android">
      <RcsStyles />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <Slice platform="ios">{ios}</Slice>
        <Slice platform="android">{android}</Slice>
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        {caption} Illustration, utseendet varierar med telefon, version och operatör.
      </figcaption>
    </figure>
  );
}

const { sender, logo } = rcsDirektSender;

const ICON_PATHS = {
  chevronDown: "M12 15.4 5.3 8.7l1.4-1.4 5.3 5.3 5.3-5.3 1.4 1.4z",
  chevronLeft: "M15.4 18.6 8.8 12l6.6-6.6L14 4l-8 8 8 8z",
  plus: "M11 19v-6H5v-2h6V5h2v6h6v2h-6v6z",
  more: "M12 20q-.825 0-1.412-.587T10 18t.588-1.412T12 16t1.413.588T14 18t-.587 1.413T12 20m0-6q-.825 0-1.412-.587T10 12t.588-1.412T12 10t1.413.588T14 12t-.587 1.413T12 14m0-6q-.825 0-1.412-.587T10 6t.588-1.412T12 4t1.413.588T14 6t-.587 1.413T12 8",
  wave: "M3 10h2v4H3zm4-3h2v10H7zm4-4h2v18h-2zm4 4h2v10h-2zm4 3h2v4h-2z",
};
function Svg({ d, size = 16, color = "#8a8a8e" }: { d: string; size?: number; color?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none" }}>
      <path fill={color} d={d} />
    </svg>
  );
}

/* iPhone (iOS 26, as in Nercia's screenshots): a round back button, the logo as a tile with the
   name in a pill over its lower edge, and the day and time above the messages. */
const IosBack = () => <div className="iback"><Svg d={ICON_PATHS.chevronLeft} size={24} color="#000" /></div>;
function IosHead() {
  return (
    <>
      <div className="ihead">
        <IosBack />
        <img src={logo} alt="" />
        <div><div className="ipname">{sender}<i>›</i></div></div>
      </div>
      <div className="ichan">idag 13:12</div>
    </>
  );
}
const IosNote = () => <div className="inote">{sender} kan se åtgärder du väljer</div>;
/* The suggestion the recipient tapped: a grey bubble on the right, not a blue one as on Android. */
function IosChosen({ label }: { label: string }) {
  return (
    <div className="iout">
      <div className="itail"><div className="ibub">{label}<span>Markerat alternativ</span></div></div>
      <div className="idel">Levererat</div>
    </div>
  );
}
function IosComposer() {
  return (
    <div className="icomp">
      <div className="iplus"><Svg d={ICON_PATHS.plus} size={18} /></div>
      <div className="ipill">Textmeddelande • RCS<Svg d={ICON_PATHS.wave} size={17} /></div>
    </div>
  );
}
/* A single card button on iPhone: a grey pill, text to the left and a compass for links (Dotgo). */
function IosPill({ label }: { label: string }) {
  return (
    <div className="ipillbtn">
      {label}
      <span className="icompass"><Svg d="M6.5 17.5l7.5-3.5 3.5-7.5-7.5 3.5z" size={12} color="#fff" /></span>
    </div>
  );
}
function IosOptions() {
  return <div className="iopts">Alternativ<Svg d={ICON_PATHS.chevronDown} size={14} color="#3c3c43" /></div>;
}

/* Android: the compact header of Google Messages on the tinted surface, then the white sheet. */
function AndroidHead() {
  return (
    <div style={{ position: "relative", height: 56, background: "var(--surf)" }}>
      <div id="hdr" style={{ top: 2 }}>
        <div className="back"><PhoneIcon name="back" /></div>
        <div id="hdr-name"><img src={logo} alt="" /><span>{sender}</span><VerifiedMark size={18} /></div>
        <div className="more"><PhoneIcon name="more" /></div>
      </div>
    </div>
  );
}
function AndroidSheet({ children }: { children: ReactNode }) {
  return (
    <div style={{ background: "var(--surf)" }}>
      <div className="sheet" style={{ borderRadius: "24px 24px 0 0", paddingTop: 14 }}>{children}</div>
    </div>
  );
}
function AndroidComposer() {
  return (
    <div id="composer" style={{ position: "relative" }}>
      <div id="composer-input">
        <div className="plus"><PhoneIcon name="plus" color="#444746" /></div>
        <div className="ph">RCS-meddelande</div>
        <div className="emoji"><PhoneIcon name="emoji" size={22} color="#444746" /></div>
        <div className="gal"><PhoneIcon name="image" size={22} color="#444746" /></div>
      </div>
      <div id="send-btn" style={{ background: "var(--voice)" }}><PhoneIcon name="voice" size={24} color="#0f5223" /></div>
    </div>
  );
}

const WEBINAR = {
  title: "Webinar: kom igång med RCS",
  body: "En halvtimme om hur du registrerar en avsändare, skickar ditt första kort och tar emot svar. Vi går igenom ett riktigt utskick från början till slut och svarar på frågor efteråt.",
};
const CardImage = ({ height }: { height?: number }) => (
  <div className="cimg" style={height ? { height } : undefined}><PhoneIcon name="school" size={40} color="#0b57d0" /></div>
);

/* Nercia's real business profile, as an iPhone with iOS 26 showed it in December 2026. The logo is
   drawn as their blue tile with an N; the Android side uses their case photo as the banner. */
const NERCIA = {
  sender: "Nercia",
  logo: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224"><rect width="224" height="224" fill="#0a7bc2"/><path fill="#fff" d="M64 54h30l42 76V54h26v116h-29L90 94v76H64z"/></svg>')}`,
  verifiedBy: "tre.se",
  description: "Vi utvecklar människor genom utbildning",
  contacts: [
    { icon: "globe", label: "Webbplats", value: "nercia.se" },
    { icon: "call", label: "Telefon", value: "+46 19-20 67 00" },
    { icon: "mail", label: "E-post", value: "info@nercia.se" },
  ],
  terms: "nercia.se",
};

/** Sender profile: iPhone shows a contact card with who verified the sender, without the banner. */
export function ProfileCompare() {
  return (
    <Figure
      caption="Nercias avsändarprofil. iPhone visar ett kontaktkort med logotyp, namn, vem som har verifierat avsändaren, inställningar, kontaktuppgifter och villkor, men inte bannerbilden. Google Meddelanden visar banner, logotyp, en bock efter namnet, knappar och alla kontaktuppgifter."
      ios={
        <div className="iprof">
          <IosBack />
          <img className="logo" src={NERCIA.logo} alt="" />
          <div className="name">{NERCIA.sender}</div>
          <div className="ver">Verifierad av {NERCIA.verifiedBy}</div>
          <div className="grp">
            <div>Göm notiser<span className="itog" /></div>
            <div>Skicka läskvittenser<span className="itog" /></div>
          </div>
          <div className="h">Om</div>
          <div className="grp"><div>{NERCIA.description}</div></div>
          <div className="h">Detaljer</div>
          <div className="grp">
            {[...NERCIA.contacts, { label: "Villkor", value: NERCIA.terms }].map((contact) => (
              <div key={contact.label}><span><span className="l">{contact.label}</span><span className="v">{contact.value}</span></span></div>
            ))}
          </div>
          <div className="grp"><div className="ilinkrow">Rapportera spam</div></div>
          <div className="grp"><div className="iblock">Blockera den här avsändaren</div></div>
        </div>
      }
      android={
        <div className="layer" id="prof" style={{ height: 404 + NERCIA.contacts.length * 61 + 12 }}>
          <div className="back"><PhoneIcon name="back" /></div>
          <div className="more"><PhoneIcon name="more" /></div>
          <img className="banner" src={courseUrl} alt="" />
          <img className="logo" src={NERCIA.logo} alt="" />
          <div className="name" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>{NERCIA.sender}<VerifiedMark size={19} /></div>
          <div className="desc">{NERCIA.description}</div>
          {NERCIA.contacts.map((contact, index, all) => (
            <div key={contact.label}>
              <div className="act" style={{ left: 180 - 24 + (index - (all.length - 1) / 2) * 80 }}>
                <PhoneIcon name={contact.icon} size={22} color="#0b57d0" />
              </div>
              <div style={{ position: "absolute", top: 374, left: 180 - 40 + (index - (all.length - 1) / 2) * 80, width: 80, textAlign: "center", fontSize: 12.5, color: "var(--muted)" }}>{contact.label}</div>
            </div>
          ))}
          {NERCIA.contacts.map((contact, index, all) => (
            <div key={`row-${contact.label}`} className={`crow${index === 0 ? " first" : ""}${index === all.length - 1 ? " last" : ""}`} style={{ top: 404 + index * 61 }}>
              <span dangerouslySetInnerHTML={{ __html: icon(contact.icon, 22, "#1f1f1f") }} />
              <div className="v">{contact.value}</div>
              <div className="l">{contact.label}</div>
            </div>
          ))}
        </div>
      }
    />
  );
}

/** Rich card: iPhone has one fixed image height, three lines of text and the action as a pill. */
export function CardCompare() {
  return (
    <Figure
      caption="Ett kort med hög bild och lång text. Android visar bilden i den höjd avsändaren valt, hela texten och knappen som en rad i kortet. iPhone har en fast bildhöjd, kortar texten efter tre rader och visar knappen som en kapsel."
      ios={
        <div style={{ paddingBottom: 12 }}>
          <IosHead />
          <div className="irow">
            <div className="itail"><div className="icard">
              <CardImage />
              <div className="ibody">
                <div className="it">{WEBINAR.title}</div>
                <div className="id">{WEBINAR.body}</div>
              </div>
              <IosPill label="Anmäl dig" />
            </div></div>
          </div>
        </div>
      }
      android={
        <>
          <AndroidHead />
          <AndroidSheet>
            <div className="inrow">
              <div className="card">
                <CardImage height={220} />
                <div className="ct">{WEBINAR.title}</div>
                <div className="cb">{WEBINAR.body}</div>
                <div className="clinks"><div><PhoneIcon name="globe" size={16} color="#0b57d0" />Anmäl dig</div></div>
              </div>
            </div>
          </AndroidSheet>
        </>
      }
    />
  );
}

const CAROUSEL = [
  { icon: "chat", title: "Basic", body: "Text upp till 160 tecken." },
  { icon: "image", title: "Single", body: "Bild, video, kort och knappar." },
  { icon: "sparkles", title: "Conversation", body: "Svar fram och tillbaka i 24 timmar." },
];

/** Carousel: a stack with a counter on iPhone, a horizontal row on Android. */
export function CarouselCompare() {
  const card = (item: (typeof CAROUSEL)[number], className: string) => (
    <div className={`icard ${className}`}>
      <div className="cimg" style={{ height: 110 }}><PhoneIcon name={item.icon} size={36} color="#0b57d0" /></div>
      <div className="ibody" style={{ paddingRight: 12 }}>
        <div className="it">{item.title}</div>
        <div className="id">{item.body}</div>
      </div>
      <IosPill label="Läs mer" />
    </div>
  );
  return (
    <Figure
      caption="En karusell med tre kort. Android visar korten i en rad som går att svepa åt sidan. iPhone visar korten som en hög, ett i taget med en räknare ovanför, och knappen som en grå kapsel i kortet. Har kortet flera knappar samlas de under Alternativ."
      ios={
        <div style={{ paddingBottom: 12 }}>
          <IosHead />
          <div className="istack">
            <span className="icount"><PhoneIcon name="layers" size={13} color="#8a8a8e" />1 av 3</span>
            {card(CAROUSEL[2]!, "inext2")}
            {card(CAROUSEL[1]!, "inext")}
            {card(CAROUSEL[0]!, "ifront")}
          </div>
          <IosNote />
        </div>
      }
      android={
        <>
          <AndroidHead />
          <AndroidSheet>
            {/* the first card, with the next one showing at the edge */}
            <div className="inrow" style={{ overflow: "hidden" }}>
              <div style={{ display: "flex", gap: 8 }}>
                {CAROUSEL.map((item) => (
                  <div key={item.title} className="card narrow" style={{ flex: "none" }}>
                    <div className="cimg"><PhoneIcon name={item.icon} size={36} color="#0b57d0" /></div>
                    <div className="ct">{item.title}</div>
                    <div className="cb">{item.body}</div>
                    <div className="clinks"><div><PhoneIcon name="globe" size={16} color="#0b57d0" />Läs mer</div></div>
                  </div>
                ))}
              </div>
            </div>
          </AndroidSheet>
        </>
      }
    />
  );
}

/** A card with a primary button and three suggested actions. */
export function ButtonsCompare() {
  const actions = ["Lägg in i kalendern", "Påminn mig", "Fler tider"];
  return (
    <Figure
      caption="Ett kort med en knapp och tre förslag, där kunden har tryckt på Påminn mig. Android visar förslagen som rader i kortet, i den ordning avsändaren valt, och svaret som en vanlig blå bubbla. iPhone visar knappen som en kapsel i kortet och förslagen i en egen bubbla under, och svaret som en grå bubbla med texten Markerat alternativ."
      ios={
        <div style={{ paddingBottom: 4 }}>
          <IosHead />
          <div className="irow">
            <div className="itail"><div className="icard">
              <div className="ibody">
                <div className="it">{WEBINAR.title}</div>
                <div className="id">Torsdag kl. 10.00, digitalt.</div>
              </div>
              <IosPill label="Anmäl dig" />
            </div></div>
            <div><div className="itail"><div className="iacts">{actions.map((label) => <div key={label}>{label}</div>)}</div></div></div>
          </div>
          <IosNote />
          <IosChosen label={actions[1]!} />
          <IosComposer />
        </div>
      }
      android={
        <>
          <AndroidHead />
          <AndroidSheet>
            <div className="inrow">
              <div className="card">
                <div className="ct">{WEBINAR.title}</div>
                <div className="cb">Torsdag kl. 10.00, digitalt.</div>
                <div className="clinks">
                  {actions.map((label) => <div key={label}>{label}</div>)}
                  <div><PhoneIcon name="globe" size={16} color="#0b57d0" />Anmäl dig</div>
                </div>
              </div>
            </div>
            <div className="outrow" style={{ marginTop: 10 }}><div className="bubble">{actions[1]}</div></div>
            <div className="ts tsout">Levererat</div>
          </AndroidSheet>
          <AndroidComposer />
        </>
      }
    />
  );
}

/** A plain text message with actions: Options in the bubble on iPhone, chips on Android. */
export function TextActionsCompare() {
  const text = "Din tid är bokad torsdag kl. 14.00. Vill du boka om kan du ringa oss eller gå till webbplatsen.";
  const actions = [
    { icon: "call", label: "Ring oss" },
    { icon: "globe", label: "Webbplatsen" },
    { icon: "event", label: "Lägg in i kalendern" },
  ];
  return (
    <Figure
      caption="Ett vanligt textmeddelande med tre åtgärder. Android visar dem som förslag ovanför skrivfältet. iPhone samlar dem under Alternativ i bubblan, och först när kunden trycker där visas listan."
      ios={
        <div>
          <IosHead />
          <div className="irow">
            <div className="itail"><div className="ibub">{text}<IosOptions /></div></div>
            <div className="imenu">
              {actions.map((action) => (
                <div key={action.label}>{action.label}<PhoneIcon name={action.icon} size={18} color="#000" /></div>
              ))}
            </div>
          </div>
          <IosNote />
          <IosComposer />
        </div>
      }
      android={
        <>
          <AndroidHead />
          <AndroidSheet>
            <div className="inrow"><div className="bubble">{text}</div></div>
            <div className="ts tsin">13:12</div>
            <div className="chips" style={{ overflow: "hidden" }}>
              {actions.map((action) => (
                <div key={action.label} className="chip"><PhoneIcon name={action.icon} size={18} color="#0b57d0" />{action.label}</div>
              ))}
            </div>
          </AndroidSheet>
          <AndroidComposer />
        </>
      }
    />
  );
}

/** A link last in the text: Android shows the preview in the bubble, iPhone a tap-to-load tile of its own. */
export function LinkCompare() {
  const text = "Här är våra priser per meddelande.";
  const url = "https://rcsdirekt.se/priser";
  const title = "RCS-priser i Sverige: betala per meddelande";
  return (
    <Figure
      caption="Ett meddelande med en länk sist i texten. Android visar länken och förhandsvisningen i samma bubbla som texten. iPhone ersätter länken med en egen bubbla, och bara när länken står sist, utan text efter. Där kan kunden behöva trycka för att förhandsvisningen ska läsas in."
      ios={
        <div style={{ paddingBottom: 12 }}>
          <IosHead />
          <div className="irow">
            <div className="itail"><div className="ibub">{text}</div></div>
            <div style={{ height: 4 }} />
            <div className="itail"><div className="iload">
              <div className="tap">Tryck för att läsa in förhandsvisning</div>
              <div className="dom">rcsdirekt.se<span>›</span></div>
            </div></div>
          </div>
        </div>
      }
      android={
        <>
          <AndroidHead />
          <AndroidSheet>
            <div className="inrow">
              <div style={{ display: "inline-block", width: 272, borderRadius: 20, overflow: "hidden", background: "var(--in)", lineHeight: "normal" }}>
                <div style={{ padding: "10px 16px", fontSize: 15.5, lineHeight: "21px" }}>{text} <span style={{ color: "#0b57d0", textDecoration: "underline", wordBreak: "break-all" }}>{url}</span></div>
                <div className="cimg" style={{ display: "grid", placeItems: "center", height: 140, background: "#d3e3fd" }}><PhoneIcon name="wallet" size={40} color="#0b57d0" /></div>
                <div style={{ padding: "10px 16px 12px" }}>
                  <div style={{ fontSize: 14, fontWeight: 500, lineHeight: "19px" }}>{title}</div>
                  <div style={{ marginTop: 2, fontSize: 13, lineHeight: "18px", color: "var(--muted)" }}>Listpris per meddelande för Basic, Single och Conversation.</div>
                  <div style={{ marginTop: 2, fontSize: 12.5, color: "var(--muted)" }}>rcsdirekt.se</div>
                </div>
              </div>
            </div>
          </AndroidSheet>
        </>
      }
    />
  );
}

/** The comparisons for each section of the article, by section anchor. */
export const PLATFORM_FIGURES: Record<string, () => ReactNode> = {
  knappar: () => (
    <>
      <ButtonsCompare />
      <TextActionsCompare />
    </>
  ),
  bilder: () => (
    <>
      <CardCompare />
      <CarouselCompare />
      <LinkCompare />
    </>
  ),
  avsandaren: ProfileCompare,
};
