import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, internalQuery } from "./_generated/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000;

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateOtpCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0] % 1_000_000).padStart(6, "0");
}

export const createLoginCode = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 200) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Introdu o adresă de email validă." });
    }

    const prev = await ctx.db
      .query("loginCodes")
      .withIndex("by_email", (q) => q.eq("email", email))
      .take(20);
    for (const row of prev) {
      if (!row.usedAt) await ctx.db.delete("loginCodes", row._id);
    }

    const code = generateOtpCode();
    const codeHash = await sha256Hex(`${email}:${code}`);
    const now = Date.now();
    await ctx.db.insert("loginCodes", {
      email,
      codeHash,
      attempts: 0,
      expiresAt: now + OTP_TTL_MS,
      createdAt: now,
    });

    const kennel = await ctx.db.query("kennel").first();
    return {
      code,
      email,
      kennelName: kennel?.name ?? "Canisă",
      emailFrom: kennel?.emailFrom ?? null,
    };
  },
});

export const getKennelSender = internalQuery({
  args: {},
  handler: async (ctx) => {
    const kennel = await ctx.db.query("kennel").first();
    return {
      kennelName: kennel?.name ?? "Canisă",
      emailFrom: kennel?.emailFrom ?? null,
    };
  },
});

/** Sends a 6-digit login code to the given email address via Resend. */
export const requestEmailCode = action({
  args: { email: v.string() },
  handler: async (
    ctx,
    args,
  ): Promise<{ ok: true; emailed: boolean; devCode?: string }> => {
    const { code, email, kennelName, emailFrom } = await ctx.runMutation(
      internal.emailAuth.createLoginCode,
      { email: args.email },
    );

    const apiKey = process.env.RESEND_API_KEY;
    const defaultFrom =
      process.env.RESEND_FROM_EMAIL || `${kennelName} <onboarding@resend.dev>`;
    const primaryFrom = emailFrom ? `${kennelName} <${emailFrom}>` : defaultFrom;
    const candidates =
      primaryFrom !== defaultFrom ? [primaryFrom, defaultFrom] : [primaryFrom];
    const isProductionCloud = Boolean(process.env.CONVEX_CLOUD_URL);
    const allowDevOtp = !isProductionCloud || process.env.ALLOW_DEV_OTP === "true";

    if (apiKey) {
      const subject = `${code} — Codul tău de acces ${kennelName}`;
      const html = `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #161817; line-height: 1.6; max-width: 520px;">
                <p>Bună,</p>
                <p>Codul tău de autentificare în <strong>${kennelName}</strong> este:</p>
                <div style="margin: 20px 0; padding: 18px 24px; background: #F4F5F5; border-radius: 12px; text-align: center;">
                  <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 600; letter-spacing: 0.25em; color: #25523B;">
                    ${code}
                  </span>
                </div>
                <p style="font-size: 13px; color: #666A68;">
                  Codul este valabil 10 minute și poate fi folosit o singură dată. Dacă nu ai solicitat acest cod, poți ignora mesajul.
                </p>
              </div>
            `;

      for (const from of candidates) {
        try {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ from, to: [email], subject, html }),
          });
          if (res.ok) return { ok: true, emailed: true };
          console.error(`Resend OTP failed for "${from}" (${res.status}):`, await res.text());
        } catch (err) {
          console.error(`Resend OTP network error for "${from}":`, err);
        }
      }
    }

    if (allowDevOtp) {
      return { ok: true, emailed: false, devCode: code };
    }

    throw new ConvexError({
      code: "EXTERNAL_SERVICE_ERROR",
      message: "Nu am putut trimite codul pe email. Verifică configurarea Resend.",
    });
  },
});
