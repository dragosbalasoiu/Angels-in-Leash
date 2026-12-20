import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import type { PublicBreeder } from "@/components/dog/breeder-card.tsx";
import { cn } from "@/lib/utils.ts";

export type PreviewData = {
  kennelName: string;
  logoUrl: string | null;
  coverUrl: string | null;
  breeds: Array<{ slug: string; name: string; shortName: string | null }>;
  dogs: PublicBreeder[];
  photos: Array<{ _id: string; url: string; caption?: string | null }>;
};

export const VARIANT_META = [
  { id: "1", name: "Haute Couture Atelier", tag: "Editorial Vogue · Velvet & Gold" },
  { id: "2", name: "Champagne Salon", tag: "Lux parizian luminos · Cormorant" },
  { id: "3", name: "Royal Velvet Gallery", tag: "Dark Luxury · Museum Showcase" },
  { id: "4", name: "Heritage Estate", tag: "Aristocratic clasic · Double Borders" },
  { id: "5", name: "Modern Quiet Luxury", tag: "Minimalism sculptural · Bottega" },
] as const;

const PILLARS = [
  {
    num: "01",
    title: "Sănătate",
    body: "Evaluări oficiale specifice fiecărei rase — HD/ED, oftalmologie ECVO, cardiologie Doppler și paneluri genetice ADN.",
  },
  {
    num: "02",
    title: "Genetică",
    body: "Analiză atentă a liniilor de sânge și a diversității genetice pentru generații longevive și tipice.",
  },
  {
    num: "03",
    title: "Temperament",
    body: "Stimulare neurologică timpurie, socializare controlată și evaluare individuală pentru potrivirea ideală cu familia.",
  },
  {
    num: "04",
    title: "Moștenire",
    body: "Peste 15 ani de experiență, număr limitat de cuiburi și consiliere pe toată durata vieții câinelui.",
  },
];

function BreedFilterBar({
  breeds,
  dogs,
  selected,
  onSelect,
  variant,
}: {
  breeds: PreviewData["breeds"];
  dogs: PublicBreeder[];
  selected: string;
  onSelect: (slug: string) => void;
  variant: "1" | "2" | "3" | "4" | "5";
}) {
  const activeCls =
    variant === "3"
      ? "border-[#D4AF67] bg-[#D4AF67] text-[#190510]"
      : variant === "2"
        ? "border-[#B88E3D] bg-[#B88E3D] text-white"
        : "border-[#4D0A2E] bg-[#4D0A2E] text-[#FBF8F3]";
  const idleCls =
    variant === "3"
      ? "border-[#D4AF67]/30 text-[#F5EFE6]/80 hover:border-[#D4AF67]"
      : "border-[#C69B47]/40 text-current/75 hover:border-[#4D0A2E] hover:text-current";
  const radiusCls = variant === "1" || variant === "5" ? "rounded-none" : variant === "4" ? "rounded-sm" : "rounded-full";

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onSelect("all")}
        className={cn("cursor-pointer border px-4 py-1.5 text-xs tracking-[0.14em] uppercase transition-colors", radiusCls, selected === "all" ? activeCls : idleCls)}
      >
        Toți ({dogs.length})
      </button>
      {breeds.map((b) => {
        const count = dogs.filter((d) => d.breed?.slug === b.slug).length;
        return (
          <button
            key={b.slug}
            type="button"
            onClick={() => onSelect(b.slug)}
            className={cn("cursor-pointer border px-4 py-1.5 text-xs tracking-[0.14em] uppercase transition-colors", radiusCls, selected === b.slug ? activeCls : idleCls)}
          >
            {b.name} ({count})
          </button>
        );
      })}
    </div>
  );
}

export function VariantSwitcher({ active }: { active: string }) {
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#C69B47]/50 bg-[#1B0712]/95 p-1.5 text-[#FBF8F3] shadow-2xl backdrop-blur-md">
        <span className="hidden items-center gap-1.5 px-3 text-[11px] font-medium tracking-[0.18em] uppercase text-[#C69B47] sm:inline-flex">
          <Sparkles className="size-3.5" /> Design
        </span>
        {VARIANT_META.map((v) => (
          <Link
            key={v.id}
            to="/preview/$variant"
            params={{ variant: v.id }}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              active === v.id
                ? "bg-[#C69B47] text-[#1B0712]"
                : "text-[#FBF8F3]/80 hover:bg-white/10 hover:text-white",
            )}
          >
            {v.id}. {v.name}
          </Link>
        ))}
        <Link
          to="/"
          className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white"
        >
          Site live
        </Link>
      </div>
    </div>
  );
}

function SharedFooter({ data, dark }: { data: PreviewData; dark?: boolean }) {
  return (
    <footer className={cn("border-t py-14 pb-24", dark ? "border-[#D4AF67]/25 bg-[#12030B] text-[#F5EFE6]" : "border-[#C69B47]/30 bg-[#F3ECE1] text-[#1F141B]")}>
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 text-center md:flex-row md:text-left">
        <div className="flex items-center gap-4">
          {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-11 w-auto" /> : null}
          <div>
            <p className="font-serif text-lg tracking-wide">{data.kennelName}</p>
            <p className="text-xs tracking-[0.2em] uppercase opacity-70">Where excellence becomes legacy</p>
          </div>
        </div>
        <p className="text-xs opacity-65">Golden Retriever · Toy Poodle · Chinese Crested</p>
      </div>
    </footer>
  );
}

/* ============================================================================
 * VARIANTA 1: HAUTE COUTURE ATELIER (Velvet Plum & Alabaster + Hairline Gold)
 * ========================================================================== */
export function VariantOne({ data }: { data: PreviewData }) {
  const [breed, setBreed] = useState("all");
  const visible = breed === "all" ? data.dogs : data.dogs.filter((d) => d.breed?.slug === breed);

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1F141B]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      <header className="sticky top-0 z-40 border-b border-[#C69B47]/35 bg-[#2D041A]/95 text-[#F7F2EA] backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-12 w-auto" /> : null}
          </div>
          <nav className="hidden items-center gap-8 text-xs tracking-[0.22em] uppercase md:flex">
            <a href="#poveste" className="hover:text-[#C69B47]">Atelier</a>
            <a href="#rase" className="hover:text-[#C69B47]">Rase</a>
            <a href="#caini" className="hover:text-[#C69B47]">Exemplare</a>
            <a href="#galerie" className="hover:text-[#C69B47]">Galerie</a>
          </nav>
          <Link to="/rezervari" className="border border-[#C69B47] px-5 py-2.5 text-xs tracking-[0.2em] uppercase text-[#C69B47] transition-colors hover:bg-[#C69B47] hover:text-[#2D041A]">
            Aplică
          </Link>
        </div>
      </header>

      {/* Split Editorial Hero */}
      <section className="bg-[#2D041A] text-[#F7F2EA]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <div className="space-y-7 lg:col-span-6">
            <p className="text-[11px] tracking-[0.32em] uppercase text-[#C69B47]">
              Canisă de elită · Din 2011 · FCI / AChR
            </p>
            <h1 className="text-4xl leading-[1.08] font-medium tracking-tight sm:text-6xl" style={{ fontFamily: '"Playfair Display", serif' }}>
              Unde excelența devine <em className="italic text-[#E4C788]">moștenire</em>.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[#F7F2EA]/80">
              Golden Retriever, Toy Poodle și Chinese Crested — selecționați cu rigoare medicală și crescuți cu rafinament pentru familii care nu fac compromisuri.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/rezervari" className="bg-[#C69B47] px-7 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase text-[#2D041A] transition-opacity hover:opacity-90">
                Aplică pentru un pui
              </Link>
              <Link to="/rase" className="border border-[#F7F2EA]/35 px-7 py-3.5 text-xs tracking-[0.2em] uppercase text-[#F7F2EA] hover:border-[#C69B47] hover:text-[#C69B47]">
                Descoperă rasele
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            {data.coverUrl ? (
              <div className="border border-[#C69B47]/45 p-2.5">
                <img src={data.coverUrl} alt={data.kennelName} className="max-h-[580px] w-full object-cover object-top" />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Philosophy / Pillars */}
      <section id="poveste" className="border-b border-[#C69B47]/30 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[#C69B47]/30 pb-10 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] tracking-[0.28em] uppercase text-[#C69B47]">Standardul Angels in Leash</p>
              <h2 className="mt-3 text-3xl font-medium sm:text-5xl" style={{ fontFamily: '"Playfair Display", serif' }}>
                Păstrarea patrimoniului. Crearea viitorului.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#1F141B]/75">
              Peste 15 ani de selecție responsabilă, îmbinând experiența practică cu medicina veterinară și etologia.
            </p>
          </div>
          <div className="grid gap-px bg-[#C69B47]/30 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p) => (
              <div key={p.num} className="flex flex-col justify-between gap-6 bg-[#FBF8F3] p-8">
                <span className="font-mono text-xs tracking-[0.25em] text-[#C69B47]">{p.num}</span>
                <div className="space-y-3">
                  <h3 className="text-2xl font-medium text-[#2D041A]" style={{ fontFamily: '"Playfair Display", serif' }}>{p.title}</h3>
                  <p className="text-sm leading-relaxed text-[#1F141B]/75">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dogs */}
      <section id="caini" className="py-24">
        <div className="mx-auto max-w-7xl space-y-12 px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] tracking-[0.28em] uppercase text-[#C69B47]">Portofoliu de selecție</p>
              <h2 className="mt-2 text-3xl font-medium sm:text-5xl" style={{ fontFamily: '"Playfair Display", serif' }}>Câinii noștri</h2>
            </div>
            <BreedFilterBar breeds={data.breeds} dogs={data.dogs} selected={breed} onSelect={setBreed} variant="1" />
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, 9).map((d) => (
              <Link key={d._id} to="/caini/$slug" params={{ slug: d.slug }} className="group block border border-[#C69B47]/35 bg-white p-2.5 transition-colors hover:border-[#4D0A2E]">
                <div className="aspect-[3/4] overflow-hidden bg-[#2D041A]/5">
                  {d.photoUrl ? <img src={d.photoUrl} alt={d.name} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /> : null}
                </div>
                <div className="space-y-1 px-2 pt-4 pb-2">
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#C69B47]">{d.breed?.name}</p>
                  <h3 className="truncate text-xl font-medium text-[#2D041A]" style={{ fontFamily: '"Playfair Display", serif' }}>{d.callName ?? d.name}</h3>
                  <p className="truncate text-xs text-[#1F141B]/60">{d.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SharedFooter data={data} />
    </div>
  );
}

/* ============================================================================
 * VARIANTA 2: CHAMPAGNE SALON (Airy Parisian Silk Ivory + Cormorant Garamond)
 * ========================================================================== */
export function VariantTwo({ data }: { data: PreviewData }) {
  const [breed, setBreed] = useState("all");
  const visible = breed === "all" ? data.dogs : data.dogs.filter((d) => d.breed?.slug === breed);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2B1D24]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      <header className="border-b border-[#B88E3D]/25 bg-[#FAF6F0]/95 backdrop-blur">
        <div className="mx-auto flex h-24 max-w-6xl items-center justify-between px-6">
          <nav className="hidden gap-7 text-xs font-light tracking-[0.18em] uppercase text-[#2B1D24]/75 md:flex">
            <a href="#poveste" className="hover:text-[#4D0A2E]">Filosofie</a>
            <a href="#caini" className="hover:text-[#4D0A2E]">Câinii noștri</a>
          </nav>
          <div className="flex items-center">
            {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-14 w-auto" /> : null}
          </div>
          <div className="flex items-center gap-6">
            <Link to="/rase" className="hidden text-xs font-light tracking-[0.18em] uppercase text-[#2B1D24]/75 hover:text-[#4D0A2E] md:inline">
              Rase
            </Link>
            <Link to="/rezervari" className="rounded-full bg-[#4D0A2E] px-5 py-2.5 text-xs tracking-[0.16em] uppercase text-[#FAF6F0] transition-opacity hover:opacity-90">
              Rezervare
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Airy Hero */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-5xl space-y-8 px-6 text-center">
          <p className="text-xs tracking-[0.3em] uppercase text-[#B88E3D]">
            Golden Retriever · Toy Poodle · Chinese Crested
          </p>
          <h1 className="text-5xl leading-[1.06] font-light tracking-tight text-[#4D0A2E] sm:text-7xl" style={{ fontFamily: '"Cormorant Garamond", serif' }}>
            Where excellence becomes <em className="italic">legacy</em>
          </h1>
          <p className="mx-auto max-w-2xl text-base font-light leading-relaxed text-[#2B1D24]/75">
            O canisă construită din dragoste și rigoare științifică, dedicată creșterii unor companioni sănătoși, echilibrați emoțional și eleganți.
          </p>
          <div className="flex justify-center gap-4 pt-2">
            <Link to="/rezervari" className="rounded-full bg-[#4D0A2E] px-8 py-3.5 text-xs tracking-[0.18em] uppercase text-white">
              Aplică pentru un pui
            </Link>
            <Link to="/p/$slug" params={{ slug: "despre-noi" }} className="rounded-full border border-[#B88E3D]/60 px-8 py-3.5 text-xs tracking-[0.18em] uppercase text-[#4D0A2E] hover:bg-[#F2E9DC]">
              Povestea noastră
            </Link>
          </div>
          {data.coverUrl ? (
            <div className="pt-8">
              <img src={data.coverUrl} alt={data.kennelName} className="mx-auto max-h-[540px] w-full rounded-[2rem] object-cover object-top shadow-[0_30px_80px_-30px_rgba(77,10,46,0.2)]" />
            </div>
          ) : null}
        </div>
      </section>

      {/* Soft Champagne Pillars */}
      <section id="poveste" className="bg-[#F2E9DC]/70 py-24">
        <div className="mx-auto max-w-6xl space-y-14 px-6">
          <div className="text-center">
            <span className="text-xs tracking-[0.28em] uppercase text-[#B88E3D]">Promisiunea noastră</span>
            <h2 className="mt-2 text-4xl font-light text-[#4D0A2E] sm:text-5xl" style={{ fontFamily: '"Cormorant Garamond", serif' }}>
              Eleganță, Sănătate &amp; Echilibru
            </h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p) => (
              <div key={p.num} className="rounded-3xl bg-[#FAF6F0] p-8 text-center shadow-[0_12px_40px_-20px_rgba(184,142,61,0.25)]">
                <p className="text-xs tracking-[0.25em] text-[#B88E3D]">{p.num}</p>
                <h3 className="mt-3 text-2xl font-medium text-[#4D0A2E]" style={{ fontFamily: '"Cormorant Garamond", serif' }}>{p.title}</h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#2B1D24]/75">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dogs */}
      <section id="caini" className="py-24">
        <div className="mx-auto max-w-6xl space-y-12 px-6">
          <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
            <div>
              <p className="text-xs tracking-[0.25em] uppercase text-[#B88E3D]">Exemplare</p>
              <h2 className="mt-1 text-4xl font-light text-[#4D0A2E] sm:text-5xl" style={{ fontFamily: '"Cormorant Garamond", serif' }}>Câinii noștri</h2>
            </div>
            <BreedFilterBar breeds={data.breeds} dogs={data.dogs} selected={breed} onSelect={setBreed} variant="2" />
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, 9).map((d) => (
              <Link key={d._id} to="/caini/$slug" params={{ slug: d.slug }} className="group block text-center">
                <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-[#F2E9DC]">
                  {d.photoUrl ? <img src={d.photoUrl} alt={d.name} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /> : null}
                </div>
                <p className="mt-4 text-[11px] tracking-[0.2em] uppercase text-[#B88E3D]">{d.breed?.name}</p>
                <h3 className="mt-1 text-2xl font-medium text-[#4D0A2E]" style={{ fontFamily: '"Cormorant Garamond", serif' }}>{d.callName ?? d.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SharedFooter data={data} />
    </div>
  );
}

/* ============================================================================
 * VARIANTA 3: ROYAL VELVET GALLERY (Dark Luxury / Museum Showcase)
 * ========================================================================== */
export function VariantThree({ data }: { data: PreviewData }) {
  const [breed, setBreed] = useState("all");
  const visible = breed === "all" ? data.dogs : data.dogs.filter((d) => d.breed?.slug === breed);

  return (
    <div className="min-h-screen bg-[#190510] text-[#F5EFE6]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      <header className="sticky top-0 z-40 border-b border-[#D4AF67]/20 bg-[#190510]/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-12 w-auto" /> : null}
          <nav className="hidden items-center gap-8 text-xs tracking-[0.22em] uppercase text-[#F5EFE6]/75 md:flex">
            <a href="#poveste" className="hover:text-[#D4AF67]">Moștenire</a>
            <a href="#caini" className="hover:text-[#D4AF67]">Colecția</a>
            <Link to="/rase" className="hover:text-[#D4AF67]">Rase</Link>
          </nav>
          <Link to="/rezervari" className="rounded-full bg-gradient-to-r from-[#C69B47] to-[#E5C67E] px-6 py-2.5 text-xs font-semibold tracking-[0.18em] uppercase text-[#190510]">
            Aplică
          </Link>
        </div>
      </header>

      {/* Dark Cinema Hero */}
      <section className="relative overflow-hidden py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-12">
          <div className="space-y-7 lg:col-span-6">
            <span className="inline-block border-b border-[#D4AF67] pb-1.5 text-[11px] tracking-[0.3em] uppercase text-[#D4AF67]">
              Private Kennel Collection
            </span>
            <h1 className="text-4xl leading-[1.08] font-medium tracking-tight text-white sm:text-6xl" style={{ fontFamily: '"Playfair Display", serif' }}>
              Exclusivitate înseamnă standarde pe care refuzăm să le coborâm.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[#F5EFE6]/75">
              Peste 15 ani dedicați raselor Golden Retriever, Toy Poodle și Chinese Crested. Selecție genetică, sănătate verificată și acompaniament pe viață.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/rezervari" className="inline-flex items-center gap-2 rounded-full bg-[#D4AF67] px-7 py-3.5 text-xs font-semibold tracking-[0.18em] uppercase text-[#190510]">
                Solicită un pui <ArrowRight className="size-4" />
              </Link>
              <Link to="/rase" className="rounded-full border border-[#D4AF67]/45 px-7 py-3.5 text-xs tracking-[0.18em] uppercase text-[#D4AF67] hover:bg-[#D4AF67]/10">
                Vezi rasele
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            {data.coverUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#D4AF67]/35 shadow-[0_30px_100px_-20px_rgba(212,175,103,0.2)]">
                <img src={data.coverUrl} alt={data.kennelName} className="max-h-[560px] w-full object-cover object-top" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190510]/60 via-transparent to-transparent" />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Burgundy Pillars */}
      <section id="poveste" className="border-y border-[#D4AF67]/20 bg-[#2A081B] py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.num} className="rounded-xl border border-[#D4AF67]/25 bg-[#190510]/60 p-7">
              <p className="font-mono text-xs tracking-[0.25em] text-[#D4AF67]">{p.num}</p>
              <h3 className="mt-3 text-2xl font-medium text-white" style={{ fontFamily: '"Playfair Display", serif' }}>{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#F5EFE6]/75">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dogs */}
      <section id="caini" className="py-24">
        <div className="mx-auto max-w-7xl space-y-12 px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs tracking-[0.28em] uppercase text-[#D4AF67]">Galeria Exemplarelor</p>
              <h2 className="mt-2 text-3xl font-medium text-white sm:text-5xl" style={{ fontFamily: '"Playfair Display", serif' }}>Câinii noștri</h2>
            </div>
            <BreedFilterBar breeds={data.breeds} dogs={data.dogs} selected={breed} onSelect={setBreed} variant="3" />
          </div>
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, 9).map((d) => (
              <Link key={d._id} to="/caini/$slug" params={{ slug: d.slug }} className="group overflow-hidden rounded-xl border border-[#D4AF67]/25 bg-[#240717] transition-all hover:border-[#D4AF67]">
                <div className="aspect-[4/5] overflow-hidden">
                  {d.photoUrl ? <img src={d.photoUrl} alt={d.name} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /> : null}
                </div>
                <div className="p-6">
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#D4AF67]">{d.breed?.name}</p>
                  <h3 className="mt-1 truncate text-2xl font-medium text-white" style={{ fontFamily: '"Playfair Display", serif' }}>{d.callName ?? d.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-[#F5EFE6]/55">{d.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SharedFooter data={data} dark />
    </div>
  );
}

/* ============================================================================
 * VARIANTA 4: HERITAGE ESTATE (Classic Aristocratic + Double Gold Borders)
 * ========================================================================== */
export function VariantFour({ data }: { data: PreviewData }) {
  const [breed, setBreed] = useState("all");
  const visible = breed === "all" ? data.dogs : data.dogs.filter((d) => d.breed?.slug === breed);

  return (
    <div className="min-h-screen bg-[#F7F3EB] text-[#2A1E1B]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      <div className="bg-[#4D0A2E] py-2 text-center text-[11px] tracking-[0.25em] uppercase text-[#E6C785]">
        Angels in Leash · Membră AChR &amp; FCI · Peste 15 ani de excelență
      </div>
      <header className="border-b border-[#B58938]/35 bg-[#F7F3EB]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
          {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-12 w-auto" /> : null}
          <nav className="hidden items-center gap-7 text-xs font-medium tracking-[0.16em] uppercase text-[#4D0A2E] md:flex">
            <a href="#poveste">Tradiție</a>
            <a href="#caini">Reproducători</a>
            <Link to="/rase">Rasele noastre</Link>
            <Link to="/p/$slug" params={{ slug: "preturi" }}>Pui &amp; Prețuri</Link>
          </nav>
          <Link to="/rezervari" className="border-2 border-[#4D0A2E] px-5 py-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#4D0A2E] hover:bg-[#4D0A2E] hover:text-[#F7F3EB]">
            Chestionar pui
          </Link>
        </div>
      </header>

      {/* Framed Heritage Hero */}
      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="border border-[#B58938] p-2">
            <div className="grid items-center gap-10 border border-[#B58938]/50 bg-[#FCF9F3] p-8 md:grid-cols-12 md:p-14">
              <div className="space-y-6 md:col-span-6">
                <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#B58938]">
                  Est. 2011 · Golden · Toy Poodle · Chinese Crested
                </p>
                <h1 className="text-4xl leading-tight font-semibold text-[#4D0A2E] sm:text-5xl" style={{ fontFamily: '"Playfair Display", serif' }}>
                  Unde excelența devine moștenire
                </h1>
                <p className="text-base leading-relaxed text-[#2A1E1B]/80">
                  O canisă dedicată păstrării patrimoniului genetic, sănătății și temperamentului nobil — cu pregătire academică în Medicină Veterinară și Etologie.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link to="/rezervari" className="bg-[#4D0A2E] px-6 py-3 text-xs font-semibold tracking-[0.18em] uppercase text-[#F7F3EB]">
                    Aplică pentru un pui
                  </Link>
                  <Link to="/p/$slug" params={{ slug: "despre-noi" }} className="border border-[#B58938] px-6 py-3 text-xs font-semibold tracking-[0.18em] uppercase text-[#4D0A2E]">
                    Despre Krisztina
                  </Link>
                </div>
              </div>
              <div className="md:col-span-6">
                {data.coverUrl ? (
                  <img src={data.coverUrl} alt={data.kennelName} className="max-h-[480px] w-full border border-[#B58938]/40 object-cover object-top" />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section id="poveste" className="bg-[#4D0A2E] py-20 text-[#F7F3EB]">
        <div className="mx-auto max-w-6xl space-y-12 px-6">
          <div className="text-center">
            <p className="text-xs tracking-[0.26em] uppercase text-[#E6C785]">Principiile noastre</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl" style={{ fontFamily: '"Playfair Display", serif' }}>
              Construim pentru generațiile viitoare
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p) => (
              <div key={p.num} className="border border-[#E6C785]/35 bg-[#3B0622] p-6">
                <p className="font-mono text-xs text-[#E6C785]">{p.num}</p>
                <h3 className="mt-2 text-xl font-semibold" style={{ fontFamily: '"Playfair Display", serif' }}>{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#F7F3EB]/80">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dogs */}
      <section id="caini" className="py-20">
        <div className="mx-auto max-w-6xl space-y-10 px-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#B58938]">Linii de sânge</p>
              <h2 className="mt-1 text-3xl font-semibold text-[#4D0A2E] sm:text-4xl" style={{ fontFamily: '"Playfair Display", serif' }}>Câinii noștri</h2>
            </div>
            <BreedFilterBar breeds={data.breeds} dogs={data.dogs} selected={breed} onSelect={setBreed} variant="4" />
          </div>
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, 9).map((d) => (
              <Link key={d._id} to="/caini/$slug" params={{ slug: d.slug }} className="group border border-[#B58938]/50 bg-[#FCF9F3] p-3 transition-colors hover:border-[#4D0A2E]">
                <div className="aspect-[4/5] overflow-hidden">
                  {d.photoUrl ? <img src={d.photoUrl} alt={d.name} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /> : null}
                </div>
                <div className="pt-4 pb-1 text-center">
                  <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#B58938]">{d.breed?.name}</p>
                  <h3 className="mt-1 truncate text-xl font-semibold text-[#4D0A2E]" style={{ fontFamily: '"Playfair Display", serif' }}>{d.callName ?? d.name}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SharedFooter data={data} />
    </div>
  );
}

/* ============================================================================
 * VARIANTA 5: MODERN QUIET LUXURY (Sculptural Minimalism — Bottega / Aesop)
 * ========================================================================== */
export function VariantFive({ data }: { data: PreviewData }) {
  const [breed, setBreed] = useState("all");
  const visible = breed === "all" ? data.dogs : data.dogs.filter((d) => d.breed?.slug === breed);

  return (
    <div className="min-h-screen bg-[#FCFBF9] text-[#1A1216]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      <header className="border-b border-black/10 bg-[#FCFBF9]/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          {data.logoUrl ? <img src={data.logoUrl} alt={data.kennelName} className="h-11 w-auto" /> : null}
          <nav className="hidden items-center gap-10 text-xs tracking-[0.18em] uppercase text-[#1A1216]/70 md:flex">
            <a href="#poveste" className="hover:text-[#3D0824]">Filosofie</a>
            <a href="#caini" className="hover:text-[#3D0824]">Câini</a>
            <Link to="/rase" className="hover:text-[#3D0824]">Rase</Link>
            <Link to="/rezervari" className="text-[#3D0824] underline underline-offset-4">Aplică</Link>
          </nav>
        </div>
      </header>

      {/* Monumental Minimal Hero */}
      <section className="mx-auto max-w-7xl px-6 pt-16 pb-20">
        <div className="max-w-5xl space-y-6">
          <p className="text-[11px] tracking-[0.28em] uppercase text-[#C69B47]">Angels in Leash · România</p>
          <h1 className="text-5xl leading-[1.02] font-normal tracking-tight text-[#3D0824] sm:text-7xl" style={{ fontFamily: '"Playfair Display", serif' }}>
            Where excellence becomes legacy.
          </h1>
          <div className="flex flex-col justify-between gap-6 pt-2 sm:flex-row sm:items-end">
            <p className="max-w-xl text-base leading-relaxed text-[#1A1216]/70">
              Golden Retriever, Toy Poodle &amp; Chinese Crested. 15 ani de selecție etică, sănătate verificată și echilibru comportamental.
            </p>
            <Link to="/rezervari" className="inline-flex shrink-0 items-center gap-3 bg-[#3D0824] px-8 py-4 text-xs tracking-[0.2em] uppercase text-white hover:bg-[#4D0A2E]">
              Aplică pentru un pui <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        {data.coverUrl ? (
          <div className="mt-14">
            <img src={data.coverUrl} alt={data.kennelName} className="max-h-[620px] w-full object-cover object-top" />
          </div>
        ) : null}
      </section>

      {/* Minimalist Architectural Grid */}
      <section id="poveste" className="border-t border-black/10 py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] tracking-[0.25em] uppercase text-[#C69B47]">01 — Viziune</p>
            <h2 className="mt-3 text-3xl font-normal text-[#3D0824] sm:text-4xl" style={{ fontFamily: '"Playfair Display", serif' }}>
              Calitate înainte de cantitate.
            </h2>
          </div>
          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-8">
            {PILLARS.map((p) => (
              <div key={p.num} className="border-t border-black/15 pt-5">
                <span className="font-mono text-[11px] text-[#C69B47]">{p.num}</span>
                <h3 className="mt-2 text-xl font-medium text-[#3D0824]" style={{ fontFamily: '"Playfair Display", serif' }}>{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#1A1216]/70">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Edge-to-Edge Sharp Dog Cards */}
      <section id="caini" className="border-t border-black/10 py-24">
        <div className="mx-auto max-w-7xl space-y-12 px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 className="text-4xl font-normal text-[#3D0824] sm:text-5xl" style={{ fontFamily: '"Playfair Display", serif' }}>Câinii noștri</h2>
            <BreedFilterBar breeds={data.breeds} dogs={data.dogs} selected={breed} onSelect={setBreed} variant="5" />
          </div>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, 9).map((d) => (
              <Link key={d._id} to="/caini/$slug" params={{ slug: d.slug }} className="group block">
                <div className="aspect-[4/5] overflow-hidden bg-black/5">
                  {d.photoUrl ? <img src={d.photoUrl} alt={d.name} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /> : null}
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3 border-b border-black/10 pb-3">
                  <h3 className="truncate text-xl font-normal text-[#3D0824]" style={{ fontFamily: '"Playfair Display", serif' }}>{d.callName ?? d.name}</h3>
                  <span className="shrink-0 text-[10px] tracking-[0.2em] uppercase text-[#C69B47]">{d.breed?.shortName ?? d.breed?.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SharedFooter data={data} />
    </div>
  );
}

export function PreviewShell({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
