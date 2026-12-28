// Epic 3 journeys across stories: the playback footer, the clock, the vans, the delivery points,
// the rule switch and the camera working together on the built page. Each story's own
// acceptance tests live in their own specs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { DAY_LENGTH_S, SPEEDS } from "../src/constants";
import {
  CAMERA_CLOSER,
  CAMERA_CONTROLS_LABEL,
  DAY_COMPLETE,
  fillTemplate,
  PAUSE,
  PLAY,
  REPLAY,
  RESTART,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  SPEED_LABEL,
  SPEED_OPTION,
  TIMELINE_LABEL,
} from "../src/copy";
import type { Market } from "../src/data/types";
import { formatCount } from "../src/sim/format";

const ISLAND = '[data-island="city-demo"]';

const world = JSON.parse(
  readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
) as { orders: unknown[] };
const ORDER_COUNT = world.orders.length;

async function waitReady(page: Page) {
  await expect(page.locator(ISLAND)).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
}

function speedText(factor: number): string {
  return fillTemplate(SPEED_OPTION, {
    factor: String(factor),
    minutes: formatCount(DAY_LENGTH_S / factor / 60),
  });
}

function speedRadio(page: Page, factor: number) {
  return page
    .getByRole("radiogroup", { name: SPEED_LABEL })
    .getByRole("radio", { name: speedText(factor), exact: true });
}

async function chooseSpeed(page: Page, factor: number) {
  await page
    .getByRole("radiogroup", { name: SPEED_LABEL })
    .getByText(speedText(factor), { exact: true })
    .click();
  await expect(speedRadio(page, factor)).toBeChecked();
}

async function chooseRule(page: Page, m: Market) {
  await page
    .getByRole("radiogroup", { name: RULE_SWITCH_LABEL })
    .getByText(RULE_NAMES[m], { exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: RULE_NAMES[m], exact: true }),
  ).toBeChecked();
}

async function points(
  page: Page,
): Promise<{ pending: number; delivered: number; byAnother: number }> {
  const raw = await page.locator(ISLAND).getAttribute("data-points");
  if (!raw) throw new Error("no data-points attribute");
  return JSON.parse(raw);
}

// While the day plays, the map's continuous redraw under software rendering starves
// Playwright's actionability checks (AGENTS.md trap 5, as e2e/vans-move.spec.ts). A direct
// DOM click needs only one JS turn.
async function domClickByLabel(page: Page, label: string) {
  await page.evaluate((ariaLabel) => {
    const button = Array.from(document.querySelectorAll("button")).find(
      (b) => b.getAttribute("aria-label") === ariaLabel,
    );
    button?.click();
  }, label);
}

test("while loading, the playback controls wait, then open paused at 08:00 and 360×", async ({
  page,
}) => {
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/data/paths.json", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("./");

  const play = page.getByRole("button", { name: PLAY, exact: true });
  const restart = page.getByRole("button", { name: RESTART });
  const slider = page.getByRole("slider", { name: TIMELINE_LABEL });
  await expect(play).toBeDisabled({ timeout: 60_000 });
  await expect(restart).toBeDisabled();
  await expect(slider).toBeDisabled();
  for (const v of SPEEDS) await expect(speedRadio(page, v)).toBeDisabled();

  release();
  await waitReady(page);

  await expect(play).toBeEnabled();
  await expect(restart).toBeEnabled();
  await expect(slider).toBeEnabled();
  for (const v of SPEEDS) await expect(speedRadio(page, v)).toBeEnabled();
  await expect(speedRadio(page, 360)).toBeChecked();
  await expect(page.locator("[data-clock]")).toHaveText("08:00");
});

test("seeking fills the points part-way and announces the clock; Restart empties them and stays paused", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitReady(page);

  const clock = page.locator("[data-clock]");
  const slider = page.getByRole("slider", { name: TIMELINE_LABEL });
  await slider.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("PageUp");
  await expect(clock).toHaveText("12:00");
  await expect(
    page.getByRole("status").filter({ hasText: "12:00" }),
  ).toHaveCount(1);

  await expect
    .poll(
      async () => {
        const p = await points(page);
        return (
          p.delivered > 0 &&
          p.pending > 0 &&
          p.pending + p.delivered === ORDER_COUNT
        );
      },
      { timeout: 30_000 },
    )
    .toBe(true);

  await page.keyboard.press("PageDown");
  await expect(clock).toHaveText("11:00");
  const atEleven = await points(page);
  await page.keyboard.press("PageUp");
  await expect(clock).toHaveText("12:00");
  await expect
    .poll(async () => (await points(page)).delivered, { timeout: 30_000 })
    .toBeGreaterThanOrEqual(atEleven.delivered);

  await page.getByRole("button", { name: RESTART }).click();
  await expect(clock).toHaveText("08:00");
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible();
  await expect
    .poll(async () => points(page), { timeout: 30_000 })
    .toEqual({ pending: ORDER_COUNT, delivered: 0, byAnother: 0 });
});

test("Replay plays the day again from 08:00", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitReady(page);

  const clock = page.locator("[data-clock]");
  await page.getByRole("slider", { name: TIMELINE_LABEL }).focus();
  await page.keyboard.press("End");
  await expect(clock).toHaveText(
    fillTemplate(DAY_COMPLETE, { clock: "20:00" }),
  );
  await expect
    .poll(async () => (await points(page)).pending, { timeout: 30_000 })
    .toBe(0);

  // The slowest speed leaves minutes of real time before the day can end on its own.
  await chooseSpeed(page, 120);
  await page.getByRole("button", { name: REPLAY, exact: true }).click();

  await expect(
    page.getByRole("button", { name: PAUSE, exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(async () => (await clock.textContent()) ?? "", { timeout: 30_000 })
    .toMatch(/^(0[89]|1\d):\d\d$/);
  await expect
    .poll(async () => (await points(page)).pending, { timeout: 30_000 })
    .toBeGreaterThan(0);

  await domClickByLabel(page, PAUSE);
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible({ timeout: 60_000 });
});

test("Space on the focused play button starts and stops the day", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitReady(page);
  await chooseSpeed(page, 120);

  await page.getByRole("button", { name: PLAY, exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: PAUSE, exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(() => page.locator("[data-clock]").textContent(), {
      timeout: 30_000,
    })
    .not.toBe("08:00");

  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible({ timeout: 60_000 });
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeFocused();
});

test("the camera holds while the day plays and the rule changes", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.goto("./");
  await waitReady(page);

  const island = page.locator(ISLAND);
  await expect(island).toHaveAttribute("data-gl", "ok", { timeout: 90_000 });
  const closer = page
    .getByRole("group", { name: CAMERA_CONTROLS_LABEL })
    .getByRole("button", { name: CAMERA_CLOSER });
  await expect(closer).toBeEnabled({ timeout: 120_000 });
  await closer.click();
  await expect(island).toHaveAttribute("data-camera", "closer", {
    timeout: 30_000,
  });
  const zoom = await island.getAttribute("data-zoom");

  await chooseSpeed(page, 120);
  await page.getByRole("button", { name: PLAY, exact: true }).click();
  const clock = page.locator("[data-clock]");
  await expect
    .poll(() => clock.textContent(), { timeout: 30_000 })
    .not.toBe("08:00");

  await chooseRule(page, "sharing");
  await expect(
    page.getByRole("button", { name: PAUSE, exact: true }),
  ).toBeVisible();
  const atSwitch = (await clock.textContent()) ?? "";
  await expect
    .poll(async () => (await clock.textContent()) ?? "", { timeout: 30_000 })
    .not.toBe(atSwitch);

  await expect(island).toHaveAttribute("data-camera", "closer");
  await expect(island).toHaveAttribute("data-zoom", zoom ?? "");

  await domClickByLabel(page, PAUSE);
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible({ timeout: 60_000 });
});
