import { expect, test } from "@playwright/test";
import { RULE_SWITCH_LABEL } from "../src/copy";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

declare global {
  interface Window {
    __tileFetches?: { url: string; ready: boolean }[];
  }
}

test("the 16 tiles load after the page is usable", async ({ page }) => {
  await page.addInitScript(() => {
    window.__tileFetches = [];
    const originalFetch = window.fetch.bind(window);
    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/data/city/buildings/")) {
        window.__tileFetches?.push({
          url,
          ready:
            document
              .querySelector('[data-island="city-demo"]')
              ?.getAttribute("data-ready") === "true",
        });
      }
      return originalFetch(input, init);
    }) as typeof window.fetch;
  });

  const held: import("@playwright/test").Route[] = [];
  let responses = 0;

  await page.route("**/data/city/buildings/*.json", (route) => {
    held.push(route);
  });
  page.on("response", (response) => {
    if (response.url().includes("/data/city/buildings/")) responses++;
  });

  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  await expect.poll(() => held.length).toBe(16);

  const group = page.getByRole("radiogroup", { name: RULE_SWITCH_LABEL });
  await expect(group.getByRole("radio", { checked: true })).toBeEnabled();
  expect(responses).toBe(0);

  for (const route of held) await route.continue();

  await expect.poll(() => responses).toBe(16);

  const tileFetches = await page.evaluate(() => window.__tileFetches ?? []);
  expect(tileFetches).toHaveLength(16);
  expect(new Set(tileFetches.map((t) => t.url)).size).toBe(16);
  for (const fetch of tileFetches) {
    expect(fetch.ready).toBe(true);
  }
});

test("the buildings draw without a console error", async ({ page }) => {
  test.setTimeout(180_000);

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
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute("data-gl", "ok", {
    timeout: 90_000,
  });

  await expect(page.locator("[data-building-tiles]")).toHaveAttribute(
    "data-building-tiles",
    "16",
    { timeout: 120_000 },
  );

  expect(problems).toEqual([]);
});
