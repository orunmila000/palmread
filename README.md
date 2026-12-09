# PalmRead

Guided palm reading by **WESTIFAKAY TECHNOLOGIES**. Visitors upload or take a photo of their palm; an AI vision model reads it automatically (with illustrated guided questions as a fallback), then they get a free preview, then unlock a full written reading for a one-time **$10.00** through Paystack.

- **Automatic photo reading.** `POST /api/analyze` (rate-limited, 8 per 10 min per IP) sends the client-downscaled JPEG to a vision model (`lib/vision.js`). Providers are tried in this order, using whichever keys are set: **xAI Grok** (`XAI_API_KEY`, model `XAI_MODEL`, default grok-4.3) -> **Gemini** (`GEMINI_API_KEY`, `GEMINI_MODEL`, default gemini-flash-latest) -> **OpenAI** (`OPENAI_API_KEY`, `OPENAI_MODEL`, default gpt-4o-mini). The model returns strict JSON (is_palm, blurry, confidence, shape, finger ratio, thumb, line types and modifiers, mounts, marks, an observation). Not-a-palm or low-confidence results ask for a retake with tips. With no key set (or all providers failing) the site falls back to the ten guided questions. The photo is held in memory only, never stored or logged.
- **Honest by design.** AI only identifies visible features; the reading itself is composed from a rules-based palmistry database (`reading.js` + `knowledge.js`: Western palmistry, elements, fingers, mounts, special marks, Hast Samudrik notes, spiritual-reflection prompts) and is deterministic for the same features. Entertainment and self-reflection only: no health, lifespan or death claims.
- **Admin unlimited.** Signing in at `/admin/login` also signs the admin in as a user account (ADMIN_EMAIL), who can unlock unlimited full readings with no credits. The admin email cannot be used for public sign-up. Admin can still give users 2 free readings each; new users start at 0.
- **Lean stack.** Node + Express (the only dependency), server-rendered pages, vanilla JS front end, no build step. PWA manifest and service worker included.
- **Paid content stays server-side.** The preview endpoint only returns teaser text. The full reading is rendered only from an HMAC-signed link issued after Paystack verifies the payment server-side.

## Flow

`/` landing -> `/read` (camera/upload with scan animation -> 10 illustrated questions + optional name -> free preview) -> email + **Unlock full reading** -> Paystack checkout -> `/paid` (server-side verify) -> `/r/<signed-token>` full reading (print / save PDF / download text).

Other pages: `/about`, `/faq` (accordion), `/terms`, `/privacy`.

## Run locally

```bash
npm install
cp .env.example .env   # optional; or export the variables below
node server.js         # http://localhost:3000
```

Without `PAYSTACK_SECRET_KEY` checkout shows a clear "payments not set up" message. To test the unlocked reading without paying, start with `DEMO_UNLOCK=1` (a "Demo unlock" button appears). Never enable this in production.

Tests: `npm test` (smoke test of routes, signing, validation and webhook signature). `node test/e2e.js` drives the whole flow in headless Chrome against a running server started with `DEMO_UNLOCK=1`.

## Accounts, free readings and the admin panel

- **Accounts.** The free preview needs no account. At the unlock step the visitor creates an account (name, email, password) or signs in. Passwords are hashed with scrypt; the session is a signed, HttpOnly cookie (30 days).
- **My readings (`/account`).** Lists every full reading the user unlocked (paid or free) with the free-reading balance.
- **Free reading credits.** Every account starts with `free_credits = 0`. If the admin grants credits, the unlock step shows "Unlock with 1 free reading", which spends one credit and unlocks without Paystack (done atomically in the database).
- **Admin panel (`/admin`).** Signs in with `ADMIN_EMAIL` + `ADMIN_PASSWORD` (constant-time comparison, rate-limited to 8 attempts per 15 minutes per IP, 12-hour session). It shows stats (users, paid unlocks, free unlocks, revenue, unused credits) and a searchable user list with signup date, credits, unlocks and amount paid. Per user: **Give 2 free readings**, a custom number, and **Revoke** (sets credits to 0).
- **Storage.** Postgres via `DATABASE_URL` (a free Render Postgres `palmread-db` in Frankfurt). Tables are created automatically on start. Without `DATABASE_URL`, accounts and the admin panel are disabled and the site falls back to the email + signed-link checkout.
- Paid readings are recorded when Paystack's redirect (`/paid`) or the signed webhook confirms them, so a closed browser does not lose the record.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PAYSTACK_SECRET_KEY` | none | Paystack secret key (`sk_live_...` / `sk_test_...`). Never commit it. |
| `PAYSTACK_CURRENCY` | `USD` | Currency charged. **Your Paystack account must have it enabled.** Use `NGN` otherwise. |
| `PRICE_MINOR` | `1000` | Price in minor units (cents/kobo). `1000` with `USD` = $10.00. For NGN, e.g. `1500000` = N15,000. |
| `SESSION_SECRET` | derived from key | Signs reading links. Set a long random value in production and keep it stable, because changing it invalidates old links. |
| `SITE_URL` | auto from request | Public URL, used for the Paystack callback, canonical URLs and OG tags. |
| `CONTACT_EMAIL` | westifatechnologyhub@gmail.com | Shown on the site for support and refunds. |
| `DEMO_UNLOCK` | off | `1` enables the demo unlock button/endpoint (testing only). |
| `DATABASE_URL` | none | Postgres connection string. Use the **internal** URL on Render. |
| `XAI_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` | (secret) | Vision providers, tried in that order. None set = guided questions. |
| `ADMIN_EMAIL` | westifatechnologyhub@gmail.com | Admin panel login email. |
| `ADMIN_PASSWORD` | none | Admin panel password. Never commit it. Without it the admin login is disabled. |
| `PGSSL` | auto | Set `off` to disable SSL (local databases). |
| `PORT` | `3000` | HTTP port (Render sets this). |

## Paystack setup

1. In the Paystack dashboard, copy your secret key and add it as `PAYSTACK_SECRET_KEY` in the host's environment.
2. Confirm **USD** is enabled on your account (Settings -> Preferences / Business). If not, ask Paystack to enable it, or set `PAYSTACK_CURRENCY=NGN` and `PRICE_MINOR` to the naira equivalent in kobo.
3. Set the webhook URL in Paystack (Settings -> API Keys & Webhooks) to `https://YOUR-DOMAIN/webhooks/paystack`. The endpoint verifies the `x-paystack-signature` HMAC-SHA512 header. Unlocking itself does not depend on the webhook: `/paid` verifies the transaction with Paystack (status, amount, currency and product) before issuing the reading link.

## Deploy to Render (free)

1. Push this repo to GitHub.
2. In Render: **New -> Blueprint**, pick the repo; `render.yaml` creates the free web service `palmread`.
3. Set `PAYSTACK_SECRET_KEY` (and `SITE_URL` if you use a custom domain) in the service's Environment tab.
4. Free web services sleep when idle (first request after a while takes ~30-60 s). Paid readings do not depend on server state, since the signed link contains the reading, so restarts never lose a purchase, as long as `SESSION_SECRET` stays the same.

## Project layout

```
server.js        Express app: pages, preview/checkout APIs, Paystack verify + webhook, signed tokens
reading.js       Interpretation database + reading composer (deterministic)
lib/layout.js    HTML shell, SVG icon sprite, SEO/OG tags
lib/db.js        Postgres access (users, readings, credit log)
lib/auth.js      scrypt password hashing, signed session cookies
lib/accounts.js  Account API, My readings, admin panel
views/           Page content (home, read, about, faq, terms, privacy)
public/          styles.css, app.js (flow), logo/favicon/icons, manifest, service worker
tools/           make-icons.js regenerates logo/icons/OG image (needs Chrome)
docs/research.md Market research and design decisions
```

## Notes

- For entertainment and self-reflection. No health, lifespan or financial predictions.
- Fonts load from Google Fonts (mentioned in the privacy policy).
- Possible next steps: both-hands comparison, emailed PDF, more languages, a genuinely validated on-device line detector.
