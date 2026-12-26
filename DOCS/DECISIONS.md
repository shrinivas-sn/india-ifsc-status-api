# Design Decisions — India IFSC Status API

## 2026-12-26 — Data model and sharding
- Shards stored as `data/codes/<first 4 letters>.json` keyed by uppercase IFSC code so each request reads only one bank-prefix shard instead of loading ~185k codes into memory on every cold start.
- Status values are strictly `listed`, `replaced`, or `no_longer_listed`. A code that disappears from a newer release is kept as `no_longer_listed`, never deleted.
- Replacement chains follow at most 5 steps; if any step is absent from the latest release and has no further pair, `replacement_listed` is `false`.
- No heuristic matching (branch name, MICR, phone) is ever used; research showed branch-name matching produces wrong destinations.

## 2026-12-26 — Caching
- Per `PLAN.md` P-api, `vercel.json` does **not** set a blanket `Cache-Control` header on `/v1/(.*)` because Vercel applies route headers even to error responses (400/404/429/500). Instead, `backend/src/app.js` sets `Cache-Control: public, max-age=0, s-maxage=86400, stale-while-revalidate=604800` only on 200 responses, and `no-store` on `/health` and errors.
