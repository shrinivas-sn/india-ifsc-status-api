export const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/v1/ifsc/{code}',
    summary: 'Return whether an IFSC code is listed, replaced, or no_longer_listed, plus its sourced replacement when a merger sheet names one.',
    query: 'Path parameter: code (11-character IFSC, case-insensitive).',
    params: [],
    example: '/v1/ifsc/CORP0000208',
  },
  {
    method: 'GET',
    path: '/v1/mergers',
    summary: 'List the six bank merger sheets included in this dataset with acquirer, merged bank, sheet URL, and pair counts.',
    query: 'No query parameters.',
    params: [],
    example: '/v1/mergers',
  },
  {
    method: 'GET',
    path: '/v1/meta',
    summary: 'Return dataset metadata including the latest release tag, releases compared, counts, and SHA-256 input hashes.',
    query: 'No query parameters.',
    params: [],
    example: '/v1/meta',
  },
  {
    method: 'GET',
    path: '/health',
    summary: 'Check operational status without loading IFSC shard files.',
    query: 'No query parameters.',
    params: [],
    example: '/health',
  },
];
