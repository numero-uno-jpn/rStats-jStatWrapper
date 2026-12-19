import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

describe("jStat 1.9.6 source-parity audit: core defaults", () => {
  it.each(["zeros", "ones", "identity", "rand"])("%s defaults non-numeric columns to rows", name => {
    const result = jStat[name](3, null);
    expect(result).toHaveLength(3);
    expect(result.every(row => row.length === 3)).toBe(true);
  });
});

describe("jStat 1.9.6 source-parity audit: matrix cumulative operations", () => {
  it("computes cumulative sums down matrix columns by default", () => {
    expect(jStat([[1, 2], [3, 4]]).cumsum()).toEqual([[1, 4], [2, 6]]);
  });

  it("computes cumulative products down matrix columns by default", () => {
    expect(jStat([[1, 2], [3, 4]]).cumprod()).toEqual([[1, 3], [2, 8]]);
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
