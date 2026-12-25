import { defineConfig } from "@playwright/test";

const previewPort = process.env.PREVIEW_PORT ?? "4321";
const baseURL = `http://localhost:${previewPort}/enlace-city-sim/`;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  use: { baseURL },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: "node scripts/preview-foreground.mjs",
    url: baseURL,
    env: { PREVIEW_PORT: previewPort },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
