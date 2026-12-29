import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import check from '../../checks/csv.js';

async function rootWith(name, body) {
  const root = await mkdtemp(join(tmpdir(), 'csv-'));
  await writeFile(join(root, name), body);
  return root;
}
const look = (root, at, options = {}) => check.look({ at, ...options }, { root });

test('counts data rows, header excluded', async () => {
  const root = await rootWith('t.csv', 'a,b\n1,2\n3,4\n');
  assert.equal((await look(root, 't.csv', { min: 2 })).ok, true);
  assert.equal((await look(root, 't.csv', { min: 3 })).ok, false);
});

test('quoted commas and newlines stay one row', async () => {
  const root = await rootWith('t.csv', 'a,b\n"x,y","line1\nline2"\n');
  assert.equal((await look(root, 't.csv', { min: 1 })).ok, true);
  assert.equal((await look(root, 't.csv', { min: 2 })).ok, false);
});

test('blank lines are ignored', async () => {
  const root = await rootWith('t.csv', 'a,b\n\n1,2\n\n');
  assert.equal((await look(root, 't.csv', { min: 2 })).ok, false);
});

test('has column, BOM header still matches', async () => {
  const root = await rootWith('t.csv', '\uFEFFname,price\npen,3\n');
  assert.equal((await look(root, 't.csv', { has: 'name' })).ok, true);
  assert.equal((await look(root, 't.csv', { has: 'missing' })).ok, false);
});

test('missing file fails', async () => {
  const root = await mkdtemp(join(tmpdir(), 'csv-'));
  assert.equal((await look(root, 'nope.csv')).ok, false);
});
