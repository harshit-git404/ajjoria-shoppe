/**
 * Draws every wood and stone once and saves it to src/features/studio/materials/baked.
 * Drawing them in the visitor's browser froze the page for seconds, and the result never changes.
 * Run after changing draw.ts, or a colour or pattern in finishes.ts:
 *   npm run dev            (in one terminal)
 *   npm run textures       (in another; needs Playwright: npm i -g playwright)
 */
import { execSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(`${process.env.NODE_PATH ?? execSync('npm root -g').toString().trim()}/`);
const { chromium } = require('playwright');
const base = process.env.LOOKS_URL ?? 'http://localhost:5173';
const out = new URL('../src/features/studio/materials/baked/', import.meta.url);

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage();
await page.goto(base, { waitUntil: 'domcontentloaded' });
const files = await page.evaluate(async () => {
  const { drawFinish } = await import('/src/features/studio/materials/draw.ts');
  const { finishesIn } = await import('/src/features/studio/materials/finishes.ts');
  return finishesIn('wood', 'stone').flatMap((finish) => [
    [finish.id, drawFinish(finish, finish.family === 'wood' ? 512 : 1024).toDataURL('image/webp', 0.95)],
    [`${finish.id}-swatch`, drawFinish(finish, 112).toDataURL('image/webp', 0.85)],
  ]);
});

for (const [name, data] of files) {
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  await writeFile(new URL(`${name}.webp`, out), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`);
}
await browser.close();
