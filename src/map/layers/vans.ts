import { IconLayer } from "@deck.gl/layers";
import type { World } from "../../data/types";
import type { VanState } from "../../sim/types";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

export const VAN_FRONT = [0, 1] as const;

const ATLAS_SCALE = 4;
const WINDOW_BAND_FRACTION = 0.3;

interface VanRow {
  van: number;
  company: number;
  position: [number, number];
  angle: number;
  color: [number, number, number, number];
}

let atlasCache: {
  key: string;
  atlas: string;
  mapping: Record<
    string,
    { x: number; y: number; width: number; height: number; mask: boolean }
  >;
} | null = null;

function vanAtlas(widthPx: number, heightPx: number, radiusPx: number) {
  const key = `${widthPx}:${heightPx}:${radiusPx}`;
  if (atlasCache?.key === key) return atlasCache;

  const w = widthPx * ATLAS_SCALE;
  const h = heightPx * ATLAS_SCALE;
  const rx = radiusPx * ATLAS_SCALE;
  const bandH = h * WINDOW_BAND_FRACTION;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h}">` +
    `<rect x="0" y="0" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="white"/>` +
    `<rect x="${w}" y="0" width="${w}" height="${bandH}" fill="white"/>` +
    `</svg>`;
  atlasCache = {
    key,
    atlas: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    mapping: {
      body: { x: 0, y: 0, width: w, height: h, mask: true },
      window: { x: w, y: 0, width: w, height: h, mask: true },
    },
  };
  return atlasCache;
}

export function vansLayer(world: World, vans: VanState[], style: MapStyle) {
  const {
    "outline-px": outlinePx,
    "radius-px": radiusPx,
    "min-screen-px": minScreenPx,
    "length-m": lengthM,
    window: windowColor,
  } = style.van;
  const [heightPx, widthPx] = minScreenPx;

  const rows: VanRow[] = vans.map((v) => ({
    van: v.van,
    company: v.company,
    position: [v.lon, v.lat],
    angle: -v.bearingDeg,
    color: toRgba(world.companies[v.company].color),
  }));

  const { atlas, mapping } = vanAtlas(widthPx, heightPx, radiusPx);
  const outlineRatio = (heightPx + 2 * outlinePx) / heightPx;

  const commonProps = {
    data: rows,
    getPosition: (d: VanRow) => d.position,
    getAngle: (d: VanRow) => d.angle,
    billboard: false,
    sizeUnits: "meters" as const,
    iconAtlas: atlas,
    iconMapping: mapping,
    parameters: { depthCompare: "always" as const, depthWriteEnabled: false },
  };

  const outline = new IconLayer<VanRow>({
    ...commonProps,
    id: "vans-outline",
    getIcon: () => "body",
    getColor: toRgba(style["map-night-van-outline"]),
    getSize: lengthM * outlineRatio,
    sizeMinPixels: heightPx * outlineRatio,
  });

  const body = new IconLayer<VanRow>({
    ...commonProps,
    id: "vans-body",
    getIcon: () => "body",
    getColor: (d) => d.color,
    getSize: lengthM,
    sizeMinPixels: heightPx,
  });

  const windowLayer = new IconLayer<VanRow>({
    ...commonProps,
    id: "vans-window",
    getIcon: () => "window",
    getColor: toRgba(windowColor),
    getSize: lengthM,
    sizeMinPixels: heightPx,
  });

  return [outline, body, windowLayer];
}
