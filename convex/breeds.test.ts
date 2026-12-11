import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

async function setupKennel(plan: "starter" | "pro", features?: Record<string, boolean>) {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    await ctx.db.insert("users", {
      tokenIdentifier: "test|breeder",
      email: "breeder@example.com",
      role: "breeder",
    });
    await ctx.db.insert("kennel", {
      name: "Canisa Test",
      plan,
      features,
    });
  });
  return {
    t,
    asBreeder: t.withIdentity({ tokenIdentifier: "test|breeder", email: "breeder@example.com" }),
  };
}

describe("breeds and feature gating", () => {
  test("starter enforces max 1 breed while pro allows up to 3", async () => {
    const starter = await setupKennel("starter");
    const firstId = await starter.asBreeder.mutation(api.admin.breeds.create, {
      name: "Golden Retriever",
      shortName: "Golden",
    });
    expect(firstId).toBeTruthy();
    await expect(
      starter.asBreeder.mutation(api.admin.breeds.create, { name: "Labrador Retriever" }),
    ).rejects.toThrow();

    const pro = await setupKennel("pro");
    await pro.asBreeder.mutation(api.admin.breeds.create, { name: "Rasa 1" });
    await pro.asBreeder.mutation(api.admin.breeds.create, { name: "Rasa 2" });
    await pro.asBreeder.mutation(api.admin.breeds.create, { name: "Rasa 3" });
    await expect(
      pro.asBreeder.mutation(api.admin.breeds.create, { name: "Rasa 4" }),
    ).rejects.toThrow();
  });

  test("public breed query returns public breeds by slug", async () => {
    const pro = await setupKennel("pro");
    await pro.asBreeder.mutation(api.admin.breeds.create, {
      name: "Ciobănesc de Bucovina",
      shortName: "Bucovina",
      summary: "Câine de pază echilibrat.",
    });
    const list = await pro.t.query(api.breeds.listPublic, { locale: "ro" });
    expect(list).toHaveLength(1);
    expect(list[0].slug).toBe("ciobanesc-de-bucovina");

    const detail = await pro.t.query(api.breeds.bySlug, {
      slug: "ciobanesc-de-bucovina",
      locale: "ro",
    });
    expect(detail?.name).toBe("Ciobănesc de Bucovina");
  });

  test("starter blocks pro-only modules unless overridden", async () => {
    const starter = await setupKennel("starter");
    await expect(starter.asBreeder.query(api.admin.finance.reservations, {})).rejects.toThrow();
    await expect(starter.asBreeder.query(api.admin.waitlist.list, {})).rejects.toThrow();

    const customStarter = await setupKennel("starter", { waitlist: true });
    const list = await customStarter.asBreeder.query(api.admin.waitlist.list, {});
    expect(list).toEqual([]);
  });
});
