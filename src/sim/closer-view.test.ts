import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { CAMERA_CLOSER, CAMERA_WHOLE } from "../copy";
import type { Manifest, Market, Pack } from "../data/types";
import { CameraButtons } from "../ui/CameraButtons";
import { closerViewCenter } from "./closer-view";

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world);
const paths = readJson(manifest.shared.paths) as {
  paths: [number, number, number, number[], number[]][];
};

const tripsByMarket = Object.fromEntries(
  manifest.markets.map((m) => [
    m.id,
    readJson(m.files.trips) as {
      legs: [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ][];
    },
  ]),
) as unknown as Record<Market, { legs: number[][] }>;

function buildPack(marketIds: Market[]): Pack {
  const markets = Object.fromEntries(
    marketIds.map((id) => [id, { trips: tripsByMarket[id], orders: null }]),
  );
  return { world, paths, markets } as unknown as Pack;
}

afterEach(cleanup);

describe("closerViewCenter", () => {
  it("the closer view centres on the day's routes", () => {
    const pack = buildPack(["independent", "sharing", "auction"]);

    const usedPaths = new Set<number>();
    for (const id of ["independent", "sharing", "auction"] as Market[]) {
      for (const leg of tripsByMarket[id].legs) {
        const [, kind, , , , , path] = leg;
        if (kind !== 0) continue;
        if (path === -1) continue;
        usedPaths.add(path);
      }
    }

    let sumLon = 0;
    let sumLat = 0;
    let n = 0;
    for (const p of usedPaths) {
      const xy = paths.paths[p][3];
      for (let i = 0; i < xy.length; i += 2) {
        sumLon += xy[i];
        sumLat += xy[i + 1];
        n += 1;
      }
    }
    const expected: [number, number] = [sumLon / n, sumLat / n];

    const result = closerViewCenter(pack);

    expect(result).not.toBeNull();
    expect(result?.[0]).toBeCloseTo(expected[0], 9);
    expect(result?.[1]).toBeCloseTo(expected[1], 9);

    const box = (world as { city: { box: [number, number, number, number] } })
      .city.box;
    expect(result?.[0]).toBeGreaterThan(box[0]);
    expect(result?.[0]).toBeLessThan(box[2]);
    expect(result?.[1]).toBeGreaterThan(box[1]);
    expect(result?.[1]).toBeLessThan(box[3]);
  });

  it("no closer view before the three markets have loaded", () => {
    const partialPack = buildPack(["independent"]);
    expect(closerViewCenter(partialPack)).toBeNull();

    const { rerender } = render(
      createElement(CameraButtons, { pack: partialPack }),
    );

    expect(screen.getByRole("button", { name: CAMERA_CLOSER })).toBeDisabled();
    expect(screen.getByRole("button", { name: CAMERA_WHOLE })).toBeEnabled();

    const fullPack = buildPack(["independent", "sharing", "auction"]);
    expect(closerViewCenter(fullPack)).not.toBeNull();

    rerender(createElement(CameraButtons, { pack: fullPack }));

    expect(screen.getByRole("button", { name: CAMERA_CLOSER })).toBeEnabled();
  });
});
