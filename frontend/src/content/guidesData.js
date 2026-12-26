export const GUIDES = [
  {
    id: 'checking-retired-ifsc-codes',
    title: 'Check retired IFSC codes before a payout',
    summary: 'Distinguish listed, replaced, and no_longer_listed IFSC codes so payout forms do not silently fail or guess wrong branches.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Why a 404 lookup is not enough',
        paragraphs: [
          'Standard IFSC lookup services return only currently active codes or sometimes keep serving retired codes after a release drops them. When a vendor submits an old code like CORP0000208, a plain 404 gives no reason and no successor.',
          'The India IFSC Status API checks the code against 23 razorpay/ifsc releases published since December 2024 and six merger CSV sheets. It returns one of three explicit statuses: listed, replaced, or no_longer_listed.',
        ],
        code: {
          label: 'Check a replaced code',
          text: 'curl -s "{{BASE_URL}}/v1/ifsc/CORP0000208"',
        },
      },
      {
        heading: 'Handling no_longer_listed safely',
        paragraphs: [
          'A code can leave a release because of a bank merger, branch closure, or renumbering. The status no_longer_listed reports only the last release tag holding the code, such as SGBA0000123 last seen in v2.0.48. It does not prove a branch closed.',
          'Never auto-substitute a code from branch name, MICR, or phone number matching. Research showed branch-name matching produces wrong destinations.',
        ],
        code: {
          label: 'Check a dropped rural bank code',
          text: 'curl -s "{{BASE_URL}}/v1/ifsc/SGBA0000123"',
        },
      },
    ],
  },
  {
    id: 'following-merger-replacement-chains',
    title: 'Bank merger sheets and unlisted replacements',
    summary: 'Read all six included merger sheets and check replacement_listed before presenting a successor IFSC code to users.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Listing the six merger sheets',
        paragraphs: [
          'The dataset includes 14,446 distinct old-to-new pairs across Oriental Bank of Commerce (to PNB), Corporation Bank (to Union Bank), Lakshmi Vilas Bank (to DBS), Andhra Bank (to Union Bank), Syndicate Bank (to Canara Bank), and United Bank of India (to PNB).',
          'Query /v1/mergers to inspect each sheet URL, pair count, and how many successor codes are themselves no longer listed.',
        ],
        code: {
          label: 'Fetch merger summary',
          text: 'curl -s "{{BASE_URL}}/v1/mergers"',
        },
      },
      {
        heading: 'Why replacement_listed matters',
        paragraphs: [
          'Across the six sheets, 676 replacement codes no longer appear in v2.0.62. Always inspect replacement_listed before showing a replacement code to a payer, and always prompt them to confirm with the payee bank before sending money.',
          'You can also verify a known listed successor directly, such as PUNB0168510.',
        ],
        code: {
          label: 'Verify a replacement code is listed',
          text: 'curl -s "{{BASE_URL}}/v1/ifsc/PUNB0168510"',
        },
      },
    ],
  },
  {
    id: 'error-handling-and-metadata',
    title: 'IFSC error handling and release tracking',
    summary: 'Handle 400 INVALID_IFSC, 404 UNKNOWN_IFSC, and release freshness checks using /v1/meta.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Separating bad syntax from unknown codes',
        paragraphs: [
          'Inputs are upper-cased before validation. Strings that do not match 11 characters ([A-Z]{4}0[A-Z0-9]{6}) return HTTP 400 with code INVALID_IFSC. Well-formed codes absent from the checked releases and sheets return HTTP 404 with code UNKNOWN_IFSC — which explicitly does not mean the code is invalid.',
          'Error responses carry Cache-Control: no-store so bad or temporary responses are not cached at the edge.',
        ],
        code: {
          label: 'Verify a well-formed sheet lookup',
          text: 'curl -s "{{BASE_URL}}/v1/ifsc/ANDB0000001"',
        },
      },
      {
        heading: 'Tracking dataset freshness',
        paragraphs: [
          'Check /v1/meta to see the latest razorpay/ifsc release tag, every release compared since December 2024, shard counts, and SHA-256 input checksums. The API does not provide live IMPS/NEFT/RTGS capability flags or bank addresses.',
        ],
        code: {
          label: 'Fetch dataset metadata',
          text: 'curl -s "{{BASE_URL}}/v1/meta"',
        },
      },
    ],
  },
];
