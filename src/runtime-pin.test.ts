import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("the pinned Node runtime", () => {
  const v = readFileSync(join(process.cwd(), ".nvmrc"), "utf8").trim();
  const pkg = JSON.parse(
    readFileSync(join(process.cwd(), "package.json"), "utf8"),
  );

  it(".nvmrc holds one exact version", () => {
    expect(v).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("package.json's engines.node is the pinned version through the next major", () => {
    const nextMajor = Number(v.split(".")[0]) + 1;
    expect(pkg.engines.node).toBe(`>=${v} <${nextMajor}`);
  });

  it("process.version matches the pinned version", () => {
    expect(process.version).toBe(`v${v}`);
  });
});
