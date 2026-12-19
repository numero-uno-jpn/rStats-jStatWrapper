import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("jStat 1.9.6 source-parity audit: core defaults", () => {
  it.each(["zeros", "ones", "identity", "rand"])("%s defaults non-numeric columns to rows", name => {
    const result = jStat[name](3, null);
    expect(result).toHaveLength(3);
    expect(result.every(row => row.length === 3)).toBe(true);
  });
});

describe("jStat 1.9.6 source-parity audit: shared slice indexing", () => {
  it("uses identical forward and reverse index ranges for slicing and assignment", () => {
    const data = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
    expect(jStat.slice(data, {
      row: { start: 1, end: 3 },
      col: { start: 1, end: 4, step: 2 },
    })).toEqual([[5, 7], [9, 11]]);
    expect(jStat.slice(data, {
      row: { start: 2, end: -3, step: -1 },
      col: { start: 3, end: -4, step: -1 },
    })).toEqual([[11, 10, 9], [7, 6, 5]]);

    const assigned = data.map(row => row.slice());
    jStat.sliceAssign(assigned, {
      row: { start: 1, end: 3 },
      col: { start: 0, end: 4, step: 2 },
    }, [[10, 11], [12, 13]]);
    expect(assigned).toEqual([[0, 1, 2, 3], [10, 5, 11, 7], [12, 9, 13, 11]]);
  });
});

describe("jStat 1.9.6 source-parity audit: matrix cumulative operations", () => {
  it("computes cumulative sums down matrix columns by default", () => {
    expect(jStat([[1, 2], [3, 4]]).cumsum()).toEqual([[1, 4], [2, 6]]);
  });

  it("computes cumulative products down matrix columns by default", () => {
    expect(jStat([[1, 2], [3, 4]]).cumprod()).toEqual([[1, 3], [2, 8]]);
  });

  it("matches cumulative operations for degenerate matrix orientations", () => {
    for (const data of [[[1], [2], [3]], [[1, 2, 3]]]) {
      expect(jStat(data).cumsum()).toEqual(reference(data).cumsum());
      expect(jStat(data).cumprod()).toEqual(reference(data).cumprod());
    }
  });

  it("matches column-wise vector summaries for degenerate matrix orientations", () => {
    for (const data of [[[1], [2], [3]], [[1, 2, 3]]]) {
      for (const method of ["sum", "mean", "variance", "stdev", "min", "max"]) {
        expect(jStat(data)[method]()).toEqual(reference(data)[method]());
      }
    }
    expect(jStat([[1, 2], [3, 4]]).sum(true)).toBe(reference([[1, 2], [3, 4]]).sum(true));
  });

  it("preserves row-wise cumulative behavior when fullbool is true", () => {
    expect(jStat([[1, 2], [3, 4]]).cumsum(true)).toEqual([[1, 3], [3, 7]]);
    expect(jStat([[1, 2], [3, 4]]).cumprod(true)).toEqual([[1, 2], [3, 12]]);
  });
});

describe("jStat 1.9.6 source-parity audit: instance mutation and native array methods", () => {
  it("returns the same instance from alter", () => {
    const instance = jStat([[1, 2], [3, 4]]);
    expect(instance.alter(value => value * 2)).toBe(instance);
    expect(instance.toArray()).toEqual([[2, 4], [6, 8]]);
  });

  it("inherits array iteration and mutation methods from the jStat prototype", () => {
    const instance = jStat([[1], [2], [3]]);
    const visited = [];
    instance.forEach(row => visited.push(row[0]));
    expect(visited).toEqual([1, 2, 3]);
    expect(instance.filter(row => row[0] > 1)).toEqual([[2], [3]]);
    expect(instance.map(value => value * 2).toArray()).toEqual([[2], [4], [6]]);
    expect(instance.pop()).toEqual([3]);
    expect(instance.unshift([0])).toBe(3);
    expect(instance.reverse()).toBe(instance);
    expect(instance.toArray()).toEqual([[2], [1], [0]]);
    expect([...instance]).toEqual([[2], [1], [0]]);
  });

  it("preserves clear and in-place map identity and mutation semantics", () => {
    const matrix = jStat([[1, 2], [3, 4]]);
    expect(matrix.clear()).toBe(matrix);
    expect(matrix.toArray()).toEqual([[0, 0], [0, 0]]);
    const source = jStat([[1, 2], [3, 4]]);
    const mapped = source.map(value => value + 1, true);
    expect(mapped).not.toBe(source);
    expect(source.toArray()).toEqual([[2, 3], [4, 5]]);
  });

  it("exposes native array-like slice, push, sort, and splice behavior", () => {
    const instance = jStat([[3], [1], [2]]);
    const sliced = instance.slice(1);
    expect(Array.isArray(sliced)).toBe(true);
    expect(sliced).toEqual([[1], [2]]);
    expect(instance.push([4])).toBe(4);
    expect(instance.toArray()).toEqual([[3], [1], [2], [4]]);
    expect(instance.sort((a, b) => a[0] - b[0])).toBe(instance);
    expect(instance.toArray()).toEqual([[1], [2], [3], [4]]);
    expect(instance.splice(1, 1)).toEqual([[2]]);
    expect(instance.toArray()).toEqual([[1], [3], [4]]);
  });
});

describe("jStat 1.9.6 source-parity audit: asynchronous instance callbacks", () => {
  it("supports callbacks on no-argument core methods and vector summaries", async () => {
    const instance = jStat([[1, 2], [3, 4]]);
    const results = await Promise.all([
      new Promise(resolve => {
        expect(instance.transpose(value => resolve(value.toArray()))).toBe(instance);
      }),
      new Promise(resolve => {
        expect(instance.mean(value => resolve(value))).toBe(instance);
      }),
    ]);
    expect(results[0]).toEqual([[1, 3], [2, 4]]);
    expect(results[1]).toEqual([2, 3]);
  });

  it("supports callbacks on one-argument linear-algebra instance methods", async () => {
    const instance = jStat([[1, 2], [3, 4]]);
    const result = await new Promise(resolve => {
      expect(instance.add(1, value => resolve(value.toArray()))).toBe(instance);
    });
    expect(result).toEqual([[2, 3], [4, 5]]);
  });
});

describe("jStat 1.9.6 source-parity audit: prototype utilities and special methods", () => {
  it("retains the array-backed prototype and matches rows, columns, and dimensions", () => {
    expect(Array.isArray(jStat.fn)).toBe(true);
    const instance = jStat([1, 2, 3]);
    expect(instance instanceof Array).toBe(true);
    expect(Array.isArray(instance)).toBe(false);
    expect(instance.rows()).toBe(reference([1, 2, 3]).rows());
    expect(instance.cols()).toBe(reference([1, 2, 3]).cols());
    expect(instance.dimensions()).toEqual(reference([1, 2, 3]).dimensions());

    const matrix = jStat([[1, 2], [3, 4]]);
    const copy = matrix.toArray();
    expect(copy).not.toBe(matrix.toArray());
    copy.pop();
    expect(matrix.length).toBe(2);
    copy[0][0] = 99;
    expect(matrix[0][0]).toBe(99);
  });

  it("preserves the vector-instance row selection shape", () => {
    const actual = jStat([10, 20, 30]);
    const expected = reference([10, 20, 30]);
    expect(actual.row(0).toArray()).toEqual(expected.row(0).toArray());
    expect(actual.col(1).toArray()).toEqual(expected.col(1).toArray());
    expect(actual.row([0, 2]).toArray()).toEqual(expected.row([0, 2]).toArray());
    expect(actual.col([0, 2]).toArray()).toEqual(expected.col([0, 2]).toArray());
  });

  it("keeps constructor-style matrix helpers independent of the receiver", () => {
    const instance = jStat([99]);
    expect(instance.zeros(2, 3).toArray()).toEqual(reference([99]).zeros(2, 3).toArray());
    expect(instance.ones(2, 3).toArray()).toEqual(reference([99]).ones(2, 3).toArray());
    expect(instance.identity(2, 3).toArray()).toEqual(reference([99]).identity(2, 3).toArray());
    expect(instance.create(2, 2, (row, col) => row + col).toArray())
      .toEqual(reference([99]).create(2, 2, (row, col) => row + col).toArray());
  });

  it("maps special functions over instance elements", () => {
    const values = jStat([1, 2, 3, 4]);
    const expected = reference([1, 2, 3, 4]);
    for (const method of ["gammaln", "gammafn", "factorial", "factorialln"]) {
      const actual = values[method]().toArray();
      const referenceValues = expected[method]().toArray();
      expect(actual).toHaveLength(referenceValues.length);
      actual.forEach((value, index) => expect(value).toBeCloseTo(referenceValues[index], 12));
    }
  });

  it("keeps static distribution density calls scalar-only", () => {
    expect(jStat.normal.pdf([-1, 0, 1])).toBeNaN();
    expect(reference.normal.pdf([-1, 0, 1])).toBeNaN();
  });

  it("accepts a jStat instance as an explicit distribution evaluation vector", () => {
    const values = jStat([-1, 0, 1]);
    const actual = jStat.normal(0, 1).pdf(values);
    const expected = reference.normal(0, 1).pdf(reference([-1, 0, 1]));
    expect(actual.toArray()).toEqual(expected.toArray());
  });

  it("matches upstream enumerable extension and function predicates", () => {
    const inherited = Object.create({ sourceAuditInherited: 7 });
    inherited.own = 1;
    jStat.extend(inherited);
    expect(jStat.sourceAuditInherited).toBe(7);
    delete jStat.sourceAuditInherited;
    const target = {};
    jStat.extend(target, inherited);
    expect(target.sourceAuditInherited).toBe(7);
    expect(jStat.utils.isFunction(() => 1)).toBe(reference.utils.isFunction(() => 1));
    expect(jStat.utils.isFunction(async () => 1)).toBe(reference.utils.isFunction(async () => 1));
  });

  it("preserves the upstream default significance threshold semantics", () => {
    expect(jStat.significant(0.01)).toBe(reference.significant(0.01));
    expect(jStat.significant(0.01, 0.05)).toBe(reference.significant(0.01, 0.05));
  });

  it("retains the upstream validation for difference-of-proportions tests", () => {
    for (const invalid of [0, -0.1, 1.1]) {
      expect(() => jStat([1, 2]).oneSidedDifferenceOfProportions(invalid, 10, 0.5, 10))
        .toThrow();
      expect(() => jStat([1, 2]).twoSidedDifferenceOfProportions(0.5, 10, invalid, 10))
        .toThrow();
    }
  });
});
