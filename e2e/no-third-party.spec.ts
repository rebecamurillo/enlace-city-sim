import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

test("every request stays on the site under the base", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (request) => {
    urls.push(request.url());
  });

  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  const pageOrigin = new URL(page.url()).origin;

  let sawData = false;
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.protocol === "data:" || parsed.protocol === "blob:") continue;

    expect(parsed.origin, url).toBe(pageOrigin);
    expect(parsed.pathname.startsWith("/enlace-city-sim/"), url).toBe(true);

    if (parsed.pathname.includes("/data/")) sawData = true;
  }

  expect(sawData).toBe(true);
});

test("no Python file is published", async () => {
  const distDir = join(process.cwd(), "dist");
  const entries = readdirSync(distDir, {
    recursive: true,
    withFileTypes: true,
  });

  const names = entries.filter((e) => e.isFile()).map((e) => e.name);
  expect(names).toContain("index.html");
  expect(names.filter((name) => name.endsWith(".py"))).toHaveLength(0);
});
