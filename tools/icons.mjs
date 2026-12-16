// Gera os ícones do app (PNG) a partir da arte do Fagulim. Uso: node tools/icons.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { creatureSVG } from '../js/art/creatures.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const svg = creatureSVG('fagulim');
const html = (size) => `<!DOCTYPE html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;overflow:hidden;
background:radial-gradient(circle at 50% 38%,#ffd37a 0%,#f08a5d 38%,#6b3f8f 75%,#2b1f57 100%);">
<div style="width:${size * 0.78}px;height:${size * 0.78}px;transform:scale(1.75) translateY(-9%)">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div></div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html(size));
  await page.screenshot({ path: path.join(root, 'icons', name) });
}
await browser.close();
console.log('ícones gerados');
