import { expect, type Page, test } from "@playwright/test";
import { CAMERA_CLOSER, CAMERA_WHOLE } from "../src/copy";

const ISLAND_SELECTOR = '[data-island="city-demo"]';
const MAP_REGION_NAME = "City map";

async function drawn(page: Page): Promise<string> {
  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute("data-gl", "ok", {
    timeout: 90_000,
  });
  const island = page.locator(ISLAND_SELECTOR);
  await expect(island).toHaveAttribute("data-zoom", /\d/);
  return (await island.getAttribute("data-zoom")) as string;
}

test("the camera buttons and keys work", async ({ page }) => {
  test.setTimeout(180_000);
  const opening = await drawn(page);
  const island = page.locator(ISLAND_SELECTOR);

  const closerButton = page.getByRole("button", { name: CAMERA_CLOSER });
  await expect(closerButton).toBeEnabled({ timeout: 60_000 });
  await closerButton.click();
  await expect(island).toHaveAttribute("data-camera", "closer", {
    timeout: 30_000,
  });
  const closerZoom = await island.getAttribute("data-zoom");
  expect(Number(closerZoom)).toBeGreaterThan(Number(opening));

  const wholeButton = page.getByRole("button", { name: CAMERA_WHOLE });
  await wholeButton.click();
  await expect(island).toHaveAttribute("data-camera", "whole", {
    timeout: 30_000,
  });
  await expect
    .poll(() => island.getAttribute("data-zoom"), { timeout: 30_000 })
    .toBe(opening);

  const mapControls = page.locator(
    `[aria-label="${MAP_REGION_NAME}"] .deck-events-root`,
  );
  await mapControls.focus();
  await page.keyboard.press("+");
  await expect
    .poll(() => island.getAttribute("data-zoom"), { timeout: 30_000 })
    .not.toBe(opening);
});

test("Whole area pressed again after a zoom moves the camera back", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const first = await drawn(page);
  const island = page.locator(ISLAND_SELECTOR);

  const mapControls = page.locator(
    `[aria-label="${MAP_REGION_NAME}"] .deck-events-root`,
  );
  await mapControls.focus();
  await expect
    .poll(
      async () => {
        await page.keyboard.press("+");
        return island.getAttribute("data-zoom");
      },
      { timeout: 30_000 },
    )
    .not.toBe(first);

  await page.getByRole("button", { name: CAMERA_WHOLE }).click();
  await expect
    .poll(() => island.getAttribute("data-zoom"), { timeout: 30_000 })
    .toBe(first);
});

test("the map follows the panel in the tab order", async ({ page }) => {
  test.setTimeout(180_000);
  await drawn(page);

  const result = await page.evaluate(() => {
    const aside = document.querySelector("aside");
    // @deck.gl/react wraps the canvas in this div, which is the element
    // mjolnir actually makes focusable and keyboard-interactive.
    const mapControls = document.querySelector(
      '[aria-label="City map"] .deck-events-root',
    ) as HTMLElement;
    const buttons = Array.from(
      document.querySelectorAll('[aria-label="Camera"] button'),
    );
    if (!aside || !mapControls)
      throw new Error("missing aside or map controls");

    const mapFollowsAside = Boolean(
      aside.compareDocumentPosition(mapControls) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const buttonsFollowMap = buttons.map((b) =>
      Boolean(
        mapControls.compareDocumentPosition(b) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    );

    return {
      tabIndex: mapControls.tabIndex,
      mapFollowsAside,
      buttonsFollowMap,
    };
  });

  expect(result.tabIndex).toBe(0);
  expect(result.mapFollowsAside).toBe(true);
  expect(result.buttonsFollowMap.length).toBeGreaterThan(0);
  for (const follows of result.buttonsFollowMap) {
    expect(follows).toBe(true);
  }
});
