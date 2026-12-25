import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BuildingTile } from "../../data/types";
import { NightFacadeExtension } from "../night-facade";
import { style } from "../style";
import { buildingsLayer } from "./buildings";

describe("buildingsLayer", () => {
  it("a tile becomes extruded polygons", () => {
    const tile: BuildingTile = JSON.parse(
      readFileSync(
        join(process.cwd(), "public/data/city/buildings/0-0.json"),
        "utf8",
      ),
    );

    const layer = buildingsLayer(tile, null, style);

    expect(layer.props.data).toHaveLength(tile.buildings.length);
    expect(tile.buildings.length).toBe(2767);
    expect(layer.props.extruded).toBe(true);
    expect(layer.props.positionFormat).toBe("XY");
    expect(layer.props.id).toBe("buildings-0-0");

    const holesIndex = tile.buildings.findIndex((b) => b[2]);
    if (holesIndex === -1) {
      throw new Error("no building with holes found in the pack");
    }

    const getPolygon = layer.props.getPolygon as unknown as (
      row: BuildingTile["buildings"][number],
    ) => unknown;
    const rowWithHoles = tile.buildings[holesIndex];
    expect(getPolygon(rowWithHoles)).toEqual({
      positions: rowWithHoles[1],
      holeIndices: rowWithHoles[2],
    });

    const noHolesIndex = tile.buildings.findIndex((b) => !b[2]);
    if (noHolesIndex === -1) {
      throw new Error("no building without holes found in the pack");
    }
    const rowWithoutHoles = tile.buildings[noHolesIndex];
    expect(getPolygon(rowWithoutHoles)).toBe(rowWithoutHoles[1]);

    const getElevation = layer.props.getElevation as unknown as (
      row: BuildingTile["buildings"][number],
    ) => number;
    for (const row of tile.buildings.slice(0, 5)) {
      expect(getElevation(row)).toBe(row[0]);
    }
    expect(getElevation(rowWithHoles)).toBe(rowWithHoles[0]);
  });

  it("the facade reads its colours from the style it is given", () => {
    const tile: BuildingTile = JSON.parse(
      readFileSync(
        join(process.cwd(), "public/data/city/buildings/0-0.json"),
        "utf8",
      ),
    );

    const testStyle = {
      ...style,
      "map-night-wall-lit": "#010203",
      "map-night-wall-shade": "#040506",
      "map-night-roof": "#070809",
      "map-night-windows": "rgba(10,11,12,0.5)",
      "map-light": {
        ...style["map-light"],
        "sun-direction": [1, 0] as [number, number],
      },
    };

    const layer = buildingsLayer(tile, null, testStyle);
    const props = layer.props as unknown as {
      facadeWallLit: number[];
      facadeWallShade: number[];
      facadeRoof: number[];
      facadeWindows: number[];
      facadeSun: [number, number];
      facadeWindowGrid: unknown;
      extensions: unknown[];
    };

    expect(props.facadeWallLit).toEqual([1, 2, 3, 255]);
    expect(props.facadeWallShade).toEqual([4, 5, 6, 255]);
    expect(props.facadeRoof).toEqual([7, 8, 9, 255]);
    expect(props.facadeWindows).toEqual([10, 11, 12, 128]);
    expect(props.facadeSun).toEqual([1, 0]);
    expect(props.facadeWindowGrid).toEqual(testStyle["map-night-windows-grid"]);

    expect(
      props.extensions.some(
        (extension) => extension instanceof NightFacadeExtension,
      ),
    ).toBe(true);
  });
});
