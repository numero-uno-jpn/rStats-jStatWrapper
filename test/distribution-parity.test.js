import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import jStat from "../src/index.js";

const reference = createRequire(import.meta.url)("jstat").jStat;

const distributions = [
  ["normal", [0.4, 1, 2]],
  ["studentt", [0.4, 5]],
  ["centralF", [1.2, 5, 10]],
  ["chisquare", [3, 5]],
  ["beta", [0.4, 2, 3]],
  ["gamma", [2, 3, 2]],
  ["exponential", [1, 2]],
  ["uniform", [0.4, -1, 3]],
  ["cauchy", [0.4, 1, 2]],
  ["weibull", [1.2, 2, 3]],
  ["lognormal", [1.2, 0.2, 0.5]],
  ["binomial", [3, 10, 0.3]],
  ["negbin", [3, 4, 0.4]],
  ["hypgeom", [3, 20, 7, 5]],
  ["poisson", [3, 4]],
  ["tukey", [2, 4, 20]],
  ["noncentralt", [1, 5, 0.5]],
  ["triangular", [0.4, 0, 1, 0.3]],
  ["arcsine", [0.4, 0, 1]],
  ["laplace", [0.4, 0, 1]],
  ["pareto", [2, 1, 3]],
  ["invgamma", [2, 3, 2]],
  ["kumaraswamy", [0.4, 2, 3]],
];

describe("distribution parameter mappings against jStat 1.9.6", () => {
  for (const [name, args] of distributions) {
    it(name, () => {
      const actual = jStat[name];
      const expected = reference[name];
      if (typeof actual.pdf === "function") expect(actual.pdf(...args)).toBeCloseTo(expected.pdf(...args), 7);
      expect(actual.cdf(...args)).toBeCloseTo(expected.cdf(...args), 7);
      if (typeof actual.inv === "function" && typeof expected.inv === "function") {
        const p = name === "tukey" ? 0.75 : 0.4;
        expect(actual.inv(p, ...args.slice(1))).toBeCloseTo(expected.inv(p, ...args.slice(1)), 6);
      }
    });
  }
});

describe("distribution samplers and injected randomness", () => {
  const samples = [
    ["beta", [2, 3]],
    ["centralF", [5, 10]],
    ["cauchy", [0, 1]],
    ["chisquare", [5]],
    ["exponential", [2]],
    ["gamma", [3, 2]],
    ["invgamma", [3, 2]],
    ["lognormal", [0.2, 0.5]],
    ["normal", [1, 2]],
    ["studentt", [5]],
    ["weibull", [2, 3]],
    ["uniform", [-1, 3]],
    ["triangular", [0, 1, 0.3]],
    ["arcsine", [0, 1]],
  ];

  it.each(samples)("%s.sample uses the injected random source", (name, parameters) => {
    jStat.setRandom(() => 0.25);
    const distribution = jStat[name];
    const expected = distribution.inv(0.25, ...parameters);
    expect(distribution.sample(3, ...parameters)).toEqual([expected, expected, expected]);
    jStat.setRandom(Math.random);
  });

  it("uses the injected random source for Laplace sampling", () => {
    jStat.setRandom(() => 0.25);
    expect(jStat.laplace.sample(3, 0, 1)).toEqual(Array(3).fill(-Math.log(2)));
    jStat.setRandom(Math.random);
  });

  it("uses the injected random source for all Poisson sampler variants", () => {
    jStat.setRandom(() => 0.25);
    expect(jStat.poisson.sample(3, 4)).toEqual([jStat.poisson.sampleSmall(4), jStat.poisson.sampleSmall(4), jStat.poisson.sampleSmall(4)]);
    expect(jStat.poisson.sampleSmall(4)).toBe(jStat.poisson.sampleLarge(4));
    jStat.setRandom(Math.random);
  });
});

describe("distribution summary mappings", () => {
  const summaries = [
    ["normal", "mean", [1, 2]], ["normal", "median", [1, 2]], ["normal", "mode", [1, 2]], ["normal", "variance", [1, 2]],
    ["studentt", "mean", [5]], ["studentt", "median", [5]], ["studentt", "mode", [5]], ["studentt", "variance", [5]],
    ["centralF", "mean", [8, 12]], ["centralF", "mode", [8, 12]], ["centralF", "variance", [8, 12]],
    ["chisquare", "mean", [5]], ["chisquare", "mode", [5]], ["chisquare", "variance", [5]],
    ["beta", "mean", [2, 3]], ["beta", "median", [2, 3]], ["beta", "mode", [2, 3]], ["beta", "variance", [2, 3]],
    ["gamma", "mean", [3, 2]], ["gamma", "mode", [3, 2]], ["gamma", "variance", [3, 2]],
    ["exponential", "mean", [2]], ["exponential", "median", [2]], ["exponential", "mode", [2]], ["exponential", "variance", [2]],
    ["weibull", "mean", [2, 3]], ["weibull", "median", [2, 3]], ["weibull", "mode", [2, 3]], ["weibull", "variance", [2, 3]],
    ["lognormal", "mean", [0.2, 0.5]], ["lognormal", "median", [0.2, 0.5]], ["lognormal", "mode", [0.2, 0.5]], ["lognormal", "variance", [0.2, 0.5]],
    ["poisson", "mean", [4]], ["poisson", "variance", [4]],
    ["triangular", "mean", [0, 1, 0.3]], ["triangular", "median", [0, 1, 0.3]], ["triangular", "mode", [0, 1, 0.3]], ["triangular", "variance", [0, 1, 0.3]],
    ["arcsine", "mean", [0, 1]], ["arcsine", "median", [0, 1]], ["arcsine", "variance", [0, 1]],
    ["laplace", "mean", [0, 1]], ["laplace", "median", [0, 1]], ["laplace", "mode", [0, 1]], ["laplace", "variance", [0, 1]],
    ["pareto", "mean", [1, 3]], ["pareto", "mode", [1, 3]], ["pareto", "variance", [1, 3]],
    ["cauchy", "median", [1, 2]], ["cauchy", "mode", [1, 2]],
    ["uniform", "mean", [-1, 3]], ["uniform", "variance", [-1, 3]],
    ["invgamma", "mean", [3, 2]], ["invgamma", "mode", [3, 2]], ["invgamma", "variance", [3, 2]],
    ["kumaraswamy", "mean", [2, 3]], ["kumaraswamy", "median", [2, 3]], ["kumaraswamy", "mode", [2, 3]],
  ];
  it("uses the accurate chi-square median instead of jStat's approximation", () => {
    expect(jStat.chisquare.median(5)).toBeCloseTo(jStat.chisquare.inv(0.5, 5), 12);
  });

  it("uses the mathematical Pareto median instead of jStat's incorrect formula", () => {
    expect(jStat.pareto.median(1, 3)).toBeCloseTo(Math.pow(2, 1 / 3), 12);
  });

  it("provides the Kumaraswamy variance that jStat leaves unimplemented", () => {
    const a = 2, b = 3;
    const mean = b * jStat.betafn(1 + 1 / a, b);
    const secondMoment = b * jStat.betafn(1 + 2 / a, b);
    expect(jStat.kumaraswamy.variance(a, b)).toBeCloseTo(secondMoment - mean * mean, 12);
  });

  it("preserves distribution moment boundaries and endpoint modes", () => {
    expect(jStat.gamma.mean(0.5, 2)).toBeCloseTo(1, 12);
    expect(jStat.gamma.variance(0.5, 2)).toBeCloseTo(2, 12);
    expect(jStat.gamma.mode(0.5, 2)).toBe(0);
    expect(jStat.weibull.mean(0.5, 2)).toBeCloseTo(4, 10);
    expect(jStat.weibull.mode(0.5, 2)).toBe(0);
    expect(jStat.pareto.mean(1, 1)).toBe(Infinity);
    expect(jStat.pareto.variance(1, 1)).toBe(Infinity);
    expect(jStat.invgamma.mean(2, 3)).toBeCloseTo(3, 12);
    expect(jStat.invgamma.variance(2, 3)).toBe(Infinity);
    expect(jStat.invgamma.mode(2, 3)).toBeCloseTo(1, 12);
  });

  it("uses the mathematical Uniform median and represents non-unique modes as NaN", () => {
    expect(jStat.uniform.median(-1, 3)).toBe(1);
    expect(Number.isNaN(jStat.uniform.mode(-1, 3))).toBe(true);
    expect(Number.isNaN(jStat.arcsine.mode(0, 1))).toBe(true);
  });

  it("uses accurate gamma moments for Weibull variance", () => {
    expect(jStat.weibull.variance(2, 3)).toBeCloseTo(reference.weibull.variance(2, 3), 6);
  });

  for (const [name, field, args] of summaries) {
    it(`${name}.${field}`, () => {
      const actual = jStat[name][field](...args);
      const expected = reference[name][field](...args);
      if (Number.isNaN(expected)) expect(Number.isNaN(actual)).toBe(true);
      else expect(actual).toBeCloseTo(expected, name === "weibull" && field === "variance" ? 6 : 7);
    });
  }
});
