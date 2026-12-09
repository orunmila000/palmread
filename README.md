# PalmRead

Guided palm reading by **WESTIFAKAY TECHNOLOGIES**. Visitors photograph (or skip) their palm, identify their own lines from illustrated options, get a free preview, then unlock a full written reading for a one-time **$10.00** through Paystack.

- **Honest by design.** No claim of AI photo analysis. The photo never leaves the browser; the reading is composed from a rules-based palmistry interpretation database (`reading.js`) and is deterministic for the same answers.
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
views/           Page content (home, read, about, faq, terms, privacy)
public/          styles.css, app.js (flow), logo/favicon/icons, manifest, service worker
tools/           make-icons.js regenerates logo/icons/OG image (needs Chrome)
docs/research.md Market research and design decisions
```

## Notes

- For entertainment and self-reflection. No health, lifespan or financial predictions.
- Fonts load from Google Fonts (mentioned in the privacy policy).
- Possible next steps: both-hands comparison, emailed PDF, more languages, a genuinely validated on-device line detector.
