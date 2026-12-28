import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  ABOUT_CLOSE,
  ABOUT_LINK,
  ABOUT_TITLE,
  CLAIM,
  CREDIT,
  PANEL_LABEL,
  SMALL_PRINT,
} from "../src/copy";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
});

test("the header carries the claim", async ({ page }) => {
  const header = page.locator("header");
  await expect(header.getByText(CLAIM)).toBeVisible();

  const img = header.locator("img");
  const src = await img.getAttribute("src");
  expect(
    new URL(src ?? "", page.url()).pathname.startsWith("/enlace-city-sim/"),
  ).toBe(true);
});

test("the small print names the MarketLab version", async ({ page }) => {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/manifest.json"), "utf8"),
  );
  const version: string = manifest.engine.version;

  const panel = page.getByRole("complementary", { name: PANEL_LABEL });
  await expect(panel).toContainText(`MarketLab ${version}`);
  await expect(panel).toContainText(SMALL_PRINT.split(". ")[0]);
});

test("the OpenStreetMap credit links to its licence page", async ({ page }) => {
  const link = page.locator("footer").getByRole("link", { name: CREDIT });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute(
    "href",
    "https://www.openstreetmap.org/copyright",
  );

  await expect(page.locator("body")).not.toContainText(/platanus|team-14/i);
});

test("About opens and closes", async ({ page }) => {
  const button = page.getByRole("button", { name: ABOUT_LINK });
  const dialog = page.getByRole("dialog", { name: ABOUT_TITLE });

  await button.click();
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("heading", { name: ABOUT_TITLE })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();

  await button.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: ABOUT_CLOSE }).click();
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});
