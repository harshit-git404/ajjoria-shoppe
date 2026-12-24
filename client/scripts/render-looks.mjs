/**
 * Photographs every ready-made look in the 3D studio and saves it to public/looks.
 * Run after changing a scene, a material or a look:
 *   npm run dev            (in one terminal)
 *   npm run looks          (in another; needs Playwright: npm i -g playwright)
 * The full-width home page images need more pixels: LOOKS_SCALE=1.5 npm run looks -- interior-design room
 * Pass service names to redo only those: npm run looks -- wardrobes gifting
 */
import { execSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(`${process.env.NODE_PATH ?? execSync('npm root -g').toString().trim()}/`);
const { chromium } = require('playwright');
const base = process.env.LOOKS_URL ?? 'http://localhost:5173';
const only = process.argv.slice(2);
const out = new URL('../public/looks/', import.meta.url);

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: Number(process.env.LOOKS_SCALE ?? 1) });
page.setDefaultTimeout(90_000);
await page.goto(base, { waitUntil: 'domcontentloaded' });
const jobs = await page.evaluate(async () => {
  const { services } = await import('/src/features/studio/data/services.ts');
  const list = services.flatMap((service) => service.looks.map((look) => ({ name: `${service.slug}-${look.id}`, service: service.slug, config: look.config })));
  const { giftDesigns } = await import('/src/content/catalogue/gift-designs.ts');
  for (const [slug, design] of Object.entries(giftDesigns)) {
    for (const lid of ['open', 'closed']) {
      list.push({ name: `gift-${slug}-${lid}`, service: 'gifting', config: { ...design, lid } });
    }
  }
  const room = services[0].looks[0].config;
  return [...list, { name: 'room-day', service: services[0].slug, config: { ...room, mood: 'day' } }, { name: 'room-evening', service: services[0].slug, config: { ...room, mood: 'evening' } }];
});

for (const job of jobs.filter((entry) => only.length === 0 || only.some((name) => entry.name.startsWith(name)))) {
  await page.goto(`${base}/services/${job.service}?${new URLSearchParams(job.config)}`, { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: '[data-studio-frame]{position:fixed!important;inset:0!important;z-index:999;height:100vh!important}' });
  await page.waitForSelector('canvas');
  await page.waitForTimeout(Number(process.env.LOOKS_WAIT ?? 5000));
  const data = await page.evaluate(() => document.querySelector('[data-studio-frame] canvas').toDataURL('image/webp', 0.86));
  await writeFile(new URL(`${job.name}.webp`, out), Buffer.from(data.split(',')[1], 'base64'));
  console.log(job.name);
}
await browser.close();
