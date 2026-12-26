'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseCsvLine,
  parseMergerSheet,
  resolveChain,
  buildDataset,
} = require('../ingest/build-data');

test('parseCsvLine handles quoted fields with commas and escaped quotes', () => {
  const row = parseCsvLine('"STATE BANK OF INDIA",SBIN0000001,"MAIN BRANCH, ""FORT""",MUMBAI');
  assert.deepEqual(row, [
    'STATE BANK OF INDIA',
    'SBIN0000001',
    'MAIN BRANCH, "FORT"',
    'MUMBAI',
  ]);
});

test('parseMergerSheet extracts old/new IFSC pairs with or without header', () => {
  const withHeader = [
    'old_ifsc,new_ifsc,note',
    'ORBC0101685,PUNB0168510,merged branch',
    'invalid,row',
  ].join('\n');
  const pairs1 = parseMergerSheet(withHeader, { mergedPrefix: 'ORBC', acquirerPrefix: 'PUNB' });
  assert.deepEqual(pairs1, [{ oldCode: 'ORBC0101685', newCode: 'PUNB0168510' }]);

  const reversedCols = 'PUNB0168510,ORBC0101685\n';
  const pairs2 = parseMergerSheet(reversedCols, { mergedPrefix: 'ORBC', acquirerPrefix: 'PUNB' });
  assert.deepEqual(pairs2, [{ oldCode: 'ORBC0101685', newCode: 'PUNB0168510' }]);
});

test('resolveChain follows up to 5 steps and stops on cycles', () => {
  const listedSet = new Set(['CCCC0000003']);
  const pairMap = new Map([
    ['AAAA0000001', { newCode: 'BBBB0000002', source: 'sheet-1' }],
    ['BBBB0000002', { newCode: 'CCCC0000003', source: 'sheet-2' }],
  ]);
  const res = resolveChain('AAAA0000001', pairMap, listedSet, 5);
  assert.equal(res.replaced_by, 'CCCC0000003');
  assert.equal(res.replacement_listed, true);
  assert.deepEqual(res.via, ['BBBB0000002']);

  // Unlisted terminal replacement
  const unlistedRes = resolveChain(
    'AAAA0000001',
    new Map([['AAAA0000001', { newCode: 'DDDD0000004', source: 'sheet-1' }]]),
    listedSet,
    5,
  );
  assert.equal(unlistedRes.replaced_by, 'DDDD0000004');
  assert.equal(unlistedRes.replacement_listed, false);
  assert.equal(unlistedRes.via, undefined);

  // Cycle protection
  const cycleMap = new Map([
    ['AAAA0000001', { newCode: 'BBBB0000002', source: 's1' }],
    ['BBBB0000002', { newCode: 'AAAA0000001', source: 's2' }],
  ]);
  const cycleRes = resolveChain('AAAA0000001', cycleMap, new Set(), 5);
  assert.equal(cycleRes.replacement_listed, false);
});

test('a code present in previous data and absent from a new fixture release becomes no_longer_listed', () => {
  const previousCodes = {
    TEST0000001: {
      status: 'listed',
      bank: 'Test Bank',
      branch: 'Old Branch',
      last_seen: 'v2.0.61',
      replaced_by: null,
      replacement_source: null,
      replacement_listed: null,
    },
  };
  const releases = [
    {
      tag: 'v2.0.62',
      published_at: '2026-09-01T11:55:03Z',
      csvText: 'BANK,IFSC,BRANCH\nTest Bank,TEST0000002,Current Branch\n',
    },
  ];
  const { codes } = buildDataset({ releases, sheets: [], previousCodes });
  assert.equal(codes.TEST0000001.status, 'no_longer_listed');
  assert.equal(codes.TEST0000001.last_seen, 'v2.0.61');
  assert.equal(codes.TEST0000001.bank, 'Test Bank');
  assert.equal(codes.TEST0000002.status, 'listed');
  assert.equal(codes.TEST0000002.last_seen, 'v2.0.62');
});
