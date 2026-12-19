import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("regression compatibility", () => {
  const x = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]];
  const y = [3.1, 4.9, 7.2, 8.8, 11.1];

  it("builds the design and response matrices with jStat orientation", () => {
    expect(jStat.buildxmatrix([1, 2, 3], [4, 5, 6])).toEqual([[1, 1, 2, 3], [1, 4, 5, 6]]);
    expect(jStat.builddxmatrix([[1, 2], [3, 4]])).toEqual([[1, 1, 2], [1, 3, 4]]);
    expect(jStat.buildymatrix([5, 6, 7])).toEqual([[5], [6], [7]]);
  });

  it("supports jStat instance-only test helpers", () => {
    const groups = [[2, 3, 4], [4, 5, 6], [7, 8, 9]];
    expect(jStat(groups).anovafscore()).toBeCloseTo(reference(groups).anovafscore(), 10);
    expect(jStat(groups).anovaftes()).toBeCloseTo(reference(groups).anovaftes(), 10);
    expect(jStat(groups).oneSidedDifferenceOfProportions(0.45, 60, 0.3, 50)).toBeCloseTo(
      reference(groups).oneSidedDifferenceOfProportions(0.45, 60, 0.3, 50), 8
    );
    expect(jStat(groups).twoSidedDifferenceOfProportions(0.45, 60, 0.3, 50)).toBeCloseTo(
      reference(groups).twoSidedDifferenceOfProportions(0.45, 60, 0.3, 50), 8
    );
  });

  it("fits the supplied jStat design matrix without adding a second intercept", () => {
    const fit = jStat.models.ols(y, x);
    expect(fit.coef).toHaveLength(2);
    expect(fit.coef[0]).toBeCloseTo(1.05, 10);
    expect(fit.coef[1]).toBeCloseTo(1.99, 10);
    expect(fit.R2).toBeGreaterThan(0.99);
    expect(fit.t.t).toHaveLength(2);
    const legacyCoefficients = reference.regress(reference(x), reference(y)).toArray().flat();
    expect(jStat.regress(x, y)).toHaveLength(legacyCoefficients.length);
    jStat.regress(x, y).forEach((coefficient, index) => {
      expect(coefficient).toBeCloseTo(legacyCoefficients[index], 7);
    });
    expect(jStat.regress(x, y)).toEqual(fit.coefficients);
    expect(jStat.residuals(x, y)).toEqual(fit.residuals);
    expect(jStat.sse(x, y)).toBeCloseTo(fit.residuals.reduce((sum, v) => sum + v * v, 0), 12);
    expect(jStat.ssr(x, y) + jStat.sse(x, y)).toBeCloseTo(jStat.sst(y), 10);
    const result = jStat.regresst(x, y);
    expect(result.coef).toEqual(fit.coefficients);
    expect(result.R2).toBeCloseTo(fit.R2, 12);
    expect(jStat.matrixmult(x, [[1], [2]])).toEqual([[3], [5], [7], [9], [11]]);
    expect(jStat.matrixsubtract([[3, 4]], [[1, 2]])).toEqual([[2, 2]]);
    expect(jStat.xtranspx(x)).toEqual([[5, 15], [15, 55]]);
    expect(jStat.xtranspxinv(x)).toHaveLength(2);
  });
});
