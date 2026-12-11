import { describe, expect, it } from "vitest";
import { buildNotificationEmail } from "@/convex/shared/notifications.ts";

describe("buildNotificationEmail", () => {
  it("keeps single-item subject and body unchanged", () => {
    const out = buildNotificationEmail({
      ruleName: "Deparazitare",
      kennelName: "Corbii din Deal",
      items: [
        {
          key: "k1",
          label: "Harap",
          dateDisplay: "15.12.2026",
          subject: "Deparazitare pentru Harap pe 15.12.2026",
          body: "Corpul single",
        },
      ],
    });
    expect(out).toEqual({
      subject: "Deparazitare pentru Harap pe 15.12.2026",
      body: "Corpul single",
      keys: ["k1"],
    });
  });

  it("groups multiple similar items into one digest email with all keys", () => {
    const out = buildNotificationEmail({
      ruleName: "Deparazitare care se apropie",
      kennelName: "Corbii din Deal",
      items: [
        { key: "k1", label: "Harap", dateDisplay: "15.12.2026", subject: "s1", body: "b1" },
        { key: "k2", label: "Asha", dateDisplay: "15.12.2026", subject: "s2", body: "b2" },
        { key: "k3", label: "Nuca", dateDisplay: "15.12.2026", subject: "s3", body: "b3" },
      ],
    });
    expect(out.subject).toBe("Deparazitare care se apropie (3) — 15.12.2026");
    expect(out.body).toContain("• Harap — 15.12.2026");
    expect(out.body).toContain("• Asha — 15.12.2026");
    expect(out.body).toContain("• Nuca — 15.12.2026");
    expect(out.keys).toEqual(["k1", "k2", "k3"]);
  });
});
