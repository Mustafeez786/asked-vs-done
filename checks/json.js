import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export default {
  options: ['has', 'min'],
  help: 'json:path | has items.0.price | min 10 -- the JSON at path parses, has that dotted field, and its list has at least min entries',

  async look({ at, has, min }, { root, span }) {
    let data;
    try {
      data = JSON.parse(await readFile(join(root, at), 'utf8'));
    } catch (e) {
      return { ok: false, saw: `${at} could not be read as JSON (${e.code || e.message})` };
    }
    let value = data, list = Array.isArray(data) ? data : null;
    if (has) {
      for (const part of has.trim().split('.')) {
        if (value === null || typeof value !== 'object' || !(part in value))
          return { ok: false, saw: `${at} has no "${has.trim()}" field` };
        value = value[part];
        if (Array.isArray(value)) list = value;
      }
    }
    if (min !== undefined) {
      const want = Number(min);
      if (!Number.isInteger(want) || want < 0)
        return { ok: false, saw: `min "${min}" is not a whole number` };
      if (!list)
        return { ok: false, saw: `${at} has no list for min ${want} to count` };
      if (list.length < want)
        return { ok: false, saw: `${at} list has ${list.length} entries, wanted at least ${want}` };
      return { ok: true, saw: `${at} parses${has ? `, has "${has.trim()}"` : ''}, list has ${span(list.length)} entries` };
    }
    return { ok: true, saw: `${at} parses${has ? ` and has "${has.trim()}"` : ''}` };
  },
};
