import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { dataUrl } from "./url";

const pkg = JSON.parse(
  readFileSync(join(process.cwd(), "package.json"), "utf8"),
);
const base = `/${pkg.name}`;
const expected = `/${pkg.name}/data/runs/sharing/trips.json`;

afterEach(() => {
  vi.unstubAllEnvs();
});

it("data URLs live under the base", () => {
  vi.stubEnv("BASE_URL", `${base}/`);
  expect(dataUrl("runs/sharing/trips.json")).toBe(expected);

  vi.stubEnv("BASE_URL", base);
  expect(dataUrl("runs/sharing/trips.json")).toBe(expected);
});
