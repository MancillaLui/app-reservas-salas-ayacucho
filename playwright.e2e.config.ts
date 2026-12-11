import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'tests/e2e',workers:1,timeout:45000,
 use:{baseURL:'http://127.0.0.1:3108',headless:true,channel:process.env.CI?undefined:'chrome',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:[3108,3109,3110].map(port=>({command:`node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${port}`,url:`http://127.0.0.1:${port}/api/v1/health`,reuseExistingServer:false,timeout:90000,env:{PAGOS_MODO:port===3110?'manual':'simulado',YAPE_TELEFONO:'999999999',YAPE_TITULAR:'Titular E2E sintético',PAGO_REVISION_MINUTOS:'120'}})),
 reporter:[['list'],['json',{outputFile:'test-results/e2e.json'}],['html',{outputFolder:'test-results/e2e-html',open:'never'}]],
 outputDir:'test-results/e2e-artifacts'
});
