# Compatibility status

The target is the public API of jStat 1.9.6. The upstream inventory is maintained in
[rStats.js test/fixtures/jstat-api.json](https://github.com/numero-uno-jpn/rStats.js/blob/main/test/fixtures/jstat-api.json);
the authoritative mapping and documented differences are in
[rStats.js migrating-from-jStat guide](https://github.com/numero-uno-jpn/rStats.js/blob/main/docs/migrating-from-jstat.md).

This package is not yet a complete drop-in replacement. In particular, remaining work includes:

- Full public API coverage, including numerical methods, regression helpers, and instance-method semantics.
- Exact jStat defaults and return shapes for all functions.
- Edge-case and error-behavior compatibility.
- Automated inventory-based coverage checks for every public jStat function.
- Cross-checks against independent numerical reference values.
- Performance benchmarks for direct rStats.js calls versus this facade.

Known policy: numerical defects in jStat are not intentionally reproduced. Where correct results differ from jStat, the difference must be documented and tested. Compatibility claims must distinguish API compatibility from numerical equivalence.
