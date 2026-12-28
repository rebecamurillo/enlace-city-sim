export type RoadClass =
  "motorway" | "primary" | "secondary" | "tertiary" | "residential" | "service";

export interface MapStyle {
  "map-night-ground": string;
  "map-night-park": string;
  "map-night-water": string;
  "map-night-road": Record<RoadClass, string>;
  "map-night-road-min-width-px": number;
  "map-night-wall-lit": string;
  "map-night-wall-shade": string;
  "map-night-roof": string;
  "map-night-windows": string;
  "map-night-windows-grid": {
    "min-height-m": number;
    "first-m": number;
    "spacing-m": number;
    "band-m": number;
    "dash-m": [number, number];
  };
  "map-night-pending": string;
  "map-night-van-outline": string;
  "company-outline": string;
  warehouse: {
    "size-px": number;
    "outline-px": number;
    "radius-px": number;
    "post-height-m": number;
    "post-width-px": number;
  };
  "delivery-pending": { "ring-px": number; "radius-px": number };
  "delivery-done": { "radius-px": number };
  "delivery-by-another-company": { "ring-px": number; "radius-px": number };
  van: {
    "outline-px": number;
    "radius-px": number;
    "min-screen-px": [number, number];
    "length-m": number;
    window: string;
  };
  trail: { "width-px": number };
  "map-light": {
    "sun-direction": [number, number];
    "blur-px": number;
    "blur-top": number;
    "blur-bottom": number;
  };
  "map-camera": {
    projection: "perspective";
    "fov-deg": number;
    "elevation-deg": number;
    "bearing-deg": number;
    "whole-area-distance-m": number;
    "closer-view-distance-m": number;
    "fly-duration-ms": number;
  };
}

export const style: MapStyle = {
  "map-night-ground": "#121233",
  "map-night-park": "#1B2C3A",
  "map-night-water": "#1D3B5E",
  "map-night-road": {
    motorway: "#4A4F80",
    primary: "#3F4475",
    secondary: "#383D6A",
    tertiary: "#33375F",
    residential: "#2C3056",
    service: "#272A4D",
  },
  "map-night-road-min-width-px": 0.5,
  "map-night-wall-lit": "#4E4C7C",
  "map-night-wall-shade": "#262548",
  "map-night-roof": "#3A3A66",
  "map-night-windows": "rgba(255,204,128,0.55)",
  "map-night-windows-grid": {
    "min-height-m": 12,
    "first-m": 4,
    "spacing-m": 3.2,
    "band-m": 1.2,
    "dash-m": [1.5, 2.5],
  },
  "map-night-pending": "#C9C7E6",
  "map-night-van-outline": "#FFFFFF",
  "company-outline": "#FFFFFF",
  warehouse: {
    "size-px": 18,
    "outline-px": 2,
    "radius-px": 3,
    "post-height-m": 60,
    "post-width-px": 3,
  },
  "delivery-pending": { "ring-px": 1.5, "radius-px": 3.5 },
  "delivery-done": { "radius-px": 4 },
  "delivery-by-another-company": { "ring-px": 2.5, "radius-px": 7 },
  van: {
    "outline-px": 2,
    "radius-px": 3,
    "min-screen-px": [11, 6],
    "length-m": 6,
    window: "rgba(255,255,255,0.55)",
  },
  trail: { "width-px": 3.5 },
  "map-light": {
    "sun-direction": [-0.55, 0.62],
    "blur-px": 1.6,
    "blur-top": 0.26,
    "blur-bottom": 0.18,
  },
  "map-camera": {
    projection: "perspective",
    "fov-deg": 35,
    "elevation-deg": 53,
    "bearing-deg": 20,
    "whole-area-distance-m": 7600,
    "closer-view-distance-m": 1650,
    "fly-duration-ms": 1500,
  },
};

export function toRgba(color: string): [number, number, number, number] {
  if (color.startsWith("#")) {
    const r = Number.parseInt(color.slice(1, 3), 16);
    const g = Number.parseInt(color.slice(3, 5), 16);
    const b = Number.parseInt(color.slice(5, 7), 16);
    return [r, g, b, 255];
  }

  const match = color.match(/rgba?\(([^)]+)\)/);
  if (!match) throw new Error(`toRgba: cannot parse "${color}"`);
  const [r, g, b, a = 1] = match[1]
    .split(",")
    .map((part) => Number.parseFloat(part.trim()));
  return [r, g, b, Math.round(a * 255)];
}
