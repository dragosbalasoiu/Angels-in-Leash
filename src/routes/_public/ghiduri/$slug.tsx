import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import MarkdownBody from "@/components/blog/markdown-body.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead, seoSiteQuery } from "@/lib/seo-head.ts";
import { articleLd, faqPageLd, type JsonLd } from "@/lib/structured-data.ts";

const postQuery = (slug: string, locale: Locale) => convexQuery(api.blog.bySlug, { slug, locale });

const GUIDES_CRUMB = { ro: "Ghiduri", en: "Guides" } satisfies Record<Locale, string>;

export const Route = createFileRoute("/_public/ghiduri/$slug")({
  loader: async ({ context, params }) => {
    const post = await context.queryClient.ensureQueryData(postQuery(params.slug, context.locale));
    if (!post) throw notFound();
    const [head, site] = await Promise.all([
      resolveHead(context, {
        title: post.title,
        seoTitle: post.seoTitle,
        description: post.seoDescription ?? post.excerpt,
        noindex: post.noindex,
        image: post.shareImageUrl ?? post.coverUrl,
      }),
      context.queryClient.ensureQueryData(seoSiteQuery(context.locale)),
    ]);
    const ldItems: JsonLd[] = [
      articleLd(context.origin, context.locale, site, {
        headline: post.title,
        description: head.description,
        image: post.coverUrl ?? head.image,
        publishedAt: post.publishedAt,
        updatedAt: post.updatedAt,
        path: `/ghiduri/${post.slug}`,
      }),
    ];
    const faqLd = faqPageLd(post.faqs ?? []);
    if (faqLd) ldItems.push(faqLd);
    return { ...head, publishedAt: post.publishedAt, updatedAt: post.updatedAt, ld: ldItems };
  },
  head: ({ loaderData, match, params }) => {
    const locale = match.context.locale;
    const base = pageHead(locale, loaderData, `/ghiduri/${params.slug}`, match.context.origin, {
      ogType: "article",
      parents: [{ name: GUIDES_CRUMB[locale], path: "/ghiduri" }],
      ld: loaderData ? loaderData.ld : [],
    });
    return {
      ...base,
      meta: [
        ...base.meta,
        ...(loaderData?.publishedAt ? [{ property: "article:published_time", content: loaderData.publishedAt }] : []),
        ...(loaderData?.updatedAt ? [{ property: "article:modified_time", content: loaderData.updatedAt }] : []),
      ],
    };
  },
  pendingComponent: Pending,
  component: GuidePage,
});

const TEXT = {
  ro: {
    back: "Toate ghidurile",
    updated: "Actualizat la ",
    faqTitle: "Întrebări frecvente",
    nextTitle: "Pașii următori",
    nextBody: "Vezi cuiburile disponibile, verifică compatibilitatea cu rasa sau înscrie-te pe lista de așteptare.",
    littersCta: "Vezi cuiburile",
    compatCta: "Test compatibilitate",
    waitlistCta: "Rezervă un pui",
  },
  en: {
    back: "All guides",
    updated: "Updated on ",
    faqTitle: "Frequently asked questions",
    nextTitle: "Next steps",
    nextBody: "Explore available litters, take the compatibility quiz or join our waiting list.",
    littersCta: "View litters",
    compatCta: "Compatibility test",
    waitlistCta: "Reserve a puppy",
  },
} satisfies Record<Locale, Record<string, string>>;

function Pending() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="aspect-[16/9] w-full rounded-3xl" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function GuidePage() {
  const { slug } = Route.useParams();
  const locale = useLocale();
  const kennel = useKennel();
  const t = useT(TEXT);
  const { data: post } = useSuspenseQuery(postQuery(slug, locale));
  if (!post) throw notFound();
  const updatedDay = post.updatedAt.slice(0, 10);

  return (
    <article className="px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link to="/ghiduri" className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          {t.back}
        </Link>
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {post.category ? (
              <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-medium text-accent-foreground">
                {post.category}
              </span>
            ) : null}
            {post.breed ? (
              <Link
                to="/rase/$slug"
                params={{ slug: post.breed.slug }}
                className="rounded-full border px-3 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {post.breed.name}
              </Link>
            ) : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{post.title}</h1>
          {post.excerpt ? <p className="text-xl text-pretty text-muted-foreground">{post.excerpt}</p> : null}
          <time dateTime={updatedDay} className="block font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">
            {t.updated}
            {formatDate(updatedDay, locale)}
          </time>
        </header>

        {post.coverUrl ? (
          <img
            src={post.coverUrl}
            alt={post.title}
            className="aspect-[16/9] w-full rounded-3xl object-cover"
          />
        ) : null}

        <MarkdownBody markdown={post.body} />

        {post.faqs && post.faqs.length > 0 ? (
          <section className="space-y-4 border-t pt-8">
            <h2 className="text-2xl font-semibold tracking-tight">{t.faqTitle}</h2>
            <div className="divide-y rounded-2xl border bg-card">
              {post.faqs.map((item, i) => (
                <details key={i} className="p-4 sm:p-5">
                  <summary className="cursor-pointer list-none font-medium">{item.q}</summary>
                  <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section className="space-y-4 rounded-2xl border bg-secondary/60 p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{t.nextTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.nextBody}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" render={<Link to="/" hash="pui" />} nativeButton={false}>
              {t.littersCta}
            </Button>
            {kennel.features.compatQuiz ? (
              <Button variant="outline" render={<Link to="/chestionar-compatibilitate" />} nativeButton={false}>
                {t.compatCta}
              </Button>
            ) : null}
            {kennel.features.waitlist ? (
              <Button render={<Link to="/lista-asteptare" />} nativeButton={false}>
                {t.waitlistCta}
              </Button>
            ) : null}
          </div>
        </section>
      </div>
    </article>
  );
}
