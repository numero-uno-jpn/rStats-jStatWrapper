import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

describe("behavioral contract audit: overloads, mutation, shapes, and errors", () => {
  it("supports one-argument arange and explicit step directions", () => {
    expect(jStat.arange(5)).toEqual([0, 1, 2, 3, 4]);
    expect(jStat.arange(5, 0, -2)).toEqual([5, 3, 1]);
    expect(jStat.arange(0, 5, -1)).toEqual([]);
  });

  it("supports both rectangular and square create overloads", () => {
    expect(jStat.create(2, 3, (row, column) => row * 10 + column)).toEqual([
      [0, 1, 2],
      [10, 11, 12],
    ]);
    expect(jStat.create(3, (row, column) => row + column)).toEqual([
      [0, 1, 2],
      [1, 2, 3],
      [2, 3, 4],
    ]);
  });

  it("distinguishes copying and in-place map and cumulative-reduction behavior", () => {
    const vector = [1, 2, 3];
    const mapped = jStat.map(vector, value => value * 2);
    expect(mapped).toEqual([2, 4, 6]);
    expect(mapped).not.toBe(vector);
    expect(vector).toEqual([1, 2, 3]);

    const matrix = [[1, 2], [3, 4]];
    expect(jStat.map(matrix, value => value + 1, true)).toBe(matrix);
    expect(matrix).toEqual([[2, 3], [4, 5]]);

    const cumulative = [1, 2, 3, 4];
    expect(jStat.cumreduce(cumulative, (left, right) => left + right, true)).toBe(cumulative);
    expect(cumulative).toEqual([1, 3, 6, 10]);
  });

  it("preserves alter and clear in-place identity", () => {
    const matrix = [[1, 2], [3, 4]];
    expect(jStat.alter(matrix, value => value * -1)).toBe(matrix);
    expect(matrix).toEqual([[-1, -2], [-3, -4]]);
    expect(jStat.clear(matrix)).toBe(matrix);
    expect(matrix).toEqual([[0, 0], [0, 0]]);
  });

  it("preserves slice and sliceAssign scalar, row, column, and block shapes", () => {
    const matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
    expect(jStat.slice(matrix, { row: 1, col: 2 })).toBe(6);
    expect(jStat.slice(matrix, { row: { start: 0, end: 2 }, col: { start: 1, end: 3 } }))
      .toEqual([[2, 3], [5, 6]]);

    expect(jStat.sliceAssign(matrix, { row: 1, col: 1 }, 50)).toBe(50);
    expect(jStat.sliceAssign(matrix, { row: 0, col: { start: 1, end: 3 } }, [20, 30])).toBe(matrix);
    expect(jStat.sliceAssign(matrix, { row: { start: 0, end: 2 }, col: 0 }, [10, 40])).toBe(matrix);
    expect(jStat.sliceAssign(matrix, {
      row: { start: 1, end: 3 },
      col: { start: 1, end: 3 },
    }, [[51, 61], [81, 91]])).toBe(matrix);
    expect(matrix).toEqual([[10, 20, 30], [40, 51, 61], [7, 81, 91]]);
  });

  it("preserves scalar collapse for one-cell matrix arithmetic and vector results", () => {
    expect(jStat.multiply([[2]], [[3]])).toBe(6);
    expect(jStat.divide([[6]], [[3]])).toBe(2);
    expect(jStat.transpose([[1, 2, 3]])).toEqual([[1], [2], [3]]);
    expect(jStat.dot([[1, 2], [3, 4]], [[5, 6], [7, 8]])).toEqual([17, 53]);
  });

  it("rejects invalid random sources and unavailable distribution samplers", () => {
    expect(() => jStat.setRandom(1)).toThrow(TypeError);
    expect(() => jStat.binomial().sample()).toThrow(TypeError);
    jStat.setRandom(Math.random);
  });

  it("rejects invalid iterative-solver matrix and initial-vector shapes", () => {
    expect(() => jStat.gauss_jacobi([[0, 1], [1, 2]], [1, 1], [0, 0], 1e-8)).toThrow(RangeError);
    expect(() => jStat.gauss_seidel([[1, 2, 3], [4, 5, 6]], [1, 2], [0, 0], 1e-8)).toThrow(RangeError);
    expect(() => jStat.SOR([[1, 0], [0, 1]], [1, 1], [0], 1e-8, 1)).toThrow(TypeError);
    expect(() => jStat.SOR([[1, 0], [0, 1]], [1, 1], [0, 0], 1e-8)).toThrow(TypeError);
  });

  it("retains the exact legacy instance-only ANOVA spelling from jStat 1.9.6", () => {
    expect(typeof jStat.fn.anovaftes).toBe("function");
    expect(typeof jStat.fn.anovaftest).toBe("undefined");
    expect(typeof jStat([[1, 2], [3, 4]]).anovaftes()).toBe("number");
  });
});
