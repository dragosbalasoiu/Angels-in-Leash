import { v, type Infer } from "convex/values";
import type { PageBlock } from "./pageBlocks";
import type { Locale } from "./validators";

/**
 * The site's built-in pages (home, about, contact, policies). They are edited in the
 * visual editor like any other page; until the breeder first opens one, visitors see
 * the original content defined here.
 */
export const systemPageKeyV = v.union(
  v.literal("home"),
  v.literal("contact"),
  v.literal("privacy"),
  v.literal("cookies"),
);
export const storedSystemPageKeyV = v.union(systemPageKeyV, v.literal("about"));
export type SystemPageKey = Infer<typeof systemPageKeyV>;

export const SYSTEM_PAGE_KEYS = ["home", "contact", "privacy", "cookies"] as const satisfies readonly SystemPageKey[];

type L = Record<Locale, string>;
type KennelInfo = { name: string; email: string | null; city?: string | null; breed?: string | null };

export type SystemPath = "/" | "/contact" | "/politica-confidentialitate" | "/politica-cookie";

type SystemPageDef = {
  /** Public address of the page. */
  path: SystemPath;
  slug: string;
  title: L;
  description: L;
  /** Short note in the admin list. */
  hint: string;
  blocks: (l: Locale, kennel: KennelInfo) => PageBlock[];
};

const UPDATED: L = { ro: "Ultima actualizare: 16 noiembrie 2026", en: "Last updated: 16 November 2026" };
const LEGAL_EYEBROW: L = { ro: "Informații legale", en: "Legal information" };

function pageTitle(id: string, eyebrow: string, text: string, subtitle = ""): PageBlock {
  return { id, type: "heading", bg: "none", align: "center", level: "page", eyebrow, text, subtitle };
}

function text(id: string, body: string): PageBlock {
  return { id, type: "text", bg: "none", align: "left", body };
}

function sectionHeading(id: string, value: string): PageBlock {
  return { id, type: "heading", bg: "none", align: "left", eyebrow: "", text: value, narrow: true };
}

/** "### 1. Title\n\nBody" sections of a legal page, in one text block. */
function legalBody(sections: Array<[string, string]>): string {
  return sections.map(([title, body], i) => `### ${i + 1}. ${title}\n\n${body}`).join("\n\n");
}

const HOME: SystemPageDef = {
  hint: "Prima pagină a site-ului",
  path: "/",
  slug: "acasa",
  title: { ro: "Acasă", en: "Home" },
  description: {
    ro: "Câini crescuți responsabil în familie, cu teste de sănătate și selecție atentă a familiilor.",
    en: "Responsibly raised family dogs, with health testing and careful family matching.",
  },
  blocks: (l, kennel) => {
    const t = (x: L) => x[l];
    const location = kennel.city?.trim() || kennel.name;
    const breedLabel = kennel.breed?.trim() || t({ ro: "rasele noastre", en: "our breeds" });
    return [
      { id: "coperta", type: "coverPhoto", bg: "none", align: "center" },
      {
        id: "intro",
        type: "hero",
        bg: "none",
        align: "left",
        eyebrow: location,
        title: t({
          ro: "Dincolo de a fi o canisă, suntem un cămin unde fiecare pui este iubit, respectat și pregătit pentru viața în lumea reală.",
          en: "More than a kennel, we are a home where every puppy is loved, respected and prepared for life in the real world.",
        }),
        subtitle: t({
          ro: "Ne-am asumat misiunea de a crește câini nu doar conformi cu standardul rasei, dar mai ales sănătoși și stabili emoțional. Punem pe primul loc calitatea vieții, transparența medicală și dezvoltarea armonioasă a fiecărui exemplar.",
          en: "Our mission is to raise dogs that don't just meet the breed standard, but above all are healthy and emotionally stable. We put quality of life, health transparency and balanced development first.",
        }),
        buttonLabel: t({ ro: "Vezi cuiburile și fătările planificate", en: "See current and planned litters" }),
        buttonHref: "/#pui",
        button2Label: t({ ro: "Despre rasă", en: "About the breed" }),
        button2Href: "/rase",
      },
      { id: "retele", type: "socials", bg: "none", align: "left", text: "" },
      {
        id: "de-ce",
        type: "heading",
        bg: "none",
        align: "left",
        eyebrow: t({ ro: `De ce ${kennel.name}`, en: `Why ${kennel.name}` }),
        text: t({ ro: "Cum creștem și alegem puii", en: "How we raise and match our puppies" }),
        subtitle: t({
          ro: `Suntem o canisă dedicată creșterii responsabile (${breedLabel}), iar câinii noștri fac parte din familie.`,
          en: `We are a kennel dedicated to responsible breeding (${breedLabel}), and our dogs are part of the family.`,
        }),
      },
      {
        id: "piloni",
        type: "columns",
        bg: "none",
        align: "left",
        columns: [
          {
            title: t({ ro: "Crescuți în inima familiei, pentru familii", en: "Raised at the heart of the family, for families" }),
            body: t({
              ro: "Puii noștri nu cresc izolați în padocuri, ci sunt obișnuiți de mici cu prezența oamenilor, cu zgomotele dintr-o gospodărie și cu afecțiunea umană. Ne concentrăm pe creșterea unor exemplare care să se integreze perfect și în siguranță în dinamica oricărei familii, inclusiv a celor cu copii.",
              en: "Our puppies don't grow up isolated in pens. From an early age they get used to people, to the everyday noises of a household and to human affection. We focus on raising dogs that fit safely and naturally into any family, including families with children.",
            }),
          },
          {
            title: t({ ro: "Selecția puiului potrivit (testarea temperamentului)", en: "Choosing the right puppy (temperament testing)" }),
            body: t({
              ro: "Caracterul câinelui trebuie să se potrivească stilului de viață al viitorului stăpân. Nu lăsăm potrivirea la voia întâmplării. Evaluăm atent temperamentul, nivelul de energie și curajul fiecărui pui, ajutând fiecare familie să își aleagă partenerul ideal.",
              en: "A dog's character has to suit its future owner's lifestyle. We don't leave the match to chance. We carefully assess each puppy's temperament, energy level and confidence, helping every family choose its ideal companion.",
            }),
          },
          {
            title: t({ ro: "Focus pe educație și echilibru mental", en: "Focus on training and mental balance" }),
            body: t({
              ro: "Un câine puternic are nevoie de o minte stabilă. Începem procesul de socializare și stimulare neurologică timpurie încă din primele săptămâni de viață. Punem accent pe un psihic echilibrat, astfel încât puii noștri să devină adulți calmi, curajoși, dar lipsiți de agresivitate nejustificată.",
              en: "A strong dog needs a stable mind. We start socialisation and early neurological stimulation in the very first weeks of life. We put the emphasis on a balanced temperament, so our puppies grow into calm, confident adults without unwarranted aggression.",
            }),
          },
          {
            title: t({ ro: "Sprijin pe viață pentru proprietari", en: "Lifelong support for owners" }),
            body: t({
              ro: "Responsabilitatea noastră nu se termină în momentul în care puiul a ieșit pe poarta canisei. Oferim consultanță pe termen lung noilor familii, ghidându-i în procesul de educație, nutriție și adaptare.",
              en: "Our responsibility doesn't end when the puppy leaves through the kennel gate. We offer long-term guidance to new families, helping them with training, nutrition and settling in.",
            }),
          },
        ],
      },
      {
        id: "pui",
        type: "litters",
        bg: "paper",
        align: "left",
        eyebrow: t({ ro: "Pui", en: "Puppies" }),
        title: t({ ro: "Fătări în curs", en: "Current litters" }),
      },
      {
        id: "haita",
        type: "breeders",
        bg: "none",
        align: "left",
        eyebrow: t({ ro: "Haita", en: "The pack" }),
        title: t({ ro: "Câinii noștri", en: "Our dogs" }),
        buttonLabel: t({ ro: "Despre rasele noastre", en: "About our breeds" }),
        buttonHref: "/rase",
      },
      {
        id: "galerie",
        type: "photos",
        bg: "paper",
        align: "left",
        eyebrow: t({ ro: "Galerie", en: "Gallery" }),
        title: t({ ro: "Din curte și de la familiile lor", en: "From our yard and from their families" }),
      },
      {
        id: "recenzii",
        type: "reviews",
        bg: "none",
        align: "left",
        eyebrow: t({ ro: "Recenzii", en: "Reviews" }),
        title: t({ ro: "Ce spun familiile", en: "What families say" }),
      },
    ];
  },
};

const CONTACT: SystemPageDef = {
  hint: "Date de contact și formular",
  path: "/contact",
  slug: "contact",
  title: { ro: "Contact", en: "Contact" },
  description: {
    ro: "Scrie-ne pentru întrebări despre câinii și cuiburile noastre.",
    en: "Write to us with questions about our dogs and litters.",
  },
  blocks: (l) => [
    pageTitle(
      "titlu",
      "Contact",
      l === "ro" ? "Hai să vorbim" : "Let's talk",
      l === "ro"
        ? "Ai întrebări despre rasă, despre pui sau despre noi? Scrie-ne și îți răspundem personal."
        : "Have questions about the breed, the puppies or us? Write to us and we'll reply personally.",
    ),
    { id: "formular", type: "contactForm", bg: "none", align: "left" },
  ],
};

const PRIVACY: SystemPageDef = {
  hint: "Informații legale despre date",
  path: "/politica-confidentialitate",
  slug: "politica-confidentialitate",
  title: { ro: "Politica de confidențialitate", en: "Privacy policy" },
  description: {
    ro: "Cum colectăm, folosim și protejăm datele tale personale.",
    en: "How we collect, use and protect your personal data.",
  },
  blocks: (l, kennel) => {
    const ro = l === "ro";
    const contact = kennel.email ?? (ro ? "formularul de contact de pe site" : "the contact form on the website");
    return [
      pageTitle("titlu", LEGAL_EYEBROW[l], ro ? "Politica de confidențialitate" : "Privacy policy", UPDATED[l]),
      text(
        "continut",
        legalBody(
          ro
            ? [
                ["Cine suntem", `Operatorul datelor este canisa ${kennel.name}. Ne poți contacta la ${contact}.`],
                ["Ce date colectăm", "Numele, adresa de email, telefonul și orașul pe care ni le dai în formularul de contact sau în cererea de rezervare, răspunsurile la chestionare și, pentru proprietari, datele despre câinele lor (greutăți, sănătate, documente). La semnarea unui contract păstrăm și numele, adresa, codul numeric personal, semnătura, data și adresa IP."],
                ["De ce le folosim", "Ca să îți răspundem, să gestionăm rezervările și contractele de vânzare și să ținem evidența sănătății și creșterii puilor. Temeiul este acordul tău, executarea contractului și obligațiile legale."],
                ["Cine le vede", "Doar crescătorul. Nu vindem și nu dăm datele altor firme. Le păstrăm pe serverele furnizorului nostru de găzduire, care le protejează."],
                ["Cât timp le păstrăm", "Mesajele de contact, cel mult doi ani. Contractele și datele financiare, cât cere legea. Datele câinilor rămân cât timp ai cont la noi."],
                ["Drepturile tale", "Ai dreptul să îți vezi, corectezi, exporți sau ștergi datele, să îți retragi acordul și să faci plângere la ANSPDCP. Din pagina „Cont” îți poți exporta datele sau șterge contul."],
              ]
            : [
                ["Who we are", `The data controller is the kennel ${kennel.name}. You can reach us at ${contact}.`],
                ["What data we collect", "The name, email address, phone number and city you give us in the contact form or in a reservation request, your answers to questionnaires and, for owners, details about their dog (weight, health, documents). When a contract is signed, we also keep your name, address, personal identification number, signature, date and IP address."],
                ["Why we use it", "To reply to you, manage reservations and sales contracts, and keep track of the puppies' health and growth. The legal bases are your consent, performance of a contract and legal obligations."],
                ["Who sees it", "Only the breeder. We never sell your data or share it with other companies. It is stored on the servers of our hosting provider, which keeps it protected."],
                ["How long we keep it", "Contact messages for two years at most. Contracts and financial records for as long as the law requires. Dog records stay for as long as you have an account with us."],
                ["Your rights", "You have the right to see, correct, export or delete your data, to withdraw your consent and to lodge a complaint with ANSPDCP, the Romanian data protection authority. From the “Account” page you can export your data or delete your account."],
              ],
        ),
      ),
    ];
  },
};

const COOKIES: SystemPageDef = {
  hint: "Informații legale despre cookie-uri",
  path: "/politica-cookie",
  slug: "politica-cookie",
  title: { ro: "Politica de cookie-uri", en: "Cookie policy" },
  description: {
    ro: "Ce cookie-uri folosim și cum îți poți schimba alegerea.",
    en: "Which cookies we use and how you can change your choice.",
  },
  blocks: (l) => {
    const ro = l === "ro";
    return [
      pageTitle("titlu", LEGAL_EYEBROW[l], ro ? "Politica de cookie-uri" : "Cookie policy", UPDATED[l]),
      text(
        "continut",
        legalBody(
          ro
            ? [
                ["Ce sunt cookie-urile", "Fișiere mici salvate în browser, care ajută site-ul să funcționeze și să ne arate cum este folosit."],
                ["Cookie-uri strict necesare", "Păstrează sesiunea de autentificare, limba aleasă și alegerea ta privind cookie-urile. Nu pot fi dezactivate."],
                ["Cookie-uri de analiză", "Google Analytics 4, cu adresa IP anonimizată. Se încarcă numai după ce apeși „Accept”. Ne arată câte vizite are site-ul și ce pagini sunt citite."],
                ["Alegerea ta", "Mai jos vezi ce ai ales și îți poți schimba oricând alegerea."],
              ]
            : [
                ["What cookies are", "Small files saved in your browser that help the website work and show us how it is used."],
                ["Strictly necessary cookies", "They keep your sign-in session, your chosen language and your cookie choice. They can't be turned off."],
                ["Analytics cookies", "Google Analytics 4, with anonymised IP addresses. It only loads after you press “Accept”. It tells us how many visits the site gets and which pages are read."],
                ["Your choice", "Below you can see what you chose, and change it at any time."],
              ],
        ),
      ),
      { id: "alegere", type: "cookieChoice", bg: "none", align: "left" },
    ];
  },
};

export const SYSTEM_PAGES: Record<SystemPageKey, SystemPageDef> = {
  home: HOME,
  contact: CONTACT,
  privacy: PRIVACY,
  cookies: COOKIES,
};
