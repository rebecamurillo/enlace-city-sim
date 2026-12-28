import { expect, test } from "@playwright/test";
import { PAGE_TITLE } from "../src/copy";

test("the built page loads and the island mounts in the browser", async ({
  page,
}) => {
  const response = await page.goto("./");
  expect(response?.status()).toBe(200);

  const island = page.locator('[data-island="city-demo"]');
  await expect(island).toBeAttached();
  await expect(island).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
});

test("the built HTML carries the title and not the mount probe", async ({
  request,
}) => {
  const response = await request.get("./");
  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toContain(`<title>${PAGE_TITLE}</title>`);
  expect(html).not.toContain('data-island="city-demo"');
});
