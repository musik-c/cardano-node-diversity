import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:8782';
const site = `${origin}/cardano-node-diversity/`;

export default defineConfig({
  testDir: '.',
  workers: 2,
  use: { baseURL: site, channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || undefined },
  webServer: {
    command: 'python3 -m http.server 8782 --bind 127.0.0.1 --directory ..',
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    url: site,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
