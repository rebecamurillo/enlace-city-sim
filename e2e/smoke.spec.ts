import { expect, test } from "@playwright/test";
import { ISLAND_LABEL } from "../src/islands/placeholder/label";

test("the built page loads and the island mounts in the browser", async ({
  page,
}) => {
  const response = await page.goto("./");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    ISLAND_LABEL,
  );

  const island = page.locator('[data-island="placeholder"]');
  await expect(island).toBeAttached();
  await expect(island).toHaveAttribute("data-stack-resolved", "true");
});

test("the built HTML carries the name and not the mount probe", async ({
  request,
}) => {
  const response = await request.get("./");
  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toMatch(new RegExp(`<h1[^>]*>${ISLAND_LABEL}</h1>`));
  expect(html).not.toContain('data-island="placeholder"');
});
