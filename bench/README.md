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


## One smoke-run observation

The harness was executed once on a GitHub-hosted runner (Node v22.24.0, Linux x64, AMD EPYC 7763). The observed median times were:

| Operation | Direct rStats.js | Wrapper | jStat 1.9.6 |
|---|---:|---:|---:|
| Mean · 2,000 values | 59.546 µs | 58.794 µs | 1.878 µs |
| Normal CDF | 0.088 µs | 0.094 µs | 0.131 µs |
| Matrix multiply · 16×16 | 25.411 µs | 23.642 µs | 12.503 µs |

This is one shared-runner observation, not a representative performance claim. It suggests that the wrapper adds little overhead in these cases, while direct rStats.js mean and matrix multiplication deserve separate performance investigation. The normal CDF was faster in rStats.js in this run. Repeat locally and on other hardware before drawing conclusions.
