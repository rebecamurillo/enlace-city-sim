import { SolidPolygonLayer } from "@deck.gl/layers";
import type { BuildingTile } from "../../data/types";
import type { NightFacadeProps } from "../night-facade";
import { nightFacade } from "../night-facade";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

type BuildingRow = BuildingTile["buildings"][number];

export function buildingsLayer(
  data: BuildingTile,
  _derived: null,
  style: MapStyle,
): SolidPolygonLayer<BuildingRow, NightFacadeProps> {
  return new SolidPolygonLayer<BuildingRow, NightFacadeProps>({
    id: `buildings-${data.tile[0]}-${data.tile[1]}`,
    data: data.buildings,
    positionFormat: "XY",
    filled: true,
    extruded: true,
    wireframe: false,
    getPolygon: (b) => (b[2] ? { positions: b[1], holeIndices: b[2] } : b[1]),
    getElevation: (b) => b[0],
    getFillColor: toRgba(style["map-night-roof"]),
    material: false,
    extensions: [nightFacade],
    facadeWallLit: toRgba(style["map-night-wall-lit"]),
    facadeWallShade: toRgba(style["map-night-wall-shade"]),
    facadeRoof: toRgba(style["map-night-roof"]),
    facadeWindows: toRgba(style["map-night-windows"]),
    facadeSun: style["map-light"]["sun-direction"],
    facadeWindowGrid: style["map-night-windows-grid"],
  });
}
