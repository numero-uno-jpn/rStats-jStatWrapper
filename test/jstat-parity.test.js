import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";
const require = createRequire(import.meta.url);
const reference = require("jstat").jStat;

describe("jStat 1.9.6 compatibility examples", () => {
  const cases = [
    ["mean", [2, 4, 6, 8]],
    ["median", [2, 4, 6, 8]],
    ["sum", [2, 4, 6, 8]],
    ["product", [2, 4, 6, 8]],
    ["cumsum", [2, 4, 6, 8]],
    ["cumprod", [2, 4, 6, 8]],
  ];
  for (const [name, values] of cases) {
    it(name, () => expect(jStat[name](values)).toEqual(reference[name](values)));
  }
  it("matches normal distribution values", () => {
    for (const x of [-2, -0.5, 0, 1, 2]) {
      expect(jStat.normal.pdf(x, 0, 1)).toBeCloseTo(reference.normal.pdf(x, 0, 1), 10);
      expect(jStat.normal.cdf(x, 0, 1)).toBeCloseTo(reference.normal.cdf(x, 0, 1), 9);
    }
  });
  it("matches matrix multiplication", () => {
    const a = [[1, 2], [3, 4]], b = [[2, 0], [1, 2]];
    expect(jStat.multiply(a, b)).toEqual(reference.multiply(a, b));
  });
});
