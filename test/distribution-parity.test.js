import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

const distributions = [
  ["normal", [0.4, 1, 2]],
  ["studentt", [0.4, 5]],
  ["centralF", [1.2, 5, 10]],
  ["chisquare", [3, 5]],
  ["beta", [0.4, 2, 3]],
  ["gamma", [2, 3, 2]],
  ["exponential", [1, 2]],
  ["uniform", [0.4, -1, 3]],
  ["cauchy", [0.4, 1, 2]],
  ["weibull", [1.2, 2, 3]],
  ["lognormal", [1.2, 0.2, 0.5]],
  ["binomial", [3, 10, 0.3]],
  ["negbin", [3, 4, 0.4]],
  ["hypgeom", [3, 20, 7, 5]],
  ["poisson", [3, 4]],
  ["tukey", [2, 4, 20]],
  ["noncentralt", [1, 5, 0.5]],
  ["triangular", [0.4, 0, 1, 0.3]],
  ["arcsine", [0.4, 0, 1]],
  ["laplace", [0.4, 0, 1]],
  ["pareto", [2, 1, 3]],
  ["invgamma", [2, 3, 2]],
  ["kumaraswamy", [0.4, 2, 3]],
];

describe("distribution parameter mappings against jStat 1.9.6", () => {
  for (const [name, args] of distributions) {
    it(name, () => {
      const actual = jStat[name];
      const expected = reference[name];
      if (typeof actual.pdf === "function") expect(actual.pdf(...args)).toBeCloseTo(expected.pdf(...args), 7);
      expect(actual.cdf(...args)).toBeCloseTo(expected.cdf(...args), 7);
      if (typeof actual.inv === "function" && typeof expected.inv === "function") {
        const p = name === "tukey" ? 0.75 : 0.4;
        expect(actual.inv(p, ...args.slice(1))).toBeCloseTo(expected.inv(p, ...args.slice(1)), 6);
      }
    });
  }
});
