import { test } from "node:test";
import assert from "node:assert/strict";
import npm from "../../checks/npm.js";

const realFetch = globalThis.fetch;

function stubFetch(handler) {
  globalThis.fetch = handler;
}

function restore() {
  globalThis.fetch = realFetch;
}

const meta = {
  versions: { "1.0.0": {}, "1.2.3": {} },
  "dist-tags": { latest: "1.2.3" },
};

test("npm: named version present is green", async () => {
  stubFetch(async () => ({ ok: true, status: 200, json: async () => meta }));
  try {
    const result = await npm.look(
      { at: "some-package", options: { version: "1.2.3" } },
      {},
    );
    assert.equal(result.ok, true);
    assert.match(result.saw, /some-package@1\.2\.3 is on npm/);
  } finally {
    restore();
  }
});

test("npm: missing version is red and shows newest seen", async () => {
  stubFetch(async () => ({ ok: true, status: 200, json: async () => meta }));
  try {
    const result = await npm.look(
      { at: "some-package", options: { version: "2.0.0" } },
      {},
    );
    assert.equal(result.ok, false);
    assert.match(result.saw, /newest seen is 1\.2\.3/);
  } finally {
    restore();
  }
});

test("npm: unknown package is red", async () => {
  stubFetch(async () => ({ ok: false, status: 404 }));
  try {
    const result = await npm.look({ at: "nope", options: {} }, {});
    assert.equal(result.ok, false);
    assert.match(result.saw, /not on npm/);
  } finally {
    restore();
  }
});

test("npm: no network is blind, never red", async () => {
  stubFetch(async () => {
    throw new Error("offline");
  });
  try {
    const result = await npm.look({ at: "some-package", options: {} }, {});
    assert.equal(result.ok, undefined);
    assert.match(result.blind, /could not reach/);
  } finally {
    restore();
  }
});
