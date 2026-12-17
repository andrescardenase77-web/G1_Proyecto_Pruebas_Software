import { defineConfig, devices } from '@playwright/test';

// Las pruebas usan el backend y la base de datos reales (ver tests/auxiliares.ts).
export default defineConfig({
  testDir: './tests',
  // De una en una: comparten base de datos y la limpieza borra todo lo que empiece con [E2E]
  fullyParallel: false,
  workers: 1,
  // Margen para la latencia de Supabase
  timeout: 90000,
  expect: { timeout: 15000 },
  forbidOnly: !!process.env.CI,
  // Un reintento, necesario para que "on-first-retry" genere la traza
  retries: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4173',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } }
  ],
  // Si el backend o el frontend ya están abiertos, se usan esos
  webServer: [
    {
      command: 'npm run dev',
      cwd: '../backend',
      url: 'http://localhost:3000',
      reuseExistingServer: true
    },
    {
      command: 'npm run preview',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI
    }
  ]
});
