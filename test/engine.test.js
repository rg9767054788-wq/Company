import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze } from '../src/lib/analyze.js';

const data = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url)));
const report = analyze(data, '2026-12-29');
const year = (fy) => report.years.find((y) => y.fy === fy);

test('finds the problems in the supplied file', () => {
  const types = new Set(report.issues.map((i) => i.type));
  for (const t of ['Date format', 'Duplicate filing', 'Mixed units', 'Revised accounts', 'Likely unit error', 'Missing financial year',
    'Loan dates do not add up', 'Revenue decline', 'Annual returns not in file', 'Latest accounts not in file']) assert.ok(types.has(t), t);
});
test('converts units and handles revisions and gaps', () => {
  assert.equal(year('2016-17').revenue, 18.4);
  assert.equal(year('2022-23').revenue, 638);
  assert.equal(year('2021-22').revenue, 412.9);
  assert.equal(year('2023-24').revenue, null);
  assert.equal(year('2021-22').revenueGrowth, null);
  assert.equal(year('2024-25').revenueGrowth, null);
});
test('survives empty and wrong input without changing the source', () => {
  const copy = structuredClone(data);
  analyze(copy);
  assert.deepEqual(copy, data);
  assert.equal(analyze({}).years.length, 0);
  assert.throws(() => analyze([]));
  assert.ok(analyze({ company: {}, filings: [null, 5, { form: 'Accounts', unit: 'constructor', financial_year: 3 }] }).issues.length);
});
