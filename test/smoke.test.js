import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

describe("compatibility facade", () => {
  it("exposes the callable jStat entry point and core descriptive methods", () => {
    expect(jStat([1, 2, 3]).data).toEqual([1, 2, 3]);
    expect(jStat([1, 2, 3]).mean()).toBe(2);
    expect(jStat([1, 2, 3]).variance(true)).toBe(1);
    expect(jStat.mean([1, 2, 3])).toBe(2);
    expect(jStat.variance([1, 2, 3])).toBeCloseTo(2 / 3);
    expect(jStat.variance([1, 2, 3], true)).toBe(1);
  });
  it("maps common distribution parameter conventions", () => {
    expect(jStat.normal.pdf(0, 0, 1)).toBeCloseTo(0.3989422804, 9);
    expect(jStat.normal.cdf(0, 0, 1)).toBeCloseTo(0.5, 10);
    expect(jStat.gamma.pdf(2, 2, 3)).toBeCloseTo(0.1140926931, 8);
  });
  it("preserves jStat matrix orientation and multiplication", () => {
    expect(jStat.transpose([[1, 2], [3, 4]])).toEqual([[1, 3], [2, 4]]);
    expect(jStat.multiply([[1, 2]], [[3], [4]])).toEqual([[11]]);
  });
});
