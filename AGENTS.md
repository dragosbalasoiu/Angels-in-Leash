<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

## Client Onboarding & Go-Live Checklist (Mandatory Agent Reminder)

Whenever the user sets up, clones, deploys, or prepares this template for a **new client**, the agent MUST proactively remind the user of these required Production steps before go-live:

1. **Convex Production Backup (`CONVEX_DEPLOY_KEY`)**:
   - In Convex Dashboard → Production deployment → Settings → Deploy Keys, generate a **Production Deploy Key** (`prod:...`).
   - Add/update `CONVEX_DEPLOY_KEY` in **GitHub → Settings → Secrets and variables → Actions** (replacing any temporary `dev:` key so `.github/workflows/convex-backup.yml` backs up Production, not dev).
2. **Convex Production Environment Variables** (Settings → Environment Variables on the Production deployment):
   - `SUPERADMIN_EMAILS` — platform operator email(s) (grants `/admin/superadmin` & plan/feature flag control).
   - `AUTH_GOOGLE_CLIENT_ID` & `AUTH_GOOGLE_CLIENT_SECRET` — real Google OAuth credentials (replace any placeholders).
   - `RESEND_API_KEY` (and optional `RESEND_FROM_EMAIL`) — for real OTP login & notification emails; ensure `ALLOW_DEV_OTP` is **NOT** set on Production.
   - `TRANSLATION_API_KEY` (plus `TRANSLATION_API_URL` & `TRANSLATION_MODEL` if using Google AI Studio `gemini-3.5-flash-lite` or Groq instead of OpenAI).
   - `SITE_URL` — the client's production domain (e.g. `https://canisaclient.ro`).
3. **Vercel / Frontend**:
   - Set `VITE_CONVEX_URL` to the client's **Production** Convex URL (`https://....convex.cloud`).
   - Do **NOT** set `VITE_DEMO_MODE=true` on a real client site.
