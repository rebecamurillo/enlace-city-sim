// Epic 1 journeys across stories: the rule switch, the comparison table and the load states
// working together on the built page. Each story's own acceptance tests live in their own specs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  CLAIM,
  COST_PER_DELIVERY_NOTE,
  CREDIT,
  EXPLAIN_FIGURE,
  fillTemplate,
  LOAD_FAILED,
  LOADING_CITY,
  MAP_REGION_LABEL,
  ON_THE_MAP,
  PANEL_LABEL,
  RULE_DESCRIPTIONS,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  SHOWING_RULE,
  STILL_LOADING,
  TABLE_ROW_LABELS,
  VAN_UTILISATION_NOTE,
} from "../src/copy";
import { formatCount } from "../src/sim/format";

const MARKET_IDS = ["independent", "sharing", "auction"] as const;

async function waitReady(page: import("@playwright/test").Page) {
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
}

test("choosing a rule moves On the map and announces it, the figures stay", async ({
  page,
}) => {
  await page.goto("./");
  await waitReady(page);

  const group = page.getByRole("radiogroup", { name: RULE_SWITCH_LABEL });
  const table = page
    .getByRole("complementary", { name: PANEL_LABEL })
    .locator("table");
  const auction = group.getByRole("radio", {
    name: RULE_NAMES.auction,
    exact: true,
  });
  await expect(auction).toBeEnabled({ timeout: 60_000 });

  const before = await table.locator("[data-value]").allTextContents();
  await expect(table.locator('th[data-market="independent"]')).toContainText(
    ON_THE_MAP,
  );

  await group.getByText(RULE_NAMES.auction, { exact: true }).click();

  await expect(auction).toBeChecked();
  await expect(page.locator("#rule-description")).toContainText(
    RULE_DESCRIPTIONS.auction,
  );
  await expect(page.locator('[aria-live="polite"]')).toHaveText(
    fillTemplate(SHOWING_RULE, { rule: RULE_NAMES.auction }),
  );
  await expect(table.getByText(ON_THE_MAP)).toHaveCount(1);
  await expect(table.locator('th[data-market="auction"]')).toContainText(
    ON_THE_MAP,
  );
  for (const id of MARKET_IDS.filter((m) => m !== "auction")) {
    await expect(table.locator(`th[data-market="${id}"]`)).not.toContainText(
      ON_THE_MAP,
    );
  }
  expect(await table.locator("[data-value]").allTextContents()).toEqual(before);
});

test("an explanation opens on its button and closes on a click elsewhere", async ({
  page,
}) => {
  await page.goto("./");
  await waitReady(page);

  const table = page
    .getByRole("complementary", { name: PANEL_LABEL })
    .locator("table");
  const utilisation = table.getByRole("button", {
    name: fillTemplate(EXPLAIN_FIGURE, {
      figure: TABLE_ROW_LABELS.capacity_in_use.toLowerCase(),
    }),
  });
  const cost = table.getByRole("button", {
    name: fillTemplate(EXPLAIN_FIGURE, {
      figure: TABLE_ROW_LABELS.cost_per_delivery.toLowerCase(),
    }),
  });

  await utilisation.click();
  await expect(utilisation).toHaveAttribute("aria-expanded", "true");
  await expect(table.getByText(VAN_UTILISATION_NOTE)).toBeVisible();

  await page.locator("header").getByText(CLAIM).click();
  await expect(utilisation).toHaveAttribute("aria-expanded", "false");
  await expect(table.getByText(VAN_UTILISATION_NOTE)).toHaveCount(0);

  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  );
  await cost.click();
  await expect(
    table.getByText(
      fillTemplate(COST_PER_DELIVERY_NOTE, {
        deliveries: formatCount(world.orders.length),
      }),
    ),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(cost).toHaveAttribute("aria-expanded", "false");
});

test("while loading, the rule switch waits and the slow sentence appears after 5 s", async ({
  page,
}) => {
  await page.clock.install();

  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/data/paths.json", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("./");

  const map = page.getByRole("region", { name: MAP_REGION_LABEL });
  await expect(map.getByText(LOADING_CITY)).toBeVisible({ timeout: 60_000 });
  await expect(map.getByText(STILL_LOADING)).toHaveCount(0);
  for (const id of MARKET_IDS) {
    await expect(
      page.getByRole("radio", { name: RULE_NAMES[id], exact: true }),
    ).toBeDisabled();
  }

  await page.clock.fastForward(5_000);
  await expect(map.getByText(STILL_LOADING)).toBeVisible();

  release();
  await waitReady(page);
  await expect(map.getByText(LOADING_CITY)).toHaveCount(0);
  await expect(
    page.getByRole("radio", { name: RULE_NAMES.independent, exact: true }),
  ).toBeEnabled();
});

test("the failure state keeps the frame and the rule description", async ({
  page,
}) => {
  await page.route("**/data/world.json", (route) =>
    route.fulfill({ status: 500, body: "" }),
  );
  await page.goto("./");

  const map = page.getByRole("region", { name: MAP_REGION_LABEL });
  await expect(map.getByText(LOAD_FAILED)).toBeVisible({ timeout: 60_000 });

  await expect(page.locator("header").getByText(CLAIM)).toBeVisible();
  await expect(
    page.locator("footer").getByRole("link", { name: CREDIT }),
  ).toBeVisible();
  const panel = page.getByRole("complementary", { name: PANEL_LABEL });
  await expect(panel).toContainText(RULE_DESCRIPTIONS.independent);
  for (const id of MARKET_IDS) {
    await expect(
      page.getByRole("radio", { name: RULE_NAMES[id], exact: true }),
    ).toBeDisabled();
  }
});
