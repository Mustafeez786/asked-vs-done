import { readFileSync, statSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';

export const about = 'a CSV table really has rows';
export const options = ['min', 'has'];
export const example = 'csv:export/orders.csv | min 100 | has email';

function rows(text) {
  const out = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((v) => v.trim() !== '')) out.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim() !== '')) out.push(row);
  return out;
}

export function look({ at, min, has }, { root }) {
  const path = isAbsolute(at) ? at : join(root, at);
  let text;
  try {
    if (!statSync(path).isFile()) return { ok: false, detail: `${at} is not a file` };
    text = readFileSync(path, 'utf8');
  } catch { return { ok: false, detail: `${at} is not there` }; }
  const table = rows(text);
  if (!table.length) return { ok: false, detail: `${at} is empty, no header row` };
  const header = table[0].map((v) => v.trim());
  const count = table.length - 1;
  if (has && !header.includes(has.trim()))
    return { ok: false, detail: `${at} has no "${has.trim()}" column (header: ${header.join(', ')})` };
  const want = min === undefined ? 1 : Number(min);
  if (!Number.isInteger(want) || want < 0)
    return { ok: false, detail: `min "${min}" is not a whole number of rows` };
  if (count < want)
    return { ok: false, detail: `${at} has ${count} data row${count === 1 ? '' : 's'}, wanted at least ${want}` };
  return { ok: true, detail: `${at} has ${count} data row${count === 1 ? '' : 's'}${has ? ` and a "${has.trim()}" column` : ''}` };
}
