import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Manifest, Pack } from "../data/types";
import { trails, vanStates } from "./motion";
import { pointStates } from "./points";

const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

const manifest = readJson("manifest.json") as Manifest;
const world = readJson(manifest.shared.world);
const paths = readJson(manifest.shared.paths);
const sharingFiles = manifest.markets.find((m) => m.id === "sharing")?.files;
if (!sharingFiles) throw new Error("sharing market missing from manifest");
const trips = readJson(sharingFiles.trips);
const orders = readJson(sharingFiles.orders);

const pack = {
  world,
  paths,
  markets: { sharing: { trips, orders } },
} as unknown as Pack;

describe("budget", () => {
  it("one frame's derivations take under 4 ms on average", () => {
    vanStates(pack, "sharing", 0);
    trails(pack, "sharing", 0);
    pointStates(pack, "sharing", 0);

    const start = performance.now();
    let calls = 0;
    for (let t = 0; t <= 43_200; t += 60) {
      vanStates(pack, "sharing", t);
      trails(pack, "sharing", t);
      pointStates(pack, "sharing", t);
      calls += 1;
    }
    const total = performance.now() - start;

    expect(calls).toBe(721);
    expect(total / calls).toBeLessThan(4);
  });
});
