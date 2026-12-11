import type { FunctionReturnType } from "convex/server";
import { Star } from "lucide-react";
import type { api } from "@/convex/_generated/api.js";
import { useLocale } from "@/hooks/use-locale.ts";
import { cn } from "@/lib/utils.ts";

type Review = FunctionReturnType<typeof api.publicSite.reviews>[number];

export function Stars({ rating }: { rating: number }) {
  const locale = useLocale();
  return (
    <div
      className="flex gap-0.5"
      role="img"
      aria-label={locale === "en" ? `${rating} out of 5 stars` : `${rating} din 5 stele`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          aria-hidden
          className={cn(
            "size-4",
            i < rating
              ? "fill-chart-2 text-chart-2"
              : "text-muted-foreground/40",
          )}
        />
      ))}
    </div>
  );
}

export default function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {reviews.map((r) => (
        <figure
          key={r._id}
          className="flex flex-col gap-3 rounded-2xl border bg-card p-5"
        >
          <Stars rating={r.rating} />
          <blockquote className="text-sm text-pretty">{r.body}</blockquote>
          <figcaption className="mt-auto text-sm">
            <span className="font-medium">{r.author}</span>
            {r.location ? (
              <span className="text-muted-foreground"> · {r.location}</span>
            ) : null}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
