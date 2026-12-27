const { defineConfig } = require('@playwright/test');

// webkit ist die Engine von Safari und damit dem iPhone am nächsten. Lokal reicht --project=chromium.
module.exports = defineConfig({
  testDir: 'tests',
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0, // die Tests sind berechenbar: Ein roter Test ist ein Fehler, kein Pech
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ]
});
