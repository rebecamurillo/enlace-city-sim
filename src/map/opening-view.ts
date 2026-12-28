import type { MapStyle } from "./style";

const EARTH_CIRCUMFERENCE_M = 40_075_016.686;

export function distanceToZoom(
  distanceM: number,
  latitude: number,
  fovDeg: number,
  heightPx: number,
): number {
  const fovRad = (fovDeg * Math.PI) / 180;
  const altitude = 0.5 / Math.tan(fovRad / 2);
  const latRad = (latitude * Math.PI) / 180;
  return Math.log2(
    (EARTH_CIRCUMFERENCE_M * Math.cos(latRad) * altitude * heightPx) /
      (512 * distanceM),
  );
}

export function openingViewState(
  center: [number, number],
  camera: MapStyle["map-camera"],
  heightPx: number,
) {
  return {
    longitude: center[0],
    latitude: center[1],
    zoom: distanceToZoom(
      camera["whole-area-distance-m"],
      center[1],
      camera["fov-deg"],
      heightPx,
    ),
    pitch: 90 - camera["elevation-deg"],
    bearing: camera["bearing-deg"],
  };
}
