import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("descriptive statistics parity", () => {
  const x = [1, 2, 2, 4, 5, 7];
  const y = [2, 1, 4, 3, 7, 8];

  it("matches dispersion and location summaries", () => {
    for (const name of ["mean", "median", "variance", "stdev", "min", "max", "range", "meandev", "meddev", "coeffvar"]) {
      expect(jStat[name](x)).toBeCloseTo(reference[name](x), 7);
    }
    expect(jStat.variance(x, true)).toBeCloseTo(reference.variance(x, true), 12);
    expect(jStat.stdev(x, true)).toBeCloseTo(reference.stdev(x, true), 12);
    expect(jStat.quartiles(x)).toEqual(reference.quartiles(x));
    expect(jStat.quantiles(x, [0.25, 0.5, 0.75])).toEqual(reference.quantiles(x, [0.25, 0.5, 0.75]));
    expect(jStat.quantiles(x, [0.1, 0.5, 0.9], 0, 0)).toEqual(reference.quantiles(x, [0.1, 0.5, 0.9], 0, 0));
    expect(jStat.quantiles(x, [0.1, 0.5, 0.9], 0.5, 0.5)).toEqual(reference.quantiles(x, [0.1, 0.5, 0.9], 0.5, 0.5));
    expect(jStat.percentile(x, 0.5)).toBeCloseTo(reference.percentile(x, 0.5), 12);
    expect(jStat.percentile(x, 0.5, true)).toBeCloseTo(reference.percentile(x, 0.5, true), 12);
    expect(jStat.skewness(x)).toBeCloseTo(reference.skewness(x), 7);
    expect(jStat.kurtosis(x)).toBeCloseTo(reference.kurtosis(x), 7);
  });

  it("matches ranks, modes, histograms, and cumulative operations", () => {
    expect(jStat.rank(x)).toEqual(reference.rank(x));
    expect(jStat.mode(x)).toEqual(reference.mode(x));
    expect(jStat.mode([1, 1, 2, 2])).toEqual(reference.mode([1, 1, 2, 2]));
    expect(jStat.mode([3, 1, 2])).toEqual(reference.mode([3, 1, 2]));
    expect(jStat.histogram(x, 3)).toEqual(reference.histogram(x, 3));
    expect(jStat.histogram(x)).toEqual(reference.histogram(x));
    expect(jStat.histogram([])).toEqual(reference.histogram([]));
    expect(jStat.histogram([3, 3, 3])).toEqual([3, 0, 0, 0]);
    expect(jStat.percentileOfScore(x, 2)).toBe(reference.percentileOfScore(x, 2));
    expect(jStat.percentileOfScore(x, 2, "strict")).toBe(reference.percentileOfScore(x, 2, "strict"));
    expect(jStat.cumsum(x)).toEqual(reference.cumsum(x));
    expect(jStat.cumprod(x)).toEqual(reference.cumprod(x));
    expect(jStat.diff(x)).toEqual(reference.diff(x));
  });

  it("matches empty-vector descriptive edge cases", () => {
    expect(jStat.min([])).toBe(reference.min([]));
    expect(jStat.max([])).toBe(reference.max([]));
    expect(Number.isNaN(jStat.range([]))).toBe(Number.isNaN(reference.range([])));
    expect(jStat.median([])).toBe(reference.median([]));
    expect(jStat.mode([])).toBe(reference.mode([]));
    expect(jStat.quartiles([])).toEqual(reference.quartiles([]));
    expect(jStat.percentile([], 0.5)).toBe(reference.percentile([], 0.5));
    expect(Number.isNaN(jStat.percentileOfScore([], 1))).toBe(Number.isNaN(reference.percentileOfScore([], 1)));
  });

  it("matches singleton sum-of-squares and variance edge cases", () => {
    const singleton = [7];
    expect(jStat.sumsqerr(singleton)).toBe(reference.sumsqerr(singleton));
    expect(jStat.meansqerr(singleton)).toBe(reference.meansqerr(singleton));
    expect(jStat.variance(singleton)).toBe(reference.variance(singleton));
    expect(jStat.stdev(singleton)).toBe(reference.stdev(singleton));
    expect(Number.isNaN(jStat.variance(singleton, true))).toBe(Number.isNaN(reference.variance(singleton, true)));
    expect(Number.isNaN(jStat.stdev(singleton, true))).toBe(Number.isNaN(reference.stdev(singleton, true)));
  });

  it("matches pooled variance and pooled standard deviation", () => {
    const groups = [[1, 2, 3], [2, 3, 4]];
    expect(jStat.pooledvariance(groups)).toBeCloseTo(reference.pooledvariance(groups), 12);
    expect(jStat.pooledstdev(groups)).toBeCloseTo(reference.pooledstdev(groups), 12);
    expect(Number.isNaN(jStat.pooledvariance([]))).toBe(Number.isNaN(reference.pooledvariance([])));
    expect(Number.isNaN(jStat.pooledvariance([[1]]))).toBe(Number.isNaN(reference.pooledvariance([[1]])));
  });

  it("matches covariance and correlation measures", () => {
    expect(jStat.covariance(x, y)).toBeCloseTo(reference.covariance(x, y), 12);
    expect(jStat.corrcoeff(x, y)).toBeCloseTo(reference.corrcoeff(x, y), 12);
    expect(jStat.spearmancoeff(x, y)).toBeCloseTo(reference.spearmancoeff(x, y), 12);
  });
});
