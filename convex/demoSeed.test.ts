import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

describe("demo seed", () => {
  test("seedDemoKennel populates demo kennel idempotently", async () => {
    const t = convexTest(schema, modules);

    const first = await t.mutation(internal.demoSeed.seedDemoKennel, {});
    expect(first.seeded).toBe(true);

    const second = await t.mutation(internal.demoSeed.seedDemoKennel, {});
    expect(second.seeded).toBe(false);
    expect(second.kennelId).toBe(first.kennelId);

    const kennel = await t.query(api.kennel.get, { locale: "ro" });
    expect(kennel?.name).toBe("Canisa Aurelia");
    expect(kennel?.plan).toBe("pro");
    expect(kennel?.breeds).toHaveLength(2);

    const breeders = await t.query(api.publicSite.breeders, {});
    expect(breeders).toHaveLength(3);

    const litters = await t.query(api.publicSite.currentLitters, { locale: "ro" });
    expect(litters).toHaveLength(1);
    expect(litters[0].puppyCount).toBe(1);

    const questions = await t.query(api.compat.questions, { locale: "ro" });
    expect(questions).toHaveLength(1);
  });
});
