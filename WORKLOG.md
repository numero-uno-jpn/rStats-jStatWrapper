# Development worklog

## Target

- Package: `@numero-uno-jpn/rstats-jstat-wrapper`
- Compatibility target: jStat `1.9.6`
- Repository: `numero-uno-jpn/rStats-jStatWrapper`
- Active branch: `main`

## Current implementation

The package is an independent ESM adapter over `@numero-uno-jpn/rstats`. It does not add legacy jStat naming or calling conventions to the rStats.js core.

Implemented areas include:

- Callable vector/matrix facade, constructor callbacks, instance cloning, prototype identity, own indexed rows,
  mutation semantics, all vector/matrix summary methods, matrix arithmetic/linear-algebra instance methods, and
  inference/confidence-interval methods.
- Descriptive statistics and matrix/vector operations, including matrix division, row-wise dot products, norm semantics,
  mutating map/slice assignment, and vector-preserving elementwise transforms.
- Distribution PDF/CDF/quantile functions, every inventoried distribution summary method, and deterministic sampler injection.
- ANOVA/Tukey HSD output adaptation, inference overloads, and special-function mappings.
- Linear algebra, regression, numerical integration/interpolation, PCA, QR, and test-statistic helpers.
- jStat-style random-source injection for `rand`, `randn`, `randg`, and all exposed distribution samplers.
- Core TypeScript declarations for distributions, inference, linear algebra, regression, utilities, random functions,
  and special functions, with compile-time API checks.
- A correctness-checked local benchmark harness and manually triggered GitHub Actions workflow; benchmark results have
  not yet been collected on a controlled machine.

## Verification

The jStat 1.9.6 API inventory is copied to `test/fixtures/jstat-api.json`. The API-surface test checks 307 public paths. All inventoried public paths are now represented, including `jStat.householder`.

The most recent fully successful CI run before the cleanup-only commit reported:

- 11 test files passed.
- 518 tests passed.
- `npm pack --dry-run` passed; no npm publication was performed.
- TypeScript typecheck passed.

CI must be rerun after every subsequent code change. Do not treat queued or running workflows as successful.

## Intentional compatibility differences

See `COMPATIBILITY.md`. In particular, the wrapper intentionally corrects jStat's inaccurate Pareto median, uses an accurate chi-square median, and implements Kumaraswamy variance rather than reproducing jStat's unimplemented method. Random sample sequences are not promised to match bit-for-bit when a custom random source is used.

## Audit findings and corrections

- The first independent API-signature review found that jStat.quantiles accepts optional Hyndman–Fan plotting-position parameters alphap and betap; the initial adapter silently ignored them. The adapter now preserves the type-9 default and evaluates the original plotting-position formula for non-default parameters. Regression tests compare both non-default parameterizations directly with jStat 1.9.6.
- A passing API-path inventory is not evidence of full behavioral compatibility. Callable distribution constructors and their instance methods remain an explicit release-blocking audit item, as do legacy numerical helper contracts.

## Completed audit step: callable distribution instances

- Compared the wrapper with the jStat 1.9.6 `distribution.js` constructor generator. All 23 distribution names are now callable constructors (with or without `new`), expose per-instance PDF/CDF/quantile and moment methods, and can be bound to vector/matrix data through `jStat(data).distribution(...parameters)`.
- Instance sampling now supports a scalar draw and in-place filling of an existing vector or matrix, using the wrapper's injected random source and existing static sampler implementations.
- Added regression coverage for continuous and discrete constructors, bound vector/matrix evaluation, constructor identity, moment methods, and scalar/in-place sampling. Added corresponding callable TypeScript declarations.
- Compatibility note: this step restores constructor and instance method shape. The precise per-distribution sampling algorithms and availability of every discrete sampler still require separate signature/parity review.
- The first CI run exposed an initialization-order defect: the constructor bridge attempted to attach methods to `jStat.fn` before that prototype object was created. The bridge registration was moved to immediately after prototype initialization. The initial failed runs are retained as audit evidence; the corrected HEAD must pass a fresh full CI run before this step is marked verified.
- The next CI run passed 521 tests and exposed one overly strict exact-equality assertion in the new vector-bound PDF test (a one-ULP floating-point difference). The assertion now uses a 14-digit numerical tolerance; this is a test correction, not a numerical implementation change.
- After that correction, all 522 tests passed. TypeScript then identified that `jStat(data).normal(...)` needed explicit instance-method declarations; all 23 distribution methods are now included in `JStatInstance`. The final CI run passed all 522 tests, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax check. This step is verified.

## Completed audit step: distribution sampler signatures

- Compared static sampler signatures against jStat 1.9.6 `distribution.js`. jStat's static `distribution.sample(...parameters)` returns one scalar observation; the wrapper incorrectly treated the first parameter as a requested sample count for most distributions.
- Changed the shared distribution factory and custom samplers (Poisson, triangular, arcsine, Laplace, inverse-Gamma) to the scalar jStat signature. Distribution-instance `sample(array)` now generates the required number of scalar draws and mutates the supplied vector/matrix in place; no custom count argument is inserted into the distribution parameters.
- The first sampler CI exposed legacy wrapper tests that had encoded the incorrect count-first convention (`normal.sample(3)` as three draws). Updated those tests to the actual jStat 1.9.6 scalar signature; array generation is tested only through the distribution instance method.
- A subsequent run passed all tests and found only that the TypeScript test's expected union omitted the newly supported `JStatInstance` return value for in-place sampling. Updated the type test to reflect the public contract; final CI is pending.
- Updated parity tests to check scalar sampling with injected randomness and to distinguish the static scalar API from the instance array-filling API. Instance sampling also accepts an existing `jStat` vector/matrix and mutates its backing data in place.
- Final CI passed all 522 tests, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax check. This step is verified.

## Completed audit step: full distribution constructor inventory

- Expanded constructor/prototype verification from representative Normal and Binomial cases to all 23 distribution constructors, checking callable construction, `instanceof`, and all eight generated instance method slots against jStat 1.9.6.
- Added data-bound constructor checks for every distribution name.
- Corrected the static TypeScript facade so Tukey alone omits the static `pdf` member (it exposes CDF and inverse CDF but no PDF); other distributions retain a required static PDF declaration.
- Added compile-time checks for all 23 callable constructors and an expected type error for `jStat.tukey.pdf`.
- Final CI passed all 568 tests, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax check. This step is verified.

## Completed audit step: bound distribution numerical parity

- Added parameterized data-bound instance checks for all 23 distributions. Each available PDF/CDF method is evaluated over representative vector data and compared with jStat 1.9.6; all available moment methods are checked against the corresponding static facade.
- Test inputs cover continuous and discrete supports, noncentral-t, bounded distributions, and Tukey's CDF-only interface. This validates argument order and parameter forwarding through `jStat(data).distribution(...parameters)`, beyond merely checking that methods exist.
- The first CI run found three false-positive failures in the new bound-method test: it compared bound wrapper results directly with jStat's numerical implementation at 11 decimal places. That mixed two separate contracts (parameter forwarding and numerical parity), and the observed differences were approximately 2e-9 for central-F, noncentral-t, and Student-t densities. Existing static distribution tests already cover numerical parity. The bound-instance test now compares each bound result with the wrapper's own static method, isolating parameter forwarding; no numerical tolerance was weakened and no production algorithm was changed.
- A fresh CI run verified the static-comparison correction: all 591 tests passed, along with TypeScript typecheck, package dry-run, and benchmark syntax validation.
- A further source review found that the data-bound PDF/CDF/quantile adapter mapped only one array level. That handled vectors but passed matrix rows as scalar arguments, so matrix-valued distribution evaluation was not actually supported despite the constructor accepting matrix-bound data. The evaluator now recursively maps nested arrays. The all-distribution parity test now checks PDF, CDF, and inverse-CDF forwarding for both vectors and 2×2 matrices against the wrapper's static methods.
- The full CI run for the matrix-aware implementation passed: 12 test files, 591 tests, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. Both the source fix and the expanded vector/matrix tests are verified.
- Updated `COMPATIBILITY.md` to describe the exact verified scope and to remove the stale 518-test/10-file count. It now explicitly distinguishes parameter-forwarding coverage from independent proof of the underlying distribution formulas.

## Completed audit step: distribution support boundaries

- Added 46 explicit CDF support-boundary and tail-limit cases covering all 23 distributions: lower/upper support endpoints, values below support, and negative/positive infinity as appropriate.
- Coverage includes continuous, discrete, bounded, and noncentral distributions; expected endpoint probabilities are asserted directly (0 or 1), rather than comparing only against jStat.
- CI passed all 637 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This boundary-test step is verified.
- Updated `COMPATIBILITY.md` with the precise coverage and current test count. This does not complete invalid-parameter behavior or prove all interior numerical formulas; those remain separate audit work.

## Completed audit step: continuous distribution quantile round trips

- Added round-trip tests for all 17 continuous distributions that expose an inverse CDF.
- At probabilities 0.1, 0.5, and 0.9, tests verify strictly increasing quantiles and check that applying the corresponding CDF returns the original probability to six decimal places.
- CI passed all 654 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- These are internal consistency checks between each distribution's CDF and inverse CDF; they complement, but do not replace, independent reference-value checks of the underlying formulas.
- Updated `COMPATIBILITY.md` with the verified scope and current test count.

## Completed audit step: probability invariants for all distributions

- Added representative valid-parameter grids for all 23 distributions. Tests check that CDF values are finite and stay in [0, 1], CDF values are nondecreasing across ordered evaluation points, and every exposed PDF/PMF is finite and nonnegative.
- The grid includes continuous, discrete, bounded, and noncentral distributions; Tukey is checked for CDF invariants and correctly has no PDF assertion because the API does not expose one.
- CI passed all 677 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` to describe the property coverage and current test count. These checks use mathematical probability invariants, not jStat as the sole oracle.

## Completed audit step: independent closed-form distribution references

- Added 19 direct mathematical reference tests for standard Normal, F(2,2), chi-square(2), Beta(2,3), Gamma(3,2), Exponential(2), Uniform(-1,3), standard Cauchy, Weibull(2,3), standard lognormal, Binomial(10,0.3), Poisson(4), Hypergeometric(20,7,5), triangular, arcsine, Laplace, Pareto(1,3), inverse-Gamma(3,2), and Kumaraswamy(2,3).
- Expected values are calculated from closed-form formulas and combinatorial sums, independently of jStat and rStats.js.
- The first run exposed an error in the test's Gamma CDF reference expression: it omitted the (z^2/2) term in the integer-shape incomplete-gamma formula. The observed wrapper value matched the correct formula; the expected expression was corrected. No production code was changed for this finding.
- The Laplace reference test was kept to PDF/CDF because the exposed jStat 1.9.6 Laplace API does not provide an inverse-CDF method.
- After correction, CI passed all 696 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the independent-reference scope and current test count.

## Completed audit step: inverse-transform random-source boundaries

- Added regression tests for an injected RNG returning exactly zero and for invalid outputs (1, negative, NaN, and Infinity).
- The tests reproduced two defects: an exact zero reached the inverse CDF and could produce an infinite continuous sample; out-of-range values were passed through without validation.
- Added a shared probability-source helper for all exposed inverse-transform distribution samplers. It rejects non-finite values and values outside [0, 1), and maps exactly zero to `Number.EPSILON / 2` so inverse-CDF sampling stays finite at the lower endpoint.
- Extended the zero-endpoint test across all 16 distributions exposing a sampler. The existing scalar sampling API and injected source remain unchanged for valid interior RNG values.
- CI passed all 702 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the RNG boundary behavior and current test count.

## Completed audit step: distribution default parameters

- Added direct closed-form tests for the documented default parameters of Normal, Gamma (unit scale), Exponential (unit rate), Uniform [0,1], standard Cauchy, standard lognormal, and standard Laplace.
- Also verified data-bound Normal, Gamma, Uniform, and Laplace instances with omitted distribution parameters, ensuring the defaults survive the constructor-to-static-method forwarding path.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the default-parameter coverage and current test count.

## Completed audit step: bound distribution instance TypeScript data

- Source inspection confirmed that `jStat(data).normal(...)` and the other data-bound distribution constructors store the originating `JStatInstance` in the distribution instance's `data` property.
- `DistributionInstance` previously omitted this runtime property. Added `readonly data?: JStatInstance` and a compile-time usage assertion.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` to record the corrected declaration.

## Completed audit step: root-level TypeScript API inventory

- Compared the 177 unique root-level public names in `test/fixtures/jstat-api.json` with `JStatFacade` declarations. Fourteen names lacked explicit declarations: `extend`, `rowa`, `cola`, `pooledvariance`, `pooledstdev`, `covariance`, `corrcoeff`, `spearmancoeff`, `stanMoment`, `pow`, `anovaftest`, `ftest`, `tukeyhsd`, and `significant`.
- Added declarations for all missing root-level paths and compile-time examples covering their principal signatures and overloads.
- The first typecheck found two overly broad declarations: `rowa` and `pow` returned unions too wide for matrix inputs. Replaced them with overloads matching scalar, vector, and matrix behavior.
- Re-ran the inventory comparison: all 177 root-level names now have explicit declarations. This does not yet establish complete type coverage for nested namespaces, prototype-only methods, or every overload.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the exact declaration coverage and remaining scope.

## Completed audit step: nested TypeScript API inventory

- Compared nested paths in the jStat 1.9.6 fixture with the declarations: all five `jStat.utils` members, all 23 distribution facades, and all three instance-only `jStat.fn` methods are explicitly declared.
- Added compile-time examples for the instance-only ANOVA/proportion-test methods and every utility member.
- Re-ran the nested inventory comparison: no missing declarations were found in these groups.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` to record the nested declaration coverage. Subsequent steps remove the facade's permissive index signature and add a regression guard for the inventory.

## Completed audit step: remove permissive TypeScript facade index signature

- The public `JStatFacade` previously ended with `[key: string]: any`, allowing misspelled or undeclared API calls to type-check and weakening the value of the API declaration audit.
- Removed that escape hatch after verifying that all 177 root-level inventory names and all inventoried nested groups have explicit declarations.
- Refined the one-argument `extend` overload to return `JStatFacade & T`, preserving inferred types for custom members added to the facade. Added a compile-time assertion that the custom member remains callable and typed.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` to record the stricter public typing behavior.

## Completed audit step: row helper TypeScript return shapes

- Source review showed that `jStat.row` returns a scalar for vector-plus-index, a vector for matrix-plus-index, a vector for vector-plus-index-array, and a matrix for matrix-plus-index-array.
- Replaced the broad union declaration with four overloads and added compile-time assertions for all four cases.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the overload coverage.

## Completed audit step: type the public jStat prototype

- Replaced `jStat.fn: Record<string, (...args: any[]) => any>` with `Partial<JStatInstance> & { constructor: JStatFacade }`.
- This makes known prototype methods type-safe and rejects unknown method names instead of silently accepting arbitrary `any` calls. Added compile-time assertions for the legacy instance-only ANOVA method, instance mean, and prototype constructor.
- CI passed all 709 tests across 12 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the prototype typing change.

## Completed audit step: automated TypeScript API inventory regression test

- Added `test/typescript-api-inventory.test.js`, which reads the canonical jStat 1.9.6 API fixture and inspects the public declaration text to guard root-level methods, prototype-only methods, utility members, distribution methods, and Poisson's extra sampler methods.
- The first test harness attempted to load the TypeScript compiler API at runtime, but the installed TypeScript 7 package did not expose the expected namespace in this Node test context. Replaced that dependency with a small balanced-block declaration reader; the test now uses no compiler-runtime API.
- The first successful parser run identified two parser-model corrections: generic `extend<T>` declarations must be recognized, and Poisson's `sampleSmall`/`sampleLarge` methods are declared in its distribution-specific extension rather than the shared facade.
- After those corrections, CI passed all 712 tests across 13 files, TypeScript typecheck, `npm pack --dry-run`, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the automated declaration-inventory guard and current test count.

## Completed audit step: clean-install package smoke test

- Extended GitHub Actions beyond `npm pack --dry-run`: CI now creates the actual npm tarball, installs it into a fresh temporary project, and resolves its declared peer dependency.
- The clean project imports the package through its published ESM entry point and checks both a descriptive statistic and a Normal density result. This validates the packed file list and package export path, not just the source checkout.
- CI passed all 712 tests across 13 files, TypeScript typecheck, `npm pack --dry-run`, the clean-install smoke test, and benchmark syntax validation. This step is verified.
- Updated `COMPATIBILITY.md` with the package-install verification.

## Completed five-stage pre-release audit (2026-12-19)

### 1. Remaining API overloads, mutation, return values, and errors

- Rechecked the implementation against the pinned jStat 1.9.6 API inventory and upstream source rather than inferring legacy spellings from appearance.
- Confirmed that the instance-only method is deliberately named `jStat.fn.anovaftes`; the static method remains `jStat.anovaftest`. An attempted normalization was a false positive, was reverted, and is explicitly recorded here to prevent recurrence.
- Added behavioral contract tests for both `create` overloads, one-argument and stepped `arange`, copying versus in-place `map`/ `cumreduce`, `alter`/ `clear` identity, slice and slice-assignment shapes, scalar collapse in matrix operations, and invalid iterative-solver inputs.
- Existing compatibility tests exercise the numeric, sample-data, and summary-statistic overloads for z/t statistics, q statistics, ANOVA, and confidence intervals. The API fixture still guards all 307 public paths.
- Final CI at this checkpoint passed 782 tests across 16 files, TypeScript checking, package dry-run, clean-install smoke test, and benchmark syntax validation (run 50489332690; subsequent workflow-only commit also passed run 50489361947).

### 2. Independent distribution numerics and invalid domains

- Retained the existing independent closed-form references and added independent Student-t (2 degrees of freedom) and Negative-Binomial (size 3, probability 0.4) references. These expected values are formula-derived, not taken from jStat or rStats.js.
- Added 22 invalid-parameter cases spanning the exposed distribution families and 13 out-of-range inverse-CDF probability cases. Invalid numerical results are accepted only when the operation throws or returns NaN; a plausible finite probability is rejected.
- The initial zero-standard-deviation Normal test was misclassified: the implementation returns a non-NaN boundary result for this degenerate limit. The invalid-parameter case was corrected to use a negative standard deviation. No production distribution algorithm was changed by this test correction.
- The distribution checks complement, but do not prove, every possible parameter combination or every summary formula. The existing support-boundary, monotonicity, quantile round-trip, probability-invariant, and independent-reference tests remain distinct forms of evidence.

### 3. TypeScript signature precision

- Added missing overloads for square `create(rows, callback)`, single-argument `arange(stop)`, sample-based `qscore`/`qtest`, and data-based plus summary-based z/t statistic and test calls.
- Refined instance return types where the runtime may return a scalar or a wrapped jStat instance, notably `multiply`, `divide`, `dot`, and `sliceAssign`.
- Added compile-time assertions for the new overloads and return shapes. The TypeScript check passed in the full CI run.

### 4. Real-machine benchmark

- Ran the correctness-checked benchmark on a GitHub-hosted Linux x64 runner: Node v22.24.0, AMD EPYC 7763 64-Core Processor. Benchmark run: 50489347169.
- Median results (microseconds per call):

  | Operation | rStats.js | Wrapper | jStat 1.9.6 | Wrapper overhead vs rStats.js |
  |---|---:|---:|---:|---:|
  | Mean · 2,000 values | 58.787 | 58.864 | 1.882 | +0.1% |
  | Normal CDF | 0.098 | 0.091 | 0.132 | -6.7% |
  | Matrix multiply · 16×16 | 23.604 | 24.463 | 12.539 | +3.6% |

- Correctness checks passed before timing. The benchmark workflow was restored to manual-only after the run.
- This is one cloud-runner observation over three operations, not a multi-machine benchmark or a measurement on the user's own computer. It cannot support general performance claims. The mean and matrix-multiply gaps versus jStat are principally rStats.js core-performance questions; this wrapper must not duplicate statistical algorithms to hide them.

### 5. Final pre-release audit

- Reviewed package metadata, ESM entry points and type export, Node engine requirement (>=22), peer dependency (`@numero-uno-jpn/rstats ^1.46.0`), package file allow-list, README, MIT license, and scoped package naming.
- CI successfully ran `npm pack --dry-run`, packed the package, installed it in a fresh temporary project with its peer dependency, and imported the package through its package entry point. The install audit reported zero vulnerabilities.
- No npm publication or release tag was created.
- **Release decision: NO-GO for npm publication at this checkpoint.** The package is a pre-release compatibility layer, not a fully proven drop-in replacement. The five audit activities in this work item are complete, but the limitations below remain real release blockers and must not be hidden by the passing test count.

## Remaining release work

1. Broaden behavioral coverage across all 307 public paths, especially less common callback, malformed-input, and boundary combinations. The API inventory proves path presence, not exhaustive semantics.
2. Expand independent numerical references for the remaining distributions and summary statistics. Two additional independent references and broad invariants do not constitute a proof of every formula.
3. Repeat benchmarks on the user's own hardware and at least one additional machine, and broaden workloads before making performance claims.
4. Investigate the observed rStats.js core mean and matrix-multiplication performance gaps in the core repository; do not add duplicate statistical algorithms to this wrapper.
5. Revisit the release gate only after those gaps have been addressed and the final package artifact has been revalidated. Do not publish from this audit checkpoint.


## Full upstream source review (2026-12-19)

The wrapper was reviewed against the actual jStat 1.9.6 source, pinned to
[`7c4d63ffdd9961f151aebc2ff78b3dc68c17143e`](https://github.com/jstat/jstat/commit/7c4d63ffdd9961f151aebc2ff78b3dc68c17143e),
not just the API inventory or a remembered description of the API. The review covered
`core.js`, `vector.js`, `distribution.js`, `special.js`, `test.js`,
`linearalgebra.js`, `regression.js`, and `models.js`. See [SOURCE_AUDIT.md](./SOURCE_AUDIT.md)
for the per-module findings and compatibility decisions.

### Previously missed source-level differences corrected

- Restored the actual array-backed `jStat.fn` prototype and its custom `map` method. This also preserves inherited native array methods and the expected `instanceof Array` behavior.
- Corrected instance summaries and cumulative operations for single-column matrices. jStat's transpose may collapse a one-column matrix to a vector; the instance layer must re-wrap that result before iterating rows.
- Matched the distinction between scalar static distribution functions and vectorized data-bound instance methods. Static `pdf`/`cdf`/`inv` calls are scalar; vector and matrix evaluation is performed through distribution instances and returns a jStat instance.
- Matched `create` allocation and invalid-dimension behavior, including the required callback, and routed `zeros`, `ones`, and `identity` through it.
- Restored upstream `extend` enumeration of inherited enumerable properties and the `utils.isFunction` predicate semantics.
- Restored multi-index `row`/`col` behavior and preserved vector versus column-matrix result shapes for triangular solves and least-squares solves.
- Completed the regression surface against `regression.js` and `models.js`: matrix-building helpers and matrix operations now return jStat instances where expected; `jMatYBar`, `residuals`, `sst`, `ssr`, and `sse` accept their legacy helper signatures; `models.ols` exposes its legacy result fields; and `regresst` exposes `anova`, `stats`, `regress`, and `yBar` alongside the rStats fit fields.
- Replaced the wrapper's duplicated normal and gamma random-generation algorithms with rStats.js inverse-CDF calls (`qnorm`/`qgamma`) using the configured random source.
- Corrected TypeScript overloads and callback declarations for the audited instance methods, regression helpers, and matrix right-hand-side solver forms.

### Source-review verification

- Added regression tests for array-backed prototype behavior, instance `map`, single-column summaries and cumulative results, scalar-only static distribution methods, invalid `create` dimensions, multi-index row/column selection, matrix right-hand-side solvers, jStat-instance linear-algebra inputs, and legacy regression result fields.
- CI at `ace117f2942fe1311f7ce366ce2792fca60a102d` passed: 782 tests across 16 files, TypeScript checking, package dry-run, clean-install smoke test, and benchmark syntax validation.
- The regression implementation continues to delegate model fitting and coefficient inference to rStats.js `lm`; no second OLS algorithm was introduced.

### Differences retained deliberately after source review

- Normal and gamma random generation now uses inverse-CDF sampling through rStats.js. The distribution is preserved, but exact seeded sample sequences differ from jStat's Marsaglia-based routines.
- The regression adapters preserve legacy result field names and helper signatures, but use rStats.js `lm` degrees of freedom and coefficient inference rather than reproducing jStat's off-by-one coefficient-test degrees of freedom.
- Missing or non-finite SOR relaxation parameters now throw a clear `TypeError` rather than silently returning non-finite iterates.
- `sliceAssign` does not mutate the caller's slice-specification object and uses the selected row's actual column bound, correcting the upstream row/column-bound mix-up.
- The wrapper retains small compatibility algorithms only where rStats.js has no equivalent public primitive: the public `betacf` helper, unpivoted LU and Householder compatibility operations, Jacobi/Gauss-Seidel/SOR iterative solvers, and the out-of-range barycentric interpolation fallback. Core distribution, inference, descriptive, OLS, and standard linear-algebra calculations remain delegated to rStats.js.

The source review does not make the release decision more permissive: 307 path presence and 782 passing tests still do not prove every possible overload, malformed input, or numerical formula. The npm publication decision remains **NO-GO** pending the release gaps recorded in `COMPATIBILITY.md`.


## Refactoring pass (2026-12-19)

- Consolidated the range-index calculation shared by `slice` and `sliceAssign` into `sliceIndices`, preserving the existing start/end/step defaults and reverse-range behavior.
- Consolidated vector and matrix right-hand-side handling for `triaUpSolve`, `triaLowSolve`, and `lstsq` into `solveWithMatrixRhs`; each solver still delegates each column to the corresponding rStats.js primitive.
- Removed duplicate Jacobi/Gauss-Seidel iteration branches, an unused matrix helper, and a no-op `jStat.models` self-assignment.
- Centralized the repeated asynchronous instance-callback contract in `withCallback`, retaining the 15 ms delay for linear-algebra instance methods and the default delay for other methods.
- Added explicit regression tests for positive/reverse slice ranges, slice assignment, and multi-column right-hand sides.
- This is a behavior-preserving cleanup; verify the full test suite and TypeScript/package checks on the resulting commit before treating the pass as complete.


### Follow-up cleanup

- Reused the single `unwrap` adapter for distribution-bound values and regression matrix constructors; removed the duplicate `valuesOf` converter.
- Removed repeated unwrapping in elementwise transforms and matrix/vector dispatch, while keeping normalization at the boundary that needs it.
- Simplified matrix detection after an input has already been unwrapped, and made augmented-matrix conversion evaluate each input only once.
- Kept vector/matrix instance shape rules local where static facade methods do not have the same contract. No API behavior was intentionally changed.


### Instance-method consolidation

- Reused one row-snapshot helper for the custom array-compatible `push`, `sort`, `splice`, and `slice` methods.
- Generated the parallel `cumsum` and `cumprod` instance methods from one implementation, retaining the same full-matrix option, callback behavior, and default column-wise orientation.


### Separate distribution and regression adapters

- Moved the 23-distribution facade, its shared constructor/prototype bridge, and distribution instance binding into `src/distributions.js`.
- Moved the legacy regression matrix helpers, OLS compatibility result adaptation, and `jStat.models.ols` registration into `src/regression.js`.
- Kept the main entry point responsible for constructing the facade and installing the adapters. Both modules receive the existing rStats.js functions and shared conversion helpers; they do not duplicate numerical implementations or create a second public entry point.


## npm 0.1.0 publication preparation (2026-12-19)

- Reassessed the remaining coverage and benchmark gaps as limitations to disclose, not reasons to block an explicitly early 0.1.x public preview. Do not describe this release as complete jStat drop-in parity or a 1.0.0 stability commitment.
- Added the jStat 1.9.6 MIT copyright and permission notice for compatibility code derived from the upstream implementation.
- Added that notice to the npm package allowlist and configured scoped publication as public in `publishConfig`.
- Updated README and compatibility status to describe the intended initial public-preview release. Actual npm publication still requires the maintainer's npm authentication.
