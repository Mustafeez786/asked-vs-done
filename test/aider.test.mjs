import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import reader from '../readers/aider.js';
import { scanText } from '../cli/avd.js';

test('Aider history counts replies before edits as handed over and keeps reply headings', () => {
  const raw = [
    '# aider chat started at 2026-12-01 10:00:00',
    '#### fix these files  ',
    '',
    '#### Changes made',
    'Both files are fixed.',
    '> Applied edit to a.js',
    '> Applied edit to b.js',
    '> Running npm test',
    '',
    '#### update another file  ',
    'Done.',
    '> Applied edit to c.js',
  ].join('\n');
  const result = scanText(raw, reader);
  assert.deepEqual([result.turns, result.handed, result.blind], [2, 2, 1]);
});

test('Aider folder is only scanned when the current project has its chat history', () => {
  const previous = process.cwd(), dir = mkdtempSync(join(tmpdir(), 'avd-aider-'));
  try {
    process.chdir(dir);
    const cwd = process.cwd();
    const history = join(cwd, '.aider.chat.history.md');
    assert.equal(reader.folder(), history);
    writeFileSync(history, '');
    assert.equal(reader.folder(), cwd);
  } finally {
    process.chdir(previous);
    rmSync(dir, { recursive: true });
  }
});
