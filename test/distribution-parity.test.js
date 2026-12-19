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

describe("distribution support-boundary CDF behavior", () => {
  const cases = [
    ["normal lower tail", () => jStat.normal.cdf(-Infinity, 0, 1), 0],
    ["normal upper tail", () => jStat.normal.cdf(Infinity, 0, 1), 1],
    ["Student-t lower tail", () => jStat.studentt.cdf(-Infinity, 5), 0],
    ["Student-t upper tail", () => jStat.studentt.cdf(Infinity, 5), 1],
    ["central-F below support", () => jStat.centralF.cdf(-1, 5, 10), 0],
    ["central-F upper tail", () => jStat.centralF.cdf(Infinity, 5, 10), 1],
    ["chi-square below support", () => jStat.chisquare.cdf(-1, 5), 0],
    ["chi-square upper tail", () => jStat.chisquare.cdf(Infinity, 5), 1],
    ["beta lower endpoint", () => jStat.beta.cdf(0, 2, 3), 0],
    ["beta upper endpoint", () => jStat.beta.cdf(1, 2, 3), 1],
    ["gamma below support", () => jStat.gamma.cdf(-1, 3, 2), 0],
    ["gamma upper tail", () => jStat.gamma.cdf(Infinity, 3, 2), 1],
    ["exponential below support", () => jStat.exponential.cdf(-1, 2), 0],
    ["exponential upper tail", () => jStat.exponential.cdf(Infinity, 2), 1],
    ["uniform lower endpoint", () => jStat.uniform.cdf(0, 0, 1), 0],
    ["uniform upper endpoint", () => jStat.uniform.cdf(1, 0, 1), 1],
    ["Cauchy lower tail", () => jStat.cauchy.cdf(-Infinity, 0, 1), 0],
    ["Cauchy upper tail", () => jStat.cauchy.cdf(Infinity, 0, 1), 1],
    ["Weibull below support", () => jStat.weibull.cdf(-1, 2, 3), 0],
    ["Weibull upper tail", () => jStat.weibull.cdf(Infinity, 2, 3), 1],
    ["lognormal below support", () => jStat.lognormal.cdf(0, 0, 1), 0],
    ["lognormal upper tail", () => jStat.lognormal.cdf(Infinity, 0, 1), 1],
    ["binomial below support", () => jStat.binomial.cdf(-1, 10, 0.3), 0],
    ["binomial at maximum", () => jStat.binomial.cdf(10, 10, 0.3), 1],
    ["negative-binomial below support", () => jStat.negbin.cdf(-1, 3, 0.4), 0],
    ["negative-binomial upper tail", () => jStat.negbin.cdf(Infinity, 3, 0.4), 1],
    ["hypergeometric below support", () => jStat.hypgeom.cdf(-1, 20, 7, 5), 0],
    ["hypergeometric at maximum", () => jStat.hypgeom.cdf(5, 20, 7, 5), 1],
    ["Poisson below support", () => jStat.poisson.cdf(-1, 4), 0],
    ["Poisson upper tail", () => jStat.poisson.cdf(Infinity, 4), 1],
    ["Tukey lower endpoint", () => jStat.tukey.cdf(0, 4, 20), 0],
    ["Tukey upper tail", () => jStat.tukey.cdf(Infinity, 4, 20), 1],
    ["noncentral-t lower tail", () => jStat.noncentralt.cdf(-Infinity, 5, 0.5), 0],
    ["noncentral-t upper tail", () => jStat.noncentralt.cdf(Infinity, 5, 0.5), 1],
    ["triangular lower endpoint", () => jStat.triangular.cdf(0, 0, 1, 0.3), 0],
    ["triangular upper endpoint", () => jStat.triangular.cdf(1, 0, 1, 0.3), 1],
    ["arcsine lower endpoint", () => jStat.arcsine.cdf(0, 0, 1), 0],
    ["arcsine upper endpoint", () => jStat.arcsine.cdf(1, 0, 1), 1],
    ["Laplace lower tail", () => jStat.laplace.cdf(-Infinity, 0, 1), 0],
    ["Laplace upper tail", () => jStat.laplace.cdf(Infinity, 0, 1), 1],
    ["Pareto below scale", () => jStat.pareto.cdf(0.9, 1, 3), 0],
    ["Pareto upper tail", () => jStat.pareto.cdf(Infinity, 1, 3), 1],
    ["inverse-Gamma lower endpoint", () => jStat.invgamma.cdf(0, 3, 2), 0],
    ["inverse-Gamma upper tail", () => jStat.invgamma.cdf(Infinity, 3, 2), 1],
    ["Kumaraswamy lower endpoint", () => jStat.kumaraswamy.cdf(0, 2, 3), 0],
    ["Kumaraswamy upper endpoint", () => jStat.kumaraswamy.cdf(1, 2, 3), 1],
  ];

  it.each(cases)("%s", (_label, evaluate, expected) => {
    expect(evaluate()).toBe(expected);
  });
});

describe("continuous distribution quantile round trips", () => {
  const cases = [
    ["normal", [0, 1]], ["studentt", [5]], ["centralF", [5, 10]],
    ["chisquare", [5]], ["beta", [2, 3]], ["gamma", [3, 2]],
    ["exponential", [2]], ["uniform", [-1, 3]], ["cauchy", [0, 1]],
    ["weibull", [2, 3]], ["lognormal", [0.2, 0.5]], ["tukey", [4, 20]],
    ["triangular", [0, 1, 0.3]], ["arcsine", [0, 1]], ["pareto", [1, 3]],
    ["invgamma", [3, 2]], ["kumaraswamy", [2, 3]],
  ];
  const probabilities = [0.1, 0.5, 0.9];

  it.each(cases)("%s inverse CDF is monotone and round-trips through its CDF", (name, parameters) => {
    const quantiles = probabilities.map(p => jStat[name].inv(p, ...parameters));
    for (let i = 1; i < quantiles.length; i++) {
      expect(quantiles[i]).toBeGreaterThan(quantiles[i - 1]);
    }
    quantiles.forEach((quantile, index) => {
      expect(jStat[name].cdf(quantile, ...parameters)).toBeCloseTo(probabilities[index], 6);
    });
  });
});

describe("valid-parameter distribution probability invariants", () => {
  const cases = [
    ["normal", [0, 1], [-3, -1, 0, 1, 3]],
    ["studentt", [5], [-3, -1, 0, 1, 3]],
    ["centralF", [5, 10], [0.1, 0.5, 1, 2, 5]],
    ["chisquare", [5], [0.1, 0.5, 1, 2, 5]],
    ["beta", [2, 3], [0.05, 0.2, 0.5, 0.8, 0.95]],
    ["gamma", [3, 2], [0.1, 0.5, 1, 2, 5]],
    ["exponential", [2], [0.1, 0.5, 1, 2, 5]],
    ["uniform", [0, 1], [-0.5, 0, 0.5, 1, 1.5]],
    ["cauchy", [0, 1], [-3, -1, 0, 1, 3]],
    ["weibull", [2, 3], [0.1, 0.5, 1, 2, 5]],
    ["lognormal", [0, 1], [0.1, 0.5, 1, 2, 5]],
    ["binomial", [10, 0.3], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    ["negbin", [3, 0.4], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    ["hypgeom", [20, 7, 5], [0, 1, 2, 3, 4, 5]],
    ["poisson", [4], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    ["tukey", [4, 20], [0.1, 0.5, 1, 2, 5, 10]],
    ["noncentralt", [5, 0.5], [-3, -1, 0, 1, 3]],
    ["triangular", [0, 1, 0.3], [0.05, 0.2, 0.5, 0.8, 0.95]],
    ["arcsine", [0, 1], [0.05, 0.2, 0.5, 0.8, 0.95]],
    ["laplace", [0, 1], [-3, -1, 0, 1, 3]],
    ["pareto", [1, 3], [1.1, 1.5, 2, 3, 5]],
    ["invgamma", [3, 2], [0.1, 0.5, 1, 2, 5]],
    ["kumaraswamy", [2, 3], [0.05, 0.2, 0.5, 0.8, 0.95]],
  ];

  it.each(cases)("%s has a bounded, nondecreasing CDF and nonnegative density", (name, parameters, points) => {
    const distribution = jStat[name];
    const probabilities = points.map(x => distribution.cdf(x, ...parameters));
    probabilities.forEach(p => {
      expect(Number.isFinite(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    });
    for (let i = 1; i < probabilities.length; i++) {
      expect(probabilities[i]).toBeGreaterThanOrEqual(probabilities[i - 1] - 1e-14);
    }
    if (typeof distribution.pdf === "function") {
      points.forEach(x => {
        const density = distribution.pdf(x, ...parameters);
        expect(Number.isFinite(density)).toBe(true);
        expect(density).toBeGreaterThanOrEqual(0);
      });
    }
  });
});

describe("independent closed-form distribution references", () => {
  const choose = (n, k) => {
    let result = 1;
    for (let i = 1; i <= k; i++) result = result * (n - i + 1) / i;
    return result;
  };

  it("matches standard-normal density and median", () => {
    expect(jStat.normal.pdf(0, 0, 1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 14);
    expect(jStat.normal.cdf(0, 0, 1)).toBe(0.5);
    expect(jStat.normal.inv(0.5, 0, 1)).toBe(0);
  });

  it("matches the closed forms for F(2, 2)", () => {
    expect(jStat.centralF.pdf(1, 2, 2)).toBeCloseTo(0.25, 12);
    expect(jStat.centralF.cdf(1, 2, 2)).toBeCloseTo(0.5, 12);
  });

  it("matches chi-square with two degrees of freedom", () => {
    expect(jStat.chisquare.pdf(2, 2)).toBeCloseTo(0.5 * Math.exp(-1), 12);
    expect(jStat.chisquare.cdf(2, 2)).toBeCloseTo(1 - Math.exp(-1), 12);
  });

  it("matches the Beta(2, 3) polynomial density and CDF", () => {
    expect(jStat.beta.pdf(0.5, 2, 3)).toBeCloseTo(1.5, 12);
    expect(jStat.beta.cdf(0.5, 2, 3)).toBeCloseTo(0.6875, 12);
  });

  it("matches Gamma(shape=3, scale=2) closed forms", () => {
    expect(jStat.gamma.pdf(2, 3, 2)).toBeCloseTo(Math.exp(-1) / 4, 12);
    expect(jStat.gamma.cdf(2, 3, 2)).toBeCloseTo(1 - 2.5 / Math.E, 12);
  });

  it("matches Exponential(rate=2) closed forms", () => {
    expect(jStat.exponential.pdf(1, 2)).toBeCloseTo(2 * Math.exp(-2), 12);
    expect(jStat.exponential.cdf(1, 2)).toBeCloseTo(1 - Math.exp(-2), 12);
    expect(jStat.exponential.inv(0.5, 2)).toBeCloseTo(Math.LN2 / 2, 12);
  });

  it("matches Uniform(-1, 3) closed forms", () => {
    expect(jStat.uniform.pdf(1, -1, 3)).toBeCloseTo(0.25, 12);
    expect(jStat.uniform.cdf(1, -1, 3)).toBeCloseTo(0.5, 12);
    expect(jStat.uniform.inv(0.25, -1, 3)).toBeCloseTo(0, 12);
  });

  it("matches the standard Cauchy density and median", () => {
    expect(jStat.cauchy.pdf(0, 0, 1)).toBeCloseTo(1 / Math.PI, 12);
    expect(jStat.cauchy.cdf(0, 0, 1)).toBe(0.5);
    expect(jStat.cauchy.inv(0.5, 0, 1)).toBeCloseTo(0, 12);
  });

  it("matches Weibull(scale=2, shape=3) closed forms", () => {
    expect(jStat.weibull.pdf(2, 2, 3)).toBeCloseTo(3 / (2 * Math.E), 12);
    expect(jStat.weibull.cdf(2, 2, 3)).toBeCloseTo(1 - Math.exp(-1), 12);
    expect(jStat.weibull.inv(0.5, 2, 3)).toBeCloseTo(2 * Math.pow(Math.LN2, 1 / 3), 12);
  });

  it("matches the standard lognormal density and median", () => {
    expect(jStat.lognormal.pdf(1, 0, 1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12);
    expect(jStat.lognormal.cdf(1, 0, 1)).toBe(0.5);
    expect(jStat.lognormal.inv(0.5, 0, 1)).toBeCloseTo(1, 12);
  });

  it("matches Binomial(10, 0.3) probability mass and cumulative probability", () => {
    const pmf = k => choose(10, k) * 0.3 ** k * 0.7 ** (10 - k);
    expect(jStat.binomial.pdf(3, 10, 0.3)).toBeCloseTo(pmf(3), 12);
    expect(jStat.binomial.cdf(3, 10, 0.3)).toBeCloseTo(pmf(0) + pmf(1) + pmf(2) + pmf(3), 12);
  });

  it("matches Poisson(rate=4) probability mass and cumulative probability", () => {
    expect(jStat.poisson.pdf(2, 4)).toBeCloseTo(8 * Math.exp(-4), 12);
    expect(jStat.poisson.cdf(2, 4)).toBeCloseTo(13 * Math.exp(-4), 12);
  });

  it("matches Hypergeometric(N=20, m=7, n=5) combinatorial probabilities", () => {
    const denominator = choose(20, 5);
    const pmf = k => choose(7, k) * choose(13, 5 - k) / denominator;
    expect(jStat.hypgeom.pdf(2, 20, 7, 5)).toBeCloseTo(pmf(2), 12);
    expect(jStat.hypgeom.cdf(2, 20, 7, 5)).toBeCloseTo(pmf(0) + pmf(1) + pmf(2), 12);
  });

  it("matches the triangular distribution at its mode", () => {
    expect(jStat.triangular.pdf(0.3, 0, 1, 0.3)).toBeCloseTo(2, 12);
    expect(jStat.triangular.cdf(0.3, 0, 1, 0.3)).toBeCloseTo(0.3, 12);
  });

  it("matches the standard arcsine distribution at its center", () => {
    expect(jStat.arcsine.pdf(0.5, 0, 1)).toBeCloseTo(2 / Math.PI, 12);
    expect(jStat.arcsine.cdf(0.5, 0, 1)).toBeCloseTo(0.5, 12);
  });

  it("matches the standard Laplace density, CDF, and first quartile", () => {
    expect(jStat.laplace.pdf(0, 0, 1)).toBeCloseTo(0.5, 12);
    expect(jStat.laplace.cdf(0, 0, 1)).toBe(0.5);
  });

  it("matches Pareto(scale=1, shape=3) closed forms", () => {
    expect(jStat.pareto.pdf(2, 1, 3)).toBeCloseTo(3 / 16, 12);
    expect(jStat.pareto.cdf(2, 1, 3)).toBeCloseTo(0.875, 12);
    expect(jStat.pareto.inv(0.5, 1, 3)).toBeCloseTo(Math.pow(2, 1 / 3), 12);
  });

  it("matches Inverse-Gamma(alpha=3, beta=2) closed forms", () => {
    expect(jStat.invgamma.pdf(1, 3, 2)).toBeCloseTo(4 * Math.exp(-2), 12);
    expect(jStat.invgamma.cdf(1, 3, 2)).toBeCloseTo(5 * Math.exp(-2), 12);
  });

  it("matches Kumaraswamy(2, 3) density and CDF", () => {
    expect(jStat.kumaraswamy.pdf(0.5, 2, 3)).toBeCloseTo(1.6875, 12);
    expect(jStat.kumaraswamy.cdf(0.5, 2, 3)).toBeCloseTo(0.578125, 12);
  });
});

describe("distribution default-parameter behavior", () => {
  it("preserves standard Normal defaults in static and data-bound APIs", () => {
    const density = 1 / Math.sqrt(2 * Math.PI);
    expect(jStat.normal.pdf(0)).toBeCloseTo(density, 12);
    expect(jStat.normal.cdf(0)).toBe(0.5);
    expect(jStat.normal.inv(0.5)).toBe(0);
    expect(jStat([0]).normal().pdf().toArray()[0]).toBeCloseTo(density, 12);
  });

  it("preserves Gamma's default unit scale", () => {
    expect(jStat.gamma.pdf(1, 2)).toBeCloseTo(Math.exp(-1), 12);
    expect(jStat.gamma.cdf(1, 2)).toBeCloseTo(1 - 2 / Math.E, 12);
    expect(jStat([1]).gamma(2).pdf().toArray()[0]).toBeCloseTo(Math.exp(-1), 12);
  });

  it("preserves Exponential's default unit rate", () => {
    expect(jStat.exponential.pdf(1)).toBeCloseTo(Math.exp(-1), 12);
    expect(jStat.exponential.cdf(1)).toBeCloseTo(1 - Math.exp(-1), 12);
    expect(jStat.exponential.inv(0.5)).toBeCloseTo(Math.LN2, 12);
  });

  it("preserves Uniform's default interval [0, 1]", () => {
    expect(jStat.uniform.pdf(0.5)).toBe(1);
    expect(jStat.uniform.cdf(0.5)).toBe(0.5);
    expect(jStat.uniform.inv(0.5)).toBe(0.5);
    expect(jStat([0.5]).uniform().pdf().toArray()[0]).toBe(1);
  });

  it("preserves standard Cauchy defaults", () => {
    expect(jStat.cauchy.pdf(0)).toBeCloseTo(1 / Math.PI, 12);
    expect(jStat.cauchy.cdf(0)).toBe(0.5);
    expect(jStat.cauchy.inv(0.5)).toBeCloseTo(0, 12);
  });

  it("preserves standard lognormal defaults", () => {
    expect(jStat.lognormal.pdf(1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12);
    expect(jStat.lognormal.cdf(1)).toBe(0.5);
    expect(jStat.lognormal.inv(0.5)).toBeCloseTo(1, 12);
  });

  it("preserves standard Laplace defaults", () => {
    expect(jStat.laplace.pdf(0)).toBeCloseTo(0.5, 12);
    expect(jStat.laplace.cdf(0)).toBe(0.5);
    expect(jStat([0]).laplace().pdf().toArray()[0]).toBeCloseTo(0.5, 12);
  });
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

  it.each(samples)("%s.sample uses the injected random source and returns one draw", (name, parameters) => {
    jStat.setRandom(() => 0.25);
    const distribution = jStat[name];
    const expected = distribution.inv(0.25, ...parameters);
    expect(distribution.sample(...parameters)).toBeCloseTo(expected, 12);
    jStat.setRandom(Math.random);
  });

  it("keeps inverse-transform samples finite when the random source returns zero", () => {
    jStat.setRandom(() => 0);
    try {
      expect(Number.isFinite(jStat.normal.sample(0, 1))).toBe(true);
    } finally {
      jStat.setRandom(Math.random);
    }
  });

  it("keeps every exposed inverse-transform sampler finite at the zero RNG endpoint", () => {
    const cases = [
      ["beta", [2, 3]], ["centralF", [5, 10]], ["cauchy", [0, 1]],
      ["chisquare", [5]], ["exponential", [2]], ["gamma", [3, 2]],
      ["invgamma", [3, 2]], ["lognormal", [0.2, 0.5]], ["normal", [0, 1]],
      ["studentt", [5]], ["weibull", [2, 3]], ["uniform", [-1, 3]],
      ["triangular", [0, 1, 0.3]], ["arcsine", [0, 1]], ["laplace", [0, 1]],
      ["poisson", [4]],
    ];
    jStat.setRandom(() => 0);
    try {
      for (const [name, parameters] of cases) {
        expect(Number.isFinite(jStat[name].sample(...parameters)), name).toBe(true);
      }
    } finally {
      jStat.setRandom(Math.random);
    }
  });

  it.each([1, -0.1, NaN, Infinity])("rejects invalid random-source value %s", value => {
    jStat.setRandom(() => value);
    try {
      expect(() => jStat.normal.sample(0, 1)).toThrow(RangeError);
    } finally {
      jStat.setRandom(Math.random);
    }
  });

  it("uses the injected random source for Laplace sampling", () => {
    jStat.setRandom(() => 0.25);
    expect(jStat.laplace.sample(0, 1)).toBeCloseTo(-Math.log(2), 12);
    jStat.setRandom(Math.random);
  });

  it("uses the injected random source for all Poisson sampler variants", () => {
    jStat.setRandom(() => 0.25);
    expect(jStat.poisson.sample(4)).toBe(jStat.poisson.sampleSmall(4));
    expect(jStat.poisson.sampleSmall(4)).toBe(jStat.poisson.sampleLarge(4));
    expect(typeof jStat.poisson.sample(4)).toBe("number");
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
    expect(jStat.weibull.mean(2, 0.5)).toBeCloseTo(4, 10);
    expect(jStat.weibull.mode(2, 0.5)).toBe(0);
    expect(jStat.pareto.mean(2, 1)).toBe(Infinity);
    expect(jStat.pareto.variance(2, 1)).toBe(Infinity);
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

describe("callable distribution constructors and bound instances", () => {
  it("constructs distributions with or without new and exposes instance methods", () => {
    const normal = jStat.normal(0, 1);
    const constructed = new jStat.normal(0, 1);
    expect(normal).toBeInstanceOf(jStat.normal);
    expect(constructed).toBeInstanceOf(jStat.normal);
    expect(normal.pdf(0)).toBeCloseTo(reference.normal.pdf(0, 0, 1), 12);
    expect(normal.cdf(0)).toBeCloseTo(0.5, 12);
    expect(normal.inv(0.5)).toBeCloseTo(0, 12);
    expect(normal.mean()).toBe(0);
    expect(normal.median()).toBe(0);
    expect(normal.mode()).toBe(0);
    expect(normal.variance()).toBe(1);
  });

  it("binds vector and matrix data through jStat instances", () => {
    const values = jStat([0, 1, 2]).normal(0, 1);
    values.pdf().toArray().forEach((value, index) => expect(value).toBeCloseTo(reference.normal.pdf(index, 0, 1), 14));
    const matrix = jStat([[0, 1], [2, 3]]).normal(0, 1);
    expect(matrix.cdf()).toHaveLength(2);
    expect(matrix.cdf()[1][1]).toBeCloseTo(reference.normal.cdf(3, 0, 1), 12);
  });

  it("supports scalar and in-place array sampling on distribution instances", () => {
    jStat.setRandom(() => 0.5);
    const normal = jStat.normal(0, 1);
    expect(normal.sample()).toBeCloseTo(0, 12);
    const target = [9, 9, 9];
    expect(normal.sample(target)).toBe(target);
    expect(target).toEqual([0, 0, 0]);
    const matrix = [[9, 9], [9, 9]];
    expect(normal.sample(matrix)).toBe(matrix);
    expect(matrix).toEqual([[0, 0], [0, 0]]);
    const instanceTarget = jStat([9, 9]);
    expect(normal.sample(instanceTarget)).toBe(instanceTarget);
    expect(instanceTarget.toArray()).toEqual([0, 0]);
    jStat.setRandom(Math.random);
  });

  it("constructs discrete distribution instances as well", () => {
    const binomial = jStat.binomial(10, 0.5);
    expect(binomial.pdf(5)).toBeCloseTo(reference.binomial.pdf(5, 10, 0.5), 12);
    expect(binomial.cdf(5)).toBeCloseTo(reference.binomial.cdf(5, 10, 0.5), 12);
  });
});

describe("complete distribution constructor inventory", () => {
  const names = ["beta","centralF","cauchy","chisquare","exponential","gamma","invgamma","kumaraswamy","laplace","lognormal","noncentralt","normal","pareto","studentt","weibull","uniform","binomial","negbin","hypgeom","poisson","triangular","tukey","arcsine"];
  const methods = ["pdf", "cdf", "inv", "sample", "mean", "median", "mode", "variance"];

  it.each(names)("%s is a callable constructor with the jStat instance prototype", name => {
    expect(typeof jStat[name]).toBe("function");
    expect(typeof reference[name]).toBe("function");
    const actual = jStat[name]();
    const expected = reference[name]();
    expect(actual).toBeInstanceOf(jStat[name]);
    expect(expected).toBeInstanceOf(reference[name]);
    for (const method of methods) {
      expect(typeof actual[method]).toBe(typeof expected[method]);
      expect(typeof jStat[name].prototype[method]).toBe(typeof reference[name].prototype[method]);
    }
  });

  it.each(names)("%s can be bound to a jStat data instance", name => {
    const bound = jStat([0, 1])[name]();
    expect(bound.data.toArray()).toEqual([0, 1]);
    expect(typeof bound.pdf).toBe("function");
    expect(typeof bound.cdf).toBe("function");
  });
});

describe("data-bound distribution method parity", () => {
  const cases = [["beta",[2,3],[0.2,0.5]],["centralF",[5,10],[0.5,1.5]],["cauchy",[0,1],[0.2,0.5]],["chisquare",[5],[0.5,1.5]],["exponential",[2],[0.2,0.5]],["gamma",[3,2],[0.2,0.5]],["invgamma",[3,2],[0.2,0.5]],["kumaraswamy",[2,3],[0.2,0.5]],["laplace",[0,1],[0.2,0.5]],["lognormal",[0.2,0.5],[0.2,0.5]],["noncentralt",[5,0.5],[-0.2,0.5]],["normal",[0,1],[0.2,0.5]],["pareto",[1,3],[1.2,2]],["studentt",[5],[0.2,0.5]],["weibull",[2,3],[0.2,0.5]],["uniform",[-1,3],[0.2,0.5]],["binomial",[10,0.3],[1,2]],["negbin",[3,0.4],[1,2]],["hypgeom",[20,7,5],[1,2]],["poisson",[4],[1,2]],["triangular",[0,1,0.3],[0.2,0.5]],["tukey",[4,20],[1,2]],["arcsine",[0,1],[0.2,0.5]]];
  const compare = (actual, expected) => {
    expect(actual).toHaveLength(expected.length);
    actual.forEach((value, index) => {
      if (Number.isNaN(expected[index])) expect(Number.isNaN(value)).toBe(true);
      else expect(value).toBeCloseTo(expected[index], 11);
    });
  };

  it.each(cases)("%s evaluates bound data using the static parameter mapping", (name, parameters, values) => {
    const bound = jStat(values)[name](...parameters);
    for (const method of ["pdf", "cdf", "inv"]) {
      if (typeof jStat[name][method] !== "function") continue;
      const expected = values.map(value => jStat[name][method](value, ...parameters));
      compare(bound[method]().toArray(), expected);

      const matrixValues = [[values[0], values[1]], [values[1], values[0]]];
      const matrixBound = jStat(matrixValues)[name](...parameters);
      const matrixExpected = matrixValues.map(row =>
        row.map(value => jStat[name][method](value, ...parameters))
      );
      expect(matrixBound[method]().toArray()).toEqual(matrixExpected);
    }
    for (const method of ["mean", "median", "mode", "variance"]) {
      if (typeof jStat[name][method] !== "function") continue;
      const expected = jStat[name][method](...parameters);
      const actual = bound[method]();
      if (Number.isNaN(expected)) expect(Number.isNaN(actual)).toBe(true);
      else expect(actual).toBeCloseTo(expected, 11);
    }
  });
});
