import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

describe("regression compatibility", () => {
  const x = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]];
  const y = [3.1, 4.9, 7.2, 8.8, 11.1];

  it("builds the design and response matrices with jStat orientation", () => {
    expect(jStat.buildxmatrix([1, 2, 3], [4, 5, 6]).toArray()).toEqual([[1, 1, 2, 3], [1, 4, 5, 6]]);
    expect(jStat.builddxmatrix([[1, 2], [3, 4]]).toArray()).toEqual([[1, 1, 2], [1, 3, 4]]);
    expect(jStat.buildymatrix([5, 6, 7]).toArray()).toEqual([[5], [6], [7]]);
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
    expect(fit.nobs).toBe(y.length);
    expect(fit.df_model).toBe(1);
    expect(fit.df_resid).toBe(y.length - 2);
    expect(fit.predict).toHaveLength(y.length);
    expect(fit.resid).toHaveLength(y.length);
    expect(fit.SST).toBeCloseTo(fit.SSE + fit.SSR, 12);
    expect(fit.f.F_statistic).toBeGreaterThan(0);
    expect(fit.t.interval95).toHaveLength(2);
    expect(jStat.regress(x, y).toArray()).toEqual(fit.coefficients);
    expect(jStat.regress(jStat(x), jStat(y)).toArray()).toEqual(fit.coefficients);
    expect(jStat.models.ols(jStat(y), jStat(x)).coefficients).toEqual(fit.coefficients);
    expect(jStat.residuals(x, y).toArray()).toEqual(fit.residuals);
    expect(jStat.sse(x, y)).toBeCloseTo(fit.residuals.reduce((sum, v) => sum + v * v, 0), 12);
    expect(jStat.ssr(x, y) + jStat.sse(x, y)).toBeCloseTo(jStat.sst(y), 10);
    expect(jStat.sst(jStat(y))).toBeCloseTo(jStat.sst(y), 12);
    expect(jStat.jMatYBar(jStat(y))).toBeCloseTo(jStat.jMatYBar(y), 12);
    const fitted = [2.9, 5.0, 7.1, 9.0, 11.1];
    const average = y.reduce((sum, value) => sum + value, 0) / y.length;
    expect(jStat.jMatYBar(jStat(x), jStat([[1], [2]])).toArray()).toEqual([[3], [5], [7], [9], [11]]);
    expect(jStat.residuals(y, fitted).toArray()).toEqual(y.map((value, index) => value - fitted[index]));
    expect(jStat.sst(y, average)).toBeCloseTo(y.reduce((sum, value) => sum + (value - average) ** 2, 0), 12);
    expect(jStat.ssr(fitted, average)).toBeCloseTo(fitted.reduce((sum, value) => sum + (value - average) ** 2, 0), 12);
    expect(jStat.sse(y, fitted)).toBeCloseTo(y.reduce((sum, value, index) => sum + (value - fitted[index]) ** 2, 0), 12);
    const result = jStat.regresst(x, y);
    expect(result.anova).toBeDefined();
    expect(result.stats).toHaveLength(2);
    expect(result.regress.toArray()).toEqual(result.coef);
    expect(result.yBar.toArray()).toEqual(result.predict);
    const oneSided = jStat.regresst(x, y, 1);
    expect(oneSided.stats[0][3]).toBeCloseTo(result.stats[0][3] / 2, 12);
    expect(oneSided.stats[1][3]).toBeCloseTo(result.stats[1][3] / 2, 12);
    expect(result.coef).toEqual(fit.coefficients);
    expect(result.R2).toBeCloseTo(fit.R2, 12);
    expect(jStat.matrixmult(x, [[1], [2]]).toArray()).toEqual([[3], [5], [7], [9], [11]]);
    expect(jStat.matrixsubtract([[3, 4]], [[1, 2]]).toArray()).toEqual([2, 2]);
    expect(jStat.xtranspx(x).toArray()).toEqual([[5, 15], [15, 55]]);
    expect(jStat.xtranspxinv(x)).toHaveLength(2);
  });
});
