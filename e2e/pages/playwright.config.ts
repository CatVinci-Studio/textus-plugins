import { defineConfig } from "@playwright/test";

// Plugin pages on their own, in a browser, with a stand-in for Textus's
// page API (page.ts): no app, no server.
export default defineConfig({
  testDir: ".",
  testMatch: "**/*.e2e.ts",
  outputDir: "../../test-results/pages",
  timeout: 30000,
  workers: 1,
  reporter: "list",
  use: { viewport: { width: 900, height: 700 } },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
