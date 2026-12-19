import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("core helpers against jStat 1.9.6", () => {
  const A = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const vector = [2, 4, 6, 8];

  const cases = [
    ["rows", () => jStat.rows(A), () => reference.rows(A)],
    ["cols", () => jStat.cols(A), () => reference.cols(A)],
    ["dimensions", () => jStat.dimensions(A), () => reference.dimensions(A)],
    ["vector rows", () => jStat.rows(vector), () => reference.rows(vector)],
    ["vector cols", () => jStat.cols(vector), () => reference.cols(vector)],
    ["row", () => jStat.row(A, 1), () => reference.row(A, 1)],
    ["multiple rows", () => jStat.row(A, [0, 2]), () => reference.row(A, [0, 2])],
    ["col", () => jStat.col(A, 1), () => reference.col(A, 1)],
    ["multiple cols", () => jStat.col(A, [0, 2]), () => reference.col(A, [0, 2])],
    ["cola", () => jStat.cola(A, 1), () => reference.cola(A, 1)],
    ["diag", () => jStat.diag(A), () => reference.diag(A)],
    ["antidiag", () => jStat.antidiag(A), () => reference.antidiag(A)],
    ["diagonal", () => jStat.diagonal([2, 3, 4]), () => reference.diagonal([2, 3, 4])],
    ["transpose", () => jStat.transpose(A), () => reference.transpose(A)],
    ["map", () => jStat.map(A, (v, i, k) => v + i + k), () => reference.map(A, (v, i, k) => v + i + k)],
    ["cumreduce", () => jStat.cumreduce(A, (a, b) => a + b), () => reference.cumreduce(A, (a, b) => a + b)],
    ["create", () => jStat.create(2, 3, (i, k) => i + k), () => reference.create(2, 3, (i, k) => i + k)],
    ["create square overload", () => jStat.create(2, (i, k) => i + k), () => reference.create(2, (i, k) => i + k)],
    ["zeros", () => jStat.zeros(2, 3), () => reference.zeros(2, 3)],
    ["ones", () => jStat.ones(2, 3), () => reference.ones(2, 3)],
    ["identity", () => jStat.identity(2, 3), () => reference.identity(2, 3)],
    ["seq", () => jStat.seq(1, 5, 5), () => reference.seq(1, 5, 5)],
    ["seq descending", () => jStat.seq(5, 1, 5), () => reference.seq(5, 1, 5)],
    ["seq callback", () => jStat.seq(1, 5, 5, (v, i) => v + i), () => reference.seq(1, 5, 5, (v, i) => v + i)],
    ["arange", () => jStat.arange(5), () => reference.arange(5)],
    ["arange zero step", () => jStat.arange(1, 4, 0), () => reference.arange(1, 4, 0)],
    ["arange descending", () => jStat.arange(5, 1, -1), () => reference.arange(5, 1, -1)],
    ["arange invalid direction", () => jStat.arange(1, 5, -1), () => reference.arange(1, 5, -1)],
    ["calcRdx", () => jStat.utils.calcRdx(1.2, 5.6), () => reference.utils.calcRdx(1.2, 5.6)],
    ["calcRdx zero", () => jStat.utils.calcRdx(0, 0), () => reference.utils.calcRdx(0, 0)],
    ["calcRdx negative", () => jStat.utils.calcRdx(-2, -5), () => reference.utils.calcRdx(-2, -5)],
    ["copy", () => jStat.copy(A), () => reference.copy(A)],
    ["slice matrix", () => jStat.slice(A, { row: { end: 2 }, col: { start: 1 } }), () => reference.slice(A, { row: { end: 2 }, col: { start: 1 } })],
    ["slice row", () => jStat.slice(A, { row: 1, col: { start: 1 } }), () => reference.slice(A, { row: 1, col: { start: 1 } })],
    ["slice column", () => jStat.slice(A, { row: { start: 1 }, col: 1 }), () => reference.slice(A, { row: { start: 1 }, col: 1 })],
    ["slice cell", () => jStat.slice(A, { row: 1, col: 2 }), () => reference.slice(A, { row: 1, col: 2 })],
    ["symmetric", () => jStat.symmetric([[1, 2], [2, 3]]), () => reference.symmetric([[1, 2], [2, 3]])],
  ];

  it("matches utility type predicates", () => {
    for (const value of [1, 0, -2, 1.5, NaN, Infinity, "1", null, [], {}]) {
      expect(jStat.utils.isNumber(value)).toBe(reference.utils.isNumber(value));
      expect(jStat.utils.isFunction(value)).toBe(reference.utils.isFunction(value));
      expect(jStat.utils.isArray(value)).toBe(reference.utils.isArray(value));
    }
  });

  it("returns a fresh flattened vector", () => {
    const values = [1, 2, 3];
    const converted = jStat.utils.toVector(values);
    expect(converted).toEqual(reference.utils.toVector(values));
    expect(converted).not.toBe(values);
  });

  it("matches mutating alter, clear, map, and cumulative-reduce semantics", () => {
    const callback = (value, row, column) => value + row + column;
    const actualAlter = A.map(row => row.slice());
    const expectedAlter = A.map(row => row.slice());
    expect(jStat.alter(actualAlter, callback)).toEqual(reference.alter(expectedAlter, callback));
    expect(actualAlter).toEqual(expectedAlter);

    const actualMap = A.map(row => row.slice());
    const expectedMap = A.map(row => row.slice());
    expect(jStat.map(actualMap, callback, true)).toEqual(reference.map(expectedMap, callback, true));
    expect(actualMap).toEqual(expectedMap);

    const actualReduce = A.map(row => row.slice());
    const expectedReduce = A.map(row => row.slice());
    expect(jStat.cumreduce(actualReduce, (a, b) => a + b, true)).toEqual(
      reference.cumreduce(expectedReduce, (a, b) => a + b, true)
    );
    expect(actualReduce).toEqual(expectedReduce);

    const actualClear = A.map(row => row.slice());
    const expectedClear = A.map(row => row.slice());
    expect(jStat.clear(actualClear)).toEqual(reference.clear(expectedClear));
    expect(actualClear).toEqual(expectedClear);
  });

  it("matches sliceAssign mutation and return semantics", () => {
    const actual = A.map(row => row.slice());
    const expected = A.map(row => row.slice());
    expect(jStat.sliceAssign(actual, { row: { start: 1 }, col: { start: 1 } }, [[0, 0], [0, 0]])).toEqual(
      reference.sliceAssign(expected, { row: { start: 1 }, col: { start: 1 } }, [[0, 0], [0, 0]])
    );
    const actualCell = A.map(row => row.slice());
    const expectedCell = A.map(row => row.slice());
    expect(jStat.sliceAssign(actualCell, { row: 1, col: 2 }, 99)).toBe(
      reference.sliceAssign(expectedCell, { row: 1, col: 2 }, 99)
    );
    expect(actualCell).toEqual(expectedCell);
  });

  for (const [name, actual, expected] of cases) {
    it(name, () => expect(actual()).toEqual(expected()));
  }
});
