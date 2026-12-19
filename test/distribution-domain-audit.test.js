import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

function expectInvalidNumericalResult(evaluate) {
  let result;
  let threw = false;
  try {
    result = evaluate();
  } catch {
    threw = true;
  }
  expect(threw || Number.isNaN(result)).toBe(true);
}

describe("independent distribution references: additional families", () => {
  it("matches Student-t with two degrees of freedom", () => {
    expect(jStat.studentt.pdf(0, 2)).toBeCloseTo(1 / (2 * Math.SQRT2), 12);
    expect(jStat.studentt.cdf(1, 2)).toBeCloseTo(0.5 + 1 / (2 * Math.sqrt(3)), 12);
  });

  it("matches the Negative-Binomial(r=3, p=0.4) mass and cumulative probability", () => {
    const pmf = x => {
      const choose = (n, k) => {
        let value = 1;
        for (let i = 1; i <= k; i++) value = value * (n - i + 1) / i;
        return value;
      };
      return choose(x + 2, x) * 0.4 ** 3 * 0.6 ** x;
    };
    expect(jStat.negbin.pdf(2, 3, 0.4)).toBeCloseTo(pmf(2), 13);
    expect(jStat.negbin.cdf(2, 3, 0.4)).toBeCloseTo(pmf(0) + pmf(1) + pmf(2), 13);
  });
});

describe("invalid distribution parameters never produce plausible finite probabilities", () => {
  const cases = [
    ["normal negative scale", () => jStat.normal.pdf(0, 0, -1)],
    ["Student-t zero degrees of freedom", () => jStat.studentt.pdf(0, 0)],
    ["central-F zero numerator degrees of freedom", () => jStat.centralF.pdf(1, 0, 5)],
    ["beta negative shape", () => jStat.beta.pdf(0.5, -1, 2)],
    ["gamma negative shape", () => jStat.gamma.pdf(1, -1, 2)],
    ["exponential negative rate", () => jStat.exponential.pdf(1, -1)],
    ["uniform reversed interval", () => jStat.uniform.pdf(0.5, 1, 0)],
    ["Cauchy negative scale", () => jStat.cauchy.pdf(0, 0, -1)],
    ["Weibull negative scale", () => jStat.weibull.pdf(1, -1, 2)],
    ["lognormal negative log-scale", () => jStat.lognormal.pdf(1, 0, -1)],
    ["binomial probability above one", () => jStat.binomial.pdf(1, 10, 1.5)],
    ["negative-binomial negative size", () => jStat.negbin.pdf(1, -1, 0.5)],
    ["hypergeometric impossible population count", () => jStat.hypgeom.pdf(1, 10, 11, 2)],
    ["Poisson negative rate", () => jStat.poisson.pdf(1, -1)],
    ["triangular reversed interval", () => jStat.triangular.pdf(0.5, 1, 0, 0.5)],
    ["arcsine reversed interval", () => jStat.arcsine.pdf(0.5, 1, 0)],
    ["Laplace negative scale", () => jStat.laplace.pdf(0, 0, -1)],
    ["Pareto negative shape", () => jStat.pareto.pdf(2, 1, -1)],
    ["inverse-Gamma negative shape", () => jStat.invgamma.pdf(1, -1, 2)],
    ["Kumaraswamy negative shape", () => jStat.kumaraswamy.pdf(0.5, -1, 2)],
    ["Tukey zero groups", () => jStat.tukey.cdf(1, 0, 10)],
    ["noncentral-t zero degrees of freedom", () => jStat.noncentralt.cdf(0, 0, 1)],
  ];

  it.each(cases)("%s", (_label, evaluate) => {
    expectInvalidNumericalResult(evaluate);
  });
});

describe("invalid inverse-CDF probabilities", () => {
  const cases = [
    ["normal", () => jStat.normal.inv(-0.1, 0, 1)],
    ["Student-t", () => jStat.studentt.inv(1.1, 5)],
    ["central-F", () => jStat.centralF.inv(-0.1, 5, 10)],
    ["beta", () => jStat.beta.inv(1.1, 2, 3)],
    ["gamma", () => jStat.gamma.inv(-0.1, 3, 2)],
    ["uniform", () => jStat.uniform.inv(1.1, 0, 1)],
    ["Weibull", () => jStat.weibull.inv(-0.1, 2, 3)],
    ["lognormal", () => jStat.lognormal.inv(1.1, 0, 1)],
    ["triangular", () => jStat.triangular.inv(-0.1, 0, 1, 0.3)],
    ["arcsine", () => jStat.arcsine.inv(1.1, 0, 1)],
    ["Pareto", () => jStat.pareto.inv(-0.1, 1, 3)],
    ["inverse-Gamma", () => jStat.invgamma.inv(1.1, 3, 2)],
    ["Kumaraswamy", () => jStat.kumaraswamy.inv(-0.1, 2, 3)],
  ];

  it.each(cases)("%s rejects an out-of-range probability", (_label, evaluate) => {
    expectInvalidNumericalResult(evaluate);
  });
});
