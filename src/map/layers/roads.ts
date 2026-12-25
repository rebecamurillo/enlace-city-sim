import { PathLayer } from "@deck.gl/layers";
import type { Roads } from "../../data/types";
import type { MapStyle, RoadClass } from "../style";
import { toRgba } from "../style";

type RoadRow = Roads["roads"][number];

export function roadsLayer(data: Roads, _derived: null, style: MapStyle) {
  const sorted = [...data.roads].sort((a, b) => b[0] - a[0]);

  return new PathLayer<RoadRow>({
    id: "roads",
    data: sorted,
    positionFormat: "XY",
    getPath: (r) => r[3],
    widthUnits: "meters",
    getWidth: (r) => r[1],
    widthMinPixels: style["map-night-road-min-width-px"],
    capRounded: true,
    jointRounded: true,
    getColor: (r) =>
      toRgba(style["map-night-road"][data.classes[r[0]] as RoadClass]),
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });
}
