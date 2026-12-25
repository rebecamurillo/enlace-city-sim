import { expect, test } from "@playwright/test";
import { NO_3D, RULE_NAMES, RULE_SWITCH_LABEL } from "../src/copy";

const ISLAND_SELECTOR = '[data-island="city-demo"]';
const MAP_REGION_NAME = "City map";

test("the map draws", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  await expect(
    page.getByRole("region", { name: MAP_REGION_NAME }).locator("canvas"),
  ).toHaveCount(1);

  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute("data-gl", "ok", {
    timeout: 90_000,
  });
});

test("without 3D the panel still works", async ({ page }) => {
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

  await expect(
    page.getByRole("region", { name: MAP_REGION_NAME }).getByText(NO_3D),
  ).toBeVisible();
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-gl",
    "unsupported",
  );

  const group = page.getByRole("radiogroup", { name: RULE_SWITCH_LABEL });
  const sharing = group.getByRole("radio", {
    name: RULE_NAMES.sharing,
    exact: true,
  });
  await expect(sharing).toBeEnabled({ timeout: 60_000 });
  await group.getByText(RULE_NAMES.sharing, { exact: true }).click();
  await expect(sharing).toBeChecked();
});
