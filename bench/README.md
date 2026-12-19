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
