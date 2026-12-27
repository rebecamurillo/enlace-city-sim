import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { DAY_LENGTH_S } from "../src/constants";
import {
  fillTemplate,
  ON_THE_MAP,
  PAUSE,
  PLAY,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  SPEED_LABEL,
  SPEED_OPTION,
  TIMELINE_LABEL,
} from "../src/copy";
import type { Market } from "../src/data/types";
import { formatCount } from "../src/sim/format";
import { MARKETS } from "../src/store/store";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

async function waitReady(page: Page) {
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
}

function radio(page: Page, m: Market) {
  return page.getByRole("radio", { name: RULE_NAMES[m], exact: true });
}

async function choose(page: Page, m: Market) {
  await page
    .getByRole("radiogroup", { name: RULE_SWITCH_LABEL })
    .getByText(RULE_NAMES[m], { exact: true })
    .click();
  await expect(radio(page, m)).toBeChecked();
}

async function vans(page: Page): Promise<[number, number][]> {
  const raw = await page.locator(ISLAND_SELECTOR).getAttribute("data-vans");
  if (!raw) throw new Error("no data-vans attribute");
  return JSON.parse(raw) as [number, number][];
}

async function points(
  page: Page,
): Promise<{ pending: number; delivered: number; byAnother: number }> {
  const raw = await page.locator(ISLAND_SELECTOR).getAttribute("data-points");
  if (!raw) throw new Error("no data-points attribute");
  return JSON.parse(raw);
}

test("switching while paused keeps the time and redraws", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("./");
  await waitReady(page);
  await expect(radio(page, "sharing")).toBeEnabled({ timeout: 120_000 });

  const clock = page.locator("[data-clock]");
  const slider = page.getByRole("slider", { name: TIMELINE_LABEL });
  await slider.focus();
  await page.keyboard.press("PageUp");
  await page.keyboard.press("PageUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(clock).toHaveText("10:20");

  const before = await vans(page);
  await choose(page, "sharing");

  await expect(clock).toHaveText("10:20");
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible();

  await expect
    .poll(
      async () => {
        const after = await vans(page);
        return after.some(
          ([lon, lat], i) => lon !== before[i][0] || lat !== before[i][1],
        );
      },
      { timeout: 30_000 },
    )
    .toBe(true);

  await expect(page.locator('th[data-market="sharing"]')).toContainText(
    ON_THE_MAP,
  );
  await expect(page.locator('th[data-market="independent"]')).not.toContainText(
    ON_THE_MAP,
  );
});

test("switching while playing keeps playing", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("./");
  await waitReady(page);
  await expect(radio(page, "auction")).toBeEnabled({ timeout: 120_000 });

  // The slowest speed gives the longest real-time window (a 6-minute day)
  // before playback can complete on its own, so a slow click on the rule
  // switch while playing (AGENTS.md trap 5) cannot race the day finishing.
  await page
    .getByRole("radiogroup", { name: SPEED_LABEL })
    .getByText(
      fillTemplate(SPEED_OPTION, {
        factor: "120",
        minutes: formatCount(DAY_LENGTH_S / 120 / 60),
      }),
      { exact: true },
    )
    .click();

  const clock = page.locator("[data-clock]");
  await page.getByRole("button", { name: PLAY, exact: true }).click();
  const before = await clock.textContent();

  await choose(page, "auction");

  await expect(
    page.getByRole("button", { name: PAUSE, exact: true }),
  ).toBeVisible();

  await expect
    .poll(async () => (await clock.textContent()) ?? "", { timeout: 30_000 })
    .not.toBe(before);
  const after = await clock.textContent();
  expect((after ?? "") > (before ?? "")).toBe(true);
});

test("the day starts the same under every rule", async ({ page }) => {
  test.setTimeout(300_000);
  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  ) as { orders: unknown[] };
  const n = world.orders.length;

  await page.goto("./");
  await waitReady(page);
  await expect(radio(page, "sharing")).toBeEnabled({ timeout: 120_000 });
  await expect(radio(page, "auction")).toBeEnabled({ timeout: 120_000 });

  await expect(page.locator("[data-clock]")).toHaveText("08:00");

  const recordings: [number, number][][] = [];
  for (const m of MARKETS) {
    await choose(page, m);
    await expect
      .poll(async () => points(page), { timeout: 30_000 })
      .toEqual({ pending: n, delivered: 0, byAnother: 0 });
    recordings.push(await vans(page));
  }

  expect(recordings[0]).toEqual(recordings[1]);
  expect(recordings[1]).toEqual(recordings[2]);
});
