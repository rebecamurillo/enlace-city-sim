import { describe, expect, it } from "vitest";
import { formatChange } from "./format";
import { changeAgainstIndependent, formatFigure, TABLE_FIGURES } from "./table";

describe("changeAgainstIndependent", () => {
  it("changes are relative from unrounded values", () => {
    expect(
      formatChange(changeAgainstIndependent(315.44, 375.58) as number),
    ).toBe("\u221216.0%");
    expect(
      formatChange(changeAgainstIndependent(0.1304, 0.2201) as number),
    ).toBe("\u221240.8%");
    expect(changeAgainstIndependent(5, 0)).toBeNull();
  });
});

describe("formatFigure", () => {
  it("formatFigure uses the format of each row", () => {
    expect(formatFigure("km_total", 375.58)).toBe("375.6");
    expect(formatFigure("empty_distance_share", 0.2201)).toBe("22.0%");
    expect(formatFigure("capacity_in_use", 0.0772)).toBe("7.7%");
    expect(formatFigure("co2_kg", 100.65)).toBe("100.7");
    expect(formatFigure("cost_per_delivery", 24.256)).toBe("24.26");
  });
});

describe("TABLE_FIGURES", () => {
  it("TABLE_FIGURES is the row order", () => {
    expect(TABLE_FIGURES).toEqual([
      "km_total",
      "empty_distance_share",
      "capacity_in_use",
      "co2_kg",
      "cost_per_delivery",
    ]);
  });
});
