import type { Kpis } from "../data/types";
import {
  formatCo2Kg,
  formatCostPerDelivery,
  formatKm,
  formatShare,
} from "./format";

export const TABLE_FIGURES = [
  "km_total",
  "empty_distance_share",
  "capacity_in_use",
  "co2_kg",
  "cost_per_delivery",
] as const satisfies readonly (keyof Kpis["summary"])[];

export type TableFigure = (typeof TABLE_FIGURES)[number];

export function changeAgainstIndependent(
  value: number,
  independent: number,
): number | null {
  if (independent === 0) return null;
  const change = ((value - independent) / independent) * 100;
  return Number.isFinite(change) ? change : null;
}

export function formatFigure(figure: TableFigure, value: number): string {
  switch (figure) {
    case "km_total":
      return formatKm(value);
    case "empty_distance_share":
    case "capacity_in_use":
      return formatShare(value);
    case "co2_kg":
      return formatCo2Kg(value);
    case "cost_per_delivery":
      return formatCostPerDelivery(value);
  }
}
