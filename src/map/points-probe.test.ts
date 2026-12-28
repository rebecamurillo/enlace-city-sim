import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Manifest, Market, Pack } from "../data/types";
import { useStore } from "../store/store";
import { startPointsProbe } from "./points-probe";

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world) as {
  orders: { company: number }[];
};

function ordersFor(marketId: Market) {
  const files = manifest.markets.find((m) => m.id === marketId)?.files;
  if (!files) throw new Error(`no market "${marketId}" in manifest`);
  return readJson(files.orders) as {
    columns: string[];
    orders: unknown[][];
  };
}

const independentOrders = ordersFor("independent");
const sharingOrders = ordersFor("sharing");

function buildPack(): Pack {
  return {
    world,
    markets: {
      independent: { trips: null, orders: independentOrders },
      sharing: { trips: null, orders: sharingOrders },
    },
  } as unknown as Pack;
}

let unsubscribe: (() => void) | null = null;

afterEach(() => {
  unsubscribe?.();
  unsubscribe = null;
  useStore.setState({
    load: "loading",
    pack: null,
    market: "independent",
    t: 0,
  });
});

describe("startPointsProbe", () => {
  it("writes the counts for the selected market and clears on failure", () => {
    const pack = buildPack();
    useStore.setState({ load: "ready", pack, market: "independent", t: 0 });

    const el = document.createElement("div");
    unsubscribe = startPointsProbe(el);

    expect(JSON.parse(el.getAttribute("data-points") as string)).toEqual({
      pending: world.orders.length,
      delivered: 0,
      byAnother: 0,
    });

    const companyColumn = sharingOrders.columns.indexOf("company");
    const orderColumn = sharingOrders.columns.indexOf("order");
    const expectedByAnother = sharingOrders.orders.filter(
      (row) =>
        row[companyColumn] !== world.orders[row[orderColumn] as number].company,
    ).length;

    useStore.setState({ market: "sharing", t: 43_200 });

    expect(JSON.parse(el.getAttribute("data-points") as string)).toEqual({
      pending: 0,
      delivered: world.orders.length,
      byAnother: expectedByAnother,
    });

    useStore.setState({ load: "failed" });
    expect(el.hasAttribute("data-points")).toBe(false);
  });
});
