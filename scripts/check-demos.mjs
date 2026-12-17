// Check the real frame policy on the publishing runner before packaging dist.
// A cross-origin iframe sends a load event even for a browser error document.
import { chromium, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { projects } from '../src/data/portfolio.ts';

if (process.env.GITHUB_ACTIONS && !process.env.ISLAND_TEST_URL) {
  const browser = await chromium.launch();
  try {
    const demos = projects.filter((project) => project.live);
    const content = {
      stock: /portfolio|holdings|stock atlas/i,
      tasks: /task|planner|board/i,
      chatbot: /help ?desk|chatbot|support/i,
    };
    const results = await Promise.all(
      demos.map(async ({ live: url, id }) => {
        const page = await browser.newPage();
        const parent = 'https://yashroushan.github.io/engineering-island/';
        try {
          await page.route(parent, (route) =>
            route.fulfill({
              contentType: 'text/html',
              body: '<iframe referrerpolicy="no-referrer"></iframe>',
            }),
          );
          await page.goto(parent);
          const [response] = await Promise.all([
            page.waitForResponse((r) => r.request().isNavigationRequest() && r.url() === url, {
              timeout: 15000,
            }),
            page.locator('iframe').evaluate((frame, src) => {
              frame.src = src;
            }, url),
          ]);
          if (response.status() >= 400) throw Error('HTTP ' + response.status());
          const body = page.frameLocator('iframe').locator('body');
          await expect(body).toContainText(content[id], { useInnerText: true, timeout: 18000 });
          const frameUrl = page.frames()[1]?.url();
          if (!frameUrl || new URL(frameUrl).origin !== new URL(url).origin)
            throw Error('redirect or blocked frame');
          console.log('Embedded demo ready', id);
          return null;
        } catch (error) {
          console.log('Using project notes for unavailable demo', id, error.message.split('\n')[0]);
          return url;
        } finally {
          await page.close();
        }
      }),
    );
    await writeFile('dist/demo-status.json', JSON.stringify(results.filter(Boolean)));
  } finally {
    await browser.close();
  }
}
