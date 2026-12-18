import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', timeout: 90_000, workers: 1,
  use: { baseURL: 'http://127.0.0.1:5173', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  webServer: { command: 'node tools/serve.js', url: 'http://127.0.0.1:5173', reuseExistingServer: true },
});
