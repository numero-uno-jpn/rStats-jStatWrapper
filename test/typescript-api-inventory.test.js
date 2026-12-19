import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/jstat-api.json", import.meta.url), "utf8"));
const declaration = readFileSync(new URL("../src/index.d.ts", import.meta.url), "utf8");

function extractBlock(text, marker) {
  const markerIndex = text.indexOf(marker);
  if (markerIndex < 0) throw new Error(`Declaration marker not found: ${marker}`);
  const open = text.indexOf("{", markerIndex);
  if (open < 0) throw new Error(`Opening brace not found after: ${marker}`);
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === "{") depth++;
    else if (text[index] === "}" && --depth === 0) return text.slice(open + 1, index);
  }
  throw new Error(`Unclosed declaration block: ${marker}`);
}

const hasMember = (block, name) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\n)\\s*(?:readonly\\s+)?${escaped}(?:\\s*<|\\s*\\?|\\s*:|\\s*\\()`).test(block);
};

const facade = extractBlock(declaration, "export interface JStatFacade");
const instance = extractBlock(declaration, "export interface JStatInstance");
const distribution = extractBlock(declaration, "export type DistributionFacade =");
const utils = extractBlock(facade, "utils:");
const poisson = extractBlock(facade, "readonly poisson:");

describe("TypeScript declaration inventory", () => {
  it("declares every root-level public jStat API path", () => {
    const rootNames = [...new Set(Object.values(fixture.groups).flat()
      .filter(path => path.startsWith("jStat.") && !path.startsWith("jStat.fn."))
      .map(path => path.split(".")[1]))];
    expect(rootNames.filter(name => !hasMember(facade, name))).toEqual([]);
  });

  it("declares all inventoried prototype-only and utility members", () => {
    const prototypeNames = [...new Set(fixture.groups.test
      .filter(path => path.startsWith("jStat.fn."))
      .map(path => path.slice("jStat.fn.".length)))];
    const utilityNames = [...new Set(fixture.groups.core
      .filter(path => path.startsWith("jStat.utils."))
      .map(path => path.slice("jStat.utils.".length)))];
    expect(prototypeNames.filter(name => !hasMember(instance, name))).toEqual([]);
    expect(utilityNames.filter(name => !hasMember(utils, name))).toEqual([]);
  });

  it("declares every inventoried distribution method", () => {
    const missing = fixture.groups.distribution.filter(path => {
      const [, distributionName, method] = path.split(".");
      if (distributionName === "tukey" && method === "pdf") return false;
      if (distributionName === "poisson" && (method === "sampleSmall" || method === "sampleLarge")) {
        return !hasMember(poisson, method);
      }
      return !hasMember(distribution, method);
    });
    expect(missing).toEqual([]);
  });
});
