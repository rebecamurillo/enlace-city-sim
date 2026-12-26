import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { World } from "../../data/types";
import type { PointState } from "../../sim/types";
import { style, toRgba } from "../style";
import { deliveryPointsLayer } from "./delivery-points";

function layerById<T extends { id: string }>(layers: T[], id: string): T {
  const layer = layers.find((l) => l.id === id);
  if (!layer) throw new Error(`no layer with id "${id}"`);
  return layer;
}

describe("deliveryPointsLayer", () => {
  it("the three looks", () => {
    const world: World = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
    );

    const pending: PointState = {
      order: 0,
      place: 3,
      state: "pending",
      owner: 0,
      deliverer: -1,
    };
    const deliveredByOwner: PointState = {
      order: 1,
      place: 4,
      state: "delivered",
      owner: 1,
      deliverer: 1,
    };
    const deliveredByAnother: PointState = {
      order: 2,
      place: 5,
      state: "delivered",
      owner: 0,
      deliverer: 2,
    };

    const points = [pending, deliveredByOwner, deliveredByAnother];
    const layers = deliveryPointsLayer(world, points, style);

    const pendingLayer = layerById(layers, "delivery-points-pending");
    const pendingProps = pendingLayer.props as unknown as Record<
      string,
      unknown
    >;
    const pendingData = pendingProps.data as { position: [number, number] }[];
    expect(pendingData).toHaveLength(1);
    expect(pendingProps.stroked).toBe(true);
    expect(pendingProps.filled).toBe(false);
    expect(pendingProps.getLineColor).toEqual(
      toRgba(style["map-night-pending"]),
    );
    expect(pendingProps.getLineWidth).toBe(
      style["delivery-pending"]["ring-px"],
    );
    expect(pendingProps.getRadius).toBe(style["delivery-pending"]["radius-px"]);
    const pendingGetPosition = pendingProps.getPosition as (d: {
      position: [number, number];
    }) => [number, number];
    expect(pendingGetPosition(pendingData[0])).toEqual([
      world.places[pending.place].lon,
      world.places[pending.place].lat,
    ]);

    const fillLayer = layerById(layers, "delivery-points-fill");
    const fillProps = fillLayer.props as unknown as Record<string, unknown>;
    const fillData = fillProps.data as {
      position: [number, number];
      fillColor: [number, number, number, number];
    }[];
    expect(fillData).toHaveLength(2);
    expect(fillProps.stroked).toBe(false);
    expect(fillProps.filled).toBe(true);
    expect(fillProps.getRadius).toBe(style["delivery-done"]["radius-px"]);
    const fillGetFillColor = fillProps.getFillColor as (d: {
      fillColor: [number, number, number, number];
    }) => [number, number, number, number];
    const fillGetPosition = fillProps.getPosition as (d: {
      position: [number, number];
    }) => [number, number];
    for (const [row, point] of [
      [fillData[0], deliveredByOwner],
      [fillData[1], deliveredByAnother],
    ] as const) {
      expect(fillGetFillColor(row)).toEqual(
        toRgba(world.companies[point.deliverer].color),
      );
      expect(fillGetPosition(row)).toEqual([
        world.places[point.place].lon,
        world.places[point.place].lat,
      ]);
    }

    const ownerRingLayer = layerById(layers, "delivery-points-owner-ring");
    const ownerRingProps = ownerRingLayer.props as unknown as Record<
      string,
      unknown
    >;
    const ownerRingData = ownerRingProps.data as {
      position: [number, number];
      ownerColor: [number, number, number, number];
    }[];
    expect(ownerRingData).toHaveLength(1);
    expect(ownerRingProps.stroked).toBe(true);
    expect(ownerRingProps.filled).toBe(false);
    expect(ownerRingProps.getLineWidth).toBe(
      style["delivery-by-another-company"]["ring-px"],
    );
    const ownerRingGetLineColor = ownerRingProps.getLineColor as (d: {
      ownerColor: [number, number, number, number];
    }) => [number, number, number, number];
    const ownerRingGetPosition = ownerRingProps.getPosition as (d: {
      position: [number, number];
    }) => [number, number];
    expect(ownerRingGetLineColor(ownerRingData[0])).toEqual(
      toRgba(world.companies[0].color),
    );
    expect(ownerRingGetPosition(ownerRingData[0])).toEqual([
      world.places[deliveredByAnother.place].lon,
      world.places[deliveredByAnother.place].lat,
    ]);
  });
});
