import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { TABLE_UNITS } from "../src/copy";
import { formatChange } from "../src/sim/format";
import {
  changeAgainstIndependent,
  formatFigure,
  TABLE_FIGURES,
} from "../src/sim/table";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(page.locator('[data-island="city-demo"]')).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 },
  );
});

test("the real figures are shown", async ({ page }) => {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/manifest.json"), "utf8"),
  );

  const summaries: Record<string, Record<string, number>> = {};
  for (const market of manifest.markets) {
    const kpis = JSON.parse(
      readFileSync(
        join(process.cwd(), "public/data", market.files.kpis),
        "utf8",
      ),
    );
    summaries[market.id] = kpis.summary;
  }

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

  for (const market of manifest.markets) {
    for (const figure of TABLE_FIGURES) {
      const value = summaries[market.id][figure];
      const unit = TABLE_UNITS[figure];
      const expected = unit
        ? `${formatFigure(figure, value)} ${unit}`
        : formatFigure(figure, value);

      await expect(
        page.locator(
          `td[data-market="${market.id}"][data-figure="${figure}"] [data-value]`,
        ),
      ).toHaveText(expected);

      if (market.id !== "independent") {
        const change = changeAgainstIndependent(
          value,
          summaries.independent[figure],
        );
        if (change !== null) {
          await expect(
            page.locator(
              `td[data-market="${market.id}"][data-figure="${figure}"] [data-change]`,
            ),
          ).toHaveText(formatChange(change));
        }
      }
    }
  }
});
