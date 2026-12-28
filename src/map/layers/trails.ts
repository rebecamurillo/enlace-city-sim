import { TripsLayer } from "@deck.gl/geo-layers";
import { TRAIL_LENGTH_S } from "../../constants";
import type { World } from "../../data/types";
import type { Trail } from "../../sim/types";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

function hasMotion(path: [number, number][]): boolean {
  for (let i = 1; i < path.length; i++) {
    if (path[i][0] !== path[0][0] || path[i][1] !== path[0][1]) return true;
  }
  return false;
}

export function trailsLayer(
  world: World,
  trails: Trail[],
  style: MapStyle,
  t: number,
) {
  const data = trails.filter((trail) => hasMotion(trail.path));

  return new TripsLayer<Trail>({
    id: "trails",
    data,
    getPath: (d) => d.path,
    getTimestamps: (d) => d.times,
    getColor: (d) => toRgba(world.companies[d.company].color),
    widthUnits: "pixels",
    getWidth: style.trail["width-px"],
    fadeTrail: true,
    trailLength: TRAIL_LENGTH_S,
    currentTime: t,
    capRounded: true,
    jointRounded: true,
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });
}
