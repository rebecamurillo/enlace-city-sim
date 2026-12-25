import { SolidPolygonLayer } from "@deck.gl/layers";
import type { CityContext } from "../../data/types";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

interface ContextRow {
  polygon: { positions: number[]; holeIndices: number[] } | number[];
  fill: "park" | "water";
}

export function contextLayer(
  data: CityContext,
  _derived: null,
  style: MapStyle,
) {
  const rows: ContextRow[] = [
    ...data.green.map((g) => ({
      polygon: g[2] ? { positions: g[1], holeIndices: g[2] } : g[1],
      fill: "park" as const,
    })),
    ...data.water.map((w) => ({
      polygon: w[1] ? { positions: w[0], holeIndices: w[1] } : w[0],
      fill: "water" as const,
    })),
  ];

  return new SolidPolygonLayer<ContextRow>({
    id: "context",
    data: rows,
    positionFormat: "XY",
    filled: true,
    extruded: false,
    getPolygon: (d) => d.polygon,
    getFillColor: (d) =>
      toRgba(
        d.fill === "park" ? style["map-night-park"] : style["map-night-water"],
      ),
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });
}
