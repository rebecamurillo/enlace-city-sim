import { ScatterplotLayer } from "@deck.gl/layers";
import type { World } from "../../data/types";
import type { PointState } from "../../sim/types";
import type { MapStyle } from "../style";
import { toRgba } from "../style";

interface PointRow {
  order: number;
  position: [number, number];
  fillColor?: [number, number, number, number];
  ownerColor?: [number, number, number, number];
}

const COMMON_PROPS = {
  radiusUnits: "pixels" as const,
  lineWidthUnits: "pixels" as const,
  parameters: { depthCompare: "always" as const, depthWriteEnabled: false },
};

export function deliveryPointsLayer(
  world: World,
  points: PointState[],
  style: MapStyle,
) {
  const position = (p: PointState): [number, number] => {
    const place = world.places[p.place];
    return [place.lon, place.lat];
  };

  const pendingRows: PointRow[] = points
    .filter((p) => p.state === "pending")
    .map((p) => ({ order: p.order, position: position(p) }));

  const deliveredPoints = points.filter((p) => p.state === "delivered");

  const fillRows: PointRow[] = deliveredPoints.map((p) => ({
    order: p.order,
    position: position(p),
    fillColor: toRgba(world.companies[p.deliverer].color),
  }));

  const ownerRingRows: PointRow[] = deliveredPoints
    .filter((p) => p.deliverer !== p.owner)
    .map((p) => ({
      order: p.order,
      position: position(p),
      ownerColor: toRgba(world.companies[p.owner].color),
    }));

  const pending = new ScatterplotLayer<PointRow>({
    ...COMMON_PROPS,
    id: "delivery-points-pending",
    data: pendingRows,
    getPosition: (d) => d.position,
    stroked: true,
    filled: false,
    getLineColor: toRgba(style["map-night-pending"]),
    getLineWidth: style["delivery-pending"]["ring-px"],
    getRadius: style["delivery-pending"]["radius-px"],
  });

  const ownerRing = new ScatterplotLayer<PointRow>({
    ...COMMON_PROPS,
    id: "delivery-points-owner-ring",
    data: ownerRingRows,
    getPosition: (d) => d.position,
    stroked: true,
    filled: false,
    getLineColor: (d) => d.ownerColor as [number, number, number, number],
    getLineWidth: style["delivery-by-another-company"]["ring-px"],
    getRadius: style["delivery-by-another-company"]["radius-px"],
  });

  const fill = new ScatterplotLayer<PointRow>({
    ...COMMON_PROPS,
    id: "delivery-points-fill",
    data: fillRows,
    getPosition: (d) => d.position,
    stroked: false,
    filled: true,
    getFillColor: (d) => d.fillColor as [number, number, number, number],
    getRadius: style["delivery-done"]["radius-px"],
  });

  return [pending, ownerRing, fill];
}
