import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// operator ruling 2026-12-25: removed by story 1-4 when it deletes the placeholder
const TEMPORARY_EXCLUSIONS = ["src/islands/placeholder/"];

const ZUSTAND_CREATE_IMPORT =
  /import\s*\{[^}]*\bcreate\b[^}]*\}\s*from\s*["']zustand["']/;

describe("single store", () => {
  it("zustand create is called only under src/store", () => {
    const srcDir = join(process.cwd(), "src");
    const entries = readdirSync(srcDir, {
      recursive: true,
      withFileTypes: true,
    });

    const matches: string[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (!/\.tsx?$/.test(entry.name)) continue;
      if (entry.name.includes(".test.")) continue;

      const entryPath = join(entry.parentPath, entry.name);
      const relativePath = relative(process.cwd(), entryPath)
        .split(sep)
        .join("/");

      if (
        TEMPORARY_EXCLUSIONS.some((excluded) =>
          relativePath.startsWith(excluded),
        )
      ) {
        continue;
      }

      const contents = readFileSync(entryPath, "utf8");
      if (ZUSTAND_CREATE_IMPORT.test(contents)) {
        matches.push(relativePath);
      }
    }

    expect(matches.length).toBeGreaterThan(0);
    for (const match of matches) {
      expect(match).toMatch(/^src\/store\//);
    }
  });
});
