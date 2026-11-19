// Usar el Playwright ya instalado; se puede sobreescribir con PLAYWRIGHT_MODULE.
const PW = process.env.PLAYWRIGHT_MODULE ||
  '/home/darthrpm/dev/backend/arena-connect/node_modules/.pnpm/playwright@1.63.0/node_modules/playwright/index.mjs';
const { chromium } = await import(PW);

const HTML = 'file:///home/darthrpm/dev/erp-system/docs/sales/assets/flyer_promocional.html';
const PNG  = '/home/darthrpm/dev/erp-system/docs/sales/assets/flyer_promocional.png';
const PDF  = '/home/darthrpm/dev/erp-system/docs/sales/assets/flyer_promocional.pdf';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 794, height: 900 }, deviceScaleFactor: 2 });
await page.goto(HTML, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const height = Math.ceil(await page.evaluate(() => {
  return document.querySelector('.poster').getBoundingClientRect().height;
}));

await page.setViewportSize({ width: 794, height });
await page.screenshot({ path: PNG, fullPage: true });
await page.pdf({
  path: PDF,
  width: '794px',
  height: `${height}px`,
  printBackground: true,
  margin: { top: '0', bottom: '0', left: '0', right: '0' },
});

console.log(JSON.stringify({ height, png: PNG, pdf: PDF }));
await browser.close();
