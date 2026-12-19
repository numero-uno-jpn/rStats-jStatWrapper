# Benchmark methodology

Run from the repository root:

```sh
npm run benchmark
```

A manual GitHub Actions run is also available under **Actions → Benchmark → Run workflow**.

The harness compares three paths:

1. Direct calls to `@numero-uno-jpn/rstats`.
2. Calls through this jStat-compatible wrapper.
3. Direct calls to jStat 1.9.6.

It checks numerical outputs before measuring time. The benchmark cases are mean, standard-normal CDF, and 16×16 matrix multiplication. The unfinished jStat 1.9.6 regression implementation is excluded from comparative timing. Each result is the median of five timing rounds after warm-up.

The harness reports nanoseconds per call converted to microseconds, plus wrapper overhead relative to the direct rStats.js call.

## Interpretation

- Run on an otherwise idle machine and record the Node.js version and hardware.
- Repeat on more than one machine before drawing general conclusions.
- Small operations can be dominated by call and allocation overhead.
- Do not compare timings if the correctness checks fail.
- These microbenchmarks do not establish performance for every API or workload.
- The benchmark is intentionally excluded from CI because timing varies with host load and hardware.


## Latest cloud-runner observation (2026-12-19)

The correctness-checked harness ran on a GitHub-hosted runner with Node v22.24.0, Linux x64, and an AMD EPYC 7763 64-Core Processor. Median times were:

| Operation | Direct rStats.js | Wrapper | jStat 1.9.6 | Wrapper overhead |
|---|---:|---:|---:|---:|
| Mean · 2,000 values | 58.787 µs | 58.864 µs | 1.882 µs | +0.1% |
| Normal CDF | 0.098 µs | 0.091 µs | 0.132 µs | -6.7% |
| Matrix multiply · 16×16 | 23.604 µs | 24.463 µs | 12.539 µs | +3.6% |

This is one cloud-runner observation over three operations, not a representative performance claim or a measurement on the user's own hardware. It suggests that wrapper overhead is small for these cases, while direct rStats.js mean and matrix multiplication remain much slower than jStat and deserve separate core-performance investigation. Repeat locally and on additional machines before drawing conclusions.
