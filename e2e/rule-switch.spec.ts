import { expect, test } from "@playwright/test";
import { RULE_DESCRIPTIONS, RULE_NAMES } from "../src/copy";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
});

test("the keyboard moves through the three rules", async ({ page }) => {
  const independent = page.getByRole("radio", {
    name: RULE_NAMES.independent,
    exact: true,
  });
  const sharing = page.getByRole("radio", {
    name: RULE_NAMES.sharing,
    exact: true,
  });
  const auction = page.getByRole("radio", {
    name: RULE_NAMES.auction,
    exact: true,
  });
  const description = page.locator("#rule-description");

  await expect(sharing).toBeEnabled({ timeout: 60_000 });
  await expect(auction).toBeEnabled({ timeout: 60_000 });

  await independent.focus();
  await expect(independent).toBeChecked();

  await page.keyboard.press("ArrowRight");
  await expect(sharing).toBeChecked();
  await expect(description).toContainText(RULE_DESCRIPTIONS.sharing);

  await page.keyboard.press("ArrowRight");
  await expect(auction).toBeChecked();
  await expect(description).toContainText(RULE_DESCRIPTIONS.auction);
});
