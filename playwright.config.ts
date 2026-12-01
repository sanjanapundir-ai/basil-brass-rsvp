import { defineConfig } from '@playwright/test';

/** End-to-end tests: real browser against a production build, in-memory data, simulated email. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:3200', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx next start -p 3200',
    url: 'http://localhost:3200/api/health',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: '',
      HOST_PASSWORD: 'e2e-setup-password',
      SESSION_SECRET: 'e2e-session-secret-0123456789abcdef0123456789',
      API_KEY: 'e2e-api-key',
      CRON_SECRET: 'e2e-cron',
      TIME_MODE: 'real',
      APP_URL: 'http://localhost:3200',
    },
  },
});
