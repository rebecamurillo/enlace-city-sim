import { MARKETS, useStore } from "../store/store";
import type {
  BuildingTile,
  CityContext,
  Kpis,
  Manifest,
  Market,
  MarketData,
  MarketEvents,
  Orders,
  Pack,
  Paths,
  Roads,
  Trips,
  World,
} from "./types";
import { dataUrl } from "./url";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(dataUrl(path));
  if (!res.ok) throw new Error(`failed to load ${path}`);
  return (await res.json()) as T;
}

function tileDistanceSq(
  bbox: readonly [number, number, number, number],
  center: readonly [number, number],
): number {
  const cx = (bbox[0] + bbox[2]) / 2;
  const cy = (bbox[1] + bbox[3]) / 2;
  const [lon0, lat0] = center;
  const dx = (cx - lon0) * Math.cos((lat0 * Math.PI) / 180);
  const dy = cy - lat0;
  return dx * dx + dy * dy;
}

export async function loadPack(): Promise<void> {
  const selectedMarket = useStore.getState().market;
  let failed = false;
  let pack: Pack;

  try {
    const manifest = await getJson<Manifest>("manifest.json");

    const [world, kpisList] = await Promise.all([
      getJson<World>(manifest.shared.world),
      Promise.all(manifest.markets.map((m) => getJson<Kpis>(m.files.kpis))),
    ]);
    const kpis = {} as Record<Market, Kpis>;
    manifest.markets.forEach((m, i) => {
      kpis[m.id] = kpisList[i];
    });

    const [roads, context] = await Promise.all([
      getJson<Roads>(manifest.city.roads),
      getJson<CityContext>(manifest.city.context),
    ]);

    const selectedEntry = manifest.markets.find((m) => m.id === selectedMarket);
    if (!selectedEntry) {
      throw new Error(`selected market ${selectedMarket} not in manifest`);
    }
    const [paths, selectedTrips, selectedOrders] = await Promise.all([
      getJson<Paths>(manifest.shared.paths),
      getJson<Trips>(selectedEntry.files.trips),
      getJson<Orders>(selectedEntry.files.orders),
    ]);

    const markets: Partial<Record<Market, MarketData>> = {};
    markets[selectedMarket] = { trips: selectedTrips, orders: selectedOrders };

    pack = {
      manifest,
      world,
      paths,
      city: { roads, context, buildings: {} },
      kpis,
      events: {},
      markets,
    };
    useStore.getState().setPack(pack);
    useStore.getState().setLoad("ready");
    // React commits data-ready in a microtask after the store update; yielding one
    // task makes every building tile request start after the page shows it is usable.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    const center = world.city.center;
    const tiles = [...manifest.city.building_tiles].sort(
      (a, b) => tileDistanceSq(a.bbox, center) - tileDistanceSq(b.bbox, center),
    );

    await Promise.all(
      tiles.map((tile) =>
        getJson<BuildingTile>(tile.file).then((data) => {
          if (failed) return;
          pack = {
            ...pack,
            city: {
              ...pack.city,
              buildings: { ...pack.city.buildings, [tile.file]: data },
            },
          };
          useStore.getState().setPack(pack);
        }),
      ),
    );

    const otherMarkets = manifest.markets.filter(
      (m) => m.id !== selectedMarket,
    );
    await Promise.all(
      otherMarkets.map((m) =>
        Promise.all([
          getJson<Trips>(m.files.trips),
          getJson<Orders>(m.files.orders),
        ]).then(([trips, orders]) => {
          if (failed) return;
          pack = {
            ...pack,
            markets: { ...pack.markets, [m.id]: { trips, orders } },
          };
          useStore.getState().setPack(pack);
        }),
      ),
    );

    const eventEntries = MARKETS.flatMap((id) =>
      manifest.markets.filter((m) => m.id === id),
    );
    await Promise.all(
      eventEntries.map((m) =>
        getJson<MarketEvents>(m.files.events).then((events) => {
          if (failed) return;
          pack = {
            ...pack,
            events: { ...pack.events, [m.id]: events },
          };
          useStore.getState().setPack(pack);
        }),
      ),
    );
  } catch {
    failed = true;
    useStore.getState().setLoad("failed");
  }
}
