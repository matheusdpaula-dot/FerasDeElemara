// Gera os ícones do app (PNG) a partir da arte de Elemarion, a lenda criadora. Uso: node tools/icons.mjs
// Os nomes elemarion-*.png são novos de propósito: o iPhone guarda o ícone pelo endereço, então trocar o
// desenho exige trocar o nome (os icon-*.png antigos continuam iguais aos novos para quem já tinha o link).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { creatureSVG } from '../js/art/creatures.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const svg = creatureSVG('elemarion');
// estrelinhas fixas no céu (fora do centro, onde fica a fera)
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stars = [];
while (stars.length < 34) {
  const x = rnd() * 100, y = rnd() * 100;
  if (Math.hypot(x - 50, y - 50) < 36) continue;
  stars.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.25 + rnd() * 0.55).toFixed(2)}" fill="#fff" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`);
}
const html = (size) => `<!DOCTYPE html><html><body style="margin:0">
<div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;
background:radial-gradient(circle at 50% 46%,#fff4c7 0%,#f9cf6e 16%,#a78bfa 42%,#4c2a9c 72%,#1a1042 100%);">
<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="position:absolute;inset:0">${stars.join('')}</svg>
<div style="position:absolute;left:${size * 0.06}px;top:${size * 0.05}px;width:${size * 0.88}px;height:${size * 0.88}px">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div></div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['elemarion-512.png', 512], ['elemarion-192.png', 192], ['elemarion-180.png', 180], ['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html(size));
  await page.screenshot({ path: path.join(root, 'icons', name) });
}
await browser.close();
console.log('ícones gerados');
