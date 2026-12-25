# cafe_hadibur

The Café Hadibur website (React + Vite, Hebrew/RTL) and its digital punch card.

| Path | What |
|---|---|
| `/` | Website (content in `src/data/content.js`, images: see `IMAGES.md`) |
| `/card` | Customer punch card (SMS login, 9 punches → 10th coffee free) |
| `/staff` | Staff register (PIN login) and owner area (employees, log, SMS, printable QR sign) |
| `/api/*` | Cloudflare Worker (`server/worker.js`) backed by D1 |

## Local development

Requires Node 22+ (see `.node-version`) and Python 3 (owner-setup script only).

```bash
npm install
cp .dev.vars.example .dev.vars          # local secrets; SMS_DRY_RUN=1 prints codes to the log
npm run db:migrate:local                 # create the local D1 schema
PIN_PEPPER=dev-pin-pepper-change-me python3 scripts/create_owner.py --name "איציק" --pin 111111 --out /tmp/owner.sql
npx wrangler d1 execute cafe-hadibur-punch --local --file /tmp/owner.sql
```

Run it either way:

- **Production-like:** `npm run build && npm run dev:api` → http://localhost:8788 (Worker + built pages).
- **UI hot reload:** `npm run dev:api` in one terminal and `npm run dev` in another → http://localhost:5173 (`/api` is proxied to 8788).

With `SMS_DRY_RUN=1` the SMS code appears in the `wrangler dev` output instead of being sent.

## Tests

```bash
npm test
```

## Deploy

Cloudflare **Workers Builds** (Worker `cafe-hadibur`) builds every push: `main` runs `npx wrangler deploy`,
other branches run `npx wrangler versions upload`. Configuration lives in `wrangler.jsonc`.

One-time production setup for the punch card (in this order, before merging it to `main`):

1. ~~`npx wrangler d1 create cafe-hadibur-punch`~~ done; its `database_id` is in `wrangler.jsonc`.
2. ~~`npm run db:migrate:remote`~~ done (2026-12-25).
3. ~~Secrets~~ done (2026-12-25; `npx wrangler secret put <NAME>` to change one): `SMS4FREE_KEY`, `SMS4FREE_USER`, `SMS4FREE_PASS`, `SMS_SENDER`,
   `ALERT_PHONE`, `PIN_PEPPER`, `OTP_PEPPER` (peppers: `openssl rand -hex 32`; never change `PIN_PEPPER` afterwards).
4. ~~Create Itzik's owner account~~ done (2026-12-25). The production `PIN_PEPPER` exists only as a Cloudflare secret,
   so further staff accounts are added from `/staff` → "עובדים". (Recovery if every owner PIN is lost: set a new
   `PIN_PEPPER` secret, which invalidates all PINs, and re-run `scripts/create_owner.py` with it.)
5. Print the counter sign from `/staff` → "SMS ושלט", opened on the final domain.
