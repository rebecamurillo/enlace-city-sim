import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DISALLOWED_IMPORT = /^(react|react-dom)(\/|$)|^@deck\.gl\//;
const IMPORT_SPECIFIER =
  /(?:import|export)\s[^;]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

describe("src/sim purity", () => {
  it("src/sim imports nothing from deck.gl or React", () => {
    const simDir = join(process.cwd(), "src/sim");
    const entries = readdirSync(simDir, {
      recursive: true,
      withFileTypes: true,
    });

    let scanned = 0;

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (!/\.tsx?$/.test(entry.name)) continue;
      if (entry.name.includes(".test.")) continue;

      scanned += 1;
      const entryPath = join(entry.parentPath, entry.name);
      const contents = readFileSync(entryPath, "utf8");

      for (const match of contents.matchAll(IMPORT_SPECIFIER)) {
        const specifier = match[1] ?? match[2];
        expect(DISALLOWED_IMPORT.test(specifier)).toBe(false);
      }
    }

    expect(scanned).toBeGreaterThan(0);
  });
});
