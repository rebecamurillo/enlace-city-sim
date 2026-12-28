import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FlyToInterpolator } from "@deck.gl/core";
import { describe, expect, it } from "vitest";
import { cameraTarget, clampViewState } from "./camera";
import { distanceToZoom, openingViewState } from "./opening-view";
import { style } from "./style";

const world = JSON.parse(
  readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
);
const center = world.city.center as [number, number];
const box = world.city.box as [number, number, number, number];
const HEIGHT = 668;

describe("cameraTarget", () => {
  it("a repeated request moves the camera again", () => {
    const ctx = {
      center,
      closerCenter: null as [number, number] | null,
      heightPx: HEIGHT,
      reducedMotion: false,
    };

    const opening = openingViewState(center, style["map-camera"], HEIGHT);

    const first = cameraTarget({ preset: "whole", seq: 1 }, ctx);
    expect(first).not.toBeNull();
    expect(first?.longitude).toBe(opening.longitude);
    expect(first?.latitude).toBe(opening.latitude);
    expect(first?.zoom).toBe(opening.zoom);
    expect(first?.pitch).toBe(opening.pitch);
    expect(first?.bearing).toBe(opening.bearing);

    const panned = clampViewState(
      {
        ...(first as NonNullable<typeof first>),
        longitude: (first as NonNullable<typeof first>).longitude + 0.01,
        zoom: (first as NonNullable<typeof first>).zoom + 1,
      },
      box,
    );
    expect(panned.longitude).not.toBe(first?.longitude);
    expect(panned.zoom).not.toBe(first?.zoom);

    const second = cameraTarget({ preset: "whole", seq: 2 }, ctx);
    expect(second?.longitude).toBe(opening.longitude);
    expect(second?.latitude).toBe(opening.latitude);
    expect(second?.zoom).toBe(opening.zoom);

    const closerCenter: [number, number] = [-70.59, -33.42];
    const closer = cameraTarget(
      { preset: "closer", seq: 3 },
      { ...ctx, closerCenter },
    );
    expect(closer?.longitude).toBe(closerCenter[0]);
    expect(closer?.latitude).toBe(closerCenter[1]);
    expect(closer?.zoom).toBe(
      distanceToZoom(
        style["map-camera"]["closer-view-distance-m"],
        closerCenter[1],
        style["map-camera"]["fov-deg"],
        HEIGHT,
      ),
    );
    expect(closer?.pitch).toBe(37);
    expect(closer?.bearing).toBe(20);
    expect(closer?.transitionDuration).toBe(
      style["map-camera"]["fly-duration-ms"],
    );
    expect(closer?.transitionInterpolator).toBeInstanceOf(FlyToInterpolator);

    const reduced = cameraTarget(
      { preset: "closer", seq: 4 },
      { ...ctx, closerCenter, reducedMotion: true },
    );
    expect(reduced?.transitionDuration).toBe(0);

    const noCloser = cameraTarget({ preset: "closer", seq: 5 }, ctx);
    expect(noCloser).toBeNull();
  });
});

describe("clampViewState", () => {
  it("the view target stays inside city.box", () => {
    const outside = clampViewState(
      {
        longitude: box[0] - 0.05,
        latitude: box[3] + 0.05,
        zoom: 14,
        pitch: 37,
        bearing: 20,
      },
      box,
    );
    expect(outside.longitude).toBe(box[0]);
    expect(outside.latitude).toBe(box[3]);
    expect(outside.zoom).toBe(14);
    expect(outside.pitch).toBe(37);
    expect(outside.bearing).toBe(20);

    const inside = clampViewState(
      {
        longitude: center[0],
        latitude: center[1],
        zoom: 10,
        pitch: 0,
        bearing: 0,
      },
      box,
    );
    expect(inside.longitude).toBe(center[0]);
    expect(inside.latitude).toBe(center[1]);
  });
});
