import { expect, test } from "@playwright/test";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

test("every asset the page loads is served under the site's base path", async ({
  page,
}) => {
  const served: { url: string; status: number }[] = [];
  page.on("response", (response) => {
    served.push({ url: response.url(), status: response.status() });
  });

  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  const pageUrl = new URL(page.url());
  const basePath = pageUrl.pathname;
  const sameOrigin = served
    .map((entry) => ({ ...entry, parsed: new URL(entry.url) }))
    .filter((entry) => entry.parsed.origin === pageUrl.origin);

  const paths = sameOrigin.map((entry) => entry.parsed.pathname);
  expect(paths.filter((path) => path.endsWith(".css"))).not.toHaveLength(0);
  expect(paths.filter((path) => path.endsWith(".js"))).not.toHaveLength(0);

  for (const entry of sameOrigin) {
    expect(entry.parsed.pathname.startsWith(basePath), entry.url).toBe(true);
    expect(entry.status, entry.url).toBeLessThan(400);
  }
});

test("no element in the live DOM links to a path outside the base path", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );

  const basePath = new URL(page.url()).pathname;
  const rootAbsolute = await page.evaluate(() => {
    const found: { element: string; attribute: string; value: string }[] = [];

    for (const element of Array.from(document.querySelectorAll("*"))) {
      for (const attribute of Array.from(element.attributes)) {
        if (attribute.value.startsWith("/")) {
          found.push({
            element: element.tagName.toLowerCase(),
            attribute: attribute.name,
            value: attribute.value,
          });
        }
      }
    }

    return found;
  });

  expect(rootAbsolute).not.toHaveLength(0);

  for (const link of rootAbsolute) {
    expect(
      link.value.startsWith(basePath),
      `${link.element}[${link.attribute}]="${link.value}"`,
    ).toBe(true);
  }
});
