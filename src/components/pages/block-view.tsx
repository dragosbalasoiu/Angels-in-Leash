import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { isLiveBlock, type BlockBg, type PageBlock } from "@/convex/shared/pageBlocks.ts";
import MarkdownBody from "@/components/blog/markdown-body.tsx";
import SocialLinks from "@/components/layout/social-links.tsx";
import LiveBlockView from "@/components/pages/live-blocks.tsx";
import { buttonVariants } from "@/components/ui/button.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale } from "@/hooks/use-locale.ts";
import { liveQueries } from "@/lib/page-queries.ts";
import { cn } from "@/lib/utils.ts";

type Images = Record<string, string>;

const BG_CLASS: Record<BlockBg, string> = {
  none: "",
  paper: "bg-secondary",
  "moss-light": "bg-accent",
  moss: "bg-primary text-primary-foreground",
  ink: "bg-foreground text-background",
};

const isDark = (bg: BlockBg) => bg === "moss" || bg === "ink";

function Section({ block, children, narrow }: { block: PageBlock; children: ReactNode; narrow?: boolean }) {
  return (
    <section
      id={block.id}
      className={cn(
        "scroll-mt-20",
        BG_CLASS[block.bg],
        block.bg === "none" ? "py-6 @md:py-8" : "py-12 @md:py-16",
        block.align === "center" && "text-center",
      )}
    >
      <div className={cn("mx-auto px-5 @md:px-8", narrow ? "max-w-3xl" : "max-w-6xl")}>{children}</div>
    </section>
  );
}

function Prose({ markdown, block, className }: { markdown: string; block: PageBlock; className?: string }) {
  return (
    <MarkdownBody
      markdown={markdown}
      className={cn(
        "prose-base @md:prose-lg",
        isDark(block.bg) && "prose-invert prose-a:text-current",
        block.align === "center" && "[&_ol]:inline-block [&_ol]:text-left [&_ul]:inline-block [&_ul]:text-left",
        className,
      )}
    />
  );
}

function Placeholder({ label, className }: { label: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-2xl border-2 border-dashed border-current/20 text-sm opacity-60",
        className,
      )}
    >
      {label}
    </div>
  );
}

function LinkButton({ label, href, primary, dark }: { label: string; href: string; primary: boolean; dark: boolean }) {
  return (
    <a
      href={href}
      className={cn(
        buttonVariants({ size: "lg", variant: primary ? "default" : "outline" }),
        "cursor-pointer rounded-full px-7 text-xs tracking-[0.16em] uppercase",
        !primary && !dark && "border-[var(--luxury-gold,#c69b47)]/45 bg-transparent text-[var(--luxury-gold,#c69b47)] hover:bg-[var(--luxury-gold,#c69b47)]/10",
        dark && primary && "bg-background text-foreground hover:bg-background/90",
      )}
    >
      {label}
    </a>
  );
}

/** 12-column split editorial hero pairing the kennel cover photo with the main headline. */
export function SplitCoverHero({
  block,
  main,
  showSocials = false,
  noteMarkdown,
}: {
  block: Extract<PageBlock, { type: "hero" }>;
  main: boolean;
  showSocials?: boolean;
  noteMarkdown?: string;
}) {
  const kennel = useKennel();
  const { data: gallery } = useSuspenseQuery(liveQueries.photos(useLocale()));
  const url = kennel.coverUrl ?? gallery[0]?.url ?? null;
  const Title = main ? "h1" : "h2";
  return (
    <section className="py-16 @md:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 @md:px-8 lg:grid-cols-12">
        <div className={cn("flex flex-col gap-6", url ? "lg:col-span-6" : "lg:col-span-10")}>
          {kennel.breeds.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {kennel.breeds.map((b) => (
                <Link
                  key={b.slug}
                  to="/rase/$slug"
                  params={{ slug: b.slug }}
                  className="inline-flex items-center rounded-full border border-[var(--luxury-gold,#c69b47)]/45 px-3.5 py-1 font-serif text-[11px] tracking-[0.2em] uppercase text-[var(--luxury-gold,#c69b47)] transition-colors hover:border-[var(--luxury-gold,#c69b47)] hover:bg-[var(--luxury-gold,#c69b47)]/15"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          ) : block.eyebrow ? (
            <p className="inline-block w-fit border-b border-[var(--luxury-gold,#c69b47)] pb-1.5 font-serif text-xs tracking-[0.22em] uppercase text-[var(--luxury-gold,#c69b47)]">
              {block.eyebrow}
            </p>
          ) : null}
          <Title className="text-4xl leading-[1.08] font-medium tracking-tight text-balance @md:text-6xl @md:leading-[1.06]">
            {block.title}
          </Title>
          {block.subtitle ? (
            <p className="max-w-lg text-base leading-relaxed text-pretty text-muted-foreground @md:text-lg">
              {block.subtitle}
            </p>
          ) : null}
          {block.buttonLabel || block.button2Label ? (
            <div className="flex flex-wrap gap-3.5 pt-2">
              {block.buttonLabel ? <LinkButton label={block.buttonLabel} href={block.buttonHref || "#"} primary dark={false} /> : null}
              {block.button2Label ? (
                <LinkButton label={block.button2Label} href={block.button2Href || "#"} primary={false} dark={false} />
              ) : null}
            </div>
          ) : null}
          {noteMarkdown?.trim() ? (
            <MarkdownBody
              markdown={noteMarkdown}
              className="prose-sm max-w-lg text-left text-muted-foreground [&_p]:my-1"
            />
          ) : null}
        </div>
        {url ? (
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--luxury-gold,#c69b47)]/35 shadow-[0_30px_100px_-20px_rgba(212,175,103,0.2)]">
              <img
                src={url}
                alt={kennel.name}
                fetchPriority={main ? "high" : "auto"}
                decoding="async"
                className="block max-h-[560px] w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190510]/55 via-transparent to-transparent" />
            </div>
          </div>
        ) : null}
      </div>
      {showSocials ? (
        <div className="mx-auto mt-10 flex max-w-6xl justify-center px-5 @md:px-8 lg:mt-12">
          <SocialLinks size="lg" className="justify-center" />
        </div>
      ) : null}
    </section>
  );
}

function Hero({ block, images, main }: { block: Extract<PageBlock, { type: "hero" }>; images: Images; main: boolean }) {
  const url = block.image ? images[block.image] : undefined;
  const centered = block.align === "center";
  const dark = Boolean(url) || isDark(block.bg);
  const Title = main ? "h1" : "h2";
  const content = (
    <div className={cn("flex max-w-4xl flex-col gap-6", centered && "mx-auto items-center")}>
      {block.eyebrow ? (
        <p
          className={cn(
            "inline-block w-fit border-b pb-1.5 font-serif text-xs tracking-[0.22em] uppercase",
            dark
              ? "border-current/40 opacity-90"
              : "border-[var(--luxury-gold,#c69b47)] text-[var(--luxury-gold,#c69b47)]",
          )}
        >
          {block.eyebrow}
        </p>
      ) : null}
      <Title className="text-4xl leading-[1.08] font-medium tracking-tight text-balance @md:text-6xl @md:leading-[1.08]">
        {block.title}
      </Title>
      {block.subtitle ? <p className="max-w-2xl text-lg leading-relaxed text-pretty opacity-80">{block.subtitle}</p> : null}
      {block.buttonLabel || block.button2Label ? (
        <div className={cn("flex flex-wrap gap-3.5 pt-2", centered && "justify-center")}>
          {block.buttonLabel ? <LinkButton label={block.buttonLabel} href={block.buttonHref || "#"} primary dark={dark} /> : null}
          {block.button2Label ? (
            <LinkButton label={block.button2Label} href={block.button2Href || "#"} primary={false} dark={dark} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
  if (url) {
    return (
      <section className={cn("relative isolate overflow-hidden text-white", centered && "text-center")}>
        <img src={url} alt="" fetchPriority={main ? "high" : "auto"} decoding="async" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#240415]/85 via-[#240415]/45 to-[#240415]/20" />
        <div className="mx-auto flex min-h-[420px] max-w-5xl items-end px-5 py-16 @md:min-h-[540px] @md:px-8 @md:py-24">
          <div className="w-full">{content}</div>
        </div>
      </section>
    );
  }
  return (
    <section className={cn(BG_CLASS[block.bg], block.bg === "none" ? "py-10 @md:py-14" : "py-16 @md:py-28", centered && "text-center")}>
      <div className="mx-auto max-w-5xl px-5 @md:px-8">{content}</div>
    </section>
  );
}

/**
 * One block of a page built in the visual editor. `editing` shows empty slots as placeholders.
 * `mainId` is the block that renders the page's single H1; other big titles become H2.
 * Left out (editor canvas), every page-level title renders as an H1 like before.
 */
export default function BlockView({
  block,
  images,
  editing = false,
  mainId,
}: {
  block: PageBlock;
  images: Images;
  editing?: boolean;
  mainId?: string | null;
}) {
  if (isLiveBlock(block)) return <LiveBlockView block={block} editing={editing} />;
  const dark = isDark(block.bg);
  const isMain = (fallback: boolean) => (mainId === undefined ? fallback : mainId === block.id);
  switch (block.type) {
    case "hero":
      return <Hero block={block} images={images} main={isMain(true)} />;
    case "heading": {
      const Tag = isMain(block.level === "page") ? "h1" : "h2";
      const splitSection = block.level !== "page" && !block.narrow && block.align === "left" && Boolean(block.subtitle);
      if (splitSection) {
        return (
          <Section block={block}>
            <div className="flex flex-col justify-between gap-6 border-b border-[var(--luxury-gold,#c69b47)]/30 pb-10 @2xl:flex-row @2xl:items-end">
              <div className="max-w-2xl">
                {block.eyebrow ? (
                  <p className={cn("font-mono text-[11px] tracking-[0.28em] uppercase", dark ? "opacity-80" : "text-[var(--luxury-gold,#c69b47)]")}>
                    {block.eyebrow}
                  </p>
                ) : null}
                <Tag className="mt-3 text-3xl font-medium tracking-tight text-balance @md:text-5xl">
                  {block.text}
                </Tag>
              </div>
              {block.subtitle ? (
                <p className={cn("max-w-md text-sm leading-relaxed text-pretty", !dark && "text-muted-foreground")}>
                  {block.subtitle}
                </p>
              ) : null}
            </div>
          </Section>
        );
      }
      return (
        <Section block={block} narrow={block.narrow || block.level === "page"}>
          {block.eyebrow ? (
            <p className={cn("pb-3 font-mono text-xs tracking-[0.18em] uppercase", dark ? "opacity-80" : "text-[var(--luxury-gold,#c69b47)]")}>
              {block.eyebrow}
            </p>
          ) : null}
          <Tag
            className={cn(
              "font-medium tracking-tight text-balance",
              block.narrow ? "text-2xl" : "text-3xl @md:text-5xl",
            )}
          >
            {block.text}
          </Tag>
          {block.subtitle ? (
            <p className={cn("max-w-2xl pt-3 text-pretty @md:text-lg", block.align === "center" && "mx-auto", !dark && "text-muted-foreground")}>
              {block.subtitle}
            </p>
          ) : null}
        </Section>
      );
    }
    case "text":
      return (
        <Section block={block}>
          {block.body.trim() ? (
            <div className={cn("max-w-4xl text-pretty", block.align === "center" && "mx-auto")}>
              <Prose markdown={block.body} block={block} />
            </div>
          ) : editing ? (
            <Placeholder label="Text gol" className="h-24" />
          ) : null}
        </Section>
      );
    case "image": {
      const url = block.image ? images[block.image] : undefined;
      return (
        <Section block={block}>
          <figure className={cn("mx-auto space-y-3", block.size === "wide" ? "max-w-none" : "max-w-3xl")}>
            {url ? (
              <img src={url} alt={block.caption} loading="lazy" decoding="async" className="w-full rounded-3xl object-cover" />
            ) : editing ? (
              <Placeholder label="Încarcă o imagine din setări" className="aspect-[16/9]" />
            ) : null}
            {block.caption ? <figcaption className="text-sm opacity-70">{block.caption}</figcaption> : null}
          </figure>
        </Section>
      );
    }
    case "gallery":
      return (
        <Section block={block}>
          {block.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
              {block.images.map((id) =>
                images[id] ? (
                  <img
                    key={id}
                    src={images[id]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={600}
                    height={600}
                    className="aspect-square w-full rounded-2xl object-cover"
                  />
                ) : null,
              )}
            </div>
          ) : editing ? (
            <Placeholder label="Adaugă fotografii din setări" className="h-40" />
          ) : null}
        </Section>
      );
    case "button":
      return (
        <Section block={block}>
          <div className={cn("flex", block.align === "center" ? "justify-center" : "justify-start")}>
            <LinkButton label={block.label} href={block.href} primary={block.style === "primary"} dark={dark} />
          </div>
        </Section>
      );
    case "columns": {
      const hasImages = block.columns.some((c) => Boolean(c.image && images[c.image]));
      if (!hasImages) {
        return (
          <Section block={block}>
            <div
              className={cn(
                "grid gap-px bg-[var(--luxury-gold,#c69b47)]/30",
                block.columns.length === 3
                  ? "sm:grid-cols-3"
                  : block.columns.length === 4
                    ? "sm:grid-cols-2 lg:grid-cols-4"
                    : "sm:grid-cols-2",
              )}
            >
              {block.columns.map((c, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex flex-col gap-6 p-8",
                    dark ? "bg-background/10" : block.bg === "paper" ? "bg-secondary" : "bg-background",
                  )}
                >
                  <span className={cn("font-mono text-xs tracking-[0.25em]", dark ? "opacity-75" : "text-[var(--luxury-gold,#c69b47)]")}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="space-y-3">
                    {c.title ? <h3 className="text-2xl font-medium tracking-tight">{c.title}</h3> : null}
                    {c.body ? <Prose markdown={c.body} block={block} className="prose-sm opacity-80" /> : null}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        );
      }
      return (
        <Section block={block}>
          <div
            className={cn(
              "grid gap-6",
              block.columns.length === 3 ? "@2xl:grid-cols-3" : "@xl:grid-cols-2",
              block.columns.length === 4 && "@4xl:grid-cols-4",
            )}
          >
            {block.columns.map((c, i) => {
              const url = c.image ? images[c.image] : undefined;
              return (
                <div
                  key={i}
                  className={cn(
                    "space-y-3 rounded-xl border p-7 transition-colors",
                    dark
                      ? "border-current/20 bg-black/15"
                      : "border-[var(--luxury-gold,#c69b47)]/25 bg-card/80 hover:border-[var(--luxury-gold,#c69b47)]/60",
                  )}
                >
                  {url ? (
                    <img
                      src={url}
                      alt={c.title ?? ""}
                      loading="lazy"
                      decoding="async"
                      width={800}
                      height={600}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                  ) : null}
                  {c.title ? <h3 className="text-xl font-medium tracking-tight">{c.title}</h3> : null}
                  {c.body ? <Prose markdown={c.body} block={block} className="prose-sm @md:prose-base opacity-85" /> : null}
                </div>
              );
            })}
          </div>
        </Section>
      );
    }
    case "faq":
      return (
        <Section block={block} narrow>
          <div className="space-y-6">
            <div className="space-y-2">
              {block.eyebrow ? (
                <p className={cn("font-mono text-xs tracking-[0.15em] uppercase", isDark(block.bg) ? "opacity-80" : "text-primary")}>
                  {block.eyebrow}
                </p>
              ) : null}
              {block.title ? (
                <h2 className="text-2xl font-semibold tracking-tight @md:text-3xl">{block.title}</h2>
              ) : null}
            </div>
            <div className="divide-y divide-current/15 rounded-2xl border border-current/15">
              {block.items.map((item, i) => (
                <details key={i} className="group p-4 sm:p-5">
                  <summary className="cursor-pointer list-none font-medium tracking-tight">
                    {item.q}
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line opacity-80">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </Section>
      );
    case "quote":
      return (
        <Section block={block} narrow>
          <blockquote className="space-y-4">
            <p className="text-2xl leading-snug font-medium tracking-tight text-balance @md:text-3xl">„{block.text}”</p>
            {block.author ? <footer className="text-sm opacity-75">— {block.author}</footer> : null}
          </blockquote>
        </Section>
      );
    case "divider":
      return (
        <div className={cn(BG_CLASS[block.bg], block.size === "large" ? "py-16" : "py-6")}>
          <div className="mx-auto max-w-5xl px-5 @md:px-8">
            <hr className="border-current/15" />
          </div>
        </div>
      );
  }
}
