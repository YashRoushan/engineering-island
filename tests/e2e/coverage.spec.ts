import { test, expect, type Page } from '@playwright/test';
import { experience, projects } from '../../src/data/portfolio';

const sizes = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [768, 1024],
  [390, 844],
  [844, 390],
];
const destinations = [
  'Welcome Plaza',
  'Software District',
  'AI Research Laboratory',
  'Network Operations Centre',
  'Career Avenue',
  'Education Centre',
  'Beacon Circuit',
  'Contact Harbour',
];
const menu = (page: Page) => page.locator('.hud-tools [data-panel=menu]').click();
async function enter(page: Page) {
  await page.goto('./?diagnostics=1');
  await page.getByRole('button', { name: /Explore island/ }).click();
  await expect(page.locator('#landing')).toBeHidden({ timeout: 70000 });
  await expect(page.locator('.diagnostics')).toHaveAttribute('data-grounded', 'true');
}

test('unsupported WebGL retains a working conventional portfolio', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, id: string, ...rest: unknown[]) {
        if (id.startsWith('webgl')) return null;
        return Reflect.apply(original, this, [id, ...rest]);
      },
    });
  });
  await page.goto('./');
  await page.getByRole('button', { name: /Explore island/ }).click();
  await expect(page.locator('#load-status')).toContainText('text portfolio');
  await page.getByRole('link', { name: /Browse portfolio/ }).click();
  await expect(page.locator('h1')).toContainText('Yash Roushan');
});

test('sound starts on first entry, remembers mute, and can be restored in settings', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('checkbox', { name: 'Sound', exact: true })).toBeChecked();
  await page.getByRole('button', { name: /Explore island/ }).click();
  const sound = page.locator('#hud-sound');
  await expect(sound).toBeVisible({ timeout: 70000 });
  await expect(sound).toHaveAccessibleName('Mute sound');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Sound', exact: true })).not.toBeChecked();
  await page.getByRole('button', { name: /Explore island/ }).click();
  await expect(sound).toBeVisible({ timeout: 70000 });
  await expect(sound).toHaveAccessibleName('Enable sound');
  await menu(page);
  await page.getByRole('button', { name: /Settings/ }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Restore default settings' }).click();
  await expect(page.getByRole('dialog').getByRole('checkbox', { name: 'Enable sound' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(sound).toHaveAccessibleName('Mute sound');
});

test('all eight destination entrances support travel, interactions and discovery', async ({ page }) => {
  await enter(page);
  for (const name of destinations) {
    await page.locator('.hud-tools [data-panel=map]').click();
    if (name === 'Welcome Plaza') {
      const map = page.getByRole('dialog');
      await expect(map.getByRole('combobox')).toHaveCount(0);
      await expect(map).not.toContainText(/billboard|junction/i);
      await expect(map.getByRole('button', { name: /^Travel to / })).toHaveCount(destinations.length);
    }
    await page.getByRole('button', { name: 'Travel to ' + name }).click();
    await expect(page.locator('#district')).toHaveText(name);
    await expect(page.locator('.diagnostics')).toHaveAttribute('data-grounded', 'true');
    await page.locator('#interact').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    if (name === 'Network Operations Centre' || name === 'AI Research Laboratory') {
      const note = dialog.locator('.ex-career');
      const network = name === 'Network Operations Centre';
      await expect(note.locator('strong')).toContainText(network ? 'IMP Solutions' : 'Outlier AI');
      await note.getByText('Responsibilities', { exact: true }).click();
      await expect(note.locator('ul').first()).toBeVisible();
      await expect(note.locator('ul').first()).toContainText(network ? 'Triage support requests' : 'scoring rubrics');
      if (network) await expect(note).toContainText('Irving Oil');
    }
    if (name === 'Career Avenue') {
      await expect(dialog.getByRole('heading', { name: 'Professional experience' })).toBeVisible();
      await expect(dialog.locator('.pf-timeline li > details')).toHaveCount(experience.length);
      for (const job of experience) await expect(dialog).toContainText(job.role);
      for (const job of experience.filter((entry) => entry.dates.endsWith('present'))) {
        const card = dialog.locator('.pf-timeline details').filter({ hasText: job.organisation });
        await expect(card).toHaveCount(1);
        await expect(card.locator('summary')).toContainText(job.dates);
        await card.locator('summary').click();
        for (const duty of job.highlights) await expect(card.getByText(duty, { exact: true })).toBeVisible();
        await card.locator('summary').click();
      }
    }
    await page.keyboard.press('Escape');
  }
  await menu(page);
  await page.getByRole('button', { name: /Field log/ }).click();
  await expect(page.getByRole('dialog')).toContainText('8 / 8 districts visited');
});

test('landing, HUD and map fit desktop, tablet and phone viewports', async ({ page }) => {
  await page.goto('./');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('button', { name: /Explore island/ })).toBeInViewport();
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await enter(page);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    expect(
      await page.locator('.hud-top').evaluate((row) => {
        const [a, b] = Array.from(row.children, (e) => e.getBoundingClientRect());
        return a.right <= b.left + 1 && b.right <= innerWidth + 1;
      }),
    ).toBe(true);
    await page.locator('.hud-tools [data-panel=map]').click();
    const dialog = page.getByRole('dialog');
    expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
});

test('gamepad controls, a repaired exhibit and settings persist', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = {
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    document.addEventListener('test:pad', (event: Event) => {
      const [i, v] = (event as CustomEvent<[number, number]>).detail;
      pad.buttons[i] = { pressed: v > 0, value: v };
    });
  });
  const press = (i: number, v: number) =>
    page.evaluate((pair) => document.dispatchEvent(new CustomEvent('test:pad', { detail: pair })), [i, v]);
  await enter(page);
  await press(7, 1);
  await expect.poll(() => page.locator('#speed').innerText()).not.toBe('0');
  await press(7, 0);
  await press(9, 1);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await press(9, 0);
  await dialog.getByRole('button', { name: /Interactive experiments/ }).click();
  await dialog.getByRole('button', { name: /Harbour Telemetry/ }).click();
  await dialog.getByRole('button', { name: 'Introduce fault' }).click();
  await dialog.getByRole('button', { name: /Radio, Disconnected/ }).click();
  await dialog.getByRole('button', { name: 'Restore device link' }).click();
  await expect(dialog.getByText(/link restored/i)).toBeVisible();
  await dialog.getByRole('button', { name: 'Field menu' }).click();
  await dialog.getByRole('button', { name: /Settings/ }).click();
  await dialog.getByLabel('Speed units').selectOption('mph');
  await enter(page);
  await expect(page.locator('#units')).toHaveText('mph');
  await menu(page);
  await dialog.getByRole('button', { name: /Field log/ }).click();
  await expect(dialog.locator('.earned')).toContainText(['Network Engineer']);
});

test('building contact opens one half-screen demo and handles an unavailable host', async ({ page }) => {
  const url = projects.find((item) => item.id === 'stock')!.live!;
  // Isolate frame interaction from external uptime. Deployment checks the actual hosts.
  await page.route('**/demo-status.json', (route) => route.fulfill({ json: [] }));
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<button onclick="this.textContent=123">Test holding</button>' }),
  );
  await enter(page);
  const panel = page.getByRole('dialog');
  async function drive() {
    await page.keyboard.press('m');
    await page.getByRole('button', { name: 'Travel to Software District' }).click();
    await expect(panel).toBeHidden();
    await page.keyboard.down('w');
    await expect(panel).toBeVisible({ timeout: 35000 });
    await page.keyboard.up('w');
  }
  await drive();
  const frame = panel.frameLocator('iframe');
  await frame.getByText('Test holding').click();
  await expect(frame.getByText('123')).toBeVisible();
  const bounds = (await panel.boundingBox())!;
  expect(bounds.x).toBeCloseTo(640, 0);
  expect(bounds.width).toBeCloseTo(640, 0);
  await panel.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(panel.getByRole('heading', { name: 'Stock Portfolio Tracker' })).toBeVisible();
  await panel.getByRole('button', { name: 'Live demo' }).click();
  await expect(frame.getByText('123')).toBeVisible();
  await panel.getByRole('button', { name: 'Close panel' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.keyboard.down('s');
  await page.waitForTimeout(850);
  await page.keyboard.up('s');
  await expect(panel).toBeHidden();
  await page.route(url, (route) => route.abort());
  await drive();
  await expect(panel.getByRole('heading', { name: 'Stock Portfolio Tracker' })).toBeVisible();
  await expect(panel.locator('iframe')).toHaveCount(0);
});
