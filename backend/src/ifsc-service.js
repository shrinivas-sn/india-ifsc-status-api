'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SOURCE_NAME = 'razorpay/ifsc releases and published merger sheets';
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const NOTE = "Confirm with the payee's bank before sending money.";

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function createIfscService(options = {}) {
  const dataDir = options.dataDir ?? path.resolve(__dirname, '..', '..', 'data');
  const codesDir = path.join(dataDir, 'codes');
  const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));
  let mergersCache = null;
  const shardCache = new Map();

  function loadMergers() {
    if (!mergersCache) {
      mergersCache = JSON.parse(fs.readFileSync(path.join(dataDir, 'mergers.json'), 'utf8'));
    }
    return mergersCache;
  }

  function loadShard(prefix) {
    if (shardCache.has(prefix)) return shardCache.get(prefix);
    const shardPath = path.join(codesDir, `${prefix}.json`);
    if (!fs.existsSync(shardPath)) {
      shardCache.set(prefix, null);
      return null;
    }
    const parsed = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
    shardCache.set(prefix, parsed);
    return parsed;
  }

  function lookupIfsc(rawCode) {
    const code = String(rawCode ?? '').trim().toUpperCase();
    if (!IFSC_REGEX.test(code)) {
      throw new ApiError(
        400,
        'INVALID_IFSC',
        `Invalid IFSC format: "${rawCode}". Expected 11 characters matching [A-Z]{4}0[A-Z0-9]{6} (for example CORP0000208).`,
      );
    }

    const prefix = code.slice(0, 4);
    const shard = loadShard(prefix);
    const record = shard ? shard[code] : null;
    if (!record) {
      throw new ApiError(
        404,
        'UNKNOWN_IFSC',
        'Not in the releases or merger sheets checked. This does not mean the code is invalid.',
      );
    }

    const data = {
      ifsc: code,
      status: record.status,
      bank: record.bank ?? null,
      branch: record.branch ?? null,
      last_seen: record.last_seen ?? null,
      replaced_by: record.replaced_by ?? null,
      replacement_source: record.replacement_source ?? null,
      replacement_listed: record.replacement_listed ?? null,
      ...(Array.isArray(record.via) && record.via.length > 0 ? { via: record.via } : {}),
      note: NOTE,
    };

    return {
      data,
      meta: {
        count: 1,
        latest_release: meta.latest_release.tag,
        latest_release_date: meta.latest_release.published_at,
      },
    };
  }

  function getMergers() {
    const rows = loadMergers();
    return {
      data: rows,
      meta: {
        count: rows.length,
        sheet_pairs: meta.counts.sheet_pairs,
        latest_release: meta.latest_release.tag,
        note: NOTE,
      },
    };
  }

  function getMeta() {
    return {
      data: meta,
      meta: {
        count: 1,
        latest_release: meta.latest_release.tag,
        note: NOTE,
      },
    };
  }

  return {
    meta,
    lookupIfsc,
    getMergers,
    getMeta,
  };
}

module.exports = {
  ApiError,
  SOURCE_NAME,
  IFSC_REGEX,
  NOTE,
  createIfscService,
};
