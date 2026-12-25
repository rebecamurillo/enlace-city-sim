import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WebMercatorViewport } from "@deck.gl/core";
import { describe, expect, it } from "vitest";
import { openingViewState } from "./opening-view";
import { style } from "./style";

describe("openingViewState", () => {
  it("the opening view stands 7,600 m from city.center", () => {
    const world = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
    );
    const center = world.city.center as [number, number];
    const camera = style["map-camera"];
    const height = 668;

    const viewState = openingViewState(center, camera, height);

    expect(viewState.pitch).toBe(37);
    expect(viewState.bearing).toBe(20);

    const viewport = new WebMercatorViewport({
      width: 880,
      height,
      fovy: camera["fov-deg"],
      longitude: viewState.longitude,
      latitude: viewState.latitude,
      zoom: viewState.zoom,
      pitch: viewState.pitch,
      bearing: viewState.bearing,
    });

    const target = viewport.projectPosition([center[0], center[1], 0]);
    const camPos = viewport.cameraPosition;
    const dx = camPos[0] - target[0];
    const dy = camPos[1] - target[1];
    const dz = camPos[2] - target[2];
    const distanceCommon = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const distanceM = distanceCommon / viewport.distanceScales.unitsPerMeter[2];

    expect(distanceM).toBeGreaterThan(camera["whole-area-distance-m"] * 0.99);
    expect(distanceM).toBeLessThan(camera["whole-area-distance-m"] * 1.01);
  });
});
