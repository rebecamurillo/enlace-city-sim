import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { World } from "../../data/types";
import { style, toRgba } from "../style";
import { warehousesLayer } from "./warehouses";

function layerById<T extends { id: string }>(layers: T[], id: string): T {
  const layer = layers.find((l) => l.id === id);
  if (!layer) throw new Error(`no layer with id "${id}"`);
  return layer;
}

describe("warehousesLayer", () => {
  it("one warehouse per company in its colour", () => {
    const world: World = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
    );

    const layers = warehousesLayer(world, null, style);

    const marker = layerById(layers, "warehouses-marker");
    const markerProps = marker.props as unknown as Record<string, unknown>;
    const data = markerProps.data as { company: number }[];
    expect(data).toHaveLength(3);

    const getPosition = markerProps.getPosition as (row: {
      company: number;
    }) => number[];
    const getColor = markerProps.getColor as (row: {
      company: number;
    }) => number[];

    for (let i = 0; i < world.companies.length; i++) {
      const place = world.places[world.companies[i].depot];
      const row = data[i];
      expect(getPosition(row)).toEqual([
        place.lon,
        place.lat,
        style.warehouse["post-height-m"],
      ]);
      expect(getColor(row)).toEqual(toRgba(world.companies[i].color));
    }

    const outline = layerById(layers, "warehouses-outline");
    const outlineProps = outline.props as unknown as Record<string, unknown>;
    expect(outlineProps.getColor).toEqual(toRgba(style["company-outline"]));

    const testStyle = { ...style, "company-outline": "#010203" };
    const outlineLayers = warehousesLayer(world, null, testStyle);
    const outlineWithTestStyle = layerById(outlineLayers, "warehouses-outline");
    const outlineWithTestStyleProps =
      outlineWithTestStyle.props as unknown as Record<string, unknown>;
    expect(outlineWithTestStyleProps.getColor).toEqual([1, 2, 3, 255]);
  });
});
