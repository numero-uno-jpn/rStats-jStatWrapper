import { createRequire } from "node:module";
import { performance } from "node:perf_hooks";
import * as R from "@numero-uno-jpn/rstats";
import jStat from "../src/index.js";

const legacy = createRequire(import.meta.url)("jstat").jStat;

const vector = Array.from({ length: 2000 }, (_, i) => Math.sin(i / 17) + Math.cos(i / 31));
const matrixA = Array.from({ length: 16 }, (_, row) =>
  Array.from({ length: 16 }, (_, col) => Math.sin(row + col + 1))
);
const matrixB = Array.from({ length: 16 }, (_, row) =>
  Array.from({ length: 16 }, (_, col) => Math.cos(row * 2 - col + 1))
);
const design = Array.from({ length: 80 }, (_, i) => [
  1,
  i / 10,
  Math.sin(i / 7),
  Math.cos(i / 11),
]);
const response = design.map(([intercept, x1, x2, x3]) =>
  1.2 * intercept + 0.7 * x1 - 0.4 * x2 + 0.25 * x3 + Math.sin(x1 * 3) * 0.01
);

function flatten(value) {
  return Array.isArray(value) ? value.flat(Infinity) : [value];
}

function assertEquivalent(label, left, right, tolerance = 1e-8) {
  const a = flatten(left), b = flatten(right);
  if (a.length !== b.length) throw new Error(`${label}: result lengths differ (${a.length} vs ${b.length})`);
  for (let i = 0; i < a.length; i++) {
    const scale = Math.max(1, Math.abs(a[i]), Math.abs(b[i]));
    if (!(Math.abs(a[i] - b[i]) <= tolerance * scale)) {
      throw new Error(`${label}: result differs at index ${i}: ${a[i]} vs ${b[i]}`);
    }
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function measure(fn, iterations, rounds = 5) {
  for (let i = 0; i < 100; i++) fn();
  const samples = [];
  for (let round = 0; round < rounds; round++) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) fn();
    samples.push(((performance.now() - start) * 1e6) / iterations);
  }
  return median(samples);
}

const benchmarks = [
  {
    name: "mean · 2,000 values",
    iterations: 5000,
    direct: () => R.mean(vector),
    wrapper: () => jStat.mean(vector),
    jstat: () => legacy.mean(vector),
  },
  {
    name: "normal CDF",
    iterations: 20000,
    direct: () => R.pnorm(0.75),
    wrapper: () => jStat.normal.cdf(0.75, 0, 1),
    jstat: () => legacy.normal.cdf(0.75, 0, 1),
  },
  {
    name: "matrix multiply · 16×16",
    iterations: 250,
    direct: () => R.matMul(matrixA, matrixB),
    wrapper: () => jStat.multiply(matrixA, matrixB),
    jstat: () => legacy.multiply(matrixA, matrixB),
  },
  {
    name: "OLS · 80×4 design",
    iterations: 40,
    direct: () => R.lm(design, response, { intercept: false }).coefficients,
    wrapper: () => jStat.models.ols(response, design).coefficients,
    jstat: () => legacy.regress(legacy(design), legacy(response)).toArray(),
  },
];

console.log(`Node ${process.version}; rStats.js / jStat compatibility benchmark`);
console.log("Correctness is checked before timing. Results are median nanoseconds per call.");
console.log("");

const rows = [];
for (const benchmark of benchmarks) {
  const expected = benchmark.direct();
  assertEquivalent(`${benchmark.name}: wrapper`, expected, benchmark.wrapper());
  assertEquivalent(`${benchmark.name}: jStat`, expected, benchmark.jstat());
  const directNs = measure(benchmark.direct, benchmark.iterations);
  const wrapperNs = measure(benchmark.wrapper, benchmark.iterations);
  const jstatNs = measure(benchmark.jstat, benchmark.iterations);
  rows.push({
    operation: benchmark.name,
    "rStats.js (µs)": (directNs / 1000).toFixed(3),
    "wrapper (µs)": (wrapperNs / 1000).toFixed(3),
    "jStat 1.9.6 (µs)": (jstatNs / 1000).toFixed(3),
    "wrapper overhead": `${((wrapperNs / directNs - 1) * 100).toFixed(1)}%`,
  });
}

console.table(rows);
console.log("\nThese measurements are local observations, not performance guarantees. Run on an otherwise idle machine.");
