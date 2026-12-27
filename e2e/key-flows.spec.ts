// The two end-to-end journeys of EXPERIENCE.md → Key Flows ("Presented", "Alone"),
// the tab order of its Accessibility Floor, and the reduced-motion floor (AC8).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { DAY_LENGTH_S } from "../src/constants";
import {
  ABOUT_CLOSE,
  ABOUT_LINK,
  ABOUT_TITLE,
  CAMERA_CLOSER,
  CAMERA_WHOLE,
  EXPLAIN_FIGURE,
  fillTemplate,
  ON_THE_MAP,
  PANEL_LABEL,
  PAUSE,
  PLAY,
  RESTART,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  SPEED_OPTION,
  TABLE_ROW_LABELS,
} from "../src/copy";
import type { Market } from "../src/data/types";
import { formatCount } from "../src/sim/format";
import { TABLE_FIGURES } from "../src/sim/table";

const ISLAND_SELECTOR = '[data-island="city-demo"]';

async function waitReady(page: Page) {
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
}

function radio(page: Page, m: Market) {
  return page.getByRole("radio", { name: RULE_NAMES[m], exact: true });
}

async function choose(page: Page, m: Market) {
  await page
    .getByRole("radiogroup", { name: RULE_SWITCH_LABEL })
    .getByText(RULE_NAMES[m], { exact: true })
    .click();
  await expect(radio(page, m)).toBeChecked();
}

// The continuous map redraw while the day plays saturates the main thread
// under software rendering (AGENTS.md trap 5, as e2e/vans-move.spec.ts), which
// starves Playwright's usual actionability checks long enough that a plain
// click() can time out waiting for a stable frame. A direct DOM click only
// needs one JS turn to run, so it stays reliable while the day keeps playing.
async function clickByAccessibleName(
  page: Page,
  name: string,
): Promise<boolean> {
  return page.evaluate((accessibleName) => {
    const el = Array.from(
      document.querySelectorAll<HTMLElement>("button"),
    ).find(
      (b) =>
        b.getAttribute("aria-label") === accessibleName ||
        b.textContent?.trim() === accessibleName,
    );
    if (!el) return false;
    el.click();
    return true;
  }, name);
}

test("Presented", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("./");
  await waitReady(page);

  await expect(radio(page, "independent")).toBeChecked();
  await expect(
    page.getByRole("button", { name: PLAY, exact: true }),
  ).toBeVisible();
  await expect(page.locator("[data-clock]")).toHaveText("08:00");

  await expect(radio(page, "sharing")).toBeEnabled({ timeout: 120_000 });
  await expect(radio(page, "auction")).toBeEnabled({ timeout: 120_000 });

  await page.getByRole("button", { name: PLAY, exact: true }).click();
  await expect
    .poll(() => page.locator("[data-clock]").textContent(), {
      timeout: 30_000,
    })
    .not.toBe("08:00");

  await choose(page, "sharing");
  await expect(
    page.locator(
      'td[data-market="sharing"][data-figure="km_total"] [data-change]',
    ),
  ).toHaveText("\u221216.0%");
  await expect(
    page.locator(
      'td[data-market="sharing"][data-figure="empty_distance_share"] [data-change]',
    ),
  ).toHaveText("\u221240.8%");
  await expect(page.locator('th[data-market="sharing"]')).toContainText(
    ON_THE_MAP,
    { timeout: 60_000 },
  );

  await choose(page, "auction");
  await expect(page.locator('th[data-market="auction"]')).toContainText(
    ON_THE_MAP,
    { timeout: 60_000 },
  );
});

test("Alone", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("./");
  await waitReady(page);

  const speedName = fillTemplate(SPEED_OPTION, {
    factor: "360",
    minutes: formatCount(DAY_LENGTH_S / 360 / 60),
  });
  await expect(
    page.getByRole("radio", { name: speedName, exact: true }),
  ).toBeChecked();

  await page.getByRole("button", { name: PLAY, exact: true }).click();
  await expect(
    page.getByRole("button", { name: PAUSE, exact: true }),
  ).toBeVisible();

  const rows = page.locator("table tbody tr");
  await expect(rows).toHaveCount(5);
  for (let i = 0; i < TABLE_FIGURES.length; i++) {
    const figure = TABLE_FIGURES[i];
    await expect(rows.nth(i).locator('th[scope="row"]')).toContainText(
      TABLE_ROW_LABELS[figure],
    );
  }

  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/manifest.json"), "utf8"),
  );
  const panel = page.getByRole("complementary", { name: PANEL_LABEL });
  await expect(panel).toContainText(`MarketLab ${manifest.engine.version}`);

  const aboutButton = page.getByRole("button", { name: ABOUT_LINK });
  expect(await clickByAccessibleName(page, ABOUT_LINK)).toBe(true);
  const dialog = page.getByRole("dialog", { name: ABOUT_TITLE });
  await expect(dialog).toBeVisible({ timeout: 90_000 });
  expect(await clickByAccessibleName(page, ABOUT_CLOSE)).toBe(true);
  await expect(dialog).toBeHidden({ timeout: 90_000 });
  await expect(aboutButton).toBeFocused();
});

type TabKey =
  | "about"
  | "rule"
  | "info"
  | "map"
  | "play"
  | "restart"
  | "timeline"
  | "speed"
  | "whole"
  | "closer"
  | "other";

test("the tab order", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await waitReady(page);
  await expect(page.locator(ISLAND_SELECTOR)).toHaveAttribute("data-gl", "ok", {
    timeout: 90_000,
  });
  await expect(page.getByRole("button", { name: CAMERA_CLOSER })).toBeEnabled({
    timeout: 60_000,
  });

  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });

  const infoPrefix = EXPLAIN_FIGURE.split("{figure}")[0];
  const recorded: TabKey[] = [];

  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const key = await page.evaluate(
      ({
        aboutLink,
        restartText,
        cameraWhole,
        cameraCloser,
        infoPrefix,
        playLabel,
      }) => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return "other";

        if (el.tagName === "BUTTON" && el.textContent === aboutLink) {
          return "about";
        }
        if (
          el.tagName === "INPUT" &&
          (el as HTMLInputElement).name === "market-rule"
        ) {
          return "rule";
        }
        if (
          el.tagName === "BUTTON" &&
          (el.getAttribute("aria-label") ?? "").startsWith(infoPrefix) &&
          el.closest("table")
        ) {
          return "info";
        }
        if (el.classList.contains("deck-events-root")) {
          return "map";
        }
        if (el.getAttribute("aria-label") === playLabel) {
          return "play";
        }
        if (
          el.tagName === "BUTTON" &&
          (el.textContent ?? "").includes(restartText)
        ) {
          return "restart";
        }
        if (
          el.tagName === "INPUT" &&
          (el as HTMLInputElement).type === "range"
        ) {
          return "timeline";
        }
        if (
          el.tagName === "INPUT" &&
          (el as HTMLInputElement).name === "playback-speed"
        ) {
          return "speed";
        }
        if (el.tagName === "BUTTON" && el.textContent === cameraWhole) {
          return "whole";
        }
        if (el.tagName === "BUTTON" && el.textContent === cameraCloser) {
          return "closer";
        }
        return "other";
      },
      {
        aboutLink: ABOUT_LINK,
        restartText: RESTART,
        cameraWhole: CAMERA_WHOLE,
        cameraCloser: CAMERA_CLOSER,
        infoPrefix,
        playLabel: PLAY,
      },
    );
    recorded.push(key as TabKey);
    if (key === "closer") break;
  }

  const filtered = recorded.filter((k) => k !== "other");
  const collapsed = filtered.filter((k, i) => k !== filtered[i - 1]);

  expect(collapsed).toEqual([
    "about",
    "rule",
    "info",
    "map",
    "play",
    "restart",
    "timeline",
    "speed",
    "whole",
    "closer",
  ]);
  expect(filtered.filter((k) => k === "info")).toHaveLength(2);

  const maxTabIndex = await page.evaluate(() =>
    Math.max(
      0,
      ...Array.from(document.querySelectorAll("[tabindex]")).map(
        (el) => (el as HTMLElement).tabIndex,
      ),
    ),
  );
  expect(maxTabIndex).toBeLessThanOrEqual(0);
});

test("reduced motion has no transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await waitReady(page);

  const options = page
    .getByRole("radiogroup", { name: RULE_SWITCH_LABEL })
    .locator("label");
  await expect(options).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const durations = await options.nth(i).evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        transitionDuration: style.transitionDuration,
        animationDuration: style.animationDuration,
      };
    });
    expect(durations.transitionDuration).toBe("0s");
    expect(durations.animationDuration).toBe("0s");
  }

  await page.getByRole("button", { name: ABOUT_LINK }).click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toBeVisible();
  const dialogDurations = await dialog.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      transitionDuration: style.transitionDuration,
      animationDuration: style.animationDuration,
    };
  });
  expect(dialogDurations.transitionDuration).toBe("0s");
  expect(dialogDurations.animationDuration).toBe("0s");
});
