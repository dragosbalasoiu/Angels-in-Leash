import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";

const BIRTH = "2026-01-01";

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const owner = await ctx.db.insert("users", { tokenIdentifier: "test|owner", email: "ana@example.com", role: "owner" });
    const other = await ctx.db.insert("users", { tokenIdentifier: "test|other", email: "dan@example.com", role: "owner" });
    const dog = await ctx.db.insert("dogs", {
      name: "Corb", sex: "femela", kind: "pui", status: "vandut", birthDate: BIRTH, isPublic: false, owner,
    });
    const breederEvent = await ctx.db.insert("healthEvents", {
      dog, type: "vaccin", title: "Vaccin 1", date: "2026-02-15", done: false, byOwner: false,
    });
    const earlyLog = await ctx.db.insert("weightLogs", { dog, date: "2026-01-20", weightG: 2500 });
    return { owner, other, dog, breederEvent, earlyLog };
  });
  return {
    t,
    ...ids,
    asOwner: t.withIdentity({ tokenIdentifier: "test|owner", email: "ana@example.com" }),
    asOther: t.withIdentity({ tokenIdentifier: "test|other", email: "dan@example.com" }),
  };
}

describe("portal access", () => {
  test("another owner cannot see or edit the dog", async () => {
    const { asOther, dog } = await setup();
    expect(await asOther.query(api.portal.dogs.get, { dogId: dog })).toBeNull();
    expect(await asOther.query(api.portal.records.weights, { dogId: dog })).toEqual([]);
    await expect(
      asOther.mutation(api.portal.records.addWeight, { dogId: dog, date: "2026-06-01", weightG: 20000 }),
    ).rejects.toThrow(/nu este în contul tău/);
  });

  test("malformed dog id returns null instead of throwing", async () => {
    const { asOwner } = await setup();
    expect(await asOwner.query(api.portal.dogs.get, { dogId: "not-an-id" })).toBeNull();
  });
});

describe("owner weights", () => {
  test("weights before day 63 are locked", async () => {
    const { asOwner, dog, earlyLog } = await setup();
    await expect(
      asOwner.mutation(api.portal.records.addWeight, { dogId: dog, date: "2026-03-01", weightG: 9000 }),
    ).rejects.toThrow(/9 săptămâni/);
    await expect(asOwner.mutation(api.portal.records.removeWeight, { logId: earlyLog })).rejects.toThrow(/9 săptămâni/);
    const logs = await asOwner.query(api.portal.records.weights, { dogId: dog });
    expect(logs[0]?.locked).toBe(true);
  });

  test("weights from day 63 can be added and cannot be moved earlier", async () => {
    const { asOwner, dog } = await setup();
    const logId = await asOwner.mutation(api.portal.records.addWeight, { dogId: dog, date: "2026-03-05", weightG: 12000 });
    await expect(
      asOwner.mutation(api.portal.records.updateWeight, { logId, date: "2026-02-01", weightG: 12000 }),
    ).rejects.toThrow(/9 săptămâni/);
  });
});

describe("owner health", () => {
  test("owner can tick but not delete the breeder's events", async () => {
    const { asOwner, breederEvent } = await setup();
    await asOwner.mutation(api.portal.records.setHealthDone, { eventId: breederEvent, done: true });
    await expect(asOwner.mutation(api.portal.records.removeHealth, { eventId: breederEvent })).rejects.toThrow(
      /crescător/,
    );
  });
});

describe("reservations", () => {
  test("guest reservation with the same email can be cancelled; allocated ones cannot", async () => {
    const { t, asOwner, asOther, dog } = await setup();
    const [open, allocated] = await t.run(async (ctx) => {
      const base = { sexPref: "oricare" as const, depositPaid: false, answers: [], requestedAt: "2026-05-01T10:00:00.000Z" };
      return await Promise.all([
        ctx.db.insert("waitlist", { ...base, guestEmail: "ana@example.com", status: "in_asteptare" }),
        ctx.db.insert("waitlist", { ...base, guestEmail: "ana@example.com", status: "alocat", puppy: dog }),
      ]);
    });
    await expect(asOther.mutation(api.portal.account.cancelReservation, { id: open })).rejects.toThrow(/nu există/);
    await asOwner.mutation(api.portal.account.cancelReservation, { id: open });
    await expect(asOwner.mutation(api.portal.account.cancelReservation, { id: allocated })).rejects.toThrow(/alocat/);
    const rows = await asOwner.query(api.portal.account.reservations, {});
    expect(rows.map((r) => r._id)).toEqual([allocated]);
  });
});
