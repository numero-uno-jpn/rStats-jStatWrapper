import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("additional numerical compatibility", () => {
  it("matches Tukey qscore and qtest overloads", () => {
    expect(jStat.qscore(2, 5, 10, 12, 1.4)).toBeCloseTo(reference.qscore(2, 5, 10, 12, 1.4), 12);
    expect(jStat.qscore([1, 2, 3], [3, 4, 5], 1.2)).toBeCloseTo(reference.qscore([1, 2, 3], [3, 4, 5], 1.2), 12);
    expect(jStat.qtest(3.2, 24, 4)).toBeCloseTo(reference.qtest(3.2, 24, 4), 7);
    expect(jStat.qtest(2, 5, 10, 12, 1.4, 24, 4)).toBeCloseTo(reference.qtest(2, 5, 10, 12, 1.4, 24, 4), 7);
  });

  it("augments matrices with vector and matrix right-hand sides", () => {
    const a = [[1, 2], [3, 4]];
    expect(jStat.aug(a, [[5], [6]])).toEqual(reference.aug(a, [[5], [6]]));
    expect(jStat.aug(a, [[5, 7], [6, 8]])).toEqual(reference.aug(a, [[5, 7], [6, 8]]));
    expect(jStat.aug(a, [5, 6])).toEqual([[1, 2, 5], [3, 4, 6]]);
  });

  it("preserves Gauss solver return shapes", () => {
    const a = [[4, 1], [2, 3]];
    const b = [6, 8];
    expect(jStat.gauss_elimination(a, b)).toEqual([1, 2]);
    expect(jStat.gauss_elimination(a, [[6], [8]])).toEqual(reference.gauss_elimination(a, [[6], [8]]));
    expect(jStat.gauss_jordan(a, [[6], [8]])).toEqual(reference.gauss_jordan(a, [[6], [8]]));
  });

  it("matches jStat matrix arithmetic return shapes and semantics", () => {
    const a = [[4, 1], [2, 3]];
    const b = [[2, 0], [0, 4]];
    expect(jStat.divide(a, b)).toEqual(reference.divide(a, b));
    expect(jStat.multiply([[3]], [[4]])).toBe(reference.multiply([[3]], [[4]]));
    expect(jStat.dot([1, 2, 3], [4, 5, 6])).toBe(reference.dot([1, 2, 3], [4, 5, 6]));
    expect(jStat.dot([[1, 2], [3, 4]], [[5, 6], [7, 8]])).toEqual(reference.dot([[1, 2], [3, 4]], [[5, 6], [7, 8]]));
    expect(jStat.norm([[3, 4], [30, 40]])).toBe(reference.norm([[3, 4], [30, 40]]));
    expect(jStat.exp([0, 1])).toEqual(reference.exp([0, 1]));
    expect(jStat.log([1, Math.E])).toEqual(reference.log([1, Math.E]));
    expect(jStat.abs([-1, 2])).toEqual(reference.abs([-1, 2]));
  });

  it("returns a valid QR factorization", () => {
    const a = [[2, 1], [1, 3], [4, 2]];
    const [q, r] = jStat.QR(a);
    const reconstructed = jStat.multiply(q, r);
    for (let i = 0; i < a.length; i++) {
      for (let k = 0; k < a[0].length; k++) {
        expect(reconstructed[i][k]).toBeCloseTo(a[i][k], 9);
      }
    }
    const b = [[1, 100], [2, 0], [3, 1]];
    const [qb, rb] = jStat.QR(b);
    const rebuilt = jStat.multiply(qb, rb);
    for (let i = 0; i < b.length; i++) for (let k = 0; k < b[0].length; k++) {
      expect(rebuilt[i][k]).toBeCloseTo(b[i][k], 9);
    }
  });

  it("returns PCA components in jStat's matrix orientation", () => {
    const x = [[2, 4, 6, 8], [1, 3, 5, 7]];
    const [original, eigenvalues, loadings, scores] = jStat.PCA(x);
    const expected = reference.PCA(x);
    expect(original).toEqual(x);
    expect(eigenvalues[0]).toBeCloseTo(expected[1][0], 6);
    expect(eigenvalues[1]).toBeCloseTo(expected[1][1], 6);
    expect(loadings).toHaveLength(2);
    expect(scores).toHaveLength(2);
    expect(scores[0]).toHaveLength(4);
  });

  it("provides natural cubic spline interpolation at knots and between them", () => {
    const x = [0, 1, 2, 3], y = [0, 1, 0, 1];
    expect(jStat.cubic_spline(x, y, 1)).toBeCloseTo(1, 12);
    expect(jStat.cubic_spline(x, y, 0.5)).toBeCloseTo(0.75, 12);
  });

  it("interpolates with Hermite and Lagrange methods", () => {
    expect(jStat.hermite([0, 1], [0, 1], [1, 1], 0.5)).toBeCloseTo(0.5, 10);
    expect(jStat.lagrange([0, 1], [0, 1], 0.5)).toBeCloseTo(0.5, 10);
    expect(jStat.lagrange([0, 1], [0, 1], 2)).toBeCloseTo(2, 10);
    const extrapolated = jStat.lagrange([0, 1, 2], [0, 1, 4], [0.5, 3]);
    expect(extrapolated[0]).toBeCloseTo(0.25, 12);
    expect(extrapolated[1]).toBeCloseTo(9, 12);
  });

  it("integrates a polynomial with the Romberg and Simpson compatibility methods", () => {
    expect(jStat.romberg(x => x * x, 0, 1, 6)[0]).toBeCloseTo(1 / 3, 8);
    expect(jStat.simpson(x => x * x, 0, 1, 10)).toBeCloseTo(1 / 3, 8);
  });

  it("keeps jStat's explicitly unimplemented Gaussian quadrature method explicit", () => {
    expect(() => jStat.gauss_quadrature()).toThrow(/not yet implemented/);
  });

  it("matches the incomplete-beta continued fraction helper", () => {
    expect(jStat.betacf(0.25, 2.5, 3.5)).toBeCloseTo(reference.betacf(0.25, 2.5, 3.5), 10);
    expect(jStat.betacf(0.8, 1.5, 4)).toBeCloseTo(reference.betacf(0.8, 1.5, 4), 10);
  });

  it("matches z and t statistic overloads and tails", () => {
    const sample = [2, 3, 5, 7, 11];
    expect(jStat.zscore(4, 3, 2)).toBeCloseTo(reference.zscore(4, 3, 2), 12);
    expect(jStat.zscore(4, sample, false)).toBeCloseTo(reference.zscore(4, sample, false), 12);
    expect(jStat.ztest(2, 2)).toBeCloseTo(reference.ztest(2, 2), 10);
    expect(jStat.ztest(4, 3, 2, 1)).toBeCloseTo(reference.ztest(4, 3, 2, 1), 10);
    expect(jStat.ztest(4, sample, 2, true)).toBeCloseTo(reference.ztest(4, sample, 2, true), 10);
    expect(jStat.tscore(4, sample)).toBeCloseTo(reference.tscore(4, sample), 12);
    expect(jStat.tscore(4, 3, 2, 5)).toBeCloseTo(reference.tscore(4, 3, 2, 5), 12);
    expect(jStat.ttest(4, sample, 2)).toBeCloseTo(reference.ttest(4, sample, 2), 9);
    expect(jStat.ttest(1.2, 12, 2)).toBeCloseTo(reference.ttest(1.2, 12, 2), 9);
    expect(jStat.ttest(4, 3, 2, 5, 2)).toBeCloseTo(reference.ttest(4, 3, 2, 5, 2), 9);
  });

  it("matches jStat Tukey HSD pair ordering and adjusted p-values", () => {
    const groups = [[1, 2, 3], [2, 3, 4], [4, 5, 6]];
    const actual = jStat.tukeyhsd(groups), expected = reference.tukeyhsd(groups);
    expect(actual.map(result => result[0])).toEqual(expected.map(result => result[0]));
    actual.forEach((result, index) => expect(result[1]).toBeCloseTo(expected[index][1], 8));
    const unbalanced = [[1, 2], [2, 3, 4], [4, 5, 6, 7]];
    const actualUnbalanced = jStat.tukeyhsd(unbalanced);
    const expectedUnbalanced = reference.tukeyhsd(unbalanced);
    expect(actualUnbalanced.map(result => result[0])).toEqual(expectedUnbalanced.map(result => result[0]));
    actualUnbalanced.forEach((result, index) => {
      expect(result[1]).toBeCloseTo(expectedUnbalanced[index][1], 8);
    });
  });

  it("matches one-way ANOVA F-statistic and p-value overloads", () => {
    const groups = [[2, 3, 4], [4, 5, 6], [7, 8, 9]];
    expect(jStat.anovafscore(groups)).toBeCloseTo(reference.anovafscore(groups), 10);
    const correctedPValue = reference.ftest(jStat.anovafscore(groups), groups.length - 1, groups.flat().length - groups.length);
    expect(jStat.anovaftest(groups)).toBeCloseTo(correctedPValue, 10);
    expect(jStat.anovaftest(...groups)).toBeCloseTo(reference.anovaftest(...groups), 10);
    expect(Number.isNaN(reference.anovaftest(groups))).toBe(true);
    expect(jStat.anovaftest(5.2, 2, 12)).toBeCloseTo(reference.anovaftest(5.2, 2, 12), 10);
    expect(jStat.ftest(5.2, 2, 12)).toBeCloseTo(reference.ftest(5.2, 2, 12), 10);
  });

  it("matches normal and t confidence-interval overloads", () => {
    const sample = [2, 3, 5, 7, 11];
    for (const [actual, expected] of [
      [jStat.normalci(4, 0.05, 2, 25), reference.normalci(4, 0.05, 2, 25)],
      [jStat.normalci(4, 0.05, sample), reference.normalci(4, 0.05, sample)],
      [jStat.tci(4, 0.05, 2, 25), reference.tci(4, 0.05, 2, 25)],
      [jStat.tci(4, 0.05, sample), reference.tci(4, 0.05, sample)],
    ]) {
      expect(actual[0]).toBeCloseTo(expected[0], 7);
      expect(actual[1]).toBeCloseTo(expected[1], 7);
    }
  });

  it("matches Richardson extrapolation for tabulated second derivatives", () => {
    const x = [-2, -1, 0, 1, 2];
    const y = x.map(value => value * value);
    expect(jStat.richardson(x, y, 0, 2)).toEqual(reference.richardson(x, y, 0, 2));
  });

  it("matches jStat's fixed-step Runge-Kutta result", () => {
    const f = (t, y) => -0.7 * y;
    expect(jStat.rungekutta(f, 0.1, 0.3, 0, 1, 4)).toBeCloseTo(reference.rungekutta(f, 0.1, 0.3, 0, 1, 4), 10);
  });
});
