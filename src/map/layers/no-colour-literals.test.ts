import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import type { Roads } from "../../data/types";
import { style } from "../style";
import { roadsLayer } from "./roads";

const HEX_COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i;

function scanLayerFiles(): { path: string; contents: string }[] {
  const layersDir = join(process.cwd(), "src", "map", "layers");
  const entries = readdirSync(layersDir, {
    recursive: true,
    withFileTypes: true,
  });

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

describe("map layer modules hold no colour literal", () => {
  it("no hex colour literal in a layer module", () => {
    const files = scanLayerFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const match = file.contents.match(HEX_COLOR);
      expect(match, `${file.path}: ${match?.[0]}`).toBeNull();
    }
  });

  it("a layer reads its colours from the style it is given", () => {
    const roadsData: Roads = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/city/roads.json"), "utf8"),
    );
    const testStyle = {
      ...style,
      "map-night-road": { ...style["map-night-road"], motorway: "#010203" },
    };

    const layer = roadsLayer(roadsData, null, testStyle);
    const motorwayIndex = roadsData.classes.indexOf("motorway");
    const row = roadsData.roads.find((r) => r[0] === motorwayIndex);
    if (!row) throw new Error("no motorway row found in the pack");

    const getColor = layer.props.getColor as unknown as (
      row: Roads["roads"][number],
    ) => number[];
    expect(getColor(row)).toEqual([1, 2, 3, 255]);
  });
});
