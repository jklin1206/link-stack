import { defineConfig } from '@playwright/test';

const port = process.env.E2E_PORT ?? '48797';
export default defineConfig({
  testDir: 'test',
  ...(process.env.E2E_WORKERS && { workers: Number(process.env.E2E_WORKERS) }),
  testMatch: '*.spec.ts',
  fullyParallel: true,
  timeout: 12_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    // Without these, Chromium asks the Mac for a password.
    launchOptions: { args: ['--use-mock-keychain', '--password-store=basic'] },
  },
  webServer: {
    command: `npx vite build --mode e2e && npx vite preview --mode e2e --port ${port} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${port}`,
  },
});
