import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";
const baseURL = "http://localhost:3127";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 120000,
  use: {
    baseURL,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: {
    command: "npm run dev -- --webpack --hostname localhost --port 3127",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      BOXBANDE_LOCAL_E2E: "1",
      BLOB_READ_WRITE_TOKEN: "isolierter-testadapter",
      AUTH_SECRET: randomBytes(32).toString("hex"),
      INITIAL_SETUP_TOKEN: "synthetischer-testtoken",
      NEXT_PUBLIC_APP_URL: baseURL,
      AI_FEATURES_ENABLED: "false",
    },
  },
});
