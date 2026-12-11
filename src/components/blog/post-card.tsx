import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import type { Locale } from "@/lib/i18n/locale.ts";
import { formatDate } from "@/lib/format.ts";

export type PostSummary = {
  _id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category?: string | null;
  publishedAt: string;
  coverUrl: string | null;
};

/** Guide teaser for the guides list. */
export default function PostCard({ post, locale, featured }: { post: PostSummary; locale: Locale; featured?: boolean }) {
  return (
    <Link
      to="/ghiduri/$slug"
      params={{ slug: post.slug }}
      className={
        featured
          ? "group grid cursor-pointer gap-6 overflow-hidden rounded-3xl border bg-card md:grid-cols-[1.3fr_1fr]"
          : "group flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-card"
      }
    >
      <div className={featured ? "aspect-[16/10] overflow-hidden bg-muted md:aspect-auto" : "aspect-[16/10] overflow-hidden bg-muted"}>
        {post.coverUrl ? (
          <img
            src={post.coverUrl}
            alt={post.title}
            loading={featured ? "eager" : "lazy"}
            decoding="async"
            width={800}
            height={500}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <FileText className="size-10 text-muted-foreground/40" aria-hidden />
          </div>
        )}
      </div>
      <div className={featured ? "flex flex-col justify-center gap-3 p-6 md:p-8" : "flex flex-1 flex-col gap-2 p-5"}>
        <div className="flex flex-wrap items-center gap-2">
          {post.category ? (
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground">
              {post.category}
            </span>
          ) : null}
          <time dateTime={post.publishedAt.slice(0, 10)} className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
            {formatDate(post.publishedAt.slice(0, 10), locale)}
          </time>
        </div>
        <h2
          className={
            featured
              ? "text-2xl font-semibold tracking-tight text-balance group-hover:text-primary sm:text-3xl"
              : "text-lg font-semibold tracking-tight text-balance group-hover:text-primary"
          }
        >
          {post.title}
        </h2>
        {post.excerpt ? (
          <p className={featured ? "text-pretty text-muted-foreground" : "line-clamp-3 text-sm text-pretty text-muted-foreground"}>
            {post.excerpt}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
