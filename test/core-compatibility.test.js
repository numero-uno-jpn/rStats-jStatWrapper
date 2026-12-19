import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

function expectNumericallyEqual(actual, expected) {
  if (Array.isArray(expected)) {
    expect(actual).toHaveLength(expected.length);
    expected.forEach((value, index) => expectNumericallyEqual(actual[index], value));
  } else if (typeof expected === "number" && Number.isNaN(expected)) {
    expect(Number.isNaN(actual)).toBe(true);
  } else if (typeof expected === "number") {
    expect(actual).toBeCloseTo(expected, 7);
  } else {
    expect(actual).toBe(expected);
  }
}

describe("jStat core shape compatibility", () => {
  it("preserves vector and matrix constructor shape", () => {
    const vector = jStat([1, 2, 3]);
    expect(vector.length).toBe(1);
    expect(vector[0]).toEqual([1, 2, 3]);
    expect(vector.toArray()).toEqual([1, 2, 3]);
    const matrix = jStat([[1, 2], [3, 4]]);
    expect(matrix.length).toBe(2);
    expect(matrix[1]).toEqual([3, 4]);
    expect(matrix.toArray()).toEqual([[1, 2], [3, 4]]);
  });

  it("applies constructor mapping callbacks and clones existing instances", () => {
    const vector = jStat([1, 2, 3], (value, row, column) => value + row + column);
    expect(vector.toArray()).toEqual([1, 3, 5]);
    const matrix = jStat([[1, 2], [3, 4]], value => value * 2);
    expect(matrix.toArray()).toEqual([[2, 4], [6, 8]]);
    const clone = jStat(matrix);
    expect(clone.toArray()).toEqual(matrix.toArray());
    expect(clone).not.toBe(matrix);
  });

  it("matches matrix map mutation semantics", () => {
    const original = [[1, 2], [3, 4]];
    const changed = jStat.map(original, value => value * 3, true);
    expect(changed).toBe(original);
    expect(original).toEqual([[3, 6], [9, 12]]);
    const copySource = [1, 2, 3];
    const copied = jStat.map(copySource, value => value + 1, false);
    expect(copied).toEqual([2, 3, 4]);
    expect(copySource).toEqual([1, 2, 3]);
  });

  it("matches jStat matrix dimensions and selection shapes", () => {
    const a = [[1, 2, 3], [4, 5, 6]];
    expect(jStat.rows(a)).toBe(2);
    expect(jStat.cols(a)).toBe(3);
    expect(jStat.dimensions(a)).toEqual({ rows: 2, cols: 3 });
    expect(jStat.row(a, 1)).toEqual([4, 5, 6]);
    expect(jStat.row(a, [0, 1])).toEqual(a);
    expect(jStat.col(a, 1)).toEqual([[2], [5]]);
    expect(jStat.cola(a, 1)).toEqual([2, 5]);
    expect(jStat.diag(a)).toEqual([[1], [5]]);
    expect(jStat.antidiag(a)).toEqual([[2], [4]]);
    expect(jStat.diagonal([2, 3])).toEqual([[2, 0], [0, 3]]);
  });

  it("matches vector and matrix map, transpose, and cumulative reduction", () => {
    expect(jStat.map([1, 2], (v) => v * 2)).toEqual([2, 4]);
    expect(jStat.map([[1, 2], [3, 4]], (v) => v + 1)).toEqual([[2, 3], [4, 5]]);
    expect(jStat.transpose([[1, 2, 3]])).toEqual([[1], [2], [3]]);
    expect(jStat.cumreduce([1, 2, 3], (a, b) => a + b)).toEqual([1, 3, 6]);
  });

  it("honors the injected random source for normal and gamma generators", () => {
    const constant = () => 0.25;
    jStat.setRandom(constant);
    reference.setRandom(constant);
    expect(jStat.randn()).toBeCloseTo(reference.randn(), 12);
    expect(jStat.randn(2, 3)).toEqual(reference.randn(2, 3));
    expect(jStat.randg(2)).toBeCloseTo(reference.randg(2), 12);
    const gammaMatrix = jStat.randg(2, 2, 3);
    expect(gammaMatrix).toHaveLength(2);
    expect(gammaMatrix.every(row => row.length === 3 && row.every(value => value > 0))).toBe(true);
    jStat.setRandom(Math.random);
    reference.setRandom(Math.random);
  });

  it("routes distribution sampling through the configured random source", () => {
    jStat.setRandom(() => 0.25);
    expect(jStat.normal.sample()).toBeCloseTo(jStat.normal.inv(0.25), 12);
    expect(jStat.gamma.sample(3, 2)).toBeCloseTo(jStat.gamma.inv(0.25, 3, 2), 12);
    expect(jStat.poisson.sample(4)).toBe(jStat.poisson.sampleSmall(4));
    expect(jStat.laplace.sample(0, 1)).toBeCloseTo(-Math.log(2), 12);
    jStat.setRandom(Math.random);
  });

  it("preserves zero-sized random matrix dimensions", () => {
    expect(jStat.rand(2, 0)).toEqual(reference.rand(2, 0));
    expect(jStat.rand(0, 3)).toEqual(reference.rand(0, 3));
    expect(jStat.randn(2, 0)).toEqual([[], []]);
    expect(jStat.randg(2, 2, 0)).toEqual([[], []]);
  });

  it("supports rectangular identity matrices and random source injection", () => {
    expect(jStat.identity(2, 3)).toEqual([[1, 0, 0], [0, 1, 0]]);
    const random = vi.fn(() => 0.25);
    jStat.setRandom(random);
    expect(jStat.rand()).toBe(0.25);
    expect(jStat.rand(2)).toEqual([[0.25, 0.25], [0.25, 0.25]]);
    expect(jStat.rand(2, 2)).toEqual([[0.25, 0.25], [0.25, 0.25]]);
    expect(random).toHaveBeenCalledTimes(9);
    jStat.setRandom(Math.random);
  });

  it("supports instance methods and array conversion", () => {
    const vector = jStat([1, 2, 3]);
    expect(vector.mean()).toBe(2);
    expect(vector).toBeInstanceOf(jStat);
    expect(vector[0]).toEqual([1, 2, 3]);
    expect(Object.keys(vector)).toContain("0");
    expect(vector.constructor).toBe(jStat);
    expect(Object.getPrototypeOf(vector)).toBe(jStat.fn);
    expect(jStat([[1, 2], [3, 4]]).transpose().toArray()).toEqual([[1, 3], [2, 4]]);
  });

  it("applies matrix instance summaries column-wise and row sums row-wise", () => {
    const data = [[1, 2, 3], [4, 5, 6]];
    const actual = jStat(data), expected = reference(data);
    expect(actual.mean()).toEqual(expected.mean());
    expect(actual.sum()).toEqual(expected.sum());
    expect(actual.stdev()).toEqual(expected.stdev());
    expect(actual.sumrow()).toEqual(expected.sumrow());
    expect(actual.quantiles([0.25, 0.75])).toEqual(expected.quantiles([0.25, 0.75]));
    expect(actual.percentileOfScore(2)).toEqual(expected.percentileOfScore(2));
  });

  it("matches the complete vector instance summary method set", () => {
    const values = [1, 2, 2, 3, 4, 5];
    const actual = jStat(values), expected = reference(values);
    const methods = [
      ["sum"], ["sumsqrd"], ["sumsqerr"], ["sumrow"], ["product"], ["min"], ["max"], ["unique"],
      ["mean"], ["meansqerr"], ["geomean"], ["median"], ["diff"], ["rank"], ["mode"], ["range"],
      ["variance"], ["variance", true], ["deviation"], ["stdev"], ["stdev", true], ["meandev"],
      ["meddev"], ["coeffvar"], ["quartiles"], ["histogram"], ["skewness"], ["kurtosis"],
      ["quantiles", [0.25, 0.5, 0.75]], ["percentileOfScore", 2], ["percentileOfScore", 2, "strict"],
    ];
    for (const [method, ...args] of methods) {
      expectNumericallyEqual(actual[method](...args), expected[method](...args));
    }
  });

  it("matches column-wise matrix instance summaries across vector methods", () => {
    const matrix = [[1, 2, 3], [4, 5, 6], [2, 7, 8]];
    const actual = jStat(matrix), expected = reference(matrix);
    const methods = [
      ["sum"], ["sumsqrd"], ["sumsqerr"], ["sumrow"], ["product"], ["min"], ["max"], ["unique"],
      ["mean"], ["meansqerr"], ["geomean"], ["median"], ["diff"], ["rank"], ["mode"], ["range"],
      ["variance"], ["stdev"], ["meandev"], ["meddev"], ["coeffvar"], ["quartiles"], ["histogram"],
      ["skewness"], ["kurtosis"], ["quantiles", [0.25, 0.5, 0.75]], ["percentileOfScore", 3],
    ];
    for (const [method, ...args] of methods) {
      try {
        expectNumericallyEqual(actual[method](...args), expected[method](...args));
      } catch (error) {
        throw new Error(`matrix instance method failed: ${method}`, { cause: error });
      }
    }
  });

  it("supports instance inference and confidence interval helpers", () => {
    const sample = [2, 3, 5, 7, 11];
    const actual = jStat(sample), expected = reference(sample);
    expect(actual.zscore(4)).toBeCloseTo(expected.zscore(4), 12);
    expect(actual.ztest(4, 2)).toBeCloseTo(expected.ztest(4, 2), 10);
    expect(actual.tscore(4)).toBeCloseTo(expected.tscore(4), 12);
    expect(actual.ttest(4, 2)).toBeCloseTo(expected.ttest(4, 2), 10);
    const actualNormal = actual.normalci(4, 0.05), expectedNormal = expected.normalci(4, 0.05);
    expect(actualNormal[0]).toBeCloseTo(expectedNormal[0], 12);
    expect(actualNormal[1]).toBeCloseTo(expectedNormal[1], 12);
    const actualT = actual.tci(4, 0.05), expectedT = expected.tci(4, 0.05);
    expect(actualT[0]).toBeCloseTo(expectedT[0], 7);
    expect(actualT[1]).toBeCloseTo(expectedT[1], 7);
  });

  it("exposes the correctly named instance ANOVA test method", () => {
    const groups = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
    const actual = jStat(groups), expected = reference(groups);
    expect(actual.anovaftest()).toBeCloseTo(expected.anovaftest(), 12);
    expect(actual.anovaftes).toBeUndefined();
  });
});
