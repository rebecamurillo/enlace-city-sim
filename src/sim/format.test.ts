import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatChange,
  formatClock,
  formatCo2Kg,
  formatCostPerDelivery,
  formatCount,
  formatKm,
  formatShare,
} from "./format";

describe("formatChange", () => {
  it("formats a negative change with U+2212 and one decimal", () => {
    expect(formatChange(-16.0125)).toBe("\u221216.0%");
  });

  it("formats a positive change with a leading +", () => {
    expect(formatChange(17.098)).toBe("+17.1%");
  });

  it("never shows a signed zero", () => {
    expect(formatChange(0.04)).toBe("+0.0%");
    expect(formatChange(-0.04)).toBe("+0.0%");
  });
});

describe("formatShare", () => {
  it("multiplies by 100 and keeps one decimal", () => {
    expect(formatShare(0.2201)).toBe("22.0%");
  });
});

describe("formatKm", () => {
  it("keeps one decimal, no unit", () => {
    expect(formatKm(375.58)).toBe("375.6");
  });
});

describe("formatCo2Kg", () => {
  it("keeps one decimal, no unit", () => {
    expect(formatCo2Kg(142.34)).toBe("142.3");
  });
});

describe("formatCostPerDelivery", () => {
  it("keeps two decimals", () => {
    expect(formatCostPerDelivery(24.256)).toBe("24.26");
  });
});

describe("formatCount", () => {
  it("an integer count has no decimals and no grouping", () => {
    expect(formatCount(100)).toBe("100");
    expect(formatCount(42)).toBe("42");
    expect(formatCount(12)).toBe("12");
  });
});

describe("formatClock", () => {
  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  );
  const startLabel: string = world.clock.start_label;

  it("adds seconds to the pack's start label and wraps at 24h", () => {
    expect(formatClock(8640, startLabel)).toBe("10:24");
    expect(formatClock(43200, startLabel)).toBe("20:00");
  });
});
