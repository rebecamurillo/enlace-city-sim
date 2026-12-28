import { FlyToInterpolator } from "@deck.gl/core";
import type { CameraPreset } from "../store/store";
import { distanceToZoom } from "./opening-view";
import { type MapStyle, style } from "./style";

export type CameraViewState = {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
};

const flyTo = new FlyToInterpolator();

export function presetViewState(
  center: [number, number],
  distanceM: number,
  camera: MapStyle["map-camera"],
  heightPx: number,
): CameraViewState {
  return {
    longitude: center[0],
    latitude: center[1],
    zoom: distanceToZoom(distanceM, center[1], camera["fov-deg"], heightPx),
    pitch: 90 - camera["elevation-deg"],
    bearing: camera["bearing-deg"],
  };
}

export function cameraTarget(
  request: { preset: CameraPreset; seq: number },
  ctx: {
    center: [number, number];
    closerCenter: [number, number] | null;
    heightPx: number;
    reducedMotion: boolean;
  },
  camera: MapStyle["map-camera"] = style["map-camera"],
):
  | (CameraViewState & {
      transitionDuration: number;
      transitionInterpolator: FlyToInterpolator;
    })
  | null {
  if (request.preset === "closer" && ctx.closerCenter === null) return null;

  const target =
    request.preset === "whole"
      ? presetViewState(
          ctx.center,
          camera["whole-area-distance-m"],
          camera,
          ctx.heightPx,
        )
      : presetViewState(
          ctx.closerCenter as [number, number],
          camera["closer-view-distance-m"],
          camera,
          ctx.heightPx,
        );

  return {
    ...target,
    transitionDuration: ctx.reducedMotion ? 0 : camera["fly-duration-ms"],
    transitionInterpolator: flyTo,
  };
}

export function clampViewState<
  T extends { longitude: number; latitude: number },
>(viewState: T, box: [number, number, number, number]): T {
  const longitude = clamp(viewState.longitude, box[0], box[2]);
  const latitude = clamp(viewState.latitude, box[1], box[3]);
  if (longitude === viewState.longitude && latitude === viewState.latitude) {
    return viewState;
  }
  return { ...viewState, longitude, latitude };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
