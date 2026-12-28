import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const HEX_COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i;
const ARBITRARY_PX = /\[[^\]\s]*\d(?:\.\d+)?px[^\]\s]*\]/;

function scanUiFiles(): { path: string; contents: string }[] {
  const uiDir = join(process.cwd(), "src", "ui");
  const entries = readdirSync(uiDir, { recursive: true, withFileTypes: true });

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

describe("no raw tokens under src/ui", () => {
  it("no hex colour or arbitrary pixel value under src/ui", () => {
    const files = scanUiFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const hexMatch = file.contents.match(HEX_COLOR);
      expect(hexMatch, `${file.path}: ${hexMatch?.[0]}`).toBeNull();

      const pxMatch = file.contents.match(ARBITRARY_PX);
      expect(pxMatch, `${file.path}: ${pxMatch?.[0]}`).toBeNull();
    }
  });

  it("no company colour among the chrome tokens", () => {
    const world = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
    );
    const companyColors: string[] = world.companies.map(
      (c: { color: string }) => c.color,
    );
    expect(companyColors).toHaveLength(3);

    const css = readFileSync(
      join(process.cwd(), "src/styles/global.css"),
      "utf8",
    ).toLowerCase();

    for (const color of companyColors) {
      expect(css).not.toContain(color.toLowerCase());
    }
  });
});
