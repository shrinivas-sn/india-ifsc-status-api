# India IFSC Status API

Free, keyless REST API checking whether an Indian IFSC code is still listed in `razorpay/ifsc` releases and returning sourced merger replacements from the six merger sheets published with that repository.

- **Portal & API:** https://india-ifsc-status-api.vercel.app
- **Auth:** None (keyless)
- **CORS:** `*`
- **Rate limit:** 100 requests per 15 minutes per IP address on each server instance

## Endpoints

- `GET /health` — operational status without loading shard files (`Cache-Control: no-store`)
- `GET /v1/ifsc/{code}` — returns `listed`, `replaced`, or `no_longer_listed` (case-insensitive)
- `GET /v1/mergers` — lists the six merger sheets and pair counts
- `GET /v1/meta` — latest release tag, releases compared, counts, and SHA-256 checksums

## Current dataset

- Latest `razorpay/ifsc` release: `v2.0.62` (2026-09-01)
- Releases compared: 23 releases since 2024-12-01
- Tracked codes: 202,883 (`listed`: 183,214, `replaced`: 14,446, `no_longer_listed`: 5,223)
- Merger sheet pairs: 14,446 (676 whose replacement is no longer listed)
- Shards: 265 bank-prefix JSON files under `data/codes/`

## Important notes

- Every data response includes `note`: `"Confirm with the payee's bank before sending money."`
- `no_longer_listed` does not prove a branch closed or merged; it only records the last release tag where the code appeared.
- Unknown codes return HTTP 404 (`UNKNOWN_IFSC`) with `"Not in the releases or merger sheets checked. This does not mean the code is invalid."`
- Heuristic replacements from branch name, MICR, or phone number are not provided.

## Local development

```bash
npm install
npm test
npm start
```

To rebuild data from `razorpay/ifsc`:

```bash
npm run ingest
```

To verify tests, frontend build, prerender, and SEO checks:

```bash
npm run verify
```

## Source & licence

Data comes from [`razorpay/ifsc`](https://github.com/razorpay/ifsc) releases (README states the dataset is under public domain) and the six merger CSV sheets published as release assets and wiki file uploads in that repository. Code in this repository is MIT licensed.

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-ifsc-status-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [27 more on the About page](https://india-ifsc-status-api.vercel.app/about#more-apis).
<!-- identity:end -->
