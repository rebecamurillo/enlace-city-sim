import { expect, test } from "@playwright/test";
import { DAY_LENGTH_S } from "../src/constants";
import {
  DAY_COMPLETE,
  fillTemplate,
  PLAY,
  REPLAY,
  SPEED_LABEL,
  SPEED_OPTION,
  TIMELINE_LABEL,
} from "../src/copy";
import { formatCount } from "../src/sim/format";

async function waitReady(page: import("@playwright/test").Page) {
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
}

test("the clock advances while playing at 720×", async ({ page }) => {
  await page.goto("./");
  await waitReady(page);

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

  await expect
    .poll(() => page.locator("[data-clock]").textContent(), {
      timeout: 30_000,
    })
    .not.toBe("08:00");
});

test("seeking to the end shows the day complete", async ({ page }) => {
  await page.goto("./");
  await waitReady(page);

  const slider = page.getByRole("slider", { name: TIMELINE_LABEL });
  await slider.focus();
  await page.keyboard.press("End");

  await expect(page.locator("[data-clock]")).toHaveText(
    fillTemplate(DAY_COMPLETE, { clock: "20:00" }),
  );
  await expect(
    page.getByRole("button", { name: REPLAY, exact: true }),
  ).toBeVisible();
});
