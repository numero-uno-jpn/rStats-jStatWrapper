# Compatibility status

The target is the public API of **jStat 1.9.6**. The canonical API inventory and migration guide are maintained in
[rStats.js](https://github.com/numero-uno-jpn/rStats.js/blob/main/test/fixtures/jstat-api.json) and
[its jStat migration guide](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

**0.1.0 release assessment:** suitable for an initial public preview, with the limitations below clearly disclosed. All 307 inventoried public API paths are represented. The suite contains 784 tests across 16 files; TypeScript checking, package packing, clean-install smoke testing, and benchmark correctness checks have passed. The implementation has also been reviewed against the pinned jStat 1.9.6 source commit. This is not a claim of complete drop-in behavioral parity. See [SOURCE_AUDIT.md](./SOURCE_AUDIT.md) for the source-level audit.

## Verified areas

- ESM default and named exports, package entry-point resolution, and the public TypeScript declarations.
- All 177 unique root-level public names, all 23 distribution facades, five `jStat.utils` members, and three instance-only `jStat.fn` methods in the inventory are explicitly declared.
- The public facade has no permissive string index signature returning `any`. Custom properties added through one-argument `extend` retain inferred types.
- The declaration inventory regression test checks root-level names, prototype-only paths, utility members, distribution methods, and Poisson's extra sampler methods.
- TypeScript overloads cover square and rectangular `create`, one-argument and stepped `arange`, sample/summary overloads for q statistics, data/summary overloads for z/t statistics, ANOVA, and confidence intervals. Instance return types distinguish scalar results from wrapped instances where required.
- Callable vector/matrix facade behavior, including indexed rows, `length`, `toArray()`, constructor mapping callbacks, cloning, `instanceof`, mutation semantics, vector/matrix summaries, arithmetic, linear algebra, and inference helpers.
- Core matrix transformations and mutation behavior, including the array-backed `jStat.fn` prototype, custom instance `map`, inherited native array methods, `cumreduce`, `alter`, `clear`, `slice`, and `sliceAssign`; single-column summary/cumulative shapes, multi-index row/column selection, scalar collapse, and row-wise dot-product return shapes are tested.
- The legacy instance-only spelling `jStat.fn.anovaftes` is retained exactly as inventoried by jStat 1.9.6. The static method is `jStat.anovaftest`.
- All 23 distribution constructors are callable with or without `new`; constructor identity, generated instance method slots, and data binding are checked. Data-bound PDF, CDF, and inverse-CDF forwarding is checked for vectors and 2×2 matrices.
- Distribution support boundaries and infinite tails are checked for all 23 distributions. For all 17 continuous distributions exposing inverse CDFs, quantiles at probabilities 0.1, 0.5, and 0.9 are checked for monotonicity and CDF round-trip consistency.
- Representative valid-parameter grids check CDF finiteness, [0, 1] bounds, monotonicity, and nonnegative density/mass. Twenty-two invalid-parameter cases and thirteen out-of-range inverse-CDF cases check that invalid inputs do not silently produce plausible finite probability results.
- Twenty-one independent closed-form references cover representative standard, bounded, discrete, and heavy-tailed distributions. Expected values are calculated from mathematical formulas rather than using jStat or rStats.js as the sole oracle.
- Distribution default parameters, scalar static versus vectorized instance behavior, moment boundaries, inverse-CDF sampler RNG injection and endpoint validation, special functions, descriptive statistics, Tukey/ANOVA and z/t inference, vector/matrix right-hand-side solvers, matrix factorizations, interpolation/integration helpers, and legacy regression helper/result shapes have dedicated tests.
- CI runs 784 tests across 16 files, TypeScript checking, `npm pack --dry-run`, an actual tarball clean-install smoke test, and benchmark syntax validation.

## Internal refactoring

The compatibility facade keeps jStat's public surface while sharing implementation for slice indexing, matrix right-hand-side solves, callback dispatch, and parallel instance operations. Input unwrapping is centralized, and compatibility-only numerical routines remain limited to cases without an equivalent public rStats.js primitive. These changes do not expand the advertised API or claim broader behavioral parity.

## Benchmark checkpoint

A correctness-checked run on a GitHub-hosted runner (2026-12-19; Node v22.24.0; Linux x64; AMD EPYC 7763) produced the following medians:

| Operation | Direct rStats.js | Wrapper | jStat 1.9.6 | Wrapper overhead |
|---|---:|---:|---:|---:|
| Mean · 2,000 values | 58.787 µs | 58.864 µs | 1.882 µs | +0.1% |
| Normal CDF | 0.098 µs | 0.091 µs | 0.132 µs | -6.7% |
| Matrix multiply · 16×16 | 23.604 µs | 24.463 µs | 12.539 µs | +3.6% |

This is one cloud-runner observation over three operations, not a representative multi-machine benchmark. It does not measure the user's own hardware and must not be generalized to other workloads.

## Known limitations

- The API inventory checks that all 307 paths exist; it does not establish complete semantic parity for every overload, callback, mutation mode, malformed input, and edge case. Users should treat 0.1.x as an early compatibility release and validate their own usage.
- Independent numerical references cover 21 representative cases, not every distribution formula or every summary statistic. Probability invariants and CDF/quantile round trips are complementary checks, not independent proofs of all formulas.
- Only selected invalid-parameter and out-of-range probability cases have been exercised. Parameter-domain behavior is not exhaustive.
- Performance has been measured on one GitHub-hosted machine for only three workloads. The large mean and matrix-multiplication differences versus jStat primarily point to rStats.js core performance and require separate investigation.
- `gauss_quadrature` remains unimplemented, as it is in jStat 1.9.6. `romberg` and `simpson` currently delegate to rStats.js adaptive integration, so the numerical method differs from the legacy algorithm even when the integral agrees.
- The current audit decision is **GO for a public 0.1.0 preview**, not for a claim of complete jStat drop-in parity or a 1.0.0 stability commitment. Further behavioral and independent-numerics coverage, and broader benchmarking, should continue after the initial release.

## Intentional differences from jStat 1.9.6

- The chi-square median uses the accurate inverse CDF rather than jStat's Wilson–Hilferty approximation.
- The Pareto median uses the mathematical median, not jStat's incorrect `scale * shape * sqrt(2)` expression.
- Kumaraswamy variance is calculated rather than throwing jStat's "variance not yet implemented" error.
- Uniform and Arcsine modes are reported as `NaN` (no unique finite mode) rather than throwing jStat's "mode is not yet implemented" error.
- The Uniform median is the mathematical midpoint; jStat 1.9.6's implementation calls its vector mean with scalar arguments and returns an invalid result.
- The regularized incomplete beta function returns its mathematical boundary values (0 below the support and 1 above it), rather than jStat's `false` sentinel.
- Random samples are generated through the configured random source using inverse-CDF sampling for supported distributions, including normal and gamma generators via rStats.js `qnorm` and `qgamma`. The distribution is preserved, but seeded sample sequences are not guaranteed to be bit-for-bit identical to jStat.
- The single-array overload of `anovaftest(groups)` computes the correct residual degrees of freedom. jStat 1.9.6 derives zero numerator degrees of freedom for this overload and returns `NaN`; the wrapper intentionally fixes it.
- A constant-valued histogram puts all observations in the first bin. jStat's zero-width bin calculation leaves all bins at zero; the wrapper returns meaningful counts instead.
- `jacobi` uses rStats.js's symmetric eigensolver rather than jStat's approximate Jacobi rotations; eigenvalue order and last-bit results can differ.
- The unpivoted LU adapter throws on a zero pivot instead of returning non-finite factors; it does not silently switch to a pivoted algorithm because that would change jStat's factor ordering.
- `lagrange` uses rStats.js barycentric interpolation inside the node range and a normalized barycentric fallback for polynomial extrapolation outside it.
- The regression adapters delegate fitting and coefficient inference to rStats.js `lm`, while retaining legacy helper signatures and result fields such as `models.ols`'s `coef`, `R2`, `t`, `f`, `SST`, `SSE`, `SSR`, and `regresst`'s `anova`, `stats`, `regress`, and `yBar`. Inference follows rStats.js model degrees of freedom rather than reproducing jStat's off-by-one coefficient-test degrees of freedom.

- Static distribution `pdf`, `cdf`, and `inv` methods retain scalar input semantics; vector/matrix evaluation is performed by data-bound distribution instances. This distinction is tested explicitly.
- Missing/non-finite SOR relaxation parameters throw `TypeError` instead of silently producing non-finite iterates.
- `sliceAssign` leaves the caller's selection object unchanged and fixes the upstream row/column-bound mix-up.
- Small compatibility algorithms remain only where rStats.js has no equivalent public primitive: `betacf`, unpivoted LU, Householder, Jacobi/Gauss-Seidel/SOR iterative solvers, and the out-of-range barycentric interpolation fallback. Standard statistical calculations remain delegated to rStats.js.

## Numerical policy

Numerical defects in jStat are not intentionally reproduced. Where a correct result differs from jStat, the difference must be documented and tested against an independent reference. API compatibility and numerical equivalence are separate claims.
