import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("special-function mappings against jStat 1.9.6", () => {
  it("matches gamma and log-gamma functions", () => {
    for (const x of [0.5, 1, 2.5, 5, 10]) {
      expect(jStat.gammaln(x)).toBeCloseTo(reference.gammaln(x), 8);
      expect(jStat.loggam(x)).toBeCloseTo(reference.loggam(x), 8);
      expect(jStat.gammafn(x)).toBeCloseTo(reference.gammafn(x), 7);
    }
  });

  it("matches regularized and unregularized incomplete gamma functions", () => {
    expect(jStat.lowRegGamma(1, 2)).toBeCloseTo(1 - Math.exp(-2), 14);
    expect(jStat.gammap(1, 2)).toBeCloseTo(1 - Math.exp(-2), 14);
    for (const [a, x] of [[0.5, 0.2], [2, 1.5], [5, 8]]) {
      expect(jStat.lowRegGamma(a, x)).toBeCloseTo(reference.lowRegGamma(a, x), 8);
      expect(jStat.gammap(a, x)).toBeCloseTo(reference.gammap(a, x), 8);
    }
    for (const [p, a] of [[0.1, 0.5], [0.4, 2], [0.9, 5]]) {
      expect(jStat.gammapinv(p, a)).toBeCloseTo(reference.gammapinv(p, a), 6);
    }
  });

  it("matches factorial, combinations, and permutations", () => {
    expect(jStat.factorial(10)).toBe(3628800);
    expect(jStat.combination(10, 3)).toBe(120);
    expect(jStat.permutation(10, 3)).toBe(720);
    for (const n of [0, 1, 5, 10]) {
      expect(jStat.factorial(n)).toBe(reference.factorial(n));
      expect(jStat.factorialln(n)).toBeCloseTo(reference.factorialln(n), 11);
    }
    for (const [n, k] of [[5, 2], [10, 3], [12, 6]]) {
      expect(jStat.combination(n, k)).toBe(reference.combination(n, k));
      expect(jStat.combinationln(n, k)).toBeCloseTo(reference.combinationln(n, k), 11);
      expect(jStat.permutation(n, k)).toBe(reference.permutation(n, k));
    }
  });

  it("matches beta and incomplete-beta functions", () => {
    expect(jStat.betafn(0.5, 0.5)).toBeCloseTo(Math.PI, 14);
    expect(jStat.ibeta(0.5, 1, 1)).toBeCloseTo(0.5, 14);
    for (const [a, b] of [[0.5, 0.5], [2, 3], [5, 1.5]]) {
      expect(jStat.betafn(a, b)).toBeCloseTo(reference.betafn(a, b), 7);
      expect(jStat.betaln(a, b)).toBeCloseTo(reference.betaln(a, b), 8);
    }
    for (const [x, a, b] of [[0.2, 0.5, 0.5], [0.4, 2, 3], [0.8, 5, 1.5]]) {
      expect(jStat.betacf(x, a, b)).toBeCloseTo(reference.betacf(x, a, b), 6);
      expect(jStat.ibeta(x, a, b)).toBeCloseTo(reference.ibeta(x, a, b), 8);
    }
    for (const [p, a, b] of [[0.1, 0.5, 0.5], [0.4, 2, 3], [0.9, 5, 1.5]]) {
      expect(jStat.ibetainv(p, a, b)).toBeCloseTo(reference.ibetainv(p, a, b), 6);
    }
  });

  it("matches error functions at interior points", () => {
    expect(jStat.erf(1)).toBeCloseTo(0.8427007929497149, 14);
    expect(jStat.erfc(1)).toBeCloseTo(0.15729920705028513, 14);
    expect(jStat.erfcinv(1)).toBeCloseTo(0, 14);
    for (const x of [-2, -0.5, 0, 0.5, 2]) {
      expect(jStat.erf(x)).toBeCloseTo(reference.erf(x), 10);
      expect(jStat.erfc(x)).toBeCloseTo(reference.erfc(x), 10);
    }
    for (const p of [0.1, 0.5, 1, 1.5, 1.9]) {
      expect(jStat.erfcinv(p)).toBeCloseTo(reference.erfcinv(p), 6);
    }
  });

  it("uses mathematically defined incomplete-beta tails outside the support", () => {
    expect(jStat.ibeta(-0.1, 2, 3)).toBe(0);
    expect(jStat.ibeta(1.1, 2, 3)).toBe(1);
  });
});
