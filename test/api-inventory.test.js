import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;
const inventory = JSON.parse(readFileSync(new URL("./fixtures/jstat-api.json", import.meta.url), "utf8"));
const intentionalGaps = new Set(["jStat.betacf", "jStat.householder"]);

function resolve(root, path) {
  return path.split(".").slice(1).reduce((value, key) => value?.[key], root);
}

describe("jStat 1.9.6 API inventory", () => {
  for (const path of Object.values(inventory.groups).flat()) {
    if (intentionalGaps.has(path)) continue;
    it(path, () => {
      const expected = resolve(reference, path);
      const actual = resolve(jStat, path);
      expect(typeof actual, `missing or incompatible API path: ${path}`).toBe(typeof expected);
    });
  }
});
