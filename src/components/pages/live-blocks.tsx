import { Suspense, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import type { LiveBlock } from "@/convex/shared/pageBlocks.ts";
import ContactForm from "@/components/contact/contact-form.tsx";
import BreederCard from "@/components/dog/breeder-card.tsx";
import GalleryGrid from "@/components/gallery/gallery-grid.tsx";
import SocialLinks from "@/components/layout/social-links.tsx";
import LitterCard from "@/components/litter/litter-card.tsx";
import { MediaGrid } from "@/components/media/media-card.tsx";
import ReviewList from "@/components/reviews/review-list.tsx";
import CookieChoice from "@/components/pages/cookie-choice.tsx";
import { buttonVariants } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale } from "@/hooks/use-locale.ts";
import { liveQueries } from "@/lib/page-queries.ts";
import { cn } from "@/lib/utils.ts";

type Bg = LiveBlock["bg"];
type Props<T extends LiveBlock["type"]> = { block: Extract<LiveBlock, { type: T }>; editing: boolean };

const BG_CLASS: Record<Bg, string> = {
  none: "",
  paper: "bg-secondary",
  "moss-light": "bg-accent",
  moss: "bg-primary text-primary-foreground",
  ink: "bg-foreground text-background",
};

const isDark = (bg: Bg) => bg === "moss" || bg === "ink";

/** Shown in the editor when a live block has nothing to show yet (visitors see nothing). */
function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-current/20 p-8 text-center text-sm opacity-60">{children}</div>
  );
}

function LiveSection({
  block,
  eyebrow,
  title,
  children,
}: {
  block: LiveBlock;
  eyebrow?: string;
  title?: string;
  children: ReactNode;
}) {
  const dark = isDark(block.bg);
  const centered = block.align === "center";
  return (
    <section id={block.id} className={cn("scroll-mt-20 py-16 @md:py-24", BG_CLASS[block.bg])}>
      <div className="mx-auto max-w-6xl space-y-10 px-5 @md:px-8">
        {title || eyebrow ? (
          <div className={cn("max-w-2xl space-y-3", centered && "mx-auto text-center")}>
            {eyebrow ? (
              <p
                className={cn(
                  "font-mono text-[11px] tracking-[0.26em] uppercase",
                  dark ? "opacity-80" : "text-[var(--luxury-gold,#c69b47)]",
                )}
              >
                {eyebrow}
              </p>
            ) : null}
            {title ? <h2 className="text-3xl font-medium tracking-tight text-balance @md:text-4xl">{title}</h2> : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

function Litters({ block, editing }: Props<"litters">) {
  const { data: litters } = useSuspenseQuery(liveQueries.litters(useLocale()));
  if (litters.length === 0 && !editing) return null;
  return (
    <LiveSection block={block} eyebrow={block.eyebrow} title={block.title}>
      {litters.length === 0 ? (
        <EmptyNote>Nicio fătare în curs. Secțiunea apare pe site când adaugi una în Fătări.</EmptyNote>
      ) : (
        <div className="divide-y divide-border/70">
          {litters.map((l) => (
            <LitterCard key={l._id} litter={l} />
          ))}
        </div>
      )}
    </LiveSection>
  );
}

function Breeders({ block, editing }: Props<"breeders">) {
  const locale = useLocale();
  const kennel = useKennel();
  const { data: dogs } = useSuspenseQuery(liveQueries.breeders());
  if (dogs.length === 0 && !editing) return null;

  const grouped = kennel.breeds
    .map((b) => ({
      breed: b,
      items: dogs.filter((d) => d.breed?.slug === b.slug),
    }))
    .filter((g) => g.items.length > 0);
  const uncategorized = dogs.filter((d) => !d.breed || !kennel.breeds.some((b) => b.slug === d.breed?.slug));

  return (
    <LiveSection block={block} eyebrow={block.eyebrow} title={block.title}>
      {dogs.length === 0 ? (
        <EmptyNote>Niciun reproducător public încă.</EmptyNote>
      ) : kennel.breeds.length > 1 && grouped.length > 0 ? (
        <div className="space-y-16">
          {grouped.map(({ breed, items }) => (
            <div key={breed.slug} className="space-y-6">
              <div className="flex items-baseline justify-between gap-4 border-b border-[var(--luxury-gold,#c69b47)]/30 pb-3">
                <h3 className="text-2xl font-medium tracking-tight @md:text-3xl">{breed.name}</h3>
                <Link
                  to="/rase/$slug"
                  params={{ slug: breed.slug }}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs tracking-[0.16em] uppercase text-[var(--luxury-gold,#c69b47)] hover:underline"
                >
                  {locale === "en" ? "Explore breed" : "Despre rasă"}
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
              <div className="grid gap-x-12 gap-y-14 @xl:grid-cols-2 @4xl:grid-cols-3">
                {items.map((d) => (
                  <BreederCard key={d._id} dog={d} />
                ))}
              </div>
            </div>
          ))}
          {uncategorized.length > 0 ? (
            <div className="grid gap-x-12 gap-y-14 @xl:grid-cols-2 @4xl:grid-cols-3">
              {uncategorized.map((d) => (
                <BreederCard key={d._id} dog={d} />
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-x-12 gap-y-14 @xl:grid-cols-2 @4xl:grid-cols-3">
          {dogs.map((d) => (
            <BreederCard key={d._id} dog={d} />
          ))}
        </div>
      )}
      {block.buttonLabel.trim() ? (
        <div className="text-center">
          <a href={block.buttonHref || "#"} className={cn(buttonVariants({ variant: "secondary" }), "cursor-pointer")}>
            {block.buttonLabel}
          </a>
        </div>
      ) : null}
    </LiveSection>
  );
}

function Photos({ block, editing }: Props<"photos">) {
  const { data: photos } = useSuspenseQuery(liveQueries.photos(useLocale()));
  if (photos.length === 0 && !editing) return null;
  return (
    <LiveSection block={block} eyebrow={block.eyebrow} title={block.title}>
      {photos.length === 0 ? <EmptyNote>Galeria e goală. Adaugă fotografii din Galerie.</EmptyNote> : <GalleryGrid photos={photos} />}
    </LiveSection>
  );
}

function Reviews({ block, editing }: Props<"reviews">) {
  const { data: reviews } = useSuspenseQuery(liveQueries.reviews(useLocale()));
  if (reviews.length === 0 && !editing) return null;
  return (
    <LiveSection block={block} eyebrow={block.eyebrow} title={block.title}>
      {reviews.length === 0 ? <EmptyNote>Nicio recenzie publică încă.</EmptyNote> : <ReviewList reviews={reviews} />}
    </LiveSection>
  );
}

function MediaHighlights({ block, editing }: Props<"media">) {
  const locale = useLocale();
  const { data: items } = useSuspenseQuery(liveQueries.media(locale));
  if (items.length === 0 && !editing) return null;
  return (
    <LiveSection block={block} eyebrow={block.eyebrow} title={block.title}>
      {items.length === 0 ? (
        <EmptyNote>Nicio apariție media marcată ca highlight încă.</EmptyNote>
      ) : (
        <div className="space-y-8">
          <MediaGrid items={items} locale={locale} />
          <div className={cn(block.align === "center" ? "text-center" : "text-left")}>
            <Link
              to="/aparitii-media"
              className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "rounded-full")}
            >
              {locale === "en" ? "All media appearances" : "Vezi toate aparițiile media"}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </LiveSection>
  );
}

function CoverPhoto({ editing }: Props<"coverPhoto">) {
  const kennel = useKennel();
  const { data: gallery } = useSuspenseQuery(liveQueries.photos(useLocale()));
  const url = kennel.coverUrl ?? gallery[0]?.url ?? null;
  if (!url && !editing) return null;
  return (
    // Banner at the content width, natural aspect ratio (no cropping).
    <div className="px-4 pt-4 @md:px-6 @md:pt-6">
      <div className="mx-auto max-w-6xl">
        {url ? (
          <div className="relative overflow-hidden rounded-2xl border border-[var(--luxury-gold,#c69b47)]/35 shadow-[0_30px_100px_-20px_rgba(212,175,103,0.18)]">
            <img
              src={url}
              alt={kennel.name}
              fetchPriority="high"
              decoding="async"
              width={1600}
              height={900}
              className="block max-h-[72vh] w-full object-cover object-top"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190510]/45 via-transparent to-transparent" />
          </div>
        ) : (
          <EmptyNote>Alege o fotografie de copertă din Setări.</EmptyNote>
        )}
      </div>
    </div>
  );
}

function Socials({ block, editing }: Props<"socials">) {
  const kennel = useKennel();
  const has = Object.values(kennel.socials).some(Boolean);
  if (!has && !block.text && !editing) return null;
  return (
    <div className={cn("py-2", BG_CLASS[block.bg])}>
      <div
        className={cn(
          "mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 @md:px-8",
          block.align === "center" && "justify-center",
        )}
      >
        {block.text ? <span className="text-sm opacity-80">{block.text}</span> : null}
        {has ? <SocialLinks /> : editing ? <EmptyNote>Adaugă rețelele sociale din Setări.</EmptyNote> : null}
      </div>
    </div>
  );
}

function ContactBlock({ block }: Props<"contactForm">) {
  const kennel = useKennel();
  const details = [
    kennel.city ? { icon: MapPin, label: kennel.city, href: null } : null,
    kennel.phone ? { icon: Phone, label: kennel.phone, href: `tel:${kennel.phone}` } : null,
    kennel.email ? { icon: Mail, label: kennel.email, href: `mailto:${kennel.email}` } : null,
  ].filter((d) => d !== null);
  return (
    <section className={cn("py-10 @md:py-14", BG_CLASS[block.bg])}>
      <div className="mx-auto grid max-w-5xl gap-8 px-5 @md:px-8 @4xl:grid-cols-[1fr_2fr]">
        <aside className="space-y-5 rounded-2xl bg-muted/60 p-6 text-center text-foreground @4xl:text-left">
          <h2 className="font-semibold">{kennel.name}</h2>
          {details.length > 0 ? (
            <ul className="space-y-3 text-sm">
              {details.map((d) => (
                <li key={d.label} className="flex items-center justify-center gap-2 @4xl:justify-start">
                  <d.icon className="size-4 text-primary" aria-hidden />
                  {d.href ? (
                    <a href={d.href} className="cursor-pointer hover:underline">
                      {d.label}
                    </a>
                  ) : (
                    <span>{d.label}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex justify-center @4xl:justify-start">
            <SocialLinks />
          </div>
        </aside>
        <div className="text-foreground">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

function CookieBlock({ block }: Props<"cookieChoice">) {
  return (
    <section className={cn("py-6 @md:py-8", BG_CLASS[block.bg])}>
      <div className="mx-auto max-w-3xl px-5 @md:px-8">
        <CookieChoice />
      </div>
    </section>
  );
}

function LiveBlockInner({ block, editing }: { block: LiveBlock; editing: boolean }) {
  switch (block.type) {
    case "litters":
      return <Litters block={block} editing={editing} />;
    case "breeders":
      return <Breeders block={block} editing={editing} />;
    case "photos":
      return <Photos block={block} editing={editing} />;
    case "reviews":
      return <Reviews block={block} editing={editing} />;
    case "media":
      return <MediaHighlights block={block} editing={editing} />;
    case "coverPhoto":
      return <CoverPhoto block={block} editing={editing} />;
    case "socials":
      return <Socials block={block} editing={editing} />;
    case "contactForm":
      return <ContactBlock block={block} editing={editing} />;
    case "cookieChoice":
      return <CookieBlock block={block} editing={editing} />;
  }
}

/** A block filled from the site's own data. Public routes prefetch it; the editor loads it on demand. */
export default function LiveBlockView({ block, editing }: { block: LiveBlock; editing: boolean }) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-8 h-48 w-[calc(100%-2.5rem)] max-w-6xl rounded-2xl" />}>
      <LiveBlockInner block={block} editing={editing} />
    </Suspense>
  );
}
