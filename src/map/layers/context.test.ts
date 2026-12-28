import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { CityContext } from "../../data/types";
import { style } from "../style";
import { contextLayer } from "./context";

interface ContextRow {
  polygon: unknown;
  fill: "park" | "water";
}

describe("contextLayer", () => {
  it("parks and the river become flat polygons", () => {
    const data: CityContext = JSON.parse(
      readFileSync(
        join(process.cwd(), "public/data/city/context.json"),
        "utf8",
      ),
    );

    const layer = contextLayer(data, null, style);
    const rows = layer.props.data as ContextRow[];

    expect(rows).toHaveLength(data.green.length + data.water.length);
    expect(layer.props.extruded).toBe(false);

    const greenWithHolesIndex = data.green.findIndex((g) => g[2]);
    if (greenWithHolesIndex === -1) {
      throw new Error("no green row with holes found in the pack");
    }
    expect(rows[greenWithHolesIndex].polygon).toEqual({
      positions: data.green[greenWithHolesIndex][1],
      holeIndices: data.green[greenWithHolesIndex][2],
    });

    const testStyle = {
      ...style,
      "map-night-park": "#010203",
      "map-night-water": "#040506",
    };
    const styledLayer = contextLayer(data, null, testStyle);
    const styledRows = styledLayer.props.data as ContextRow[];
    const parkRow = styledRows.find((r) => r.fill === "park");
    const waterRow = styledRows.find((r) => r.fill === "water");
    if (!parkRow || !waterRow) throw new Error("expected park and water rows");

    const getFillColor = styledLayer.props.getFillColor as unknown as (
      row: ContextRow,
    ) => number[];
    expect(getFillColor(parkRow)).toEqual([1, 2, 3, 255]);
    expect(getFillColor(waterRow)).toEqual([4, 5, 6, 255]);
  });
});
