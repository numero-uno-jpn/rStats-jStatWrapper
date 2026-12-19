# Compatibility status

The target is the public API of **jStat 1.9.6**. The canonical API inventory and migration guide are maintained in
[rStats.js](https://github.com/numero-uno-jpn/rStats.js/blob/main/test/fixtures/jstat-api.json) and
[its jStat migration guide](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

This package is an early compatibility implementation, not a complete drop-in replacement. The presence of a
method in the facade does not yet mean that its full jStat contract has been verified.

## Verified areas in this iteration

- ESM default and named exports.
- Basic callable facade behavior for vector and matrix inputs, including `length`, indexed rows, and `toArray()`.
- Core matrix shape helpers: `rows`, `cols`, `dimensions`, `row`, `col`, `diag`, `antidiag`, and `diagonal`.
- Core transformations: `map`, `cumreduce`, `transpose`, `clear`, and rectangular `identity`.
- `setRandom` injection for `jStat.rand`.

These areas have focused regression tests. The GitHub Actions run is the executable verification gate; a queued or
running workflow is not a passing test result.

## Known limitations and remaining work

- Full public API coverage, including all numerical methods, regression helpers, and instance-method semantics.
- Exact defaults, argument overloads, callback behavior, mutation behavior, and return shapes for every method.
- jStat's custom random source is not yet wired into every random distribution method; currently it controls the
  core `rand` matrix generator only.
- Distribution parameter mappings and summary methods require a complete audit. Do not rely on all distribution
  summary methods until that audit is complete.
- Error behavior and edge cases require systematic tests.
- The TypeScript declarations are intentionally permissive and need a proper public API type model.
- Independent numerical reference tests and performance benchmarks remain to be added.

## Numerical policy

Numerical defects in jStat are not intentionally reproduced. Where a correct result differs from jStat, the
difference must be documented and tested against an independent reference. API compatibility and numerical
equivalence are separate claims.
