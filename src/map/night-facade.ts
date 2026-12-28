import type { Layer } from "@deck.gl/core";
import { LayerExtension } from "@deck.gl/core";
import type { MapStyle } from "./style";

export type Rgba = [number, number, number, number];

export interface NightFacadeProps {
  facadeWallLit: Rgba;
  facadeWallShade: Rgba;
  facadeRoof: Rgba;
  facadeWindows: Rgba;
  facadeSun: [number, number];
  facadeWindowGrid: MapStyle["map-night-windows-grid"];
}

const defaultProps: Record<keyof NightFacadeProps, unknown> = {
  facadeWallLit: [0, 0, 0, 255],
  facadeWallShade: [0, 0, 0, 255],
  facadeRoof: [0, 0, 0, 255],
  facadeWindows: [0, 0, 0, 0],
  facadeSun: [0, 1],
  facadeWindowGrid: {
    "min-height-m": 12,
    "first-m": 4,
    "spacing-m": 3.2,
    "band-m": 1.2,
    "dash-m": [1.5, 2.5],
  },
};

// Shared uniform block, declared identically in the vertex and fragment stage.
const facadeUniformBlock = /* glsl */ `
layout(std140) uniform facadeUniforms {
  vec4 wallLit;
  vec4 wallShade;
  vec4 roof;
  vec4 windows;
  vec2 sun;
  float minHeight;
  float first;
  float spacing;
  float band;
  float dashOn;
  float dashOff;
} facade;
`;

const facadeVs = /* glsl */ `
${facadeUniformBlock}
out float facade_isWall;
out float facade_along;
out float facade_z;
out float facade_h;
`;

const facadeFs = /* glsl */ `
${facadeUniformBlock}
in float facade_isWall;
in float facade_along;
in float facade_z;
in float facade_h;
`;

const facadeModule = {
  name: "facade",
  vs: facadeVs,
  fs: facadeFs,
  uniformTypes: {
    wallLit: "vec4<f32>",
    wallShade: "vec4<f32>",
    roof: "vec4<f32>",
    windows: "vec4<f32>",
    sun: "vec2<f32>",
    minHeight: "f32",
    first: "f32",
    spacing: "f32",
    band: "f32",
    dashOn: "f32",
    dashOff: "f32",
  },
} as const;

const inject = {
  "vs:DECKGL_FILTER_COLOR": /* glsl */ `
  if (geometry.normal.z > 0.5) {
    color.rgb = facade.roof.rgb;
    facade_isWall = 0.0;
  } else {
    float k = clamp(0.5 + 0.5 * dot(normalize(geometry.normal.xy), facade.sun), 0., 1.);
    color.rgb = mix(facade.wallShade.rgb, facade.wallLit.rgb, k);
    facade_isWall = 1.0;
  }
  facade_along = dot(geometry.position.xy, normalize(vec2(-geometry.normal.y, geometry.normal.x))) / project.commonUnitsPerMeter.x;
  `,
  "vs:#main-end": /* glsl */ `
  facade_z = props.elevations;
  facade_h = elevations;
  `,
  "fs:DECKGL_FILTER_COLOR": /* glsl */ `
  if (facade_isWall > 0.5 && facade_h >= facade.minHeight) {
    if (facade_z >= facade.first && facade_z < facade_h - 1.) {
      if (mod(facade_z - facade.first, facade.spacing) < facade.band) {
        if (mod(facade_along, facade.dashOn + facade.dashOff) < facade.dashOn) {
          color.rgb = mix(color.rgb, facade.windows.rgb, facade.windows.a);
        }
      }
    }
  }
  `,
};

export class NightFacadeExtension extends LayerExtension {
  static extensionName = "NightFacadeExtension";
  static defaultProps = defaultProps;

  getShaders(this: Layer<NightFacadeProps>) {
    if (this.context.device.type === "webgpu") return {};
    return { modules: [facadeModule], inject };
  }

  draw(this: Layer<NightFacadeProps>) {
    const {
      facadeWallLit,
      facadeWallShade,
      facadeRoof,
      facadeWindows,
      facadeSun,
      facadeWindowGrid,
    } = this.props;

    const toUnit = (c: Rgba): [number, number, number, number] => [
      c[0] / 255,
      c[1] / 255,
      c[2] / 255,
      c[3] / 255,
    ];

    this.setShaderModuleProps({
      facade: {
        wallLit: toUnit(facadeWallLit),
        wallShade: toUnit(facadeWallShade),
        roof: toUnit(facadeRoof),
        windows: toUnit(facadeWindows),
        sun: facadeSun,
        minHeight: facadeWindowGrid["min-height-m"],
        first: facadeWindowGrid["first-m"],
        spacing: facadeWindowGrid["spacing-m"],
        band: facadeWindowGrid["band-m"],
        dashOn: facadeWindowGrid["dash-m"][0],
        dashOff: facadeWindowGrid["dash-m"][1],
      },
    });
  }
}

export const nightFacade = new NightFacadeExtension();
