import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, render } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Manifest, Market, Pack } from "../data/types";
import { useStore } from "../store/store";
import CityDemo from "./CityDemo";

const counters = vi.hoisted(() => ({ panel: 0, island: 0 }));

vi.mock("../data/loader", () => ({
  loadPack: vi.fn(async () => {}),
}));

vi.mock("../map/CityMap", () => ({
  CityMap: () => null,
}));

vi.mock("./PlaybackFooter", () => ({
  PlaybackFooter: () => null,
}));

vi.mock("./RuleSwitch", async (importOriginal) => {
  const mod = await importOriginal<typeof import("./RuleSwitch")>();
  return {
    ...mod,
    RuleSwitch: () => (
      <Profiler
        id="panel"
        onRender={() => {
          counters.panel++;
        }}
      >
        <mod.RuleSwitch />
      </Profiler>
    ),
  };
});

vi.mock("./ComparisonTable", async (importOriginal) => {
  const mod = await importOriginal<typeof import("./ComparisonTable")>();
  return {
    ...mod,
    ComparisonTable: (props: Parameters<typeof mod.ComparisonTable>[0]) => (
      <Profiler
        id="panel"
        onRender={() => {
          counters.panel++;
        }}
      >
        <mod.ComparisonTable {...props} />
      </Profiler>
    ),
  };
});

vi.mock("./SmallPrint", async (importOriginal) => {
  const mod = await importOriginal<typeof import("./SmallPrint")>();
  return {
    ...mod,
    SmallPrint: (props: Parameters<typeof mod.SmallPrint>[0]) => (
      <Profiler
        id="panel"
        onRender={() => {
          counters.panel++;
        }}
      >
        <mod.SmallPrint {...props} />
      </Profiler>
    ),
  };
});

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world);
const paths = readJson(manifest.shared.paths);
const kpis = Object.fromEntries(
  manifest.markets.map((m) => [m.id, readJson(m.files.kpis)]),
) as Record<Market, unknown>;

const independentFiles = manifest.markets.find(
  (m) => m.id === "independent",
)?.files;
if (!independentFiles) throw new Error("no independent market in manifest");

const independentTrips = readJson(independentFiles.trips) as {
  kinds: string[];
  legs: number[][];
};
const independentOrders = readJson(independentFiles.orders);

function buildPack(): Pack {
  return {
    manifest,
    world,
    paths,
    kpis,
    markets: {
      independent: { trips: independentTrips, orders: independentOrders },
    },
  } as unknown as Pack;
}

function startTime(): number {
  const driveKind = independentTrips.kinds.indexOf("drive");
  const leg = independentTrips.legs.find(
    (l) => l[1] === driveKind && l[3] - l[2] > 300,
  );
  if (!leg) throw new Error("no drive leg longer than 300 s in the fixture");
  return leg[2] + 30;
}

afterEach(() => {
  cleanup();
  useStore.setState({
    load: "loading",
    pack: null,
    market: "independent",
    t: 0,
    playing: false,
    speed: 360,
  });
});

describe("no tick re-render", () => {
  it("a tick re-renders neither the panel nor the island root", () => {
    counters.panel = 0;
    counters.island = 0;

    const pack = buildPack();
    const t = startTime();
    useStore.setState({
      load: "ready",
      pack,
      market: "independent",
      t,
      playing: false,
      speed: 360,
    });

    const { container } = render(
      <Profiler
        id="island"
        onRender={() => {
          counters.island++;
        }}
      >
        <CityDemo />
      </Profiler>,
    );

    const island = container.querySelector('[data-island="city-demo"]');
    const before = island?.getAttribute("data-vans") ?? null;
    expect(before).not.toBeNull();

    const panelBefore = counters.panel;
    const islandBefore = counters.island;

    act(() => {
      useStore.getState().play();
    });
    for (let i = 0; i < 10; i++) {
      act(() => {
        useStore.getState().tick(16);
      });
    }

    expect(counters.panel).toBe(panelBefore);
    expect(counters.island).toBe(islandBefore);

    const after = island?.getAttribute("data-vans") ?? null;
    expect(after).not.toBeNull();
    expect(after).not.toBe(before);
  });
});
