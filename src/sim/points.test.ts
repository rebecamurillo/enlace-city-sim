import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Manifest, Market, Pack } from "../data/types";
import { pointStates } from "./points";

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

type OrderRow = [
  number,
  "delivered" | "unserved" | "defaulted" | "pending",
  number,
  ...unknown[],
];

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world) as {
  orders: { company: number }[];
};

const ordersByMarket = Object.fromEntries(
  manifest.markets.map((m) => [m.id, readJson(m.files.orders)]),
) as unknown as Record<Market, { orders: OrderRow[] }>;

function buildPack(marketId: Market): Pack {
  return {
    world,
    paths: null,
    markets: { [marketId]: { trips: null, orders: ordersByMarket[marketId] } },
  } as unknown as Pack;
}

describe("pointStates", () => {
  it("points follow their delivery times", () => {
    for (const marketId of ["independent", "sharing", "auction"] as Market[]) {
      const pack = buildPack(marketId);

      const atStart = pointStates(pack, marketId, 0);
      expect(atStart).not.toBeNull();
      for (const point of atStart ?? []) {
        expect(point.state).toBe("pending");
      }

      const atEnd = pointStates(pack, marketId, 43_200);
      expect(atEnd).not.toBeNull();
      for (const point of atEnd ?? []) {
        expect(point.state).toBe("delivered");
      }

      const expectedAnotherCompany = ordersByMarket[marketId].orders.filter(
        (row) => row[2] !== world.orders[row[0]].company,
      ).length;
      const actualAnotherCompany = (atEnd ?? []).filter(
        (point) => point.deliverer !== point.owner,
      ).length;

      expect(actualAnotherCompany).toBe(expectedAnotherCompany);
      if (marketId === "independent") {
        expect(actualAnotherCompany).toBe(0);
      }
      if (marketId === "sharing") {
        expect(actualAnotherCompany).toBe(28);
      }
    }
  });
});
