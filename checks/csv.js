import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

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

export default {
  options: ['min', 'has'],
  help: ['csv:path | min N | has COLUMN', 'the CSV at path has at least N data rows (default 1) and, if given, that column'],

  async look({ at, min, has }, { root }) {
    let text;
    try {
      text = await readFile(join(root, at), 'utf8');
    } catch (e) {
      return { ok: false, saw: `${at} could not be read (${e.code || e.message})` };
    }
    const table = rows(text.replace(/^\uFEFF/, ''));
    if (!table.length) return { ok: false, saw: `${at} is empty, no header row` };
    const header = table[0].map((v) => v.trim());
    const count = table.length - 1;
    if (has && !header.includes(has.trim()))
      return { ok: false, saw: `${at} has no "${has.trim()}" column (header: ${header.join(', ')})` };
    const want = min === undefined ? 1 : Number(min);
    if (!Number.isInteger(want) || want < 0)
      return { ok: false, saw: `min "${min}" is not a whole number of rows` };
    if (count < want)
      return { ok: false, saw: `${at} has ${count} data row${count === 1 ? '' : 's'}, wanted at least ${want}` };
    return { ok: true, saw: `${count} data row${count === 1 ? '' : 's'} in ${at}${has ? `, with a "${has.trim()}" column` : ''}` };
  },
};
