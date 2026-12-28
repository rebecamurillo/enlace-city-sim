import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  DAY_COMPLETE,
  fillTemplate,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  TIMELINE_LABEL,
} from "../src/copy";
import { MARKETS } from "../src/store/store";

const ISLAND_SELECTOR = '[data-island="city-demo"]';
const dataDir = join(process.cwd(), "public/data");

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(dataDir, rel), "utf8"));
}

async function waitReady(page: import("@playwright/test").Page) {
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
}

async function readPoints(
  page: import("@playwright/test").Page,
): Promise<{ pending: number; delivered: number; byAnother: number }> {
  const raw = await page.locator(ISLAND_SELECTOR).getAttribute("data-points");
  if (!raw) throw new Error("no data-points attribute");
  return JSON.parse(raw);
}

test("at 08:00 every point is pending", async ({ page }) => {
  const world = readJson("world.json") as { orders: unknown[] };
  const n = world.orders.length;

  await page.goto("./");
  await waitReady(page);

  await expect
    .poll(async () => readPoints(page), { timeout: 30_000 })
    .toEqual({ pending: n, delivered: 0, byAnother: 0 });
});

test("at the end of the day every point is filled", async ({ page }) => {
  test.setTimeout(180_000);

  const manifest = readJson("manifest.json") as {
    markets: { id: string; files: { orders: string } }[];
  };
  const world = readJson("world.json") as {
    orders: { company: number }[];
  };
  const n = world.orders.length;

  const expected: Record<string, number> = {};
  for (const m of manifest.markets) {
    const orders = readJson(m.files.orders) as {
      columns: string[];
      orders: unknown[][];
    };
    const companyColumn = orders.columns.indexOf("company");
    const orderColumn = orders.columns.indexOf("order");
    expected[m.id] = orders.orders.filter(
      (row) =>
        row[companyColumn] !== world.orders[row[orderColumn] as number].company,
    ).length;
  }

  await page.goto("./");
  await waitReady(page);

  for (const m of MARKETS) {
    await expect(
      page.getByRole("radio", { name: RULE_NAMES[m], exact: true }),
    ).toBeEnabled({ timeout: 60_000 });
  }

  const slider = page.getByRole("slider", { name: TIMELINE_LABEL });
  await slider.focus();
  await page.keyboard.press("End");

  await expect(page.locator("[data-clock]")).toHaveText(
    fillTemplate(DAY_COMPLETE, { clock: "20:00" }),
  );

  const group = page.getByRole("radiogroup", { name: RULE_SWITCH_LABEL });
  for (const m of MARKETS) {
    await group.getByText(RULE_NAMES[m], { exact: true }).click();
    await expect(
      page.getByRole("radio", { name: RULE_NAMES[m], exact: true }),
    ).toBeChecked();

    await expect
      .poll(async () => readPoints(page), { timeout: 30_000 })
      .toEqual({ pending: 0, delivered: n, byAnother: expected[m] });
  }
});
