import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Walk a dot path such as items.0.price. Undefined means "not there".
const get = (value, path) => {
  let now = value;
  for (const key of path.split(".")) {
    if (now === null || now === undefined) return undefined;
    now = now[key];
  }
  return now;
};

// The list that `min` counts: the first array on the way to `has`,
// else the value at `has`, else the whole file.
const listUnder = (data, has) => {
  if (!has) return Array.isArray(data) ? data : undefined;
  let now = data;
  for (const key of has.split(".")) {
    if (now === null || now === undefined) return undefined;
    now = now[key];
    if (Array.isArray(now)) return now;
  }
  return now;
};

export default {
  options: ["has", "min"],
  help: [
    "json:data/prices.json | has items.0.price | min 10",
    "a JSON file that opens, has the field, and a list with at least that many items",
  ],
  look({ at, has, min }, { root }) {
    const path = resolve(root, at);
    if (!existsSync(path)) return { ok: false, saw: `${at} does not exist` };

    let text;
    try {
      text = readFileSync(path, "utf8");
    } catch (e) {
      return { ok: false, saw: `could not read ${at} (${e.code || e.name})` };
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { ok: false, saw: `${at} is not valid JSON: ${String(e.message).slice(0, 120)}` };
    }

    if (has && get(data, has) === undefined) {
      return { ok: false, saw: `${at} opens, but "${has}" is not in it` };
    }

    if (min) {
      const list = listUnder(data, has);
      if (list === undefined || (typeof list !== "object" && typeof list !== "string")) {
        return { ok: false, saw: `${at} opens, but there is no list to count for min ${min}` };
      }
      const n = list.length ?? 0;
      if (n < Number(min)) {
        return { ok: false, saw: `${at} opens${has ? ` and has "${has}"` : ""}, but the list has ${n} items, fewer than ${min}` };
      }
      return { ok: true, saw: `${at} opens${has ? `, "${has}" is there` : ""}, the list has ${n} items` };
    }

    return { ok: true, saw: has ? `${at} opens and "${has}" is there` : `${at} is valid JSON` };
  },
};
