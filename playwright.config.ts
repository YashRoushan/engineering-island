import {defineConfig} from '@playwright/test';
const external=process.env.ISLAND_TEST_URL;
export default defineConfig({
  testDir:'tests/e2e',fullyParallel:false,workers:1,retries:0,timeout:120000,
  expect:{timeout:20000},reporter:'list',
  use:{baseURL:external||'http://127.0.0.1:4188/engineering-island/',headless:true,viewport:{width:1280,height:800},launchOptions:{executablePath:process.env.ISLAND_CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',...(process.env.ISLAND_CHROME?['--in-process-gpu','--disable-gpu-sandbox']:[])]},screenshot:'only-on-failure'},
  webServer:external?undefined:{command:'node_modules/.bin/vite preview --host 127.0.0.1 --port 4188 --strictPort',url:'http://127.0.0.1:4188/engineering-island/',reuseExistingServer:!process.env.CI,timeout:30000},
});
