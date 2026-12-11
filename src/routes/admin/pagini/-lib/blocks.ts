import {
  CalendarHeart,
  Cookie,
  Dog,
  Images,
  Mail,
  MessageSquareQuote,
  Newspaper,
  PanelTop,
  Share2,
  Columns3,
  GalleryHorizontalEnd,
  Heading,
  HelpCircle,
  Image,
  LayoutTemplate,
  Minus,
  MousePointerClick,
  Quote,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { BlockAlign, BlockBg, BlockType } from "@/convex/shared/pageBlocks.ts";

export const BLOCK_META: Record<BlockType, { label: string; hint: string; icon: LucideIcon }> = {
  hero: { label: "Copertă", hint: "Titlu mare cu imagine", icon: LayoutTemplate },
  heading: { label: "Titlu", hint: "Începutul unei secțiuni", icon: Heading },
  text: { label: "Text", hint: "Paragrafe și liste", icon: Type },
  image: { label: "Imagine", hint: "O fotografie cu legendă", icon: Image },
  gallery: { label: "Galerie", hint: "Mai multe fotografii", icon: GalleryHorizontalEnd },
  columns: { label: "Coloane", hint: "2 sau 3 casete alăturate", icon: Columns3 },
  faq: { label: "FAQ", hint: "Întrebări și răspunsuri", icon: HelpCircle },
  button: { label: "Buton", hint: "Trimite spre altă pagină", icon: MousePointerClick },
  quote: { label: "Citat", hint: "O vorbă frumoasă", icon: Quote },
  divider: { label: "Separator", hint: "Linie sau spațiu", icon: Minus },
  coverPhoto: { label: "Fotografia de copertă", hint: "Coperta aleasă în Setări", icon: PanelTop },
  socials: { label: "Rețele sociale", hint: "Linkurile din Setări", icon: Share2 },
  litters: { label: "Fătări în curs", hint: "Cuiburile din Fătări", icon: CalendarHeart },
  breeders: { label: "Câinii noștri", hint: "Reproducătorii publici", icon: Dog },
  photos: { label: "Galeria site-ului", hint: "Fotografiile din Galerie", icon: Images },
  reviews: { label: "Recenzii", hint: "Recenziile publice", icon: MessageSquareQuote },
  media: { label: "Apariții media", hint: "Highlights din Apariții media", icon: Newspaper },
  contactForm: { label: "Formular de contact", hint: "Date de contact și formular", icon: Mail },
  cookieChoice: { label: "Alegere cookie-uri", hint: "Vizitatorul își schimbă alegerea", icon: Cookie },
};

export const BG_OPTIONS: Array<{ value: BlockBg; label: string; swatch: string }> = [
  { value: "none", label: "Fără", swatch: "bg-background" },
  { value: "paper", label: "Hârtie", swatch: "bg-secondary" },
  { value: "moss-light", label: "Mușchi deschis", swatch: "bg-accent" },
  { value: "moss", label: "Mușchi", swatch: "bg-primary" },
  { value: "ink", label: "Cerneală", swatch: "bg-foreground" },
];

export const ALIGN_OPTIONS: Array<{ value: BlockAlign; label: string }> = [
  { value: "left", label: "Stânga" },
  { value: "center", label: "Centru" },
];

export const PALETTE_PREFIX = "palette:";
export const CANVAS_DROP_ID = "canvas-end";

/** Short random id for a new block; unique within one page. */
export function blockId(): string {
  return Math.random().toString(36).slice(2, 10);
}
