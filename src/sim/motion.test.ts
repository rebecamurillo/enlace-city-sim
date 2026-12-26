import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Manifest, Market, Pack } from "../data/types";
import { trails, vanStates } from "./motion";
import { pointStates } from "./points";

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

type LegRow = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world) as {
  vans: { depot: number }[];
  places: { lon: number; lat: number }[];
};
const paths = readJson(manifest.shared.paths) as {
  paths: [number, number, number, number[], number[]][];
};

const tripsByMarket = Object.fromEntries(
  manifest.markets.map((m) => [
    m.id,
    readJson(m.files.trips) as { kinds: string[]; legs: LegRow[] },
  ]),
) as unknown as Record<Market, { kinds: string[]; legs: LegRow[] }>;

const ordersByMarket = Object.fromEntries(
  manifest.markets.map((m) => [m.id, readJson(m.files.orders)]),
) as unknown as Record<Market, unknown>;

function buildPack(marketIds: Market[]): Pack {
  const markets = Object.fromEntries(
    marketIds.map((id) => [
      id,
      { trips: tripsByMarket[id], orders: ordersByMarket[id] },
    ]),
  );
  return { world, paths, markets } as unknown as Pack;
}

function contractPosition(
  leg: LegRow,
  t: number,
): { lon: number; lat: number } {
  const [, , t0, t1, , , path] = leg;
  const [, , , xy, m] = paths.paths[path];
  const target = ((t - t0) / (t1 - t0)) * m[m.length - 1];
  let i = 1;
  while (m[i] < target) i++;
  const f = (target - m[i - 1]) / (m[i] - m[i - 1] || 1);
  return {
    lon: xy[2 * i - 2] + f * (xy[2 * i] - xy[2 * i - 2]),
    lat: xy[2 * i - 1] + f * (xy[2 * i + 1] - xy[2 * i - 1]),
  };
}

function requireDefined<T>(value: T | undefined, message: string): T {
  if (value === undefined) throw new Error(message);
  return value;
}

function metresBetween(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
): number {
  const dx = (lon2 - lon1) * Math.cos((lat1 * Math.PI) / 180) * 111_320;
  const dy = (lat2 - lat1) * 110_574;
  return Math.sqrt(dx * dx + dy * dy);
}

function projectOntoPolyline(
  xy: number[],
  m: number[],
  lon: number,
  lat: number,
): { distance: number; alongLine: number } {
  let best = Number.POSITIVE_INFINITY;
  let bestAlong = 0;
  for (let i = 1; i < m.length; i++) {
    const lon0 = xy[2 * i - 2];
    const lat0 = xy[2 * i - 1];
    const lon1 = xy[2 * i];
    const lat1 = xy[2 * i + 1];
    const toX = (lo: number) => lo * Math.cos((lat0 * Math.PI) / 180) * 111_320;
    const toY = (la: number) => la * 110_574;
    const x0 = toX(lon0);
    const y0 = toY(lat0);
    const x1 = toX(lon1);
    const y1 = toY(lat1);
    const px = toX(lon);
    const py = toY(lat);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;
    let frac = lenSq === 0 ? 0 : ((px - x0) * dx + (py - y0) * dy) / lenSq;
    frac = Math.max(0, Math.min(1, frac));
    const projX = x0 + frac * dx;
    const projY = y0 + frac * dy;
    const distance = Math.hypot(px - projX, py - projY);
    if (distance < best) {
      best = distance;
      bestAlong = m[i - 1] + frac * (m[i] - m[i - 1]);
    }
  }
  return { distance: best, alongLine: bestAlong };
}

describe("vanStates", () => {
  it("outside the eased windows the position is the contract's formula", () => {
    const pack = buildPack(["sharing"]);
    const legs = tripsByMarket.sharing.legs.filter(
      (leg) => leg[1] === 0 && leg[3] - leg[2] > 120,
    );
    expect(legs.length).toBeGreaterThan(0);

    for (const leg of legs) {
      const t = (leg[2] + leg[3]) / 2;
      const expected = contractPosition(leg, t);
      const states = vanStates(pack, "sharing", t);
      const state = requireDefined(
        states?.find((s) => s.van === leg[0]),
        "van state",
      );
      expect(Math.abs(state.lon - expected.lon)).toBeLessThan(1e-9);
      expect(Math.abs(state.lat - expected.lat)).toBeLessThan(1e-9);
    }
  });

  it("a leg starts and ends at its places", () => {
    const pack = buildPack(["sharing"]);
    const driveLegs = tripsByMarket.sharing.legs.filter((leg) => leg[1] === 0);
    expect(driveLegs.length).toBeGreaterThan(0);

    for (const leg of driveLegs) {
      const [van, , t0, t1, from, to] = leg;
      const startState = requireDefined(
        vanStates(pack, "sharing", t0)?.find((s) => s.van === van),
        "start state",
      );
      const endState = requireDefined(
        vanStates(pack, "sharing", t1)?.find((s) => s.van === van),
        "end state",
      );
      const fromPlace = world.places[from];
      const toPlace = world.places[to];

      expect(
        metresBetween(
          startState.lon,
          startState.lat,
          fromPlace.lon,
          fromPlace.lat,
        ),
      ).toBeLessThan(3);
      expect(
        metresBetween(endState.lon, endState.lat, toPlace.lon, toPlace.lat),
      ).toBeLessThan(3);
    }
  });

  it("eased positions stay on the line", () => {
    const pack = buildPack(["sharing"]);
    const driveLegs = tripsByMarket.sharing.legs.filter(
      (leg) => leg[1] === 0 && leg[3] - leg[2] > 10,
    );
    expect(driveLegs.length).toBeGreaterThan(0);

    for (const leg of driveLegs) {
      const [van, , t0, t1, , , path] = leg;
      const t = t0 + 10;
      const state = requireDefined(
        vanStates(pack, "sharing", t)?.find((s) => s.van === van),
        "van state",
      );

      const [, , , xy, m] = paths.paths[path];
      const { distance, alongLine } = projectOntoPolyline(
        xy,
        m,
        state.lon,
        state.lat,
      );
      const linearTarget = ((t - t0) / (t1 - t0)) * m[m.length - 1];

      expect(distance).toBeLessThan(0.5);
      expect(alongLine).toBeGreaterThanOrEqual(0);
      expect(alongLine).toBeLessThanOrEqual(linearTarget + 0.5);
    }
  });

  it("standing vans", () => {
    const pack = buildPack(["sharing"]);
    const atStart = vanStates(pack, "sharing", 0);
    expect(atStart).not.toBeNull();

    for (const state of atStart ?? []) {
      const depot = world.places[world.vans[state.van].depot];
      expect(
        metresBetween(state.lon, state.lat, depot.lon, depot.lat),
      ).toBeLessThan(3);
    }

    const loadKind = tripsByMarket.sharing.kinds.indexOf("load");
    const loadLeg = requireDefined(
      tripsByMarket.sharing.legs.find((leg) => leg[1] === loadKind),
      "load leg",
    );

    const [van, , t0, t1, from] = loadLeg;
    const mid = (t0 + t1) / 2;
    const state = requireDefined(
      vanStates(pack, "sharing", mid)?.find((s) => s.van === van),
      "van state",
    );
    const fromPlace = world.places[from];

    expect(
      metresBetween(state.lon, state.lat, fromPlace.lon, fromPlace.lat),
    ).toBeLessThan(3);
  });

  it("bearing is clockwise from north", () => {
    const eastPack = {
      world: {
        vans: [{ id: "v0", company: 0, depot: 0, capacity: 1, speed_kmh: 20 }],
        places: [
          { id: "p0", kind: "depot", company: 0, lon: -70.6, lat: -33.42 },
          { id: "p1", kind: "delivery", company: -1, lon: -70.59, lat: -33.42 },
        ],
        orders: [],
      },
      paths: {
        paths: [[0, 1, 1, [-70.6, -33.42, -70.59, -33.42], [0, 1000]]],
      },
      markets: {
        independent: {
          trips: {
            kinds: ["drive", "wait", "load", "unload"],
            legs: [[0, 0, 0, 600, 0, 1, 0, -1, 0]],
          },
          orders: null,
        },
      },
    } as unknown as Pack;

    const southPack = {
      world: {
        vans: [{ id: "v0", company: 0, depot: 0, capacity: 1, speed_kmh: 20 }],
        places: [
          { id: "p0", kind: "depot", company: 0, lon: -70.6, lat: -33.42 },
          { id: "p1", kind: "delivery", company: -1, lon: -70.6, lat: -33.43 },
        ],
        orders: [],
      },
      paths: {
        paths: [[0, 1, 1, [-70.6, -33.42, -70.6, -33.43], [0, 1000]]],
      },
      markets: {
        independent: {
          trips: {
            kinds: ["drive", "wait", "load", "unload"],
            legs: [[0, 0, 0, 600, 0, 1, 0, -1, 0]],
          },
          orders: null,
        },
      },
    } as unknown as Pack;

    const eastState = requireDefined(
      vanStates(eastPack, "independent", 300)?.[0],
      "east state",
    );
    const southState = requireDefined(
      vanStates(southPack, "independent", 300)?.[0],
      "south state",
    );

    expect(Math.abs(eastState.bearingDeg - 90)).toBeLessThan(0.5);
    expect(Math.abs(southState.bearingDeg - 180)).toBeLessThan(0.5);
  });

  it("a trail ends at its van", () => {
    for (const marketId of manifest.markets.map((m) => m.id)) {
      const pack = buildPack([marketId]);
      const t = 10_000;

      const vanStatesResult = vanStates(pack, marketId, t);
      const trailsResult = trails(pack, marketId, t);
      expect(vanStatesResult).not.toBeNull();
      expect(trailsResult).not.toBeNull();

      for (const trail of trailsResult ?? []) {
        const state = requireDefined(
          vanStatesResult?.find((s) => s.van === trail.van),
          "van state",
        );
        const last = trail.path[trail.path.length - 1];
        expect(last[0]).toBeCloseTo(state.lon, 9);
        expect(last[1]).toBeCloseTo(state.lat, 9);
        expect(trail.times[0]).toBeGreaterThanOrEqual(t - 600);
      }
    }
  });

  it("trail times are seconds, strictly increasing, one per vertex", () => {
    const pack = buildPack(["sharing"]);
    for (let t = 0; t <= 43_200; t += 300) {
      for (const trail of trails(pack, "sharing", t) ?? []) {
        expect(trail.path.length).toBe(trail.times.length);
        expect(trail.times[trail.times.length - 1]).toBe(t);
        for (let k = 1; k < trail.times.length; k++) {
          expect(trail.times[k]).toBeGreaterThan(trail.times[k - 1]);
        }
        for (const [lon, lat] of trail.path) {
          expect(Number.isFinite(lon) && Number.isFinite(lat)).toBe(true);
        }
      }
    }
  });

  it("a zero-length drive leg gives a finite position", () => {
    const pack = {
      world: {
        vans: [{ id: "v0", company: 0, depot: 0, capacity: 1, speed_kmh: 20 }],
        places: [
          { id: "p0", kind: "depot", company: 0, lon: -70.6, lat: -33.42 },
          { id: "p1", kind: "delivery", company: -1, lon: -70.59, lat: -33.42 },
        ],
        orders: [],
      },
      paths: {
        paths: [[0, 1, 1, [-70.6, -33.42, -70.59, -33.42], [0, 1000]]],
      },
      markets: {
        independent: {
          trips: {
            kinds: ["drive", "wait", "load", "unload"],
            legs: [[0, 0, 100, 100, 0, 1, 0, -1, 0]],
          },
          orders: null,
        },
      },
    } as unknown as Pack;
    const state = requireDefined(
      vanStates(pack, "independent", 200)?.[0],
      "van state",
    );
    expect(state.lon).toBeCloseTo(-70.59, 9);
    expect(state.lat).toBeCloseTo(-33.42, 9);
  });

  it("a market not loaded gives null", () => {
    const pack = buildPack(["independent"]);

    expect(vanStates(pack, "sharing", 0)).toBeNull();
    expect(trails(pack, "sharing", 0)).toBeNull();
    expect(pointStates(pack, "sharing", 0)).toBeNull();

    const indepVans = vanStates(pack, "independent", 0);
    const indepTrails = trails(pack, "independent", 0);
    const indepPoints = pointStates(pack, "independent", 0);

    expect(indepVans?.length).toBe(9);
    expect(indepTrails?.length).toBe(9);
    expect(indepPoints?.length).toBe(100);
  });
});
