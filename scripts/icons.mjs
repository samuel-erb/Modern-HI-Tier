// Draws the PNG icons from src/design/icon.svg. Only needed after changing it: node scripts/icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('src/design/icon.svg', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

async function draw(size, drawing, background, path) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body{margin:0;height:${size}px;display:grid;place-items:center;background:${background}}svg{width:${drawing}px;height:${drawing}px}</style>${svg}`,
  );
  await page.screenshot({ path, omitBackground: true });
}

// Tabs and bookmarks, multiples of the grid the icon is drawn on
for (const size of [16, 32, 48]) await draw(size, size, 'transparent', `src/design/icon-${size}.png`);
// Phones cut off the corners and show transparent parts in black.
await draw(180, 128, '#1F6B4A', 'src/design/touch-icon.png');
await browser.close();
