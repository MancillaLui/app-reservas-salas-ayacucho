import { defineConfig } from '@playwright/test';
// Sin BASE_URL, las pruebas usan el catálogo conocido del PostgreSQL temporal.
const baseURL=process.env.BASE_URL||'http://127.0.0.1:3107';
export default defineConfig({
  testDir:'tests/browser',workers:1,timeout:30000,
  use:{baseURL,channel:'chrome',headless:true,viewport:{width:1365,height:1000},trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:process.env.BASE_URL?undefined:{
    command:`"${process.execPath}" --import tsx scripts/demostracion/preview-postgres.ts`,
    url:baseURL+'/api/v1/health',
    env:{PREVIEW_PORT:'3107'},
    reuseExistingServer:false,
    timeout:180000
  },
  reporter:[['list'],['json',{outputFile:'test-results/browser.json'}]],
  outputDir:'test-results/browser-artifacts'
});
