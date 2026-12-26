# Old IFSC Code Checker API

Read only. No branch, commit, PR or deploy.

## Verdict

**Go, for a narrower first version.** Answer "is this code still listed, and what replaced it?". Give a replacement only where a source states it. Never guess.

Score by your rules.json: **16/21** (gap 2x3, demand 3x2, data quality 1x2, small scope 1, cron-able 1). Same as your two ready ideas. Scores are my judgement; dedupe and prescreen scripts did not run (their site is out of reach from here).

## Hard gates

| Gate | Result |
|---|---|
| Licence on the path used | Pass for razorpay/ifsc data: README says "The dataset itself is under public domain" (code is MIT). The merger sheets are release attachments of the same repo; whether the statement covers them is not spelled out. Bank PDFs: see below |
| No rival serves it well | Pass: none seen |
| Three real records | Pass: ORBC0101685 to PUNB0168510; CORP0000208 to UBIN0902080; LAVB0000799 to DBSS0IN0799 |

## What the data shows

- Releases up to v2.0.48 (09/2025) still hold codes that the current release (v2.0.62, 01/09/2026) has dropped. So retired codes can be found by comparing releases.
- 5,223 codes appear in releases from 12/2024 to 09/2025 but not in the current one. Not all are mergers: some are closed or renumbered branches.
- Four merged rural banks account for 1,770 of them (by bank name in the 09/2025 release): Karnataka Vikas Grameena, Andhra Pragathi, Andhra Pradesh Grameena Vikas, Saurashtra.
- 01/05/2025: 26 rural banks were merged into 11 (from a news list). In the other states I saw no large block of removed branch codes.

## Replacement sources

| Merger | Replacement | Source | Can we use it? |
|---|---|---|---|
| Oriental Bank to PNB | 2,370 branch pairs | razorpay release sheet | yes (see licence row) |
| Corporation to Union | 2,509 pairs | razorpay release sheet | yes (same) |
| Lakshmi Vilas to DBS | 563 pairs | razorpay release sheet | yes (same) |
| Andhra, Syndicate, United | sheets listed on the wiki | GitHub attachment | not opened: this session cannot download them |
| State Bank associates, Allahabad | bank lists linked on the wiki | bank sites | not opened |
| Karnataka (KVGB to PKGB) | 644 branch pairs | bank PDF | **no**: disclaimer says "You may not copy, reproduce ... publish, enter in to a database" except personal non-commercial use |
| Andhra Pradesh Grameena | one code for all: UBIN0CG7999 (13/10/2025) | bank advisory | fact with a link; site terms not read |
| Uttar Pradesh, ex-Aryavart | one code: BARB0BUPGBX (23/09/2025) | bank FAQ | fact with a link; site terms not read |
| Gujarat (ex-Saurashtra) | BARB0BGGBXX | third-party site only | not confirmed by the bank |
| Telangana (ex-APGV) | own TGRB codes, per branch | no list found | no |
| Rajasthan | current branch list only, no old codes | bank PDF | not needed |

## Are the old sheets still right?

| Sheet | Old codes still listed | Replacement still listed |
|---|---|---|
| Oriental/PNB | 0 of 2,370 | 2,370 |
| Corporation/Union | 0 of 2,509 | 2,210 (299 since retired) |
| Lakshmi Vilas/DBS | 0 of 563 | 487 |

So a replacement must itself be checked, and followed or flagged if retired.

## Can new codes be matched automatically?

Tested on 241 rows of the Karnataka list, used only as a check and not kept in the project.

- Branch name match: 170 right, **2 wrong**, 69 no answer.
- MICR and phone matching: no answers.
- Conclusion: a guessed mapping would send money to the wrong branch in some cases. Do not offer it.

## Rivals, tried in a browser

| Code | ifsc.razorpay.com | api.dharun.dev |
|---|---|---|
| KVGB0002000 | not found | not found |
| APGB0001000 | not found | not tried |
| ANDB0000001 | not found | not tried |
| CORP0000208 (in razorpay's own sheet) | not found | not tried |
| SGBA0000123 | **returns the old branch as working** | not found |
| SGBA0000411 | **returns the old branch as working** | not tried |

SGBA codes are not in any release from v2.0.50 on, yet razorpay's live service still answers with NEFT and RTGS true.

Earlier searches of GitHub and the web showed no old-to-new API. razorpay's wiki keeps sheets for past mergers and none for 2025.

## Demand

- Hans India, 30/03/2026: rural bank codes changed in Telangana, outdated details were uploaded and loan-waiver transfers were rejected; officials said over 7,000 farmers in Nalgonda. https://www.thehansindia.com/telangana/technical-glitches-in-ifsc-codes-stall-dbt-payments-in-nalgonda-1060993
- Uttar Pradesh Gramin Bank FAQ: transfers with old details will be declined.
- razorpay's FAQ: "We publish a merger sheet (if possible) to help map older IFSCs to new ones."

## First version

- `GET /v1/ifsc/{code}`: `listed`, `no_longer_listed` (with last release seen) or `replaced` (with new code, source and date).
- `GET /v1/mergers`: bank-level list with the bank's own notice link.
- Data: build step diffs razorpay releases and merges the three sheets. Keep your own snapshots in case history is removed.
- Current codes can be cross-checked against RBI's NEFT list (dated 15/12/2026 on https://www.rbi.org.in/scripts/neft.aspx; same RBI reuse terms as before).
- Weekly scheduled job: new release, new diff.

## Edge cases

- "No longer listed" does not prove a merger. Say only what is known.
- Banks may accept old codes for a while. The Andhra Pradesh advisory says IMPS and NACH are accepted for a time but NEFT and RTGS are declined.
- One code for a whole bank loses the branch. Say so in the answer.
- Data still shows old bank names on shared codes (UBIN0CG7999 is labelled Chaitanya Godavari Grameena Bank).
- Chains: old to new to newer.
- Never present an answer as permission to pay. Ask the payer to confirm with the payee's bank.

## To widen it later (each needs your yes, as it reaches someone)

- Ask Karnataka Grameena Bank for permission to publish its mapping.
- Ask razorpay whether "public domain" covers the merger sheets.

## Verified on the owner's PC, 26/12/2026
This section wins where it differs from the text above (written in a cloud session).

- All six merger sheets download without login and parse: PNB/Oriental 2,370, Union/Corporation 2,509, DBS/Lakshmi Vilas 563, Union/Andhra 2,874, Canara/Syndicate 4,136, PNB/United 1,994. Total 14,446 pairs, 14,446 distinct old codes, 0 conflicts.
- No old code in any sheet is listed in release v2.0.62. Replacements no longer listed: Union/Corporation 299, DBS/LVB 76, Union/Andhra 295, Canara/Syndicate 6, others 0.
- v2.0.48 (178,472 codes) against v2.0.62 (183,214): 4,434 codes gone.
- Licence, razorpay/ifsc README: "The code in this repository is licensed under the MIT License. ... The dataset itself is under public domain." Whether this covers the six merger sheets is not stated (three are release assets, three are wiki file uploads). Owner to accept this before publishing.

Sheet URLs (base `https://github.com/razorpay/ifsc/`): `releases/download/1.5.7/PUNB-ORBC-merger.csv`, `releases/download/1.5.7/corp-ubin.csv`, `releases/download/v2.0.6/LAVB-DBSS.csv`, `files/9307332/ANDB-UBIN.csv`, `files/9307335/SYNB-CNRB.csv`, `files/9307422/UTBI-PUNB.csv`. Wiki page: `wiki/List-of-Bank-Mergers-and-Closures`.

## Competitor search
| Source and query | Result |
|---|---|
| GitHub repos: "old ifsc new ifsc", "ifsc merger", "ifsc merged bank api" | 0 results each |
| npm: same three | lookup and validator packages only, no old-to-new |
| PyPI: old-ifsc, ifsc, ifsc-converter (by name) | 404 |
| Hugging Face datasets: same three | 0 |
| public-apis README, "ifsc" | Razorpay IFSC only |
| Web: "old IFSC code to new IFSC code API after bank merger free"; "RapidAPI OR Postman old IFSC new IFSC lookup API" | bank pages, news, general lookup APIs |
| RapidAPI, Postman, Kaggle site search; data.gov.in | not searched directly |

| Competitor | Free | Retired code CORP0000208 | SGBA0000123 |
|---|---|---|---|
| ifsc.razorpay.com | yes, keyless | 404 | returns it as working |
| api.dharun.dev/v1/ifsc | yes, keyless | 404 | 404 |
| ifsclookup.in/api/ifsc | yes | 404 | 404 |

Criterion 2: pass (differentiator: says a code is retired and gives the sourced replacement). Dedupe gate: flagged `business-identifier-validator` (0.86), which validates GSTIN/PAN/CIN/UDYAM formats only, so not the same idea. Prescreen: ask-user (1, 2, 5 unsure). Verdict: go, 16/21.
