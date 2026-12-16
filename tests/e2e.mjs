// Teste de ponta a ponta no navegador (tela de iPhone): título → jogo novo → intro → quarto → escolher a fera →
// batalha com a Lia → rota → batalha selvagem → Posto → menus. Tira fotos em tests/tmp/.
// Uso: (servidor estático rodando) node tests/e2e.mjs http://127.0.0.1:8765/ferasdeelemara/index.html
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8765/ferasdeelemara/index.html';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'tmp');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
let shot = 0;
const snap = async (name) => page.screenshot({ path: path.join(OUT, `${String(++shot).padStart(2, '0')}-${name}.png`) });
const st = () => page.evaluate(() => ({ map: game.world.map && game.world.map.id, x: game.world.player && game.world.player.x, y: game.world.player && game.world.player.y, lock: game.lock, busy: !!document.querySelector('#overlay .panel, #dialog:not([hidden])'), battle: !document.querySelector('#battle').hidden }));
let ok = 0;
const fails = [];
const check = (c, msg) => (c ? ok++ : fails.push(msg));

/** Aperta A (e responde o nome) até a condição valer. */
async function drive(cond, { max = 400, key = 'z', name = 'Ari', snapEvery = 0, label = 'drive' } = {}) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(cond)) return true;
    if (await page.$('.panel.prompt input')) {
      await page.fill('.panel.prompt input', name);
      await page.press('.panel.prompt input', 'Enter');
      await page.waitForTimeout(150);
      continue;
    }
    await page.keyboard.press(key);
    await page.waitForTimeout(110);
    if (snapEvery && i % snapEvery === 0) await snap(`${label}-${i}`);
  }
  return page.evaluate(cond);
}
async function idle() {
  return drive(() => game.lock === 0 && !document.querySelector('#overlay .panel') && document.querySelector('#dialog').hidden, { max: 300 });
}
async function hold(key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(120);
}

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('.title-screen', { timeout: 8000 });
await page.waitForTimeout(600);
await snap('titulo');
await page.click('.title-screen');
await page.waitForTimeout(300);
await snap('titulo-menu');
await page.keyboard.press('z');
await page.waitForTimeout(500);
await snap('intro');
check(await drive(() => game.world.map && game.world.map.id === 'quarto' && game.lock === 0, { max: 300 }), 'não chegou ao quarto depois da intro');
check(await page.evaluate(() => game.state.name === 'Ari'), 'nome não foi gravado');
await snap('quarto');

// desce para a sala e conversa com a mãe
await page.evaluate(() => game.warp('aurora_casa', 4, 3, 'down'));
await idle();
await snap('casa');
// vai à casa da Íris e escolhe a fera (mesa do meio)
await page.evaluate(() => game.warp('aurora_lab', 2, 5, 'up'));
await idle();
await snap('lab');
await page.keyboard.press('z'); // examina a orbe à frente (2,4)
await page.waitForTimeout(300);
await snap('lab-orbe');
check(await drive(() => game.state.flags.inicial && game.lock === 0, { max: 300 }), 'não pegou a fera inicial');
check(await page.evaluate(() => game.state.party.length === 1), 'time não tem 1 fera');
await snap('lab-depois');
// sai: pisa no gatilho da Lia (linha 7)
await page.evaluate(() => {
  const p = game.world.player;
  p.x = 4; p.y = 6; p.px = 64; p.py = 96; p.dir = 'down';
});
await hold('ArrowDown', 300);
await page.waitForTimeout(600);
await snap('lia-desafio');
const sawBattle = await drive(() => !document.querySelector('#battle').hidden, { max: 120 });
check(sawBattle, 'batalha com a Lia não abriu');
await page.waitForTimeout(400);
await snap('batalha-lia');
check(await drive(() => game.state.flags.lia1 && game.lock === 0, { max: 800, snapEvery: 120, label: 'lia' }), 'batalha da Lia não terminou');
await snap('lia-fim');

// rota 1: batalha selvagem
await page.evaluate(() => game.warp('rota1', 10, 25, 'up'));
await idle();
await snap('rota1');
await page.evaluate(() => { game.wildFlow(window.__elemara.createMon('pipilo', 3)); });
await page.waitForTimeout(1200);
await snap('selvagem');
check(await drive(() => game.lock === 0 && document.querySelector('#battle').hidden, { max: 600 }), 'batalha selvagem não terminou');
await snap('selvagem-fim');

// menu
await page.keyboard.press('m');
await page.waitForTimeout(400);
await snap('menu');
await page.keyboard.press('z');
await page.waitForTimeout(400);
await snap('menu-feras');
for (let i = 0; i < 6; i++) {
  await page.keyboard.press('x');
  await page.waitForTimeout(150);
}
await idle();

// Posto de Ventania: entrega a carta e cura
await page.evaluate(() => game.warp('posto_ventania', 3, 3, 'up'));
await idle();
await page.keyboard.press('z');
await page.waitForTimeout(400);
await snap('posto');
check(await drive(() => game.state.flags.carta_entregue && game.lock === 0, { max: 300 }), 'carta não foi entregue');
check(await page.evaluate(() => game.state.party.every((m) => m.hp > 0)), 'time não foi curado');

// salvar e continuar
const saved = await page.evaluate(() => game.save());
check(saved, 'não salvou');
await page.reload();
await page.waitForSelector('.title-screen');
await page.click('.title-screen');
await page.waitForTimeout(300);
await page.keyboard.press('z');
await page.waitForTimeout(900);
const after = await st();
check(after.map === 'posto_ventania', `continuar abriu ${after.map}`);
await snap('continuar');

// todos os mapas carregam e desenham sem erro
const maps = await page.evaluate(async () => {
  const bad = [];
  for (const id of Object.keys(window.__elemara.MAPS)) {
    try {
      const m = window.__elemara.MAPS[id];
      const w = m.warps[0];
      game.world.load(id, w ? w.tx : 1, w ? w.ty : 1, 'down');
      game.world.render();
    } catch (e) {
      bad.push(`${id}: ${e.message}`);
    }
  }
  return bad;
});
check(!maps.length, 'mapas com erro: ' + maps.join('; '));

check(!errors.length, 'erros no navegador:\n  ' + errors.join('\n  '));
console.log(`${ok} ok, ${fails.length} falhas`);
for (const f of fails) console.log('  FALHA:', f);
await browser.close();
process.exit(fails.length ? 1 : 0);
