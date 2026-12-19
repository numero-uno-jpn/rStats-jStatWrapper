# Upstream jStat 1.9.6 source audit

**Target:** jStat 1.9.6  
**Pinned upstream source:** [`7c4d63ffdd9961f151aebc2ff78b3dc68c17143e`](https://github.com/jstat/jstat/commit/7c4d63ffdd9961f151aebc2ff78b3dc68c17143e) — release 1.9.6.  
**Wrapper branch:** `main`  
**Wrapper audit checkpoint:** `ace117f2942fe1311f7ce366ce2792fca60a102d`

The review used the actual upstream source, not just the API inventory. The following source modules were read and compared with the wrapper:

| Upstream module | Review focus |
|---|---|
| `src/core.js` | Constructor/prototype, array behavior, allocation, mutation, slicing, utilities, RNG |
| `src/vector.js` | Vector/matrix summaries, cumulative functions, callbacks, row/column behavior |
| `src/distribution.js` | Static scalar methods, instance data binding, vectorized instance methods |
| `src/special.js` | Special functions, gamma/beta helpers, random normal/gamma routines |
| `src/test.js` | z/t/q tests, ANOVA helpers, proportion tests, significance |
| `src/linearalgebra.js` | Matrix arithmetic, factorization, triangular and least-squares solver shapes, iterative methods, integration/interpolation |
| `src/regression.js` | Regression matrix helpers, residual/sum-of-squares helpers, `regress` and `regresst` result contracts |
| `src/models.js` | `models.ols` result fields and inference summaries |

## Findings corrected

### Core object and array behavior

- `jStat.fn` is itself an array and is used as the prototype. The wrapper previously used an object inheriting from `Array.prototype`, which omitted `Array.isArray(jStat.fn)` behavior, and its custom instance `map` implementation was missing. The prototype is now array-backed and the jStat-specific `map` is implemented. Tests cover `instanceof Array`, native array methods, mutation, and map's in-place option.
- The source's instance summaries and cumulative functions transpose matrices before iterating columns. A one-column matrix transposes into a vector; treating that vector as a list of rows gave incorrect results. The wrapper now re-wraps the transpose before iterating. Tests compare one-column and one-row matrix orientations against upstream for summaries and cumulative operations.
- `create` uses native `Array` allocation and invokes the supplied callback. The wrapper now follows that behavior, including invalid dimensions and the missing-callback error. `zeros`, `ones`, and `identity` route through the same constructor.
- `extend` copies inherited enumerable properties, not only own properties. `utils.isFunction` uses the upstream `[object Function]` predicate semantics; both are now covered.
- Instance `row` and `col` accept arrays of indices as well as scalar indices. This is now implemented and tested.
- Core/vector callbacks use the upstream default timer delay; the linear-algebra callback methods retain their distinct 15 ms delay.

### Distribution behavior

- Static distribution `pdf`, `cdf`, and `inv` calls are scalar operations in the upstream API. The rStats.js functions accept vectors, so the wrapper initially exposed vectorized static calls that jStat does not. The static facade now preserves scalar-only semantics.
- Vector and matrix evaluation is performed by data-bound distribution instances. Those instance methods return jStat instances, including when the data is supplied explicitly. This is tested separately from the scalar static API.
- Normal and gamma random generators no longer duplicate the upstream sampling algorithms. They use rStats.js inverse-CDF functions `qnorm` and `qgamma` with the configured random source.

### Linear algebra and matrix shapes

- The upstream triangular solvers and `lstsq` preserve whether the right-hand side is a vector or a column/matrix. The wrapper previously flattened every right-hand side and always returned a vector. It now preserves vector versus matrix shape and supports multiple right-hand-side columns by solving each column through rStats.js.
- Static linear-algebra entry points now normalize jStat instances before calling rStats.js, including determinant, inverse, QR, arithmetic, and solve functions.
- Multi-index `row`/`col` selection and degenerate matrix orientations have explicit regression tests.

### Regression and model result contracts

- The upstream regression helpers return jStat instances from matrix builders and selected matrix operations. The wrapper now preserves those result shapes for `buildxmatrix`, `builddxmatrix`, `buildjxmatrix`, `buildymatrix`, `buildjymatrix`, `matrixmult`, `matrixsubtract`, and `xtranspx`.
- Restored the two-argument matrix-product form of `jMatYBar`, the vector-pair form of `residuals`, and the legacy `sst`, `ssr`, and `sse` helper signatures. The wrapper's design-matrix convenience forms remain available.
- `models.ols` now exposes the legacy `exog`, `endog`, `nobs`, `df_model`, `df_resid`, `coef`, `predict`, `resid`, `ybar`, `SST`, `SSE`, `SSR`, `R2`, `t`, `f`, and `adjust_R2` fields, alongside the rStats.js fit result.
- `regresst` preserves `anova`, `stats`, `regress`, and `yBar` as well as the rStats.js model fields. Model fitting, standard errors, coefficient tests, and F-test results are delegated to rStats.js `lm`; no second OLS implementation was added.
- The legacy instance-only spelling `jStat.fn.anovaftes` is intentionally retained. It is not renamed to `anovaftest`.

### TypeScript declarations

- Added missing overloads for `create`, `arange`, q/z/t statistics, regression helpers, vector/matrix right-hand-side solvers, and scalar-or-instance return shapes.
- Added callback signatures for vector summaries, matrix dimensions, linear-algebra instance methods, and inherited array operations. Compile-time tests exercise representative callback and return-value cases.

## Intentional differences and compatibility primitives

- Normal and gamma samples use inverse-CDF sampling. The distribution is preserved, but seeded sample sequences differ from jStat's Marsaglia-based routines.
- Regression inference uses rStats.js `lm` degrees of freedom and coefficient inference rather than reproducing jStat's off-by-one coefficient-test degrees of freedom.
- A missing/non-finite SOR relaxation parameter throws `TypeError` rather than silently returning non-finite iterates.
- `sliceAssign` does not mutate the caller's selection specification and corrects the upstream row/column bound mix-up.
- The wrapper retains small compatibility algorithms where rStats.js has no equivalent public primitive: the public `betacf` helper, unpivoted LU and Householder operations, Jacobi/Gauss-Seidel/SOR iterative solvers, and the out-of-range barycentric interpolation fallback. The standard statistical calculations remain delegated to rStats.js.
- `gauss_quadrature` remains unimplemented, matching jStat 1.9.6. `romberg` and `simpson` delegate to rStats.js adaptive integration, so their numerical method differs from the original implementation.

## Verification

At `ace117f2942fe1311f7ce366ce2792fca60a102d`, CI passed:

- 782 tests across 16 files
- TypeScript typecheck
- `npm pack --dry-run`
- Actual tarball install and import in a clean temporary project
- Benchmark syntax validation

This source audit improves confidence and closes several previously missed API-shape and edge-case gaps. It does **not** prove exhaustive behavior for all 307 paths or all numerical domains. npm publication remains **NO-GO** until the broader behavioral, independent-numerics, and multi-machine benchmark gaps in [COMPATIBILITY.md](./COMPATIBILITY.md) are addressed.
