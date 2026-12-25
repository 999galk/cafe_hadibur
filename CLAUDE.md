# CLAUDE.md — cafe_hadibur

Website + digital punch card for Café Hadibur. Run/test/deploy commands: see README.md.

## Deploy topology
- Production is **Cloudflare Workers Builds**, Worker `cafe-hadibur` (not Pages). `main` → `npx wrangler deploy`;
  other branches → `npx wrangler versions upload`. Workers Builds uses the wrangler version from `package.json`
  and the Node version from `.node-version`.
- `wrangler.jsonc` is required. Without it wrangler auto-configures and tries to install `@cloudflare/vite-plugin`
  (peer vite ^7||^8), which fails against our vite ^6 with ERESOLVE. Per Cloudflare build logs, that broke branch previews
  since PR #5 and the PR #9 production deploy.
- `.node-version` is 22: wrangler 4.17x requires Node ≥ 22.19.
- Static pages come from `./dist` (Vite multi-page: `index.html`, `card.html`, `staff.html`). Only `/api` and
  `/api/*` run the Worker (`assets.run_worker_first`); `/card` serves `card.html` via default html_handling.

## Punch card architecture
- `server/worker.js` (entry, origin check, error mapping) → `server/router.js` (route table) → `server/api/**` handlers.
  Shared rules for API + UI: `shared/card-rules.js`. UI: `src/punch/`.
- D1 binding `DB`, database `cafe-hadibur-punch`, schema in `migrations/` (`npm run db:migrate:local|remote`).
  Created 2026-12-25 with location hint `eeur`. `wrangler d1 create` offers to add a binding to the config: decline,
  it adds a duplicate entry with a different binding name (the code uses `DB`).
- Secrets: Worker secrets in Cloudflare; locally `.dev.vars` (gitignored, template `.dev.vars.example`). Not `[vars]`.
  `SMS_DRY_RUN=1` locally. Changing `PIN_PEPPER` invalidates every staff PIN; changing `OTP_PEPPER` only pending codes.

## Decisions (Dec 2026)
- Only staff punch/redeem, from `/staff` (PIN per employee, owner = Itzik). The QR at the register only opens `/card`.
  Customer's personal QR → `/staff?c=<qr_token>`, opened by the staff phone's camera.
- Rules: 9 punches → 10th coffee free; any hot drink; 1–5 punches per action; redeem subtracts 9 (carry-over); no expiry.
- Customer identity = phone number + SMS OTP (sms4free, prepaid). Login cookie lasts 180 days only if the customer ticks
  "remember me" (persistent login cookies need consent per EU WP194 §3.2); otherwise a browser-session cookie.
  The name is asked only after OTP, and OTP responses never reveal whether a phone is registered.
- Undo: staff within 15 min, owner any time; always the card's latest live event. Every redemption (and its undo)
  SMSes `ALERT_PHONE`.
- SMS observability = Tier 2: one `sms_log` row + one JSON log line per send (purpose, outcome, latency, segments,
  est. cost via `SMS_COST_ILS`). No message bodies or full phone numbers are logged. Owner sees totals under "SMS ושלט".
  Low-balance alert SMS is checked every 10th send. OTP send caps: 3/hour and 5/day per phone, 10/hour per IP,
  `SMS_DAILY_CAP` (100) per 24h.
- Not built (maybe later): Apple/Google Wallet passes, NFC.

## Gotchas
- Conditional writes use D1 batches with `... WHERE changes() > 0` so an event is only logged if the card update applied.
- Hebrew UI: wrap "+N" in an LTR isolate (`ltr()` in `src/punch/api.js`, or `dir="ltr"`), or it renders as "N+".
- Alert SMS templates must stay within one billed segment (134 chars); names are clipped and a unit test enforces it.
- The privacy policy in `src/data/content.js` (`privacyPolicy`) is a draft pending legal review.
- sms4free status `-2`: a custom sender name needs a purchased package (free tier: only the registered number).
  `-6`: a sender number must first be verified by sending one message from https://www.sms4free.co.il/SendSMS.html.
  As of 2026-12-25 production `SMS_SENDER` is the registered number; switch to a name after buying a package.
