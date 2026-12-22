import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { ISLAND_LABEL } from "./label";

describe("ISLAND_LABEL", () => {
  it("equals package.json's name field, read from disk", () => {
    const pkg = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf8"),
    );
    expect(ISLAND_LABEL).toBe(pkg.name);
  });

  it("is a single line with no whitespace in or around it", () => {
    expect(ISLAND_LABEL.length).toBeGreaterThan(0);
    expect(ISLAND_LABEL).not.toMatch(/\s/);
  });

  it("is typed nowhere else under src/", () => {
    const srcDir = join(process.cwd(), "src");
    const ownPath = join(srcDir, "islands", "placeholder", "label.ts");
    const entries = readdirSync(srcDir, {
      recursive: true,
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const entryPath = join(entry.parentPath, entry.name);
      if (entryPath === ownPath) continue;

      const contents = readFileSync(entryPath, "utf8");
      expect(contents, relative(process.cwd(), entryPath)).not.toContain(
        ISLAND_LABEL,
      );
    }
  });
});
