import type { Pack } from "../data/types";
import { MARKETS } from "../store/store";

const DRIVE_KIND = 0;
const LEG_KIND = 1;
const LEG_PATH = 6;
const PATH_XY = 3;

export function closerViewCenter(pack: Pack): [number, number] | null {
  if (!MARKETS.every((id) => pack.markets[id])) return null;

  const usedPaths = new Set<number>();
  for (const id of MARKETS) {
    const trips = pack.markets[id]?.trips;
    if (!trips) continue;
    for (const leg of trips.legs) {
      if (leg[LEG_KIND] !== DRIVE_KIND) continue;
      const path = leg[LEG_PATH];
      if (path === -1) continue;
      usedPaths.add(path);
    }
  }

  let sumLon = 0;
  let sumLat = 0;
  let n = 0;
  for (const p of usedPaths) {
    const xy = pack.paths.paths[p][PATH_XY];
    for (let i = 0; i < xy.length; i += 2) {
      sumLon += xy[i];
      sumLat += xy[i + 1];
      n += 1;
    }
  }

  if (n === 0) return null;
  return [sumLon / n, sumLat / n];
}
