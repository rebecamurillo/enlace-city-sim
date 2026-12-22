import { expect, test } from "@playwright/test";
import { ISLAND_LABEL } from "../src/islands/placeholder/label";

const ISLAND_SELECTOR = '[data-island="placeholder"]';

test("the page mounts exactly one island and the island renders nothing", async ({
  page,
}) => {
  await page.goto("./");

  const islands = page.locator(ISLAND_SELECTOR);
  await expect(islands).toHaveCount(1);
  await expect(islands).toBeEmpty();
});

test("the page shows the demo's name and no other visible text", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toBeAttached();

  await expect(page.locator("body")).toHaveText(ISLAND_LABEL);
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
    "data-stack-resolved",
    "true",
  );

  expect(problems).toEqual([]);
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("the shell renders the name and the island never mounts", async ({
    page,
  }) => {
    const response = await page.goto("./");
    expect(response?.status()).toBe(200);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      ISLAND_LABEL,
    );
    await expect(page.locator(ISLAND_SELECTOR)).toHaveCount(0);
  });
});
