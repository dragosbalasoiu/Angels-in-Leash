import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { cleanPageSeo, dropSeoImage } from "../lib/seo";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";
import { pageSeoV } from "../shared/seo";
import { slugify } from "../shared/slug";
import { postStatusV } from "../shared/validators";

/** All posts (drafts too), newest edit first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const posts = await ctx.db.query("blogPosts").withIndex("by_updatedAt").order("desc").take(200);
    return await Promise.all(
      posts.map(async (p) => ({
        _id: p._id,
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt ?? null,
        status: p.status,
        publishedAt: p.publishedAt ?? null,
        updatedAt: p.updatedAt,
        coverUrl: p.cover ? await ctx.storage.getUrl(p.cover) : null,
      })),
    );
  },
});

/** One post for the editor; null when the id is malformed or gone. */
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const id = ctx.db.normalizeId("blogPosts", args.id);
    const post = id ? await ctx.db.get("blogPosts", id) : null;
    if (!post) return null;
    return {
      ...post,
      excerpt: post.excerpt ?? "",
      coverUrl: post.cover ? await ctx.storage.getUrl(post.cover) : null,
      seo: post.seo ?? {},
      seoImageUrl: post.seo?.image ? await ctx.storage.getUrl(post.seo.image) : null,
    };
  },
});

/** Public URL of an image just uploaded into an article body. */
export const imageUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new ConvexError({ code: "NOT_FOUND", message: "Imaginea nu a fost găsită." });
    return url;
  },
});

async function uniqueSlug(ctx: MutationCtx, wanted: string, self?: Id<"blogPosts">): Promise<string> {
  const base = slugify(wanted) || "articol";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await ctx.db.query("blogPosts").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (!taken || taken._id === self) return slug;
  }
  throw new ConvexError({ code: "CONFLICT", message: "Adresa articolului este deja folosită." });
}

/** New empty draft; the editor opens on it right away. */
export const create = mutation({
  args: { title: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const title = requireText(args.title, "Titlul", 200);
    return await ctx.db.insert("blogPosts", {
      slug: await uniqueSlug(ctx, title),
      title,
      body: "",
      status: "ciorna",
      updatedAt: new Date().toISOString(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("blogPosts"),
    title: v.string(),
    slug: v.string(),
    excerpt: v.optional(v.string()),
    body: v.string(),
    category: v.optional(v.string()),
    breedId: v.optional(v.union(v.id("breeds"), v.null())),
    faqs: v.optional(v.array(v.object({ q: v.string(), a: v.string() }))),
    status: postStatusV,
    seo: v.optional(pageSeoV),
  },
  handler: async (ctx, { id, ...args }) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const post = await ctx.db.get("blogPosts", id);
    if (!post) notFound("Ghidul");
    const body = args.body.trim();
    if (body.length > 100_000) throw new ConvexError({ code: "BAD_REQUEST", message: "Ghidul este prea lung." });
    if (args.status === "publicat" && !body) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Scrie conținutul înainte să publici." });
    }
    const cleanFaqs = args.faqs
      ?.map((f) => ({ q: f.q.trim(), a: f.a.trim() }))
      .filter((f) => f.q && f.a);
    const now = new Date().toISOString();
    const patch: Partial<Doc<"blogPosts">> = {
      title: requireText(args.title, "Titlul", 200),
      slug: await uniqueSlug(ctx, args.slug || args.title, id),
      excerpt: optionalText(args.excerpt, 500),
      body,
      category: optionalText(args.category, 80),
      breedId: args.breedId ?? undefined,
      faqs: cleanFaqs && cleanFaqs.length > 0 ? cleanFaqs : undefined,
      status: args.status,
      updatedAt: now,
      // First publish sets the date shown to readers; later edits keep it.
      publishedAt: args.status === "publicat" ? (post.publishedAt ?? now) : post.publishedAt,
      seo: await cleanPageSeo(ctx, args.seo, post.seo, { withDescription: true }),
    };
    await ctx.db.patch("blogPosts", id, patch);
    await queueTranslation(ctx, "blogPosts", id);
    return patch.slug ?? post.slug;
  },
});

/** Creates starter draft guides (character, FCI standard, price, care, FAQ) for the kennel's main breed. */
export const seedBreedGuides = mutation({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const [breed, kennel] = await Promise.all([
      ctx.db.query("breeds").withIndex("by_position").first(),
      ctx.db.query("kennel").first(),
    ]);
    const breedName = breed?.name ?? kennel?.breed ?? "rasa canisei";
    const now = new Date().toISOString();
    const drafts: Array<{
      slug: string;
      title: string;
      category: string;
      excerpt: string;
      body: string;
      faqs?: Array<{ q: string; a: string }>;
    }> = [
      {
        slug: "caracter-si-temperament",
        title: `${breedName}: caracter, temperament și viață în familie`,
        category: "Despre rasă",
        excerpt: `Cum se comportă un ${breedName} în familie, cu copiii și cu alte animale.`,
        body: `## Temperament și echilibru\n\nCompletează aici observațiile canisei despre caracterul rasei **${breedName}**.\n\n## Relația cu familia și copiii\n\nDescrie cum socializezi puii din primele săptămâni.`,
      },
      {
        slug: "standard-fci",
        title: `Standard FCI ${breedName}: talie, aspect și trăsături`,
        category: "Despre rasă",
        excerpt: `Reperele oficiale ale standardului FCI pentru ${breedName}: înălțime, greutate, robă și structură.`,
        body: `## Origine și clasificare FCI\n\nAdaugă detaliile oficiale și explicațiile pe înțelesul viitorilor proprietari.\n\n## Talie, proporții și robă\n\n- Masculi: ...\n- Femele: ...`,
      },
      {
        slug: "pret-pui",
        title: `Cât costă un pui de ${breedName} și ce include`,
        category: "Pentru viitori proprietari",
        excerpt: `Factorii care influențează prețul unui pui cu pedigree și ce primești la plecarea din canisă.`,
        body: `## Ce include un pui crescut responsabil\n\n- Pedigree oficial și microcip\n- Carnet de sănătate, vaccinuri și deparazitări la zi\n- Evaluare de temperament și ghid de adaptare\n- Contract și suport pe viață`,
      },
      {
        slug: "ingrijire-si-nutritie",
        title: `Îngrijire, nutriție și educație pentru ${breedName}`,
        category: "Îngrijire",
        excerpt: `Ghid practic pentru primele luni acasă: hrană, mișcare, periaj și dresaj.`,
        body: `## Primele zile acasă\n\nRecomandări pentru adaptare fără stres.\n\n## Nutriție și creștere\n\nRecomandări de hrană și program de mese.`,
      },
      {
        slug: "intrebari-frecvente",
        title: `Întrebări frecvente despre ${breedName} (FAQ)`,
        category: "Întrebări frecvente",
        excerpt: `Răspunsuri rapide la cele mai frecvente întrebări ale viitorilor proprietari.`,
        body: `Găsești mai jos răspunsurile la cele mai des întâlnite întrebări despre rasă, rezervări și viața alături de un pui din canisa noastră.`,
        faqs: [
          {
            q: `Este ${breedName} potrivit pentru o familie cu copii?`,
            a: "Da, atunci când puiul este socializat timpuriu și familia își asumă educația consecventă.",
          },
          {
            q: "La ce vârstă pleacă puii din canisă?",
            a: "Puii pleacă după vârsta de 8 săptămâni, cu schema de vaccinare și deparazitare începută și microcip.",
          },
        ],
      },
    ];

    let created = 0;
    for (const d of drafts) {
      const existing = await ctx.db
        .query("blogPosts")
        .withIndex("by_slug", (q) => q.eq("slug", d.slug))
        .first();
      if (existing) continue;
      await ctx.db.insert("blogPosts", {
        slug: d.slug,
        title: d.title,
        excerpt: d.excerpt,
        body: d.body,
        category: d.category,
        breedId: breed?._id,
        faqs: d.faqs,
        status: "ciorna",
        updatedAt: now,
      });
      created++;
    }
    return { created };
  },
});

export const setCover = mutation({
  args: { id: v.id("blogPosts"), cover: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const post = await ctx.db.get("blogPosts", args.id);
    if (!post) notFound("Articolul");
    if (post.cover && post.cover !== args.cover) await ctx.storage.delete(post.cover);
    await ctx.db.patch("blogPosts", args.id, { cover: args.cover ?? undefined, updatedAt: new Date().toISOString() });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "blog");
    const post = await ctx.db.get("blogPosts", args.id);
    if (!post) notFound("Articolul");
    if (post.cover) await ctx.storage.delete(post.cover);
    await dropSeoImage(ctx, post.seo);
    await ctx.db.delete("blogPosts", args.id);
    await deleteTranslations(ctx, "blogPosts", args.id);
    return null;
  },
});
