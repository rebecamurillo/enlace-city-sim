import { IconLayer, LineLayer } from "@deck.gl/layers";
import type { World } from "../../data/types";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

interface WarehouseRow {
  company: number;
  color: string;
  lon: number;
  lat: number;
}

function warehouseAtlas(sizePx: number, radiusPx: number): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}">` +
    `<rect width="${sizePx}" height="${sizePx}" rx="${radiusPx}" ry="${radiusPx}" fill="white"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function warehousesLayer(world: World, _derived: null, style: MapStyle) {
  const {
    "size-px": sizePx,
    "outline-px": outlinePx,
    "radius-px": radiusPx,
    "post-height-m": postHeightM,
    "post-width-px": postWidthPx,
  } = style.warehouse;

  const rows: WarehouseRow[] = world.companies.map((c, i) => ({
    company: i,
    color: c.color,
    lon: world.places[c.depot].lon,
    lat: world.places[c.depot].lat,
  }));

  const atlas = warehouseAtlas(sizePx, radiusPx);
  const iconMapping = {
    square: { x: 0, y: 0, width: sizePx, height: sizePx, mask: true },
  };

  const post = new LineLayer<WarehouseRow>({
    id: "warehouses-post",
    data: rows,
    getSourcePosition: (d) => [d.lon, d.lat, 0],
    getTargetPosition: (d) => [d.lon, d.lat, postHeightM],
    getColor: (d) => toRgba(d.color),
    widthUnits: "pixels",
    getWidth: postWidthPx,
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });

  const outline = new IconLayer<WarehouseRow>({
    id: "warehouses-outline",
    data: rows,
    getPosition: (d) => [d.lon, d.lat, postHeightM],
    billboard: true,
    sizeUnits: "pixels",
    getSize: sizePx + 2 * outlinePx,
    getColor: toRgba(style["company-outline"]),
    iconAtlas: atlas,
    iconMapping,
    getIcon: () => "square",
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });

  const marker = new IconLayer<WarehouseRow>({
    id: "warehouses-marker",
    data: rows,
    getPosition: (d) => [d.lon, d.lat, postHeightM],
    billboard: true,
    sizeUnits: "pixels",
    getSize: sizePx,
    getColor: (d) => toRgba(d.color),
    iconAtlas: atlas,
    iconMapping,
    getIcon: () => "square",
    parameters: { depthCompare: "always", depthWriteEnabled: false },
  });

  return [post, outline, marker];
}
