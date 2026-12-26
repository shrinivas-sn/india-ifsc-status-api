# Design Decisions — India IFSC Status API

## 2026-12-26 — Data model and sharding
- Shards stored as `data/codes/<first 4 letters>.json` keyed by uppercase IFSC code so each request reads only one bank-prefix shard instead of loading 202,883 codes into memory on every cold start.
- Status values are strictly `listed`, `replaced`, or `no_longer_listed`. A code that disappears from a newer release is kept as `no_longer_listed`, never deleted.
- Replacement chains follow at most 5 steps; if any step is absent from the latest release and has no further pair, `replacement_listed` is `false`.
- No heuristic matching (branch name, MICR, phone) is ever used; research showed branch-name matching produces wrong destinations.

## 2026-12-26 — Caching
- Per `PLAN.md` P-api, `vercel.json` does **not** set a blanket `Cache-Control` header on `/v1/(.*)` because Vercel applies route headers even to error responses (400/404/429/500). Instead, `backend/src/app.js` sets `Cache-Control: public, max-age=0, s-maxage=86400, stale-while-revalidate=604800` only on 200 responses, and `no-store` on `/health` and errors.

## 2026-12-26 — Portal visual identity
- Derived from Indian bank clearing ledger stationery, distinct from `india-major-ports-cargo-api`'s maritime navy/teal theme:
  - Background: warm ivory paper (`#f7f5f0`) with crisp white ledger cards (`#ffffff`) and subtle sand borders (`#d8d1c2`).
  - Ink & primary: deep slate-green (`#0f2922`) and bank emerald (`#0f5c45`) for `listed`.
  - Accents: muted brass (`#9e6b1e`) for kickers/notes, amber (`#a35208`) for `replaced`, crimson (`#8f1d1d`) for `no_longer_listed`.
  - Typography: `Space Grotesk` (display), `Inter` (body), `JetBrains Mono` (IFSC codes and JSON).
  - Compact single-row footer matching `portal-chrome` limits (byline, source/licence, About & contact, GitHub).

## 2026-12-26 — Merger sheets licence decision
- Owner approved proceeding ("yes legally whatever is needed go ahead") on 26/12/2026. The portal, `api.json`, and `README.md` attribute `razorpay/ifsc` (README: dataset is under public domain) and explicitly identify the six merger sheets published as release assets and wiki uploads of the same repository.
