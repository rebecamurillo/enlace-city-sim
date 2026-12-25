import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MARKETS, useStore } from "../store/store";
import { loadPack } from "./loader";
import type { Manifest, Pack, World } from "./types";

const pkg = JSON.parse(
  readFileSync(join(process.cwd(), "package.json"), "utf8"),
);
const BASE = `/${pkg.name}/`;
const DATA_PREFIX = `${BASE}data/`;
const dataDir = join(process.cwd(), "public/data");

function readManifest(): Manifest {
  return JSON.parse(readFileSync(join(dataDir, "manifest.json"), "utf8"));
}

function readWorld(manifest: Manifest): World {
  return JSON.parse(readFileSync(join(dataDir, manifest.shared.world), "utf8"));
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

interface StubResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

interface Record_ {
  url: string;
  load: string;
}

function readResponse(rel: string): StubResponse {
  try {
    const text = readFileSync(join(dataDir, rel), "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  } catch {
    return { ok: false, status: 404, json: async () => ({}) };
  }
}

function stubFetch(options?: { failOn?: string; holdOn?: string }) {
  const records: Record_[] = [];
  let resolveHeldResponse: (() => void) | null = null;

  const fetchStub = (input: string): Promise<StubResponse> => {
    const url = String(input);
    records.push({ url, load: useStore.getState().load });

    if (!url.startsWith(DATA_PREFIX)) {
      return Promise.resolve({
        ok: false,
        status: 404,
        json: async () => ({}),
      });
    }
    const rel = url.slice(DATA_PREFIX.length);

    if (options?.failOn && rel.endsWith(options.failOn)) {
      return Promise.resolve({
        ok: false,
        status: 404,
        json: async () => ({}),
      });
    }

    if (options?.holdOn && rel.endsWith(options.holdOn)) {
      return new Promise((resolve) => {
        resolveHeldResponse = () => resolve(readResponse(rel));
      });
    }

    return Promise.resolve(readResponse(rel));
  };

  return {
    records,
    fetch: fetchStub,
    resolveHeld: () => resolveHeldResponse?.(),
  };
}

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  vi.stubEnv("BASE_URL", BASE);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("loadPack", () => {
  it("requests follow the contract's order", async () => {
    const stub = stubFetch();
    vi.stubGlobal("fetch", stub.fetch);

    const manifest = readManifest();
    const world = readWorld(manifest);

    await loadPack();

    const urls = stub.records.map((r) => r.url);

    expect(urls[0]).toBe(`${DATA_PREFIX}manifest.json`);

    const group1Expected = new Set([
      `${DATA_PREFIX}${manifest.shared.world}`,
      ...manifest.markets.map((m) => `${DATA_PREFIX}${m.files.kpis}`),
    ]);
    const group2Expected = new Set([
      `${DATA_PREFIX}${manifest.city.roads}`,
      `${DATA_PREFIX}${manifest.city.context}`,
    ]);
    const selected = manifest.markets.find((m) => m.id === "independent");
    if (!selected) throw new Error("independent market missing");
    const group3Expected = new Set([
      `${DATA_PREFIX}${manifest.shared.paths}`,
      `${DATA_PREFIX}${selected.files.trips}`,
      `${DATA_PREFIX}${selected.files.orders}`,
    ]);
    const sortedTiles = [...manifest.city.building_tiles].sort(
      (a, b) =>
        tileDistanceSq(a.bbox, world.city.center) -
        tileDistanceSq(b.bbox, world.city.center),
    );
    const group4Expected = sortedTiles.map((t) => `${DATA_PREFIX}${t.file}`);
    const others = manifest.markets.filter((m) => m.id !== "independent");
    const group5aExpected = new Set(
      others.flatMap((m) => [
        `${DATA_PREFIX}${m.files.trips}`,
        `${DATA_PREFIX}${m.files.orders}`,
      ]),
    );
    const group5bExpected = new Set(
      manifest.markets.map((m) => `${DATA_PREFIX}${m.files.events}`),
    );

    let idx = 1;
    const slice1 = urls.slice(idx, idx + 4);
    idx += 4;
    const slice2 = urls.slice(idx, idx + 2);
    idx += 2;
    const slice3 = urls.slice(idx, idx + 3);
    idx += 3;
    const slice4 = urls.slice(idx, idx + 16);
    idx += 16;
    const slice5 = urls.slice(idx, idx + 4);
    idx += 4;
    const slice6 = urls.slice(idx, idx + 3);
    idx += 3;

    expect(new Set(slice1)).toEqual(group1Expected);
    expect(new Set(slice2)).toEqual(group2Expected);
    expect(new Set(slice3)).toEqual(group3Expected);
    expect(slice4).toEqual(group4Expected);
    expect(new Set(slice5)).toEqual(group5aExpected);
    expect(new Set(slice6)).toEqual(group5bExpected);

    expect(urls.length).toBe(33);
    for (const u of urls) {
      expect(u.startsWith(DATA_PREFIX)).toBe(true);
    }
  });

  it("no building tile before ready", async () => {
    const stub = stubFetch();
    vi.stubGlobal("fetch", stub.fetch);

    const manifest = readManifest();
    const world = readWorld(manifest);

    const tileFiles = new Set(
      manifest.city.building_tiles.map((t) => `${DATA_PREFIX}${t.file}`),
    );

    await loadPack();

    const tileRecords = stub.records.filter((r) => tileFiles.has(r.url));
    expect(tileRecords.length).toBe(16);
    for (const r of tileRecords) {
      expect(r.load).toBe("ready");
    }

    const sortedTiles = [...manifest.city.building_tiles].sort(
      (a, b) =>
        tileDistanceSq(a.bbox, world.city.center) -
        tileDistanceSq(b.bbox, world.city.center),
    );
    const expectedOrder = sortedTiles.map((t) => `${DATA_PREFIX}${t.file}`);
    const actualTileOrder = stub.records
      .map((r) => r.url)
      .filter((u) => tileFiles.has(u));

    expect(actualTileOrder[0]).toBe(expectedOrder[0]);
    expect(actualTileOrder).toEqual(expectedOrder);
  });

  it("comparison.json is never requested", async () => {
    const stub = stubFetch();
    vi.stubGlobal("fetch", stub.fetch);

    const manifest = readManifest();

    await loadPack();

    expect(
      stub.records.some((r) => r.url.endsWith(manifest.shared.comparison)),
    ).toBe(false);
  });

  it("a market joins the pack once its trips and orders have loaded", async () => {
    const manifest = readManifest();
    const sharing = manifest.markets.find((m) => m.id === "sharing");
    if (!sharing) throw new Error("sharing market missing");

    const stub = stubFetch({ holdOn: sharing.files.orders });
    vi.stubGlobal("fetch", stub.fetch);

    let capturedAtReady: Pack | null = null;
    const unsubscribe = useStore.subscribe((state, prevState) => {
      if (prevState.load !== "ready" && state.load === "ready") {
        capturedAtReady = state.pack;
      }
    });

    const done = loadPack();

    const heldUrl = `${DATA_PREFIX}${sharing.files.orders}`;
    await vi.waitFor(() => {
      expect(stub.records.some((r) => r.url === heldUrl)).toBe(true);
      expect(useStore.getState().pack?.markets.auction).toBeDefined();
    });

    unsubscribe();

    expect(capturedAtReady).not.toBeNull();
    const ready = capturedAtReady as unknown as Pack;
    expect(Object.keys(ready.kpis).sort()).toEqual([...MARKETS].sort());
    expect(Object.keys(ready.markets)).toEqual(["independent"]);

    expect(useStore.getState().pack?.markets.sharing).toBeUndefined();
    const sharingTripsUrl = `${DATA_PREFIX}${sharing.files.trips}`;
    expect(stub.records.some((r) => r.url === sharingTripsUrl)).toBe(true);

    stub.resolveHeld();
    await done;

    expect(useStore.getState().pack?.markets.sharing).toBeDefined();
    expect(Object.keys(useStore.getState().pack?.events ?? {}).sort()).toEqual(
      [...MARKETS].sort(),
    );
    expect(
      Object.keys(useStore.getState().pack?.city.buildings ?? {}).length,
    ).toBe(16);
  });

  it("a failed request sets load to failed", async () => {
    const manifest = readManifest();
    const stub = stubFetch({ failOn: manifest.shared.world });
    vi.stubGlobal("fetch", stub.fetch);

    await loadPack();

    expect(useStore.getState().load).toBe("failed");

    const laterPaths = [
      manifest.city.roads,
      manifest.city.context,
      manifest.shared.paths,
      ...manifest.markets.map((m) => m.files.trips),
      ...manifest.markets.map((m) => m.files.orders),
      ...manifest.markets.map((m) => m.files.events),
      ...manifest.city.building_tiles.map((t) => t.file),
    ];
    const laterUrls = new Set(laterPaths.map((p) => `${DATA_PREFIX}${p}`));

    for (const r of stub.records) {
      expect(laterUrls.has(r.url)).toBe(false);
    }
  });

  it("only src/data writes load and pack", () => {
    const srcDir = join(process.cwd(), "src");
    const entries = readdirSync(srcDir, {
      recursive: true,
      withFileTypes: true,
    });

    const setLoadMatches: string[] = [];
    const setPackMatches: string[] = [];
    const setGlMatches: string[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (!/\.tsx?$/.test(entry.name)) continue;
      if (entry.name.includes(".test.")) continue;

      const entryPath = join(entry.parentPath, entry.name);
      const relativePath = relative(process.cwd(), entryPath)
        .split(sep)
        .join("/");

      if (relativePath.startsWith("src/store/")) continue;

      const contents = readFileSync(entryPath, "utf8");
      if (/\bsetLoad\s*\(/.test(contents)) setLoadMatches.push(relativePath);
      if (/\bsetPack\s*\(/.test(contents)) setPackMatches.push(relativePath);
      if (/\bsetGl\s*\(/.test(contents)) setGlMatches.push(relativePath);
    }

    expect(setLoadMatches.length).toBeGreaterThan(0);
    for (const m of setLoadMatches) {
      expect(m).toMatch(/^src\/data\//);
    }

    expect(setPackMatches.length).toBeGreaterThan(0);
    for (const m of setPackMatches) {
      expect(m).toMatch(/^src\/data\//);
    }

    for (const m of setGlMatches) {
      expect(m).toMatch(/^src\/map\//);
    }
  });
});
