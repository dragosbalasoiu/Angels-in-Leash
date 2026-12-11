// Shared by the Convex functions and the admin UI: events, merge fields, rendering.

export const NOTIFICATION_EVENTS = [
  "vaccin",
  "deparazitare",
  "calduri",
  "monta",
  "fatare",
  "cantarire_pui",
  "rezervare_noua",
  "plata_scadenta",
  "contract_de_semnat",
  "contract_semnat",
  "pui_atribuit",
  "mesaj_nou",
] as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export const NOTIFICATION_RECIPIENTS = ["crescator", "proprietar", "ambii"] as const;
export type NotificationRecipient = (typeof NOTIFICATION_RECIPIENTS)[number];

type EventInfo = {
  label: string;
  /** Scheduled events fire N days before a date; the others fire right away. */
  scheduled: boolean;
  fields: string[];
};

export const EVENT_INFO: Record<NotificationEvent, EventInfo> = {
  vaccin: { label: "Vaccin care se apropie", scheduled: true, fields: ["nume_câine", "data", "nume_proprietar", "nume_canisa"] },
  deparazitare: { label: "Deparazitare care se apropie", scheduled: true, fields: ["nume_câine", "data", "nume_proprietar", "nume_canisa"] },
  calduri: { label: "Călduri așteptate", scheduled: true, fields: ["nume_câine", "data", "nume_canisa"] },
  monta: { label: "Montă programată", scheduled: true, fields: ["nume_câine", "data", "nume_canisa"] },
  fatare: { label: "Fătare așteptată", scheduled: true, fields: ["nume_câine", "data", "nume_canisa"] },
  cantarire_pui: { label: "Cântărire pui (săptămânal, 1–8 săptămâni)", scheduled: true, fields: ["nume_cuib", "saptamana", "data", "nume_canisa"] },
  rezervare_noua: { label: "Rezervare nouă", scheduled: false, fields: ["nume_proprietar", "email", "nume_canisa"] },
  plata_scadenta: { label: "Plată scadentă", scheduled: true, fields: ["nume_proprietar", "suma", "data", "nume_canisa"] },
  contract_de_semnat: { label: "Contract de semnat", scheduled: false, fields: ["nume_proprietar", "link", "nume_canisa"] },
  contract_semnat: { label: "Contract semnat", scheduled: false, fields: ["nume_proprietar", "nume_canisa"] },
  pui_atribuit: { label: "Pui atribuit proprietarului", scheduled: false, fields: ["nume_proprietar", "nume_pui", "link", "nume_canisa"] },
  mesaj_nou: { label: "Mesaj nou de contact", scheduled: false, fields: ["nume_proprietar", "email", "mesaj", "nume_canisa"] },
};

export const RECIPIENT_LABELS: Record<NotificationRecipient, string> = {
  crescator: "Crescătorul",
  proprietar: "Proprietarul",
  ambii: "Ambii",
};

export const SAMPLE_DATA: Record<string, string> = {
  nume_câine: "Luna",
  data: "12 decembrie 2026",
  nume_proprietar: "Maria Popescu",
  nume_pui: "Harap",
  nume_cuib: "Cuibul A",
  saptamana: "3",
  nume_canisa: "Canisa Exemplu",
  email: "maria@example.com",
  suma: "1.500 lei",
  link: "https://exemplu.ro/contract/abc123",
  mesaj: "Bună ziua, aș dori să aflu mai multe despre pui.",
};

/** Replaces {field} placeholders; unknown fields stay visible so typos are noticed. */
export function renderTemplate(text: string, data: Record<string, string>): string {
  return text.replace(/\{([^{}\s]+)\}/g, (whole, key: string) => data[key] ?? whole);
}

/** Starter templates and rules. */
export const DEFAULT_RULES: { name: string; event: NotificationEvent; days: number; recipient: "crescator" | "proprietar"; subject: string; body: string }[] = [
  {
    name: "Vaccin care se apropie",
    event: "vaccin",
    days: 7,
    recipient: "proprietar",
    subject: "Vaccin pentru {nume_câine} pe {data}",
    body: "Bună {nume_proprietar},\n\nVă reamintim că {nume_câine} are programat un vaccin pe {data}.\n\nCu drag,\n{nume_canisa}",
  },
  {
    name: "Deparazitare care se apropie",
    event: "deparazitare",
    days: 7,
    recipient: "proprietar",
    subject: "Deparazitare pentru {nume_câine} pe {data}",
    body: "Bună {nume_proprietar},\n\n{nume_câine} are deparazitarea programată pe {data}.\n\nCu drag,\n{nume_canisa}",
  },
  {
    name: "Călduri așteptate",
    event: "calduri",
    days: 14,
    recipient: "crescator",
    subject: "Căldurile lui {nume_câine} se apropie",
    body: "Căldurile lui {nume_câine} sunt așteptate în jurul datei de {data}.",
  },
  {
    name: "Montă programată",
    event: "monta",
    days: 3,
    recipient: "crescator",
    subject: "Monta lui {nume_câine} pe {data}",
    body: "Monta lui {nume_câine} este programată pe {data}.",
  },
  {
    name: "Fătare așteptată",
    event: "fatare",
    days: 7,
    recipient: "crescator",
    subject: "Fătarea lui {nume_câine} se apropie",
    body: "Fătarea lui {nume_câine} este așteptată în jurul datei de {data}.",
  },
  {
    name: "Cântărire pui",
    event: "cantarire_pui",
    days: 0,
    recipient: "crescator",
    subject: "Cântărește puii din {nume_cuib}: săptămâna {saptamana}",
    body: "Cuibul {nume_cuib} împlinește {saptamana} săptămâni de viață pe {data}. Este momentul să cântărești puii.\n\n{nume_canisa}",
  },
  {
    name: "Rezervare nouă",
    event: "rezervare_noua",
    days: 0,
    recipient: "crescator",
    subject: "Rezervare nouă de la {nume_proprietar}",
    body: "{nume_proprietar} ({email}) a făcut o rezervare nouă.",
  },
  {
    name: "Plată scadentă",
    event: "plata_scadenta",
    days: 3,
    recipient: "proprietar",
    subject: "Plată scadentă pe {data}",
    body: "Bună {nume_proprietar},\n\nVă reamintim că suma de {suma} este scadentă pe {data}.\n\nMulțumim,\n{nume_canisa}",
  },
  {
    name: "Contract de semnat",
    event: "contract_de_semnat",
    days: 0,
    recipient: "proprietar",
    subject: "Contractul tău de la {nume_canisa}",
    body: "Bună {nume_proprietar},\n\nPoți citi și semna contractul aici: {link}\n\nCu drag,\n{nume_canisa}",
  },
  {
    name: "Contract semnat",
    event: "contract_semnat",
    days: 0,
    recipient: "crescator",
    subject: "{nume_proprietar} a semnat contractul",
    body: "{nume_proprietar} a semnat contractul.",
  },
  {
    name: "Pui atribuit proprietarului",
    event: "pui_atribuit",
    days: 0,
    recipient: "proprietar",
    subject: "Ți-a fost atribuit un pui în {nume_canisa}",
    body: "Bună {nume_proprietar},\n\nȚi-a fost atribuit puiul {nume_pui}. Intră în contul tău din platformă pentru a vedea detaliile și evoluția lui: {link}\n\nCu drag,\n{nume_canisa}",
  },
  {
    name: "Mesaj nou de contact",
    event: "mesaj_nou",
    days: 0,
    recipient: "crescator",
    subject: "Mesaj nou de la {nume_proprietar}",
    body: "{nume_proprietar} ({email}) a scris:\n\n{mesaj}",
  },
];

export type DigestItem = {
  key: string;
  label: string;
  dateDisplay: string;
  subject: string;
  body: string;
};

/** Combines multiple hits for the same rule & recipient into a single digest email. */
export function buildNotificationEmail(params: {
  ruleName: string;
  kennelName: string;
  recipientName?: string;
  items: DigestItem[];
}): { subject: string; body: string; keys: string[] } {
  const { ruleName, kennelName, recipientName, items } = params;
  if (items.length === 1) {
    return { subject: items[0].subject, body: items[0].body, keys: [items[0].key] };
  }
  const uniqueDates = [...new Set(items.map((i) => i.dateDisplay))];
  const dateSuffix = uniqueDates.length === 1 ? ` — ${uniqueDates[0]}` : "";
  const greeting = recipientName ? `Bună ${recipientName},` : "Bună,";
  const lines = items.map((i) => `• ${i.label} — ${i.dateDisplay}`).join("\n");
  return {
    subject: `${ruleName} (${items.length})${dateSuffix}`,
    body: `${greeting}\n\nAveți ${items.length} notificări pentru ${ruleName}:\n\n${lines}\n\nCu drag,\n${kennelName}`,
    keys: items.map((i) => i.key),
  };
}
