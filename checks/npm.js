// `npm:package | version X.Y.Z` - the release is really out on npm.
// No token, no publish: one public registry read. No network is `blind`,
// never red - offline must not look like "not released".
export default {
  options: ["version"],
  help: ["npm:package | version 1.2.3", "the release is really out"],
  async look({ at, options }) {
    const name = (at || "").trim();
    const wanted = options.version;
    if (!name) return { ok: false, saw: "no package named" };
    let response;
    try {
      response = await fetch(
        "https://registry.npmjs.org/" + encodeURIComponent(name),
        { signal: AbortSignal.timeout(10000) },
      );
    } catch (error) {
      return {
        blind: "could not reach the npm registry (" + error.message + ")",
      };
    }
    if (response.status === 404) {
      return { ok: false, saw: name + " is not on npm" };
    }
    if (!response.ok) {
      return { blind: "npm registry answered " + response.status };
    }
    let meta;
    try {
      meta = await response.json();
    } catch {
      return { blind: "npm registry sent unreadable metadata" };
    }
    const versions = Object.keys(meta.versions || {});
    const latest = meta["dist-tags"]?.latest || versions.at(-1);
    if (!wanted) {
      return { ok: true, saw: name + " is on npm, latest " + latest };
    }
    if (versions.includes(wanted)) {
      return { ok: true, saw: name + "@" + wanted + " is on npm" };
    }
    return {
      ok: false,
      saw:
        name + "@" + wanted + " is not on npm; newest seen is " + latest,
    };
  },
};
