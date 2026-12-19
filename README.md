# rStats-jStatWrapper

A compatibility facade for applications migrating from **jStat 1.9.6** to **rStats.js**.

The wrapper preserves jStat-style names and argument order where practical, while delegating statistical calculations to rStats.js. It is not a fork of jStat and does not copy its numerical implementation.

> Status: pre-release compatibility layer. All 307 inventoried public API paths are represented; 784 automated tests across 16 files, TypeScript checks, package dry-run, and clean-install smoke tests pass. Full behavioral parity is not claimed. See [COMPATIBILITY.md](./COMPATIBILITY.md) for verified scope, known differences, and release blockers. This package has not been published to npm.

## Installation

This package has not yet been published to npm. The following is the intended installation command after publication:

```sh
npm install @numero-uno-jpn/rstats-jstat-wrapper @numero-uno-jpn/rstats
```

## Usage

```js
import jStat from "@numero-uno-jpn/rstats-jstat-wrapper";

jStat.mean([1, 2, 3]); // 2
jStat.normal.pdf(0, 0, 1); // standard normal density at zero
jStat.transpose([[1, 2], [3, 4]]);
```

The compatibility target is jStat 1.9.6. Differences caused by documented jStat defects are intentionally not reproduced when doing so would return an incorrect statistical result. See the upstream migration guide in [rStats.js](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

## Compatibility policy

- Preserve jStat parameter order and defaults where they are well-defined.
- Delegate statistical calculations to rStats.js.
- Keep ordinary JavaScript arrays and objects at the boundary.
- Document unsupported APIs and behavioral differences explicitly.
- Test against jStat 1.9.6 and independent reference values; agreement with jStat alone is not a correctness oracle.

## Development

```sh
npm install
npm test
npm run typecheck

# Optional local benchmark (not part of CI)
npm run benchmark
```

See [benchmark methodology](bench/README.md). Benchmark results are machine-dependent and should not be treated as guarantees.
