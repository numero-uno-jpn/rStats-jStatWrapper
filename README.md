# rStats-jStatWrapper

A compatibility facade for applications migrating from **jStat 1.9.6** to **rStats.js**.

The wrapper preserves jStat-style names and argument order where practical, while delegating statistical calculations to rStats.js. It is not a fork of jStat and does not copy its numerical implementation.

> Status: initial 0.1.x public-preview release. All 307 inventoried public API paths are represented; 784 automated tests across 16 files, TypeScript checks, package dry-run, and clean-install smoke tests pass. Full behavioral parity is not claimed. See [COMPATIBILITY.md](./COMPATIBILITY.md) for verified scope and known differences.

## Installation

Install the package and its peer dependency:

```sh
npm install @numero-uno-jpn/jstat-compat @numero-uno-jpn/rstats
```

## Usage with npm

```js
import jStat from "@numero-uno-jpn/jstat-compat";

jStat.mean([1, 2, 3]); // 2
jStat.normal.pdf(0, 0, 1); // standard normal density at zero
jStat.transpose([[1, 2], [3, 4]]);
```

## Usage directly in a browser (CDN)

You can also use the published package in a browser without installing npm packages or running a build step. The following example loads the package as an ES module from jsDelivr:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>jstat-compat browser example</title>
</head>
<body>
  <pre id="output">Loading…</pre>

  <script type="module">
    import jStat from "https://cdn.jsdelivr.net/npm/@numero-uno-jpn/jstat-compat@0.1.0/+esm";

    const mean = jStat.mean([1, 2, 3]);
    const density = jStat.normal.pdf(0, 0, 1);

    document.getElementById("output").textContent =
      `Mean: ${mean}\nStandard normal density at 0: ${density}`;
  </script>
</body>
</html>
```

The CDN URL pins the package to version `0.1.0`. When upgrading, change the version in the URL deliberately so that the browser receives the intended release. This example uses the jsDelivr ESM endpoint (`+esm`).

## Compatibility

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
