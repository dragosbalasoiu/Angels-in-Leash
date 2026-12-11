import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

describe("isolated deployment provisioning", () => {
  test("bootstrapKennel creates kennel, breeds, and default records idempotently", async () => {
    const t = convexTest(schema, modules);

    const first = await t.mutation(internal.provisioning.bootstrapKennel, {
      name: "Canisa Nord",
      tagline: "Creștem responsabil",
      city: "Cluj-Napoca",
      email: "contact@canisanord.ro",
      plan: "pro",
      theme: { preset: "airy-forest" },
      breeds: [
        { name: "Golden Retriever", shortName: "Golden" },
        { name: "Labrador Retriever", shortName: "Labrador" },
      ],
    });

    expect(first.created).toBe(true);
    expect(first.breedIds).toHaveLength(2);

    const kennel = await t.query(api.kennel.get, { locale: "ro" });
    expect(kennel?.name).toBe("Canisa Nord");
    expect(kennel?.plan).toBe("pro");
    expect(kennel?.theme.preset).toBe("airy-forest");
    expect(kennel?.breeds).toHaveLength(2);

    const second = await t.mutation(internal.provisioning.bootstrapKennel, {
      name: "Canisa Nord Actualizat",
      plan: "pro",
      breeds: [{ name: "Altă Rasă" }],
    });
    expect(second.created).toBe(false);
    expect(second.kennelId).toBe(first.kennelId);
    // Existing breeds are preserved on re-run.
    expect(second.breedIds).toEqual(first.breedIds);
  });

  test("bootstrapKennel rejects more breeds than plan allows", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.mutation(internal.provisioning.bootstrapKennel, {
        name: "Canisa Starter",
        plan: "starter",
        breeds: [{ name: "Rasa 1" }, { name: "Rasa 2" }],
      }),
    ).rejects.toThrow();
  });

  test("setPlanConfig updates plan and blocks breeder UI mutation in production mode", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("users", {
        tokenIdentifier: "test|breeder",
        email: "breeder@example.com",
        role: "breeder",
      });
    });
    await t.mutation(internal.provisioning.bootstrapKennel, {
      name: "Canisa Test",
      plan: "starter",
      breeds: [{ name: "Rasa 1" }],
    });

    const asBreeder = t.withIdentity({
      tokenIdentifier: "test|breeder",
      email: "breeder@example.com",
    });

    await expect(
      asBreeder.mutation(api.admin.settings.savePlanConfig, {
        plan: "pro",
        features: { finance: true },
      }),
    ).rejects.toThrow();

    await t.mutation(internal.provisioning.setPlanConfig, {
      plan: "pro",
      features: { finance: false },
    });

    const kennel = await t.query(api.kennel.get, { locale: "ro" });
    expect(kennel?.plan).toBe("pro");
    expect(kennel?.features.finance).toBe(false);
    expect(kennel?.features.waitlist).toBe(true);
  });
});
