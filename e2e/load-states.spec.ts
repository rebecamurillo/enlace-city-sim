import { expect, test } from "@playwright/test";
import {
  LOAD_FAILED,
  MAP_REGION_LABEL,
  PANEL_LABEL,
  RELOAD,
} from "../src/copy";

test("a failed data request shows the failure state", async ({ page }) => {
  await page.route("**/data/world.json", (route) =>
    route.fulfill({ status: 500, body: "" }),
  );
  await page.goto("./");

  const map = page.getByRole("region", { name: MAP_REGION_LABEL });
  await expect(map.getByText(LOAD_FAILED)).toBeVisible({ timeout: 60_000 });
  await expect(map.getByRole("button", { name: RELOAD })).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: PANEL_LABEL }).locator("table"),
  ).toHaveCount(0);
  await expect(page.locator('[data-island="city-demo"]')).not.toHaveAttribute(
    "data-ready",
    "true",
  );

  await page.unroute("**/data/world.json");
  await page.getByRole("button", { name: RELOAD }).click();
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
});
