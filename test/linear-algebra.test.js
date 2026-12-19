import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import jStat from "../src/index.js";

const jStatReference = createRequire(import.meta.url)("jstat").jStat;

describe("linear algebra compatibility", () => {
  it("matches inverse, determinant, and direct linear solves", () => {
    const a = [[4, 1], [2, 3]];
    expect(jStat.det(a)).toBeCloseTo(10, 12);
    const inverse = jStat.inv(a);
    const identity = jStat.multiply(a, inverse);
    expect(identity[0][0]).toBeCloseTo(1, 12);
    expect(identity[0][1]).toBeCloseTo(0, 12);
    expect(identity[1][0]).toBeCloseTo(0, 12);
    expect(identity[1][1]).toBeCloseTo(1, 12);
    expect(jStat.gauss_elimination(a, [6, 8])).toEqual([1, 2]);
  });

  it("matches jStat Householder reduction", () => {
    const a = [[4, 1, 2], [1, 3, 0], [2, 0, 5]];
    const actual = jStat.householder(a);
    const expected = jStatReference.householder(a);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
      expect(actual[i][k]).toBeCloseTo(expected[i][k], 8);
    }
  });

  it("returns a lower-triangular Cholesky factor", () => {
    const a = [[4, 2], [2, 3]];
    const lower = jStat.cholesky(a);
    const reconstructed = jStat.multiply(lower, jStat.transpose(lower));
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      expect(reconstructed[i][k]).toBeCloseTo(a[i][k], 12);
    }
    expect(lower[0][1]).toBe(0);
  });

  it("returns LU factors for a matrix that needs no pivoting", () => {
    const a = [[4, 1], [2, 3]];
    const [lower, upper] = jStat.lu(a);
    const reconstructed = jStat.multiply(lower, upper);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      expect(reconstructed[i][k]).toBeCloseTo(a[i][k], 12);
    }
  });
});
