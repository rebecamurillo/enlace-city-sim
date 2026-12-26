// Epic 2 journeys across stories: the map, the camera, the legend and the rule switch
// working together on the built page. Each story's own acceptance tests live in their own specs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, type Route, test } from "@playwright/test";
import {
  CAMERA_CLOSER,
  CAMERA_CONTROLS_LABEL,
  CAMERA_WHOLE,
  LEGEND_LABEL,
  MAP_REGION_LABEL,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
} from "../src/copy";

const ISLAND = '[data-island="city-demo"]';

async function waitDrawn(page: Page) {
  const island = page.locator(ISLAND);
  await expect(island).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
  await expect(island).toHaveAttribute("data-gl", "ok", { timeout: 90_000 });
  await expect(island).toHaveAttribute("data-zoom", /\d/);
}

function cameraButtons(page: Page) {
  const group = page
    .getByRole("region", { name: MAP_REGION_LABEL })
    .getByRole("group", { name: CAMERA_CONTROLS_LABEL });
  return {
    whole: group.getByRole("button", { name: CAMERA_WHOLE }),
    closer: group.getByRole("button", { name: CAMERA_CLOSER }),
  };
}

test("Closer view waits for the other markets, then takes the visitor closer", async ({
  page,
}) => {
  test.setTimeout(180_000);

  const held: Route[] = [];
  await page.route("**/data/runs/sharing/trips.json", (route) => {
    held.push(route);
  });

  await page.goto("./");
  await waitDrawn(page);

  const { whole, closer } = cameraButtons(page);
  await expect(whole).toBeEnabled();
  await expect(whole).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => held.length).toBe(1);
  await expect(closer).toBeDisabled();

  for (const route of held) await route.continue();

  await expect(closer).toBeEnabled({ timeout: 60_000 });
  const island = page.locator(ISLAND);
  const opening = Number(await island.getAttribute("data-zoom"));
  await closer.click();
  await expect(island).toHaveAttribute("data-camera", "closer", {
    timeout: 30_000,
  });
  await expect(closer).toHaveAttribute("aria-pressed", "true");
  await expect(whole).toHaveAttribute("aria-pressed", "false");
  expect(Number(await island.getAttribute("data-zoom"))).toBeGreaterThan(
    opening,
  );
});

test("switching rule leaves the camera where the visitor put it", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitDrawn(page);

  const island = page.locator(ISLAND);
  const { closer } = cameraButtons(page);
  await expect(closer).toBeEnabled({ timeout: 60_000 });
  await closer.click();
  await expect(island).toHaveAttribute("data-camera", "closer", {
    timeout: 30_000,
  });
  const zoom = await island.getAttribute("data-zoom");

  const group = page.getByRole("radiogroup", { name: RULE_SWITCH_LABEL });
  for (const id of ["auction", "sharing", "independent"] as const) {
    const radio = group.getByRole("radio", {
      name: RULE_NAMES[id],
      exact: true,
    });
    await expect(radio).toBeEnabled({ timeout: 60_000 });
    await group.getByText(RULE_NAMES[id], { exact: true }).click();
    await expect(radio).toBeChecked();
    await expect(island).toHaveAttribute("data-camera", "closer");
    await expect(island).toHaveAttribute("data-zoom", zoom as string);
  }

  const world = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/world.json"), "utf8"),
  );
  const legend = page
    .getByRole("region", { name: MAP_REGION_LABEL })
    .getByRole("list", { name: LEGEND_LABEL });
  for (const company of world.companies as { name: string }[]) {
    await expect(legend.getByText(company.name, { exact: true })).toBeVisible();
  }
});

test("the wheel zooms the map and Whole area brings it back", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitDrawn(page);

  const island = page.locator(ISLAND);
  const opening = await island.getAttribute("data-zoom");
  const canvas = page
    .getByRole("region", { name: MAP_REGION_LABEL })
    .locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("map canvas has no box");

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect
    .poll(
      async () => {
        await page.mouse.wheel(0, -400);
        return Number(await island.getAttribute("data-zoom"));
      },
      { timeout: 30_000 },
    )
    .toBeGreaterThan(Number(opening));

  await cameraButtons(page).whole.click();
  await expect
    .poll(() => island.getAttribute("data-zoom"), { timeout: 30_000 })
    .toBe(opening);
  await expect(island).toHaveAttribute("data-camera", "whole");
});
