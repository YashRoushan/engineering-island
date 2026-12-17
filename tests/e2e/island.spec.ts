import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const destination = process.env.ISLAND_SCREENSHOTS;
async function shot(page: Page, name: string) {
  if (!destination) return;
  await mkdir(destination, { recursive: true });
  await page.screenshot({
    path: join(destination, name + '.png'),
    animations: 'disabled',
    style: '.diagnostics{visibility:hidden}',
  });
}
async function enter(page: Page) {
  await page.goto('./?diagnostics=1');
  await page.getByRole('button', { name: /Explore island/ }).click();
  await expect(page.locator('#landing')).toBeHidden({ timeout: 70000 });
  await expect(page.locator('.diagnostics')).toHaveAttribute('data-grounded', 'true');
}
function menu(page: Page) {
  return page.locator('.hud-tools').getByRole('button', { name: /Menu/ }).click();
}
const modal = (p: Page) => p.getByRole('dialog');
async function telemetry(page: Page) {
  return page.locator('.diagnostics').evaluate((el) => ({
    x: Number(el.getAttribute('data-x')),
    z: Number(el.getAttribute('data-z')),
    yaw: Number(el.getAttribute('data-yaw')),
  }));
}
test('landing, real cover and JavaScript-free recruiter portfolio', async ({ page, browser, baseURL }) => {
  const heavy: string[] = [];
  page.on('request', (r) => {
    if (/assets\/(three|physics)-/.test(r.url())) heavy.push(r.url());
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Engineering Island/ })).toBeVisible();
  await expect
    .poll(() =>
      page.locator('.island-cover').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 900),
    )
    .toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, '01-island-overview');
  expect(heavy).toHaveLength(0);
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const text = await ctx.newPage();
    await text.goto('./');
    await text.getByRole('link', { name: /Browse portfolio/, exact: true }).click();
    await expect(text.locator('#projects')).toBeVisible();
    await expect(text.locator('#stock')).toContainText('Stock Portfolio');
    const jobs = text.locator('section[aria-labelledby=experience]');
    await expect(jobs).toContainText('Irving Oil');
    await expect(jobs.locator('.career > li').filter({ hasText: 'IMP Solutions' })).toContainText('Tier 1 IT Analyst');
    await expect(jobs.locator('.career > li').filter({ hasText: 'Outlier AI' })).toContainText('scoring rubrics');
    await expect(text.locator('section[aria-labelledby=contact] a[href^="mailto:"]')).toHaveCount(1);
    const projectImage = text.locator('#stock img').first();
    await projectImage.scrollIntoViewIfNeeded();
    await projectImage.evaluate((img: HTMLImageElement) => img.decode());
    expect(await projectImage.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await text.evaluate(() => window.scrollTo(0, 0));
    await shot(text, '06-text-portfolio');
  } finally {
    await ctx.close();
  }
});
test('rover physics, map, portfolio, experiments, settings and circuit', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  // WebGL can drop a mesh after a failed shader compile without a page error.
  page.on('console', (message) => {
    const detail = message.text();
    if (/Shader Error|GL_INVALID|Framebuffer is incomplete/i.test(detail))
      problems.push(detail.slice(0, 500));
  });
  page.on('response', (r) => {
    if (
      r.status() >= 400 &&
      r.url().startsWith(page.url().split('/engineering-island/')[0] + '/engineering-island/')
    )
      problems.push(r.status() + ' ' + r.url());
  });
  await enter(page);
  await expect(page.locator('#district')).toHaveText('Welcome Plaza');
  await page.waitForTimeout(1700);
  await shot(page, '02-driving');
  const start = await telemetry(page);
  await page.keyboard.down('w');
  await expect
    .poll(
      async () => {
        const p = await telemetry(page);
        return Math.hypot(p.x - start.x, p.z - start.z);
      },
      { timeout: 18000 },
    )
    .toBeGreaterThan(2);
  await page.keyboard.down('d');
  await expect
    .poll(async () => Math.abs((await telemetry(page)).yaw - start.yaw), { timeout: 14000 })
    .toBeGreaterThan(0.08);
  await page.keyboard.up('d');
  await page.keyboard.up('w');
  await page.keyboard.press('m');
  await expect(modal(page)).toBeVisible();
  await expect(modal(page).getByRole('button', { name: /Travel to/ })).toHaveCount(8);
  await shot(page, '03-island-map');
  await modal(page).getByRole('button', { name: 'Travel to Contact Harbour' }).click();
  await expect(page.locator('#district')).toHaveText('Contact Harbour');
  await page.locator('#interact').click();
  await expect(modal(page).getByRole('link', { name: /GitHub/ })).toBeVisible();
  await modal(page).getByRole('button', { name: 'Field menu' }).click();
  await modal(page)
    .getByRole('button', { name: /Project exhibitions/ })
    .click();
  await modal(page)
    .getByRole('button', { name: /Stock Portfolio Tracker/ })
    .click();
  await expect(modal(page).getByRole('link', { name: 'GitHub repository' })).toHaveAttribute(
    'href',
    /github\.com\//i,
  );
  await shot(page, '04-project-exhibition');
  await modal(page).getByRole('button', { name: 'Next project' }).click();
  await expect(modal(page).getByRole('heading', { level: 2 })).not.toContainText('Stock Portfolio');
  await modal(page).getByRole('button', { name: 'Field menu' }).click();
  await modal(page)
    .getByRole('button', { name: /Interactive experiments/ })
    .click();
  await modal(page)
    .getByRole('button', { name: /Harbour Telemetry/ })
    .click();
  await expect(modal(page).getByText('Reachable endpoints')).toBeVisible();
  await modal(page).getByRole('button', { name: /fault/i }).first().click();
  await shot(page, '05-network-experiment');
  await modal(page).getByRole('button', { name: 'Field menu' }).click();
  await modal(page)
    .getByRole('button', { name: /Settings/ })
    .click();
  await modal(page).getByLabel('Time of day').selectOption('night');
  await modal(page).getByLabel('Weather').selectOption('rain');
  await modal(page).getByLabel('Graphics quality').selectOption('medium');
  await modal(page).getByLabel('Speed units').selectOption('mph');
  await modal(page).getByRole('button', { name: 'Resume driving' }).click();
  await expect(page.locator('#units')).toHaveText('mph');
  await shot(page, '07-harbour-night');
  await menu(page);
  await modal(page)
    .getByRole('button', { name: /Beacon Circuit/ })
    .click();
  await modal(page).getByRole('button', { name: 'Start time trial' }).click();
  await expect(page.locator('#race-live')).toContainText(/Start in|Gate/);
  await expect(page.locator('#district')).toHaveText('Beacon Circuit');
  await page.keyboard.press('r');
  await expect(page.locator('#race-live')).toBeHidden();
  expect(problems).toEqual([]);
  if (destination) {
    const metrics = await page.locator('.diagnostics').textContent();
    await writeFile(
      join(destination, 'render-sample.json'),
      JSON.stringify(
        {
          renderer: 'headless Chromium, SwiftShader software rendering',
          viewport: page.viewportSize(),
          sample: metrics,
        },
        null,
        2,
      ),
    );
  }
});
test('mobile layout, touch acceleration and accessible map', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    baseURL,
  });
  try {
    const page = await ctx.newPage();
    await page.goto('./');
    await page.locator('.island-cover').evaluate((img: HTMLImageElement) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    await shot(page, '08-mobile-cover');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await enter(page);
    const gas = page.getByRole('button', { name: 'Accelerate', exact: true });
    await expect(gas).toBeVisible();
    const position = await gas.boundingBox();
    expect(position).toBeTruthy();
    const cdp = await ctx.newCDPSession(page),
      start = await telemetry(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: position!.x + position!.width / 2, y: position!.y + position!.height / 2 }],
    });
    await expect
      .poll(
        async () => {
          const p = await telemetry(page);
          return Math.hypot(p.x - start.x, p.z - start.z);
        },
        { timeout: 16000 },
      )
      .toBeGreaterThan(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await shot(page, '09-mobile-driving');
    await page.locator('.hud-tools').getByRole('button', { name: /Map/ }).tap();
    await expect(modal(page).locator('.atlas-large')).toBeVisible();
    await expect(modal(page).getByRole('combobox')).toHaveCount(0);
    await modal(page).getByRole('button', { name: 'Zoom in' }).tap();
    await modal(page).getByRole('button', { name: 'Zoom out' }).tap();
    await modal(page).getByRole('button', { name: 'Travel to Career Avenue' }).tap();
    await expect(page.locator('#district')).toHaveText('Career Avenue');
    // Keep the accelerator down until the rover contacts a Career Avenue plaque.
    const pedal = (await gas.boundingBox())!;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pedal.x + pedal.width / 2, y: pedal.y + pedal.height / 2 }],
    });
    const career = modal(page);
    await expect(career).toBeVisible({ timeout: 35000 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    // Measure the final position after the dialog's entrance animation.
    await career.evaluate(async (panel) => {
      await Promise.all(panel.getAnimations().map((animation) => animation.finished));
    });
    const bounds = (await career.boundingBox())!;
    expect(bounds.y).toBeCloseTo(422, 0);
    expect(bounds.height).toBeCloseTo(422, 0);
    await career.locator('summary').filter({ hasText: 'IMP Solutions' }).tap();
    await expect(career.getByText(/Triage support requests/)).toBeVisible();
    expect(await career.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await shot(page, '10-mobile-career');
  } finally {
    await ctx.close();
  }
});
