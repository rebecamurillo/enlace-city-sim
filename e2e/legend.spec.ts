import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  LEGEND_LABEL,
  LEGEND_OTHER_COMPANY,
  LEGEND_PENDING,
} from "../src/copy";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

function legendLocator(page: import("@playwright/test").Page) {
  return page
    .getByRole("region", { name: "City map" })
    .getByRole("list", { name: LEGEND_LABEL });
}

test("the legend names the three companies", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  );
  expect(world.companies).toHaveLength(3);

  const legend = legendLocator(page);
  for (const company of world.companies as { name: string }[]) {
    await expect(legend.getByText(company.name, { exact: true })).toBeVisible();
  }
  await expect(
    legend.getByText(LEGEND_OTHER_COMPANY, { exact: true }),
  ).toBeVisible();
  await expect(legend.getByText(LEGEND_PENDING, { exact: true })).toBeVisible();
});

test("the legend shows without 3D", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) {
      if (args[0] === "webgl2") return null;
      return (original as (...a: unknown[]) => unknown).apply(this, args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-gl",
    "unsupported",
  );

  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  );

  const legend = legendLocator(page);
  for (const company of world.companies as { name: string }[]) {
    await expect(legend.getByText(company.name, { exact: true })).toBeVisible();
  }
  await expect(
    legend.getByText(LEGEND_OTHER_COMPANY, { exact: true }),
  ).toBeVisible();
  await expect(legend.getByText(LEGEND_PENDING, { exact: true })).toBeVisible();
});
