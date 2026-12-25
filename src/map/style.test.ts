import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { style, toRgba } from "./style";

describe("style", () => {
  it("the style module holds the night look", () => {
    expect(style["map-night-ground"]).toBe("#121233");
    expect(style["map-night-park"]).toBe("#1B2C3A");
    expect(style["map-night-water"]).toBe("#1D3B5E");
    expect(style["map-night-road"]).toEqual({
      motorway: "#4A4F80",
      primary: "#3F4475",
      secondary: "#383D6A",
      tertiary: "#33375F",
      residential: "#2C3056",
      service: "#272A4D",
    });
    expect(style["map-camera"]["fov-deg"]).toBe(35);
    expect(style["map-camera"]["elevation-deg"]).toBe(53);
    expect(style["map-camera"]["whole-area-distance-m"]).toBe(7600);
    expect(style["map-camera"]["closer-view-distance-m"]).toBe(1650);

    const source = readFileSync(
      join(process.cwd(), "src/map/style.ts"),
      "utf8",
    ).toLowerCase();
    const world = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
    );
    for (const company of world.companies as {
      color: string;
      name: string;
    }[]) {
      expect(source).not.toContain(company.color.toLowerCase());
      expect(source).not.toContain(company.name.toLowerCase());
    }
  });

  it("toRgba parses a hex colour and an rgba colour", () => {
    expect(toRgba("#4A4F80")).toEqual([74, 79, 128, 255]);
    expect(toRgba("rgba(255,204,128,0.55)")).toEqual([255, 204, 128, 140]);
  });
});
