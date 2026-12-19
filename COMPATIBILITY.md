# Compatibility status

The target is the public API of **jStat 1.9.6**. The canonical API inventory and migration guide are maintained in
[rStats.js](https://github.com/numero-uno-jpn/rStats.js/blob/main/test/fixtures/jstat-api.json) and
[its jStat migration guide](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

This package is an early compatibility implementation, not a complete drop-in replacement. The presence of a
method in the facade does not yet mean that its full jStat contract has been verified.

## Verified areas in this iteration

- ESM default and named exports, plus compile-time checks for the core TypeScript declarations.
- TypeScript exposes the optional `data` property on a distribution instance as its originating `JStatInstance`,
  matching the runtime behavior of data-bound distribution constructors.
- All 177 unique root-level public names in the jStat 1.9.6 inventory now have explicit declarations; this is
  surface coverage, while exact nested signatures and instance overloads still require review.
- All 23 distribution facades, five `jStat.utils` members, and three instance-only `jStat.fn` methods in the
  inventory are also explicitly declared and compile-time exercised.
- The public facade no longer has a permissive string index signature returning `any`; custom properties added
  through one-argument `extend` retain their inferred types.
- The overloaded `row` helper now has distinct scalar, vector, and matrix return types for numeric and index-array
  selections, matching its runtime shape behavior.
- The public `jStat.fn` prototype is typed from known `JStatInstance` members (plus its constructor), rather than
  exposing an unrestricted `any`-valued method record.
- A regression test now parses the declaration file and checks it against the API inventory, including generic
  methods, prototype-only paths, utilities, all distribution methods, and Poisson's extra sampler methods.
- CI now packs the actual tarball, installs it in a fresh temporary project with its peer dependency, and smoke-tests
  the ESM entry point plus a distribution calculation.
- Callable vector/matrix facade behavior, including indexed own rows, `length`, `toArray()`, constructor mapping callbacks,
  cloning, `instanceof`, mutation semantics, all vector/matrix summary methods, matrix arithmetic/linear-algebra
  instance methods, and instance inference/confidence-interval helpers.
- Core matrix shape helpers and transformations, including mutating `map` and `sliceAssign` behavior, tested against jStat 1.9.6.
- Matrix division and multiplication return shapes, row-wise dot products, first-row matrix norms, and vector-preserving
  `exp`, `log`, and `abs` results.
- Descriptive statistics and distribution summary methods, including explicit tests for corrected Uniform and Arcsine
  modes, boundary moments, Weibull variance precision, and the intentional chi-square/Pareto/Kumaraswamy differences.
- All 23 jStat distribution constructors are callable with or without `new`; their constructor identity and generated
  instance method slots are checked against jStat 1.9.6. Data-bound instances are checked for all 23 distributions.
- Data-bound distribution PDF, CDF, and inverse-CDF argument forwarding is tested for all 23 distributions on both
  vectors and 2×2 matrices. Available moment methods are checked against the corresponding wrapper static methods.
- CDF support boundaries and infinite-tail limits are checked for all 23 distributions, including continuous,
  discrete, bounded, and noncentral distributions.
- For all 17 continuous distributions exposing an inverse CDF, quantiles at probabilities 0.1, 0.5, and 0.9
  are checked for strict monotonicity and CDF round-trip consistency.
- For all 23 distributions, representative valid-parameter grids check that CDF values remain finite and within
  [0, 1], CDF values are nondecreasing, and every exposed PDF/PMF is finite and nonnegative.
- Independent closed-form PDF/PMF and CDF references cover 19 representative cases across standard, bounded,
  discrete, and heavy-tailed distributions; these checks do not use jStat as the expected-value oracle.
- Default parameters are verified for Normal, Gamma, Exponential, Uniform, Cauchy, lognormal, and Laplace,
  including data-bound instance evaluation where applicable.
- Gamma, beta, factorial/combinatoric, and error special functions, with both jStat parity checks and independent
  mathematical reference values.
- z/t statistics and p-value overloads, Tukey q statistics, PCA orientation, QR factorization, Runge–Kutta, natural
  cubic spline interpolation, and Richardson extrapolation.
- Regression matrix builders, least-squares fits, residuals, and instance-only test helpers.
- `setRandom` injection for `rand`, `randn`, `randg`, and every distribution sampler exposed by this wrapper.
- Inverse-transform samplers validate custom RNG outputs as finite values in [0, 1), and move an exact zero to
  the smallest positive 53-bit probability so continuous quantiles do not produce infinite samples.
- Histogram defaults, strict/weak percentile ranks, pooled variance, ANOVA/F-test overloads, Tukey HSD pair tuples,
  and both confidence-interval overloads.
- Empty-input and singleton edge behavior for descriptive statistics, plus zero-sized random matrix dimensions.

The API inventory test checks all 307 public paths recorded for jStat 1.9.6, including the low-level `householder` helper.
The inventory test checks API presence, not complete semantic parity; each method still needs behavior and edge-case tests.

The current successful GitHub Actions run (HEAD `3f8d598`) passes 712 tests across 13 test files, the TypeScript typecheck, `npm pack --dry-run`, and the benchmark syntax check. CI remains the executable verification gate; a queued or running workflow is not a passing test result.

## Known limitations and remaining work

- Full behavioral parity for every public method, including exact defaults, overloads, callback behavior, mutation behavior,
  return shapes, and edge cases.
- Distribution parameter mappings and summary formulas still need broader independent mathematical reference checks,
  especially for support boundaries, invalid parameters, and limiting cases. The current vector/matrix instance tests
  verify parameter forwarding to the static facade; they do not independently prove each distribution formula.
- Error behavior and edge cases require systematic tests.
- The TypeScript declarations provide useful types for common core methods, but the remaining public API needs a more complete type model.
- Broader independent numerical reference coverage and performance benchmarks remain to be added.

## Intentional differences from jStat 1.9.6

- The chi-square median uses the accurate inverse CDF rather than jStat's Wilson–Hilferty approximation.
- The Pareto median uses the distribution's mathematical median, not jStat's incorrect `scale * shape * sqrt(2)` expression.
- Kumaraswamy variance is calculated rather than throwing jStat's "variance not yet implemented" error.
- Uniform and Arcsine modes are reported as `NaN` (no unique finite mode) rather than throwing jStat's "mode is not yet implemented" error.
- The Uniform median is the mathematical midpoint; jStat 1.9.6's implementation calls its vector mean with scalar arguments and returns an invalid result.
- The regularized incomplete beta function returns its mathematical boundary values (0 below the support and 1 above it), rather than jStat's `false` sentinel.
- `gauss_quadrature` remains unimplemented, as it is in jStat 1.9.6.
- Random samples are generated through the configured random source using inverse-CDF sampling for supported distributions.
  The distribution is preserved, but seeded sample sequences are not guaranteed to be bit-for-bit identical to jStat.
- The single-array overload of `anovaftest(groups)` computes the correct residual degrees of freedom. jStat 1.9.6
  derives zero numerator degrees of freedom for this overload and returns `NaN`; the wrapper intentionally fixes it.
- A constant-valued histogram puts all observations in the first bin. jStat's zero-width bin calculation leaves all bins
  at zero; the wrapper returns meaningful counts instead.
- `jacobi` uses rStats.js's symmetric eigensolver rather than jStat's approximate Jacobi rotations; eigenvalue order
  and last-bit results can differ.
- The unpivoted LU adapter throws on a zero pivot instead of returning non-finite factors; it does not silently switch
  to a pivoted algorithm because that would change jStat's factor ordering.
- `lagrange` uses rStats.js barycentric interpolation inside the node range and a normalized barycentric fallback for
  polynomial extrapolation outside it.
- jStat 1.9.6 marks its regression and regression-summary implementation as unfinished; this wrapper delegates OLS to
  rStats.js and returns coefficient vectors / structured fit results rather than reproducing the incomplete legacy path.
- `romberg` and `simpson` currently delegate to rStats.js adaptive integration, so their numerical methods differ
  from the named jStat algorithms even when the integral agrees.

## Numerical policy

Numerical defects in jStat are not intentionally reproduced. Where a correct result differs from jStat, the
difference must be documented and tested against an independent reference. API compatibility and numerical
equivalence are separate claims.
