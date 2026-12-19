import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("matrix instance compatibility", () => {
  it("supports matrix arithmetic and linear algebra through callable instances", () => {
    const matrix = [[4, 1], [1, 3]];
    const other = [[2, 0], [0, 2]];
    const actual = jStat(matrix);
    const expected = reference(matrix);

    expect(actual.transpose().toArray()).toEqual(expected.transpose().toArray());
    expect(actual.add(other).toArray()).toEqual(expected.add(other).toArray());
    expect(actual.subtract(other).toArray()).toEqual(expected.subtract(other).toArray());
    expect(actual.multiply(other).toArray()).toEqual(expected.multiply(other).toArray());
    expect(actual.divide(other).toArray()).toEqual(expected.divide(other).toArray());
    expect(actual.det()).toBeCloseTo(reference.det(matrix), 12);
    const actualInverse = actual.inv().toArray(), expectedInverse = expected.inv().toArray();
    actualInverse.forEach((row, i) => row.forEach((value, j) => {
      expect(value).toBeCloseTo(expectedInverse[i][j], 10);
    }));
    expect(actual.isSymmetric()).toBe(reference.isSymmetric(matrix));
  });
});
