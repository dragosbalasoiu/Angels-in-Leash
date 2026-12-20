import { v } from "convex/values";
import type { DataModel } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import schema from "./schema";
import { DEFAULT_RULES } from "./shared/notifications";
import { DEFAULT_TITLE_TEMPLATE } from "./shared/seo";
import { resolveTheme } from "./shared/theme";

/**
 * Populates an isolated demo deployment (`demo.ethicalbreeders.app`) with
 * realistic Pro multi-breed kennel data. Idempotent: no-op if already seeded.
 */
export const seedDemoKennel = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingKennel = await ctx.db.query("kennel").first();
    if (existingKennel) {
      return { seeded: false, kennelId: existingKennel._id };
    }

    const now = new Date().toISOString();
    const kennelId = await ctx.db.insert("kennel", {
      name: "Canisa Aurelia",
      breed: "Golden Retriever",
      tagline: "Golden Retriever & Ciobănesc de Bucovina crescuți în familie, cu transparență totală.",
      about:
        "Canisă demo construită pe platforma Ethical Breeders. Aici poți explora site-ul public multi-rasă, testul de compatibilitate, lista de așteptare și toate modulele Kennel OS.",
      city: "Brașov",
      email: "demo@ethicalbreeders.app",
      phone: "+40 722 000 000",
      socials: {
        instagram: "https://instagram.com/ethicalbreeders",
        facebook: "https://facebook.com/ethicalbreeders",
      },
      plan: "pro",
      maxBreeds: 3,
      theme: resolveTheme({ preset: "airy-forest" }),
    });

    const goldenId = await ctx.db.insert("breeds", {
      name: "Golden Retriever",
      shortName: "Golden",
      slug: "golden-retriever",
      summary:
        "Linii echilibrate de familie și lucru, cu teste oficiale de șold, coate, ochi și profil genetic complet.",
      blocks: [
        {
          id: "intro",
          type: "heading",
          bg: "none",
          align: "left",
          level: "page",
          eyebrow: "Golden Retriever",
          text: "Golden Retriever crescut pentru sănătate și temperament stabil",
          subtitle: "Teste de sănătate publice, socializare timpurie și selecție atentă a familiilor.",
        },
        {
          id: "detalii",
          type: "text",
          bg: "none",
          align: "left",
          body: "Puii noștri de Golden Retriever cresc în casă, expuși treptat la stimuli reali și evaluați individual la 7 săptămâni înainte de alegerea familiei.",
        },
      ],
      isPublic: true,
      position: 0,
      updatedAt: now,
    });

    const bucovinaId = await ctx.db.insert("breeds", {
      name: "Ciobănesc de Bucovina",
      shortName: "Bucovina",
      slug: "ciobanesc-de-bucovina",
      summary:
        "Câine de pază echilibrat și devotat familiei, crescut cu respect pentru temperamentul autentic al rasei.",
      blocks: [
        {
          id: "intro",
          type: "heading",
          bg: "none",
          align: "left",
          level: "page",
          eyebrow: "Ciobănesc de Bucovina",
          text: "Ciobănesc de Bucovina — echilibru, curaj și loialitate",
          subtitle: "Selecție riguroasă pentru stabilitate emoțională și integrare în gospodărie.",
        },
      ],
      isPublic: true,
      position: 1,
      updatedAt: now,
    });

    const sireGolden = await ctx.db.insert("dogs", {
      name: "Aurelia's Sunburst Apollo",
      callName: "Apollo",
      sex: "mascul",
      kind: "reproducator",
      status: "activ",
      birthDate: "2022-04-12",
      color: "Auriu deschis",
      registrationNo: "COR A 4512-22/GR",
      titles: "RO Ch, HD-A, ED-0, PRA1/2 Clear",
      bio: "Mascul cu temperament blând, foarte cooperant și echilibrat în preajma copiilor.",
      isPublic: true,
      breedId: goldenId,
    });

    const damGolden = await ctx.db.insert("dogs", {
      name: "Aurelia's Meadow Freya",
      callName: "Freya",
      sex: "femela",
      kind: "reproducator",
      status: "activ",
      birthDate: "2023-01-19",
      color: "Crem auriu",
      registrationNo: "COR A 4988-23/GR",
      titles: "RO JCh, HD-A, ED-0, Eyes Clear",
      bio: "Femelă calmă, afectuoasă, cu instinct matern excelent.",
      isPublic: true,
      breedId: goldenId,
    });

    const damBucovina = await ctx.db.insert("dogs", {
      name: "Zăpada Carpaților Alma",
      callName: "Alma",
      sex: "femela",
      kind: "reproducator",
      status: "activ",
      birthDate: "2022-09-05",
      color: "Alb cu pete negre",
      registrationNo: "COR A 2104-22/CRB",
      titles: "HD-A, Campion România",
      bio: "Femelă echilibrată, atentă și tolerantă cu familia.",
      isPublic: true,
      breedId: bucovinaId,
    });

    const litterId = await ctx.db.insert("litters", {
      name: "Cuibul A — Primăvara 2027",
      sire: sireGolden,
      dam: damGolden,
      status: "nascuta",
      birthDate: "2026-11-10",
      males: 4,
      females: 3,
      price: 650000,
      description: "Cuib de Golden Retriever din părinți testați complet (HD-A, ED-0, genetic).",
      isPublic: true,
      acceptingReservations: true,
      photos: [],
      breedId: goldenId,
    });

    const collarGreen = await ctx.db.insert("collarColors", {
      litter: litterId,
      label: "Verde",
      hex: "#25523b",
    });

    const pupId = await ctx.db.insert("dogs", {
      name: "Aurelia's Atlas",
      callName: "Atlas",
      sex: "mascul",
      kind: "pui",
      status: "disponibil",
      birthDate: "2026-11-10",
      color: "Auriu",
      isPublic: false,
      litter: litterId,
      sire: sireGolden,
      dam: damGolden,
      collar: collarGreen,
      price: 650000,
      breedId: goldenId,
    });

    await ctx.db.insert("weightLogs", { dog: pupId, date: "2026-11-10", weightG: 420 });
    await ctx.db.insert("weightLogs", { dog: pupId, date: "2026-11-24", weightG: 1180 });
    await ctx.db.insert("healthEvents", {
      dog: pupId,
      type: "deparazitare",
      title: "Deparazitare internă 1",
      date: "2026-11-24",
      done: true,
      byOwner: false,
    });

    await ctx.db.insert("waitlistQuestions", {
      label: "Cum arată programul vostru într-o zi obișnuită?",
      help: "Ne ajută să potrivim nivelul de energie al puiului.",
      kind: "textarea",
      required: true,
      active: true,
      position: 0,
    });

    await ctx.db.insert("compatQuestions", {
      section: "Stil de viață",
      label: "Cât timp poți dedica zilnic plimbărilor și educației?",
      options: [
        { key: "A", text: "Peste 90 de minute zilnic, indiferent de vreme", meaning: "Nivel ideal de implicare." },
        { key: "B", text: "45–60 de minute zilnic + weekenduri active", meaning: "Potrivit pentru un exemplar cu energie medie." },
        { key: "C", text: "Sub 30 de minute pe zi", meaning: "Poate fi insuficient pentru nevoile rasei." },
      ],
      active: true,
      position: 0,
    });

    for (const vRow of [
      {
        letter: "A" as const,
        title: "Potrivire excelentă",
        subtitle: "Stilul tău de viață se potrivește foarte bine.",
        body: "Ai disponibilitatea și așteptările potrivite pentru a crește un câine echilibrat.",
      },
      {
        letter: "B" as const,
        title: "Potrivire bună",
        subtitle: "Cu câteva ajustări, colaborarea va fi grozavă.",
        body: "Discută cu crescătorul despre nivelul de energie potrivit familiei tale.",
      },
      {
        letter: "C" as const,
        title: "Recomandăm o discuție înainte",
        subtitle: "Este important să aliniem așteptările.",
        body: "Scrie-ne pentru a vedea dacă această rasă este cea mai bună alegere acum.",
      },
    ]) {
      await ctx.db.insert("compatVerdicts", vRow);
    }

    await ctx.db.insert("reviews", {
      author: "Elena & Mihai Ionescu",
      location: "București",
      body: "Transparență totală de la primul apel până la dosarul medical complet. Puiul s-a integrat perfect.",
      rating: 5,
      isPublic: true,
    });

    await ctx.db.insert("blogPosts", {
      slug: "pregatirea-casei-pentru-pui",
      title: "Cum pregătești casa pentru primele 7 zile cu puiul",
      excerpt: "Ghid practic pentru o tranziție calmă și fără stres.",
      body: "Primele zile acasă stabilesc rutina de somn, joacă și încredere.\n\nPregătește un spațiu liniștit, boluri stabile și multă răbdare.",
      status: "publicat",
      publishedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("seoSettings", {
      titleTemplate: DEFAULT_TITLE_TEMPLATE,
      defaultDescription: "Canisă etică multi-rasă: transparență medicală, pedigree și selecție atentă.",
      updatedAt: now,
    });

    await ctx.db.insert("contractSettings", {
      templateBody:
        "CONTRACT DE VÂNZARE CÂINE DE RASĂ\n\nÎntre canisă și {{nume}} ({{adresa}}, CNP {{cnp}}) pentru puiul ({{sex}}) născut la {{data_nastere}}, părinți {{tata}} × {{mama}}.\nPreț total: {{pret}} lei (avans {{avans}} lei, rest {{rest}} lei).",
    });

    for (const d of DEFAULT_RULES) {
      const template = await ctx.db.insert("notificationTemplates", {
        name: d.name,
        subject: d.subject,
        body: d.body,
      });
      await ctx.db.insert("notificationRules", {
        event: d.event,
        daysBefore: d.days,
        recipient: d.recipient,
        template,
        enabled: false,
      });
    }

    // Temperament tests + puppy character profile (for Radar Chart & portal preview)
    const testConfigs = [
      { title: "Reacția la zgomot neașteptat", shortTitle: "Zgomot", situation: "Se produce un zgomot scurt în apropierea puiului." },
      { title: "Curiozitatea față de obiecte noi", shortTitle: "Curiozitate", situation: "Un obiect necunoscut este așezat pe podea." },
      { title: "Socializarea cu persoane străine", shortTitle: "Sociabilitate", situation: "O persoană nouă se apropie calm de pui." },
      { title: "Recuperarea jucăriei și colaborarea", shortTitle: "Joacă", situation: "Crescătorul aruncă o jucărie moale și cheamă puiul." },
    ];
    const scoresMap: Record<string, number> = {};
    const sampleScores = [4, 5, 4, 5];
    for (let i = 0; i < testConfigs.length; i++) {
      const t = testConfigs[i];
      const tid = await ctx.db.insert("temperamentTests", {
        position: i + 1,
        title: t.title,
        shortTitle: t.shortTitle,
        situation: t.situation,
        answers: [
          { score: 1, text: "Se retrage vizibil și evită contactul." },
          { score: 2, text: "Ezită câteva secunde, apoi observă de la distanță." },
          { score: 3, text: "Rămâne calm și echilibrat." },
          { score: 4, text: "Se apropie cu interes moderat și încredere." },
          { score: 5, text: "Foarte curios, energic și dornic de interacțiune." },
        ],
      });
      scoresMap[tid] = sampleScores[i] ?? 4;
    }

    const demoOwnerId = await ctx.db.insert("users", {
      tokenIdentifier: "import|demo-owner-1",
      name: "Andrei & Maria Popescu",
      email: "proprietar.demo@example.com",
      phone: "+40 723 111 222",
      city: "Cluj-Napoca",
      role: "owner",
    });

    const samplePuppy = await ctx.db.insert("dogs", {
      name: "Aurelia Sunny",
      callName: "Sunny",
      sex: "femela",
      kind: "pui",
      status: "vandut",
      birthDate: "2026-10-01",
      color: "Auriu deschis",
      isPublic: false,
      breedId: goldenId,
      owner: demoOwnerId,
      characterDescription:
        "Pui foarte echilibrat, sociabil și curios.\n\n- Se adaptează ușor la medii noi\n- Răspunde excelent la chemare și joacă",
      characterPublic: true,
    });
    await ctx.db.insert("temperamentResults", {
      puppy: samplePuppy,
      scores: scoresMap,
      testedOn: now.slice(0, 10),
    });

    // External pet owned by the demo owner
    await ctx.db.insert("dogs", {
      name: "Milo",
      speciesBreed: "Pisică Europeană",
      sex: "mascul",
      kind: "extern",
      status: "vandut",
      birthDate: "2024-05-12",
      isPublic: false,
      owner: demoOwnerId,
    });

    // Media appearances (shown on homepage highlights & /aparitii-media)
    await ctx.db.insert("mediaAppearances", {
      title: "Interviu despre creșterea responsabilă a câinilor de familie",
      description: "Despre selecția părinților, testele genetice și socializarea timpurie a puilor în casă.",
      url: "https://example.com/interviu-canisa-aurelia",
      isHighlight: true,
      isPublic: true,
      addedAt: now,
    });
    await ctx.db.insert("mediaAppearances", {
      title: "Cum alegi între Golden Retriever și Ciobănesc de Bucovina",
      description: "Ghid comparativ publicat în revista de specialitate.",
      url: "https://example.com/articol-doua-rase",
      isHighlight: true,
      isPublic: true,
      addedAt: now,
    });

    // Keep unused variable referenced cleanly
    void damBucovina;

    return { seeded: true, kennelId };
  },
});

/** Internal upload URL generator for CLI demo seeding. */
export const generateUploadUrl = internalMutation({
  args: {},
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

/** Attaches uploaded placeholder images from _storage to the seeded demo kennel records. */
export const attachDemoImages = internalMutation({
  args: {
    cover: v.optional(v.id("_storage")),
    golden: v.optional(v.id("_storage")),
    bucovina: v.optional(v.id("_storage")),
    litter: v.optional(v.id("_storage")),
    media: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const kennel = await ctx.db.query("kennel").first();
    if (kennel && args.cover) {
      await ctx.db.patch("kennel", kennel._id, { cover: args.cover });
    }
    const breeds = await ctx.db.query("breeds").take(10);
    for (const b of breeds) {
      if (b.slug === "golden-retriever" && args.golden) {
        await ctx.db.patch("breeds", b._id, { coverImage: args.golden });
      } else if (b.slug === "ciobanesc-de-bucovina" && args.bucovina) {
        await ctx.db.patch("breeds", b._id, { coverImage: args.bucovina });
      }
    }
    const dogs = await ctx.db.query("dogs").take(30);
    for (const d of dogs) {
      if (d.kind === "extern") continue;
      const img = d.name.toLowerCase().includes("carpat") || d.name.toLowerCase().includes("bucov") ? args.bucovina : args.golden;
      if (img && !d.photo) await ctx.db.patch("dogs", d._id, { photo: img });
    }
    const litters = await ctx.db.query("litters").take(20);
    for (const l of litters) {
      if (args.litter && l.photos.length === 0) {
        await ctx.db.patch("litters", l._id, { photos: [args.litter] });
      }
    }
    const mediaRows = await ctx.db.query("mediaAppearances").take(20);
    for (const m of mediaRows) {
      if (args.media && !m.image) await ctx.db.patch("mediaAppearances", m._id, { image: args.media });
    }
    const existingGallery = await ctx.db.query("galleryPhotos").take(1);
    if (existingGallery.length === 0) {
      const now = new Date().toISOString();
      if (args.cover) await ctx.db.insert("galleryPhotos", { image: args.cover, category: "canisa", caption: "La plimbare în curte", addedAt: now });
      if (args.litter) await ctx.db.insert("galleryPhotos", { image: args.litter, category: "canisa", caption: "Puii la odihnă", addedAt: now });
      if (args.golden) await ctx.db.insert("galleryPhotos", { image: args.golden, category: "proprietari", caption: "Golden Retriever în familie", addedAt: now });
    }
    return null;
  },
});

/** Clears all kennel/domain data and _storage files while preserving real signed-in users. */
export const clearAllData = internalMutation({
  args: {},
  handler: async (ctx) => {
    let deletedDocs = 0;
    const skipTables = new Set(["users", "loginCodes"]);
    for (const table of Object.keys(schema.tables)) {
      if (skipTables.has(table)) continue;
      const rows = await ctx.db.query(table as keyof DataModel).collect();
      for (const row of rows) {
        await ctx.db.delete(table as keyof DataModel, row._id as never);
        deletedDocs += 1;
      }
    }

    let deletedFiles = 0;
    const files = await ctx.db.system.query("_storage").collect();
    for (const f of files) {
      await ctx.storage.delete(f._id);
      deletedFiles += 1;
    }

    let deletedUsers = 0;
    const users = await ctx.db.query("users").collect();
    for (const u of users) {
      if (u.email === "proprietar.demo@example.com" || u.tokenIdentifier?.startsWith("import|")) {
        await ctx.db.delete("users", u._id);
        deletedUsers += 1;
      }
    }

    return { deletedDocs, deletedFiles, deletedUsers };
  },
});
