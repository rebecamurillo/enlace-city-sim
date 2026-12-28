import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { World } from "../../data/types";
import type { VanState } from "../../sim/types";
import { style, toRgba } from "../style";
import { VAN_FRONT, vansLayer } from "./vans";

function layerById<T extends { id: string }>(layers: T[], id: string): T {
  const layer = layers.find((l) => l.id === id);
  if (!layer) throw new Error(`no layer with id "${id}"`);
  return layer;
}

const world: World = JSON.parse(
  readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
);

describe("vansLayer", () => {
  it("van layer props come from the van states", () => {
    const vans: VanState[] = [
      { van: 0, company: 0, lon: -70.62, lat: -33.42, bearingDeg: 0 },
      { van: 1, company: 1, lon: -70.6, lat: -33.41, bearingDeg: 90 },
      { van: 2, company: 2, lon: -70.58, lat: -33.43, bearingDeg: 200 },
    ];

    const layers = vansLayer(world, vans, style);
    const body = layerById(layers, "vans-body");
    const props = body.props as unknown as Record<string, unknown>;
    const data = props.data as { van: number }[];
    expect(data).toHaveLength(3);

    const getPosition = props.getPosition as (row: unknown) => number[];
    const getAngle = props.getAngle as (row: unknown) => number;
    const getColor = props.getColor as (row: unknown) => number[];

    for (let i = 0; i < vans.length; i++) {
      const row = data[i];
      const van = vans[i];
      expect(getPosition(row)).toEqual([van.lon, van.lat]);
      expect(getAngle(row)).toBe(-van.bearingDeg);
      expect(getColor(row)).toEqual(toRgba(world.companies[van.company].color));
    }
  });

  it("a van faces where it drives", () => {
    const vans: VanState[] = [
      { van: 0, company: 0, lon: -70.6, lat: -33.42, bearingDeg: 90 },
      { van: 1, company: 0, lon: -70.6, lat: -33.42, bearingDeg: 180 },
    ];

    const layers = vansLayer(world, vans, style);
    const body = layerById(layers, "vans-body");
    const props = body.props as unknown as Record<string, unknown>;
    const data = props.data as unknown[];
    const getAngle = props.getAngle as (row: unknown) => number;

    const [x0, y0] = VAN_FRONT;
    function rotate(thetaDeg: number): [number, number] {
      const theta = (thetaDeg * Math.PI) / 180;
      return [
        x0 * Math.cos(theta) - y0 * Math.sin(theta),
        x0 * Math.sin(theta) + y0 * Math.cos(theta),
      ];
    }

    const east = rotate(getAngle(data[0]));
    expect(east[0]).toBeCloseTo(1, 5);
    expect(east[1]).toBeCloseTo(0, 5);

    const south = rotate(getAngle(data[1]));
    expect(south[0]).toBeCloseTo(0, 5);
    expect(south[1]).toBeCloseTo(-1, 5);
  });
});
