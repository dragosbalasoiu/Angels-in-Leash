import { ArrowUpRight, Newspaper } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api.js";
import type { Locale } from "@/lib/i18n/locale.ts";
import { cn } from "@/lib/utils.ts";

export type MediaAppearance = FunctionReturnType<typeof api.publicSite.media>[number];

/** Card displaying one media appearance: image, title, short description and external link. */
export function MediaCard({
  item,
  locale,
  className,
}: {
  item: MediaAppearance;
  locale: Locale;
  className?: string;
}) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-colors hover:border-primary/40",
        className,
      )}
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Newspaper className="size-10 opacity-40" aria-hidden />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg leading-snug font-semibold text-balance group-hover:text-primary">{item.title}</h3>
        {item.description ? (
          <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{item.description}</p>
        ) : (
          <div className="flex-1" />
        )}
        <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary">
          {locale === "en" ? "View material" : "Vezi materialul"}
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
        </span>
      </div>
    </a>
  );
}

export function MediaGrid({ items, locale }: { items: MediaAppearance[]; locale: Locale }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item._id}>
          <MediaCard item={item} locale={locale} />
        </li>
      ))}
    </ul>
  );
}
