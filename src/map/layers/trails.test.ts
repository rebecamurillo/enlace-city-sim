import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TRAIL_LENGTH_S } from "../../constants";
import type { World } from "../../data/types";
import type { Trail } from "../../sim/types";
import { style, toRgba } from "../style";
import { trailsLayer } from "./trails";

const world: World = JSON.parse(
  readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
);

describe("trailsLayer", () => {
  it("trail layer props come from the trails", () => {
    const trail: Trail = {
      van: 0,
      company: 1,
      path: [
        [-70.62, -33.42],
        [-70.61, -33.415],
        [-70.6, -33.41],
      ],
      times: [0, 10, 20],
    };

    const layer = trailsLayer(world, [trail], style, 20);
    const props = layer.props as unknown as Record<string, unknown>;
    const data = props.data as Trail[];
    expect(data).toEqual([trail]);

    const getPath = props.getPath as (d: Trail) => [number, number][];
    const getTimestamps = props.getTimestamps as (d: Trail) => number[];
    const getColor = props.getColor as (d: Trail) => number[];

    expect(getPath(trail)).toEqual(trail.path);
    expect(getTimestamps(trail)).toEqual(trail.times);
    expect(getColor(trail)).toEqual(
      toRgba(world.companies[trail.company].color),
    );

    expect(props.currentTime).toBe(20);
    expect(props.trailLength).toBe(TRAIL_LENGTH_S);
  });

  it("a van standing for the whole window draws nothing", () => {
    const standing: Trail = {
      van: 2,
      company: 0,
      path: [
        [-70.6, -33.42],
        [-70.6, -33.42],
      ],
      times: [0, 20],
    };

    const layer = trailsLayer(world, [standing], style, 20);
    const props = layer.props as unknown as Record<string, unknown>;
    expect(props.data).toEqual([]);
  });
});
