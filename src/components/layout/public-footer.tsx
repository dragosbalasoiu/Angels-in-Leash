import { Link } from "@tanstack/react-router";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import Brand from "./brand.tsx";
import SocialLinks from "./social-links.tsx";

const TEXT = {
  ro: {
    links: "Legături utile",
    contact: "Contact",
    privacy: "Politica de confidențialitate",
    cookies: "Politica de cookie-uri",
    ambassador: "Ambasador Purina Pro Plan și Special One",
  },
  en: {
    links: "Useful links",
    contact: "Contact",
    privacy: "Privacy policy",
    cookies: "Cookie policy",
    ambassador: "Purina Pro Plan & Special One Ambassador",
  },
} satisfies Record<Locale, Record<string, string>>;

function AmbassadorStrip({ label }: { label: string }) {
  return (
    <div className="border-t border-border/60 py-5">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-4 px-4 sm:flex-row sm:gap-8 sm:px-6">
        <p className="font-serif text-xs tracking-[0.18em] uppercase text-[var(--luxury-gold,#c69b47)]">
          {label}
        </p>
        <div className="flex items-center gap-7">
          <img
            src="/brand/purina-pro-plan.png"
            alt="Purina Pro Plan"
            loading="lazy"
            className="h-10 w-auto object-contain"
          />
          <img
            src="/brand/special-one.png"
            alt="Special One"
            loading="lazy"
            className="h-10 w-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export default function PublicFooter() {
  const kennel = useKennel();
  const t = useT(TEXT);
  const links = [
    { label: t.contact, to: "/contact" },
    { label: t.privacy, to: "/politica-confidentialitate" },
    { label: t.cookies, to: "/politica-cookie" },
  ] as const;
  if (kennel.theme.footerStyle === "compact") {
    return (
      <footer className="border-t bg-muted/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} {kennel.name}
            </span>
          </div>
          <nav aria-label={t.links} className="flex flex-wrap items-center justify-center gap-4 text-sm">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <SocialLinks />
        </div>
        <AmbassadorStrip label={t.ambassador} />
      </footer>
    );
  }
  return (
    <footer className="border-t bg-muted/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-center sm:px-6 md:grid-cols-3 md:text-left">
        <div className="flex flex-col items-center gap-3 md:items-start">
          <Brand />
          <p className="max-w-xs text-sm text-muted-foreground">
            {kennel.tagline}
          </p>
        </div>
        <nav
          aria-label={t.links}
          className="flex flex-col items-center gap-2 text-sm md:items-start"
        >
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-3 md:items-end">
          <SocialLinks />
          {kennel.email ? (
            <a
              href={`mailto:${kennel.email}`}
              className="cursor-pointer text-sm text-muted-foreground hover:text-foreground"
            >
              {kennel.email}
            </a>
          ) : null}
        </div>
      </div>
      <AmbassadorStrip label={t.ambassador} />
      <p className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {kennel.name}
      </p>
    </footer>
  );
}
