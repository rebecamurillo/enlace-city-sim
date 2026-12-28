import { expect, test } from "@playwright/test";
import { DAY_LENGTH_S } from "../src/constants";
import {
  fillTemplate,
  PAUSE,
  PLAY,
  SPEED_LABEL,
  SPEED_OPTION,
} from "../src/copy";
import { formatCount } from "../src/sim/format";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

async function waitDrawn(page: import("@playwright/test").Page) {
  const island = page.locator(ISLAND_SELECTOR);
  await expect(island).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
  await expect(island).toHaveAttribute("data-gl", "ok", { timeout: 90_000 });
}

async function readVans(
  page: import("@playwright/test").Page,
): Promise<[number, number][]> {
  const raw = await page.locator(ISLAND_SELECTOR).getAttribute("data-vans");
  if (!raw) throw new Error("no data-vans attribute");
  return JSON.parse(raw) as [number, number][];
}

// The continuous map redraw while the day plays saturates the main thread
// under software rendering (AGENTS.md trap 5), which starves Playwright's
// usual pointer-event actionability checks for long enough that a plain
// click() can time out. A direct DOM click only needs one JS turn to run.
async function clickButtonByLabel(
  page: import("@playwright/test").Page,
  label: string,
): Promise<boolean> {
  return page.evaluate((ariaLabel) => {
    const button = Array.from(document.querySelectorAll("button")).find(
      (b) => b.getAttribute("aria-label") === ariaLabel,
    );
    if (!button) return false;
    button.click();
    return true;
  }, label);
}

test("vans move while the day plays", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("./");
  await waitDrawn(page);

  const speedGroup = page.getByRole("radiogroup", { name: SPEED_LABEL });
  await speedGroup
    .getByText(
      fillTemplate(SPEED_OPTION, {
        factor: "720",
        minutes: formatCount(DAY_LENGTH_S / 720 / 60),
      }),
      { exact: true },
    )
    .click();

  await page.getByRole("button", { name: PLAY, exact: true }).click();

  const before = await readVans(page);
  await expect
    .poll(
      async () => {
        const after = await readVans(page);
        return after.some(
          ([lon, lat], i) => lon !== before[i][0] || lat !== before[i][1],
        );
      },
      { timeout: 30_000 },
    )
    .toBe(true);

  // The day may already have reached its end and auto-paused by the time
  // this runs; either way playback is stopped and positions are frozen once
  // the Pause control is gone.
  const pauseButton = page.getByRole("button", { name: PAUSE, exact: true });
  if (await pauseButton.count()) {
    await clickButtonByLabel(page, PAUSE);
  }
  await expect(pauseButton).toHaveCount(0, { timeout: 60_000 });

  const paused = await readVans(page);
  await page.waitForTimeout(2_000);
  const stillPaused = await readVans(page);
  expect(stillPaused).toEqual(paused);
});
