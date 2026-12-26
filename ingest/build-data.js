'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT_DIR, 'ingest', 'cache');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CODES_DIR = path.join(DATA_DIR, 'codes');

const RELEASES_API = 'https://api.github.com/repos/razorpay/ifsc/releases?per_page=100';
const SINCE_DATE = '2024-12-01T00:00:00Z';
const IFSC_RE = /[A-Z]{4}0[A-Z0-9]{6}/g;

const MERGER_SHEETS = [
  {
    id: 'PUNB-ORBC',
    merged_bank: 'Oriental Bank of Commerce',
    acquirer: 'Punjab National Bank',
    mergedPrefix: 'ORBC',
    acquirerPrefix: 'PUNB',
    url: 'https://github.com/razorpay/ifsc/releases/download/1.5.7/PUNB-ORBC-merger.csv',
  },
  {
    id: 'UBIN-CORP',
    merged_bank: 'Corporation Bank',
    acquirer: 'Union Bank of India',
    mergedPrefix: 'CORP',
    acquirerPrefix: 'UBIN',
    url: 'https://github.com/razorpay/ifsc/releases/download/1.5.7/corp-ubin.csv',
  },
  {
    id: 'DBSS-LAVB',
    merged_bank: 'Lakshmi Vilas Bank',
    acquirer: 'DBS Bank India',
    mergedPrefix: 'LAVB',
    acquirerPrefix: 'DBSS',
    url: 'https://github.com/razorpay/ifsc/releases/download/v2.0.6/LAVB-DBSS.csv',
  },
  {
    id: 'UBIN-ANDB',
    merged_bank: 'Andhra Bank',
    acquirer: 'Union Bank of India',
    mergedPrefix: 'ANDB',
    acquirerPrefix: 'UBIN',
    url: 'https://github.com/razorpay/ifsc/files/9307332/ANDB-UBIN.csv',
  },
  {
    id: 'CNRB-SYNB',
    merged_bank: 'Syndicate Bank',
    acquirer: 'Canara Bank',
    mergedPrefix: 'SYNB',
    acquirerPrefix: 'CNRB',
    url: 'https://github.com/razorpay/ifsc/files/9307335/SYNB-CNRB.csv',
  },
  {
    id: 'PUNB-UTBI',
    merged_bank: 'United Bank of India',
    acquirer: 'Punjab National Bank',
    mergedPrefix: 'UTBI',
    acquirerPrefix: 'PUNB',
    url: 'https://github.com/razorpay/ifsc/files/9307422/UTBI-PUNB.csv',
  },
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function parseIfscCsv(csvText) {
  const lines = csvText.split(/\r?\n/);
  if (lines.length === 0) return [];
  const header = parseCsvLine(lines[0]).map((h) => h.trim().toUpperCase());
  const bankIdx = header.indexOf('BANK');
  const ifscIdx = header.indexOf('IFSC');
  const branchIdx = header.indexOf('BRANCH');
  if (ifscIdx === -1) {
    throw new Error(`IFSC.csv missing IFSC column. Header: ${lines[0]}`);
  }
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw || !raw.trim()) continue;
    const cols = parseCsvLine(raw);
    const ifsc = (cols[ifscIdx] || '').trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) continue;
    rows.push({
      ifsc,
      bank: bankIdx >= 0 ? (cols[bankIdx] || '').trim() : '',
      branch: branchIdx >= 0 ? (cols[branchIdx] || '').trim() : '',
    });
  }
  return rows;
}

function parseMergerSheet(csvText, meta = {}) {
  const lines = csvText.split(/\r?\n/);
  const pairs = [];
  const seen = new Set();
  for (const raw of lines) {
    if (!raw || !raw.trim()) continue;
    const matches = raw.toUpperCase().match(IFSC_RE);
    if (!matches || matches.length < 2) continue;
    let oldCode = matches[0];
    let newCode = matches[1];
    if (oldCode === newCode) continue;
    if (
      meta.mergedPrefix &&
      meta.acquirerPrefix &&
      oldCode.startsWith(meta.acquirerPrefix) &&
      newCode.startsWith(meta.mergedPrefix)
    ) {
      [oldCode, newCode] = [newCode, oldCode];
    }
    if (seen.has(oldCode)) continue;
    seen.add(oldCode);
    pairs.push({ oldCode, newCode });
  }
  return pairs;
}

function resolveChain(oldCode, pairMap, listedSet, maxSteps = 5) {
  const first = pairMap.get(oldCode);
  if (!first) {
    return {
      replaced_by: null,
      replacement_source: null,
      replacement_listed: null,
    };
  }

  let current = first.newCode;
  const source = first.source;
  const visited = new Set([oldCode, current]);
  const via = [];

  for (let step = 1; step < maxSteps; step++) {
    if (listedSet.has(current)) break;
    const next = pairMap.get(current);
    if (!next || visited.has(next.newCode)) break;
    via.push(current);
    visited.add(next.newCode);
    current = next.newCode;
  }

  const out = {
    replaced_by: current,
    replacement_source: source,
    replacement_listed: listedSet.has(current),
  };
  if (via.length > 0) out.via = via;
  return out;
}

function buildDataset({ releases, sheets, previousCodes = {} }) {
  // Sort releases chronologically (oldest -> newest)
  const ordered = [...releases].sort((a, b) => a.published_at.localeCompare(b.published_at));
  if (ordered.length === 0) {
    throw new Error('At least one release is required');
  }
  const latest = ordered[ordered.length - 1];

  const codes = {};
  for (const [code, entry] of Object.entries(previousCodes)) {
    codes[code] = {
      status: 'no_longer_listed',
      bank: entry.bank ?? null,
      branch: entry.branch ?? null,
      last_seen: entry.last_seen ?? null,
      replaced_by: entry.replaced_by ?? null,
      replacement_source: entry.replacement_source ?? null,
      replacement_listed: entry.replacement_listed ?? null,
      ...(entry.via ? { via: entry.via } : {}),
    };
  }

  for (const rel of ordered) {
    const rows = parseIfscCsv(rel.csvText);
    for (const r of rows) {
      codes[r.ifsc] = {
        status: 'no_longer_listed',
        bank: r.bank || null,
        branch: r.branch || null,
        last_seen: rel.tag,
        replaced_by: null,
        replacement_source: null,
        replacement_listed: null,
      };
    }
  }

  const latestRows = parseIfscCsv(latest.csvText);
  const listedSet = new Set();
  for (const r of latestRows) {
    listedSet.add(r.ifsc);
    codes[r.ifsc] = {
      status: 'listed',
      bank: r.bank || null,
      branch: r.branch || null,
      last_seen: latest.tag,
      replaced_by: null,
      replacement_source: null,
      replacement_listed: null,
    };
  }

  const pairMap = new Map();
  const mergersOut = [];
  for (const sheet of sheets) {
    const pairs = parseMergerSheet(sheet.csvText, sheet);
    let replacementsUnlisted = 0;
    for (const p of pairs) {
      if (!pairMap.has(p.oldCode)) {
        pairMap.set(p.oldCode, { newCode: p.newCode, source: sheet.url });
      }
      if (!listedSet.has(p.newCode)) replacementsUnlisted++;
    }
    mergersOut.push({
      id: sheet.id,
      merged_bank: sheet.merged_bank,
      acquirer: sheet.acquirer,
      sheet_url: sheet.url,
      pair_count: pairs.length,
      replacements_no_longer_listed: replacementsUnlisted,
    });
  }

  for (const [oldCode] of pairMap.entries()) {
    if (listedSet.has(oldCode)) continue;
    const prev = codes[oldCode];
    const chain = resolveChain(oldCode, pairMap, listedSet, 5);
    codes[oldCode] = {
      status: 'replaced',
      bank: prev?.bank ?? null,
      branch: prev?.branch ?? null,
      last_seen: prev?.last_seen ?? null,
      ...chain,
    };
  }

  const counts = {
    total: 0,
    listed: 0,
    replaced: 0,
    no_longer_listed: 0,
    sheet_pairs: mergersOut.reduce((s, m) => s + m.pair_count, 0),
    replacements_no_longer_listed: 0,
  };
  for (const entry of Object.values(codes)) {
    counts.total++;
    counts[entry.status]++;
    if (entry.status === 'replaced' && entry.replacement_listed === false) {
      counts.replacements_no_longer_listed++;
    }
  }

  return {
    codes,
    mergers: mergersOut,
    counts,
    latest,
    releasesCompared: ordered.map((r) => ({ tag: r.tag, published_at: r.published_at })),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return fs.readFileSync(destPath);
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const headers = { 'User-Agent': 'india-ifsc-status-api-ingest/1.0' };
      if (process.env.GITHUB_TOKEN && url.includes('api.github.com')) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }
      const res = await fetch(url, { headers });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(destPath, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        console.warn(`Retry ${attempt}/2 after failure on ${url}: ${err.message}`);
        await sleep(30000);
      }
    }
  }
  throw lastErr;
}

function loadPreviousCodes() {
  const prev = {};
  if (!fs.existsSync(CODES_DIR)) return prev;
  for (const file of fs.readdirSync(CODES_DIR)) {
    if (!file.endsWith('.json')) continue;
    const shard = JSON.parse(fs.readFileSync(path.join(CODES_DIR, file), 'utf8'));
    Object.assign(prev, shard);
  }
  return prev;
}

async function main() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.mkdirSync(CODES_DIR, { recursive: true });

  const relRes = await fetch(RELEASES_API, {
    headers: {
      'User-Agent': 'india-ifsc-status-api-ingest/1.0',
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
  });
  if (!relRes.ok) {
    throw new Error(`Failed to fetch releases list: HTTP ${relRes.status}`);
  }
  const allReleases = await relRes.json();
  const targetReleases = allReleases.filter((r) => {
    if (r.draft || r.prerelease) return false;
    if (r.published_at < SINCE_DATE) return false;
    return r.assets.some((a) => a.name === 'IFSC.csv');
  });

  // Always include the absolute latest release even if somehow older
  if (targetReleases.length === 0) {
    const newest = allReleases.find((r) => !r.draft && !r.prerelease && r.assets.some((a) => a.name === 'IFSC.csv'));
    if (newest) targetReleases.push(newest);
  }

  console.log(`Downloading/reading ${targetReleases.length} razorpay/ifsc releases since ${SINCE_DATE.slice(0, 10)}...`);
  const inputs = [];
  const releases = [];
  for (const r of targetReleases) {
    const asset = r.assets.find((a) => a.name === 'IFSC.csv');
    const cacheFile = path.join(CACHE_DIR, `IFSC-${r.tag_name}.csv`);
    const buf = await fetchWithRetry(asset.browser_download_url, cacheFile);
    inputs.push({
      kind: 'release',
      tag: r.tag_name,
      published_at: r.published_at,
      url: asset.browser_download_url,
      bytes: buf.length,
      sha256: sha256(buf),
    });
    releases.push({
      tag: r.tag_name,
      published_at: r.published_at,
      csvText: buf.toString('utf8'),
    });
  }

  console.log(`Downloading/reading ${MERGER_SHEETS.length} merger sheets...`);
  const sheets = [];
  const missingSheets = [];
  for (const s of MERGER_SHEETS) {
    const cacheFile = path.join(CACHE_DIR, `sheet-${s.id}.csv`);
    try {
      const buf = await fetchWithRetry(s.url, cacheFile);
      inputs.push({
        kind: 'merger_sheet',
        id: s.id,
        url: s.url,
        bytes: buf.length,
        sha256: sha256(buf),
      });
      sheets.push({ ...s, csvText: buf.toString('utf8') });
    } catch (err) {
      console.error(`Failed to fetch merger sheet ${s.id}: ${err.message}`);
      missingSheets.push({ id: s.id, url: s.url, error: err.message });
    }
  }

  const previousCodes = loadPreviousCodes();
  const { codes, mergers, counts, latest, releasesCompared } = buildDataset({
    releases,
    sheets,
    previousCodes,
  });

  // Shard by first 4 characters
  const shards = new Map();
  for (const [code, entry] of Object.entries(codes)) {
    const prefix = code.slice(0, 4);
    if (!shards.has(prefix)) shards.set(prefix, {});
    shards.get(prefix)[code] = entry;
  }

  // Write deterministic sorted JSON shards
  for (const existing of fs.readdirSync(CODES_DIR)) {
    if (existing.endsWith('.json')) fs.unlinkSync(path.join(CODES_DIR, existing));
  }
  const shardPrefixes = [...shards.keys()].sort();
  let maxShardBytes = 0;
  let maxShardName = '';
  for (const prefix of shardPrefixes) {
    const obj = shards.get(prefix);
    const sorted = {};
    for (const k of Object.keys(obj).sort()) sorted[k] = obj[k];
    const json = JSON.stringify(sorted);
    const filePath = path.join(CODES_DIR, `${prefix}.json`);
    fs.writeFileSync(filePath, json, 'utf8');
    if (json.length > maxShardBytes) {
      maxShardBytes = json.length;
      maxShardName = `${prefix}.json`;
    }
  }

  const fetchedAt = new Date().toISOString();
  const meta = {
    name: 'India IFSC Status API',
    latest_release: {
      tag: latest.tag,
      published_at: latest.published_at,
    },
    releases_compared: releasesCompared,
    latest_fetched_at: fetchedAt,
    fetched_date: fetchedAt.slice(0, 10),
    counts: {
      ...counts,
      mergers: mergers.length,
      shards: shardPrefixes.length,
    },
    max_shard: { file: maxShardName, bytes: maxShardBytes },
    missing_sheets: missingSheets,
    inputs,
    source: {
      name: 'razorpay/ifsc releases and published merger sheets',
      url: 'https://github.com/razorpay/ifsc',
      license: 'Dataset under public domain per razorpay/ifsc README; includes the six merger CSV sheets published as release assets and wiki uploads of the same repository.',
    },
    note: 'Confirm with the payee\'s bank before sending money.',
  };

  fs.writeFileSync(path.join(DATA_DIR, 'mergers.json'), JSON.stringify(mergers, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

  console.log('Ingest complete:', JSON.stringify(counts));
  console.log(`Shards written: ${shardPrefixes.length} (largest: ${maxShardName} = ${(maxShardBytes / 1024).toFixed(1)} KB)`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  MERGER_SHEETS,
  parseCsvLine,
  parseIfscCsv,
  parseMergerSheet,
  resolveChain,
  buildDataset,
};
