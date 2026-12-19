import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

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

  it("reduces a symmetric matrix to tridiagonal form by an orthogonal similarity", () => {
    const a = [[4, 1, 2], [1, 3, 0], [2, 0, 5]];
    const reduced = jStat.householder(a);
    expect(reduced[0][2]).toBeCloseTo(0, 10);
    expect(reduced[2][0]).toBeCloseTo(0, 10);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
      expect(reduced[i][k]).toBeCloseTo(reduced[k][i], 10);
    }
    expect(reduced.reduce((sum, row, i) => sum + row[i], 0)).toBeCloseTo(12, 10);
    expect(jStat.det(reduced)).toBeCloseTo(jStat.det(a), 8);
  });

  it("returns valid eigenpairs for a symmetric matrix", () => {
    const a = [[2, 1], [1, 2]];
    const [vectors, values] = jStat.jacobi(a);
    expect(values).toHaveLength(2);
    for (let column = 0; column < 2; column++) {
      const vector = [vectors[0][column], vectors[1][column]];
      for (let row = 0; row < 2; row++) {
        const product = a[row][0] * vector[0] + a[row][1] * vector[1];
        expect(product).toBeCloseTo(values[column] * vector[row], 10);
      }
    }
    expect(values.reduce((sum, value) => sum + value, 0)).toBeCloseTo(4, 10);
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

  it("matches jStat's unpivoted LU order when a later pivot is larger", () => {
    const a = [[1, 100], [2, 3]];
    const [lower, upper] = jStat.lu(a);
    expect(lower).toEqual([[1, 0], [2, 1]]);
    expect(upper).toEqual([[1, 100], [0, -197]]);
  });

  it("solves triangular systems and overdetermined least-squares systems", () => {
    expect(jStat.triaUpSolve([[2, 1], [0, 3]], [5, 6])).toEqual([1.5, 2]);
    expect(jStat.triaLowSolve([[2, 0], [1, 3]], [4, 7])).toEqual([2, 5 / 3]);
    const design = [[1, 1], [1, 2], [1, 3]];
    const coefficients = jStat.lstsq(design, [2, 3, 4]);
    expect(coefficients[0]).toBeCloseTo(1, 12);
    expect(coefficients[1]).toBeCloseTo(1, 12);
  });

  it("preserves multiple right-hand-side columns in triangular and least-squares solves", () => {
    expect(jStat.triaUpSolve([[2, 1], [0, 3]], [[5, 6], [6, 9]])).toEqual([[1.5, 1.5], [2, 3]]);
    expect(jStat.triaLowSolve([[2, 0], [1, 3]], [[4, 6], [7, 10]])).toEqual([[2, 3], [5 / 3, 7 / 3]]);
    const coefficients = jStat.lstsq([[1, 1], [1, 2], [1, 3]], [[3, 3], [4, 5], [5, 7]]);
    expect(coefficients[0][0]).toBeCloseTo(2, 12);
    expect(coefficients[0][1]).toBeCloseTo(1, 12);
    expect(coefficients[1][0]).toBeCloseTo(1, 12);
    expect(coefficients[1][1]).toBeCloseTo(2, 12);
  });

  it("implements Jacobi, Gauss-Seidel, and SOR iterations", () => {
    const a = [[4, 1], [2, 3]];
    const b = [[6], [8]];
    const initial = [[0], [0]];
    for (const [method, omega] of [["gauss_jacobi"], ["gauss_seidel"], ["SOR", 1.1]]) {
      const actual = jStat[method](a, b, initial, 1e-10, omega);
      expect(actual).toHaveLength(2);
      expect(actual[0][0]).toBeCloseTo(1, 8);
      expect(actual[1][0]).toBeCloseTo(2, 8);
    }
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
