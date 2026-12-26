'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const CODES_DIR = path.join(DATA_DIR, 'codes');

function readCode(code) {
  const prefix = code.slice(0, 4);
  const shardPath = path.join(CODES_DIR, `${prefix}.json`);
  assert.equal(fs.existsSync(shardPath), true, `Missing shard for ${prefix}`);
  const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
  return shard[code];
}

test('known merger replacements match the six razorpay/ifsc sheets', () => {
  const expected = [
    ['ORBC0101685', 'PUNB0168510'],
    ['CORP0000208', 'UBIN0902080'],
    ['LAVB0000799', 'DBSS0IN0799'],
    ['ANDB0000001', 'UBIN0800015'],
    ['SYNB0000100', 'CNRB0010100'],
    ['UTBI0HTSL52', 'PUNB0210320'],
  ];

  for (const [oldCode, newCode] of expected) {
    const entry = readCode(oldCode);
    assert.ok(entry, `Expected record for ${oldCode}`);
    assert.equal(entry.status, 'replaced', `Expected ${oldCode} to be replaced`);
    assert.equal(entry.replaced_by, newCode, `Expected ${oldCode} -> ${newCode}`);
    assert.ok(entry.replacement_source, `Expected replacement_source for ${oldCode}`);
    assert.equal(typeof entry.replacement_listed, 'boolean');
  }
});

test('SGBA0000123 is no_longer_listed with a last_seen release tag', () => {
  const entry = readCode('SGBA0000123');
  assert.ok(entry, 'Expected record for SGBA0000123');
  assert.equal(entry.status, 'no_longer_listed');
  assert.equal(entry.replaced_by, null);
  assert.ok(entry.last_seen && /^v?\d+\.\d+/.test(entry.last_seen), `Unexpected last_seen: ${entry.last_seen}`);
});

test('mergers.json and meta.json record six sheets totaling 14,446 pairs', () => {
  const mergers = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'mergers.json'), 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'meta.json'), 'utf8'));

  assert.equal(mergers.length, 6);
  const totalPairs = mergers.reduce((sum, m) => sum + m.pair_count, 0);
  assert.equal(totalPairs, 14446);
  assert.equal(meta.counts.sheet_pairs, 14446);
  assert.ok(meta.latest_release?.tag);
  assert.ok(meta.latest_release?.published_at);
  assert.ok(Array.isArray(meta.releases_compared) && meta.releases_compared.length >= 10);
  assert.ok(Array.isArray(meta.inputs) && meta.inputs.length >= 7);
  for (const inp of meta.inputs) {
    assert.match(inp.sha256, /^[a-f0-9]{64}$/);
  }
});

test('no code entry uses invalid status values and shards match 4-letter prefix', () => {
  const files = fs.readdirSync(CODES_DIR).filter((f) => f.endsWith('.json'));
  assert.ok(files.length > 50, `Expected many bank prefix shards, got ${files.length}`);
  const allowed = new Set(['listed', 'replaced', 'no_longer_listed']);
  for (const file of files) {
    const prefix = file.replace(/\.json$/, '');
    assert.match(prefix, /^[A-Z0-9]{4}$/);
    const shard = JSON.parse(fs.readFileSync(path.join(CODES_DIR, file), 'utf8'));
    for (const [code, row] of Object.entries(shard)) {
      assert.equal(code.slice(0, 4), prefix);
      assert.ok(allowed.has(row.status), `Invalid status for ${code}: ${row.status}`);
    }
  }
});
