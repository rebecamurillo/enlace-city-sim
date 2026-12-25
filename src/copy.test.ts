import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import * as copy from "./copy";

function collectStrings(value: unknown, out: Set<string>): void {
  if (typeof value === "string") {
    out.add(value);
    return;
  }
  if (typeof value === "function") return;
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
}

function longStrings(): string[] {
  const all = new Set<string>();
  for (const value of Object.values(copy)) collectStrings(value, all);
  return [...all].filter((s) => s.trim().split(/\s+/).length > 3);
}

function scanSrcFiles(): { path: string; contents: string }[] {
  const srcDir = join(process.cwd(), "src");
  const entries = readdirSync(srcDir, { recursive: true, withFileTypes: true });

  const files: { path: string; contents: string }[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name === "copy.ts") continue;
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

describe("no copy string is retyped", () => {
  it("every copy string of more than three words appears only in src/copy.ts", () => {
    const strings = longStrings();
    expect(strings).toContain(copy.CLAIM);
    expect(strings).toContain(copy.SMALL_PRINT);

    const files = scanSrcFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      for (const s of strings) {
        expect(file.contents, `${file.path} retypes: "${s}"`).not.toContain(s);
      }
    }
  });
});
