import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const COMPANY_MARKER =
  /#0072B2|#E69F00|#CC79A7|Bluefin|Amber Route|Rosa Cargo/i;

function scanSrcFiles(): { path: string; contents: string }[] {
  const srcDir = join(process.cwd(), "src");
  const entries = readdirSync(srcDir, { recursive: true, withFileTypes: true });

  const files: { path: string; contents: string }[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.includes(".test.")) continue;

    const entryPath = join(entry.parentPath, entry.name);
    const relativePath = relative(process.cwd(), entryPath)
      .split(sep)
      .join("/");
    files.push({
      path: relativePath,
      contents: readFileSync(entryPath, "utf8"),
    });
  }
  return files;
}

describe("company identity", () => {
  it("company names and colours are not typed in src", () => {
    const files = scanSrcFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const match = file.contents.match(COMPANY_MARKER);
      expect(match, `${file.path}: ${match?.[0]}`).toBeNull();
    }
  });
});
