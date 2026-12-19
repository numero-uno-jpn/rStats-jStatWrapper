# Development worklog

## Target

- Package: `@numero-uno-jpn/rstats-jstat-wrapper`
- Compatibility target: jStat `1.9.6`
- Repository: `numero-uno-jpn/rStats-jStatWrapper`
- Active branch: `main`

## Current implementation

The package is an independent ESM adapter over `@numero-uno-jpn/rstats`. It does not add legacy jStat naming or calling conventions to the rStats.js core.

Implemented areas include:

- Callable vector/matrix facade and common instance methods.
- Descriptive statistics and matrix/vector operations.
- Distribution PDF/CDF/quantile functions and distribution summaries.
- Linear algebra, regression, numerical integration/interpolation, PCA, QR, and test-statistic helpers.
- jStat-style random-source injection for `rand`, `randn`, `randg`, and supported distribution samplers.
- Core TypeScript declarations and a compile-time type check.

## Verification

The jStat 1.9.6 API inventory is copied to `test/fixtures/jstat-api.json`. The API-surface test checks 306 public paths. The only deliberately excluded path is the low-level `jStat.householder` helper, which has no directly equivalent rStats.js public primitive.

The most recent fully successful CI run before the cleanup-only commit reported:

- 10 test files passed.
- 451 tests passed.
- TypeScript typecheck passed.

CI must be rerun after every subsequent code change. Do not treat queued or running workflows as successful.

## Intentional compatibility differences

See `COMPATIBILITY.md`. In particular, the wrapper intentionally corrects jStat's inaccurate Pareto median, uses an accurate chi-square median, and implements Kumaraswamy variance rather than reproducing jStat's unimplemented method. Random sample sequences are not promised to match bit-for-bit when a custom random source is used.

## Remaining work

1. Continue the behavioral audit beyond API-path presence: overloads, mutation, return shapes, edge cases, and instance/prototype behavior.
2. Review every distribution parameterization and summary formula against independent mathematical references, not only jStat.
3. Expand TypeScript declarations beyond the currently typed core and selected numerical/regression methods.
4. Decide whether to implement the Householder reduction helper or keep it as the one documented API gap.
5. Add benchmark coverage for direct rStats.js calls versus wrapper calls after correctness work is stable.
6. Do not publish to npm until the remaining audit and release checks are complete.
