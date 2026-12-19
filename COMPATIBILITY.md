# Compatibility status

The target is the public API of **jStat 1.9.6**. The canonical API inventory and migration guide are maintained in
[rStats.js](https://github.com/numero-uno-jpn/rStats.js/blob/main/test/fixtures/jstat-api.json) and
[its jStat migration guide](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

This package is an early compatibility implementation, not a complete drop-in replacement. The presence of a
method in the facade does not yet mean that its full jStat contract has been verified.

## Verified areas in this iteration

- ESM default and named exports, plus compile-time checks for the core TypeScript declarations.
- Callable vector/matrix facade behavior, including indexed rows, `length`, `toArray()`, and instance methods.
- Core matrix shape helpers and transformations, tested against jStat 1.9.6.
- Descriptive statistics and selected probability distributions, tested by the existing parity suite.
- z/t statistics and p-value overloads, Tukey q statistics, PCA orientation, QR factorization, Runge–Kutta, natural
  cubic spline interpolation, and Richardson extrapolation.
- Regression matrix builders, least-squares fits, residuals, and instance-only test helpers.
- `setRandom` injection for `jStat.rand`.

The API inventory test checks the public paths recorded for jStat 1.9.6. It deliberately excludes one low-level helper
(`householder`) for which rStats.js has no directly equivalent public primitive. The inventory test checks API presence,
not complete semantic parity; each method still needs behavior and edge-case tests.

The GitHub Actions run is the executable verification gate; a queued or running workflow is not a passing test result.

## Known limitations and remaining work

- Full behavioral parity for every public method, including exact overloads, mutation behavior, callback behavior, and edge cases.
- Exact defaults, argument overloads, callback behavior, mutation behavior, and return shapes for every method.
- jStat's custom random source controls `rand`, `randn`, and `randg`, but is not yet wired into every distribution
  object's `sample` method.
- Distribution parameter mappings and summary methods still need a complete audit. Do not rely on all distribution
  summary methods until that audit is complete.
- Error behavior and edge cases require systematic tests.
- The TypeScript declarations provide useful types for common core methods, but the remaining public API needs a more complete type model.
- Independent numerical reference tests and performance benchmarks remain to be added.

## Intentional differences from jStat 1.9.6

- The chi-square median uses the accurate inverse CDF rather than jStat's Wilson–Hilferty approximation.
- The Pareto median uses the distribution's mathematical median, not jStat's incorrect `scale * shape * sqrt(2)` expression.
- Kumaraswamy variance is calculated rather than throwing jStat's "variance not yet implemented" error.
- `gauss_quadrature` remains unimplemented, as it is in jStat 1.9.6.
- Random samples are generated through the configured random source using inverse-CDF sampling for supported distributions.
  The distribution is preserved, but seeded sample sequences are not guaranteed to be bit-for-bit identical to jStat.

## Numerical policy

Numerical defects in jStat are not intentionally reproduced. Where a correct result differs from jStat, the
difference must be documented and tested against an independent reference. API compatibility and numerical
equivalence are separate claims.
