import { expect, test } from "@playwright/test";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

test("exactly one island mounts", async ({ page }) => {
  await page.goto("./");

  const islands = page.locator(ISLAND_SELECTOR);
  await expect(islands).toHaveCount(1);
  await expect(islands).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
});

test("the island mounts without a page error or a console error", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => {
    problems.push(`pageerror: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      problems.push(`console: ${message.text()}`);
    }
  });

  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  expect(problems).toEqual([]);
});

test.describe("javascript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("with JavaScript disabled the page answers 200 and the island never mounts", async ({
    page,
  }) => {
    const response = await page.goto("./");
    expect(response?.status()).toBe(200);

    await expect(page.locator(ISLAND_SELECTOR)).toHaveCount(0);
  });
});
