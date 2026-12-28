import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type {
  BuildingTile,
  CityContext,
  Kpis,
  Manifest,
  Market,
  MarketEvents,
  Orders,
  Pack,
  Paths,
  Roads,
  Trips,
  World,
} from "./types";

const dataDir = join(process.cwd(), "public/data");

function read<T>(path: string): T {
  return JSON.parse(readFileSync(join(dataDir, path), "utf8"));
}

describe("the real pack", () => {
  it("parses into Pack", () => {
    const manifest = read<Manifest>("manifest.json");
    const world = read<World>(manifest.shared.world);
    const paths = read<Paths>(manifest.shared.paths);
    const roads = read<Roads>(manifest.city.roads);
    const context = read<CityContext>(manifest.city.context);

    const kpis = {} as Record<Market, Kpis>;
    const events: Partial<Record<Market, MarketEvents>> = {};
    const markets: Partial<Record<Market, { trips: Trips; orders: Orders }>> =
      {};

    for (const marketEntry of manifest.markets) {
      const id = marketEntry.id as Market;
      kpis[id] = read<Kpis>(marketEntry.files.kpis);
      events[id] = read<MarketEvents>(marketEntry.files.events);
      markets[id] = {
        trips: read<Trips>(marketEntry.files.trips),
        orders: read<Orders>(marketEntry.files.orders),
      };
    }

    const buildingTile = read<BuildingTile>(
      manifest.city.building_tiles[0].file,
    );

    const pack: Pack = {
      manifest,
      world,
      paths,
      city: {
        roads,
        context,
        buildings: {
          [manifest.city.building_tiles[0].file]: buildingTile,
        },
      },
      kpis,
      events,
      markets,
    };

    expect(pack.world.companies.length).toBe(3);
    expect(pack.world.vans.length).toBe(9);
    expect(pack.world.orders.length).toBe(100);
    expect(Object.keys(pack.markets).sort()).toEqual([
      "auction",
      "independent",
      "sharing",
    ]);

    for (const marketEntry of manifest.markets) {
      const id = marketEntry.id as Market;
      const marketData = pack.markets[id];
      expect(Array.isArray(marketData?.trips.columns)).toBe(true);
      expect(Array.isArray(marketData?.trips.legs)).toBe(true);
      expect(Array.isArray(marketData?.orders.columns)).toBe(true);
      expect(marketData?.orders.orders.length).toBe(100);
    }
  });
});
