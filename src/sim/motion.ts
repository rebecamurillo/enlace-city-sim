import {
  EASING_CAP_LEG_FRACTION,
  EASING_WINDOW_S,
  TRAIL_LENGTH_S,
} from "../constants";
import type { Market, Pack } from "../data/types";
import type { Trail, VanState } from "./types";

const LEG_VAN = 0;
const LEG_KIND = 1;
const LEG_T0 = 2;
const LEG_T1 = 3;
const LEG_FROM = 4;
const LEG_PATH = 6;
const PATH_XY = 3;
const PATH_M = 4;

type MarketData = NonNullable<Pack["markets"][Market]>;
type Trips = MarketData["trips"];
type Leg = Trips["legs"][number];

interface VanIndex {
  rows: Map<number, Leg[]>;
  t0s: Map<number, number[]>;
}

const vanIndexCache = new WeakMap<Trips, VanIndex>();

function getVanIndex(trips: Trips): VanIndex {
  const cached = vanIndexCache.get(trips);
  if (cached) return cached;

  const rows = new Map<number, Leg[]>();
  const t0s = new Map<number, number[]>();
  for (const leg of trips.legs) {
    const van = leg[LEG_VAN];
    let vanRows = rows.get(van);
    if (!vanRows) {
      vanRows = [];
      rows.set(van, vanRows);
      t0s.set(van, []);
    }
    vanRows.push(leg);
    t0s.get(van)?.push(leg[LEG_T0]);
  }

  const index: VanIndex = { rows, t0s };
  vanIndexCache.set(trips, index);
  return index;
}

function lastIndexAtOrBefore(sortedT0s: number[], t: number): number {
  let lo = 0;
  let hi = sortedT0s.length - 1;
  let answer = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sortedT0s[mid] <= t) {
      answer = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return answer;
}

function easedDistance(
  t: number,
  t0: number,
  t1: number,
  length: number,
): number {
  const total = t1 - t0;
  if (total <= 0) return t < t0 ? 0 : length;
  const speed = length / total;
  const window = Math.min(EASING_WINDOW_S, EASING_CAP_LEG_FRACTION * total);

  let tau = t - t0;
  if (tau < 0) tau = 0;
  if (tau > total) tau = total;

  if (window === 0) return speed * tau;

  if (tau < window) {
    return (
      speed * ((2 * tau * tau) / window - (tau * tau * tau) / (window * window))
    );
  }
  if (tau > total - window) {
    const u = total - tau;
    return (
      length - speed * ((2 * u * u) / window - (u * u * u) / (window * window))
    );
  }
  return speed * tau;
}

function pointAtDistance(
  xy: number[],
  m: number[],
  s: number,
): { lon: number; lat: number; i: number } {
  let lo = 1;
  let hi = m.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (m[mid] >= s) hi = mid;
    else lo = mid + 1;
  }
  const i = lo;
  const f = (s - m[i - 1]) / (m[i] - m[i - 1] || 1);
  const lon = xy[2 * i - 2] + f * (xy[2 * i] - xy[2 * i - 2]);
  const lat = xy[2 * i - 1] + f * (xy[2 * i + 1] - xy[2 * i - 1]);
  return { lon, lat, i };
}

function bearingOfSegment(xy: number[], i: number): number {
  const lon0 = xy[2 * i - 2];
  const lat0 = xy[2 * i - 1];
  const lon1 = xy[2 * i];
  const lat1 = xy[2 * i + 1];
  const dx = (lon1 - lon0) * Math.cos((lat0 * Math.PI) / 180);
  const dy = lat1 - lat0;
  const deg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
}

function lastDriveBearing(
  pack: Pack,
  rows: Leg[],
  idx: number,
  driveKind: number,
): number {
  for (let j = idx; j >= 0; j--) {
    if (rows[j][LEG_KIND] === driveKind) {
      const xy = pack.paths.paths[rows[j][LEG_PATH]][PATH_XY];
      return bearingOfSegment(xy, xy.length / 2 - 1);
    }
  }
  return 0;
}

function resolveAt(
  pack: Pack,
  rows: Leg[],
  idx: number,
  t: number,
  driveKind: number,
): { lon: number; lat: number; bearingDeg: number } {
  const row = rows[idx];
  if (row[LEG_KIND] === driveKind) {
    const t0 = row[LEG_T0];
    const t1 = row[LEG_T1];
    const pathRow = pack.paths.paths[row[LEG_PATH]];
    const xy = pathRow[PATH_XY];
    const m = pathRow[PATH_M];
    const length = m[m.length - 1];
    const s = easedDistance(t, t0, t1, length);
    const { lon, lat, i } = pointAtDistance(xy, m, s);
    return { lon, lat, bearingDeg: bearingOfSegment(xy, i) };
  }
  const place = pack.world.places[row[LEG_FROM]];
  return {
    lon: place.lon,
    lat: place.lat,
    bearingDeg: lastDriveBearing(pack, rows, idx, driveKind),
  };
}

function vanPosition(
  pack: Pack,
  index: VanIndex,
  driveKind: number,
  van: number,
  t: number,
): { lon: number; lat: number; bearingDeg: number } {
  const rows = index.rows.get(van);
  const t0s = index.t0s.get(van);
  if (!rows || !t0s || rows.length === 0) {
    const depot = pack.world.places[pack.world.vans[van].depot];
    return { lon: depot.lon, lat: depot.lat, bearingDeg: 0 };
  }
  const idx = lastIndexAtOrBefore(t0s, t);
  if (idx === -1) {
    const depot = pack.world.places[pack.world.vans[van].depot];
    return { lon: depot.lon, lat: depot.lat, bearingDeg: 0 };
  }
  return resolveAt(pack, rows, idx, t, driveKind);
}

function sampleTimes(start: number, end: number, step: number): number[] {
  if (end <= start) return [start];
  const times: number[] = [];
  const steps = Math.floor((end - start) / step);
  for (let k = 0; k <= steps; k++) times.push(start + k * step);
  if (times[times.length - 1] < end) times.push(end);
  return times;
}

function rowVertices(
  pack: Pack,
  row: Leg,
  driveKind: number,
  a: number,
  t: number,
): { time: number; lon: number; lat: number }[] {
  const t0 = row[LEG_T0];
  const t1 = row[LEG_T1];

  if (row[LEG_KIND] !== driveKind) {
    const place = pack.world.places[row[LEG_FROM]];
    const out: { time: number; lon: number; lat: number }[] = [];
    if (t0 > a && t0 < t)
      out.push({ time: t0, lon: place.lon, lat: place.lat });
    if (t1 > a && t1 < t)
      out.push({ time: t1, lon: place.lon, lat: place.lat });
    return out;
  }

  const pathRow = pack.paths.paths[row[LEG_PATH]];
  const xy = pathRow[PATH_XY];
  const m = pathRow[PATH_M];
  const length = m[m.length - 1];
  const total = t1 - t0;
  const window = Math.min(EASING_WINDOW_S, EASING_CAP_LEG_FRACTION * total);
  const windowEnd1 = t0 + window;
  const windowStart2 = t1 - window;

  const out: { time: number; lon: number; lat: number }[] = [];

  for (const time of sampleTimes(t0, windowEnd1, 2)) {
    if (time <= a || time >= t) continue;
    const { lon, lat } = pointAtDistance(
      xy,
      m,
      easedDistance(time, t0, t1, length),
    );
    out.push({ time, lon, lat });
  }

  const lastVertex = xy.length / 2 - 1;
  for (let i = 0; i <= lastVertex; i++) {
    const time = t0 + (m[i] / length) * total;
    if (time < windowEnd1 || time > windowStart2) continue;
    if (time <= a || time >= t) continue;
    out.push({ time, lon: xy[2 * i], lat: xy[2 * i + 1] });
  }

  for (const time of sampleTimes(windowStart2, t1, 2)) {
    if (time <= a || time >= t) continue;
    const { lon, lat } = pointAtDistance(
      xy,
      m,
      easedDistance(time, t0, t1, length),
    );
    out.push({ time, lon, lat });
  }

  return out;
}

function trailForVan(
  pack: Pack,
  index: VanIndex,
  driveKind: number,
  van: number,
  a: number,
  t: number,
): { path: [number, number][]; times: number[] } {
  const rows = index.rows.get(van) ?? [];
  const t0s = index.t0s.get(van) ?? [];

  const vertices: { time: number; lon: number; lat: number }[] = [];

  const start = vanPosition(pack, index, driveKind, van, a);
  vertices.push({ time: a, lon: start.lon, lat: start.lat });

  const idxA = lastIndexAtOrBefore(t0s, a);
  const idxT = lastIndexAtOrBefore(t0s, t);
  if (idxT !== -1) {
    const from = idxA === -1 ? 0 : idxA;
    for (let j = from; j <= idxT; j++) {
      vertices.push(...rowVertices(pack, rows[j], driveKind, a, t));
    }
  }

  const end = vanPosition(pack, index, driveKind, van, t);
  vertices.push({ time: t, lon: end.lon, lat: end.lat });

  const path: [number, number][] = [];
  const times: number[] = [];
  let lastTime = Number.NEGATIVE_INFINITY;
  for (const vertex of vertices) {
    if (vertex.time <= lastTime) continue;
    path.push([vertex.lon, vertex.lat]);
    times.push(vertex.time);
    lastTime = vertex.time;
  }
  return { path, times };
}

export function vanStates(
  pack: Pack,
  market: Market,
  t: number,
): VanState[] | null {
  const data = pack.markets[market];
  if (!data) return null;

  const index = getVanIndex(data.trips);
  const driveKind = data.trips.kinds.indexOf("drive");

  return pack.world.vans.map((van, v) => {
    const { lon, lat, bearingDeg } = vanPosition(pack, index, driveKind, v, t);
    return { van: v, company: van.company, lon, lat, bearingDeg };
  });
}

export function trails(pack: Pack, market: Market, t: number): Trail[] | null {
  const data = pack.markets[market];
  if (!data) return null;

  const index = getVanIndex(data.trips);
  const driveKind = data.trips.kinds.indexOf("drive");
  const a = Math.max(0, t - TRAIL_LENGTH_S);

  return pack.world.vans.map((van, v) => {
    const { path, times } = trailForVan(pack, index, driveKind, v, a, t);
    return { van: v, company: van.company, path, times };
  });
}
