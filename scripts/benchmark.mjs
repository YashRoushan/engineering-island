import { chromium } from 'playwright';
import { preview } from 'vite';
import { writeFile } from 'node:fs/promises';

const server = await preview({ preview: { host: '127.0.0.1', port: 4199, strictPort: true } });
const browser = await chromium.launch({
  executablePath: process.env.ISLAND_CHROME || undefined,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--in-process-gpu',
    '--disable-gpu-sandbox',
  ],
});
try {
  const results = [];
  for (const [width, height, hasTouch] of [
    [1440, 900, false],
    [390, 844, true],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch,
      isMobile: hasTouch,
      deviceScaleFactor: 1,
    });
    try {
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4199/engineering-island/?diagnostics=1');
      await page.getByRole('button', { name: /Explore island/ }).click();
      await page.locator('#landing').waitFor({ state: 'hidden' });
      await page.waitForTimeout(3000);
      const data = await page.evaluate(async () => {
        const times = [];
        const first = performance.now();
        let previous = first;
        await new Promise((resolve) => {
          function frame(t) {
            if (t > previous) {
              times.push(t - previous);
              previous = t;
            }
            if (times.length < 60) requestAnimationFrame(frame);
            else resolve();
          }
          requestAnimationFrame(frame);
        });
        const elapsed = previous - first,
          ordered = [...times].sort((a, b) => a - b),
          canvas = document.querySelector('#world'),
          gl = canvas.getContext('webgl2'),
          ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return {
          frames: times.length,
          elapsedMs: Math.round(elapsed),
          meanFps: +((times.length * 1000) / elapsed).toFixed(1),
          medianFrameMs: +ordered[29].toFixed(1),
          p95FrameMs: +ordered[56].toFixed(1),
          renderBuffer: [canvas.width, canvas.height],
          drawCalls: document.querySelector('.diagnostics').textContent.split('·')[1]?.trim(),
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL2',
        };
      });
      results.push({ viewport: [width, height], hasTouch, ...data });
    } finally {
      await ctx.close();
    }
  }
  const report =
    JSON.stringify(
      {
        browser: browser.version(),
        scenario:
          '60 frames at Welcome Plaza after three seconds of warm-up, default graphics, local production build',
        results,
      },
      null,
      2,
    ) + '\n';
  if (process.argv[2]) await writeFile(process.argv[2], report);
  process.stdout.write(report);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
