import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const ts = createRequire(import.meta.url)("typescript");
import { describe, expect, it } from "vitest";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/jstat-api.json", import.meta.url), "utf8"));
const declarationPath = fileURLToPath(new URL("../src/index.d.ts", import.meta.url));
const declarationText = readFileSync(declarationPath, "utf8");
const source = ts.createSourceFile(declarationPath, declarationText, ts.ScriptTarget.Latest, true);

const findInterface = name => source.statements.find(
  statement => ts.isInterfaceDeclaration(statement) && statement.name.text === name
);
const findTypeAlias = name => source.statements.find(
  statement => ts.isTypeAliasDeclaration(statement) && statement.name.text === name
);
const memberNames = node => new Set(node.members
  .map(member => member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))
    ? member.name.text
    : undefined)
  .filter(Boolean));

const facade = findInterface("JStatFacade");
const instance = findInterface("JStatInstance");
const distribution = findTypeAlias("DistributionFacade");
const utils = facade.members.find(member =>
  member.name && ts.isIdentifier(member.name) && member.name.text === "utils"
)?.type;
const distributionMembers = memberNames(distribution.type.types[0]);
const facadeMembers = memberNames(facade);
const instanceMembers = memberNames(instance);
const utilityMembers = memberNames(utils);

describe("TypeScript declaration inventory", () => {
  it("declares every root-level public jStat API path", () => {
    const rootNames = [...new Set(Object.values(fixture.groups).flat()
      .filter(path => path.startsWith("jStat.") && !path.startsWith("jStat.fn."))
      .map(path => path.split(".")[1]))];
    expect(rootNames.filter(name => !facadeMembers.has(name))).toEqual([]);
  });

  it("declares all inventoried prototype-only and utility members", () => {
    const prototypeNames = [...new Set(fixture.groups.test
      .filter(path => path.startsWith("jStat.fn."))
      .map(path => path.slice("jStat.fn.".length)))];
    const utilityNames = [...new Set(fixture.groups.core
      .filter(path => path.startsWith("jStat.utils."))
      .map(path => path.slice("jStat.utils.".length)))];
    expect(prototypeNames.filter(name => !instanceMembers.has(name))).toEqual([]);
    expect(utilityNames.filter(name => !utilityMembers.has(name))).toEqual([]);
  });

  it("declares every inventoried distribution method", () => {
    const paths = fixture.groups.distribution;
    const missing = paths.filter(path => {
      const [, distributionName, method] = path.split(".");
      if (distributionName === "tukey" && method === "pdf") return false;
      return !distributionMembers.has(method);
    });
    expect(missing).toEqual([]);
  });
});
