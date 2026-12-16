// Testes dos domadores e das missões. Rode com: node tests/trainers.test.mjs
import { readFileSync } from 'node:fs';
import { TRAINERS } from '../js/world/trainers.js';
import { QUESTS } from '../js/data/quests.js';
import { SPECIES } from '../js/data/species.js';
import { createMon, MAX_LEVEL } from '../js/battle/mon.js';

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) pass++;
  else {
    fail++;
    console.log('FALHOU:', msg);
  }
}

// LOOKS fica em sprites.js, que importa tiles.js (sem DOM no topo). Se não der para importar, lê o texto.
let LOOK_IDS;
try {
  LOOK_IDS = Object.keys((await import('../js/art/sprites.js')).LOOKS);
} catch {
  const src = readFileSync(new URL('../js/art/sprites.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('export const LOOKS'), src.indexOf('};', src.indexOf('export const LOOKS')));
  LOOK_IDS = [...block.matchAll(/^\s*([a-z_]+):\s*\{/gm)].map((m) => m[1]);
}

// ---------------------------------------------------------------- ids exigidos pelo roteiro
const roteiro = readFileSync(new URL('../docs/ROTEIRO.md', import.meta.url), 'utf8');
const sec = roteiro.slice(roteiro.indexOf('## Domadores'), roteiro.indexOf('Níveis-alvo'));
const ids = new Set();
const PROSE = new Set(['intro', 'after', 'lose', 'team']);
for (const m of sec.matchAll(/`([a-z0-9_]+)`(?:\s*…\s*`([a-z0-9_]+)`|\.\.`([a-z0-9_]+)`)?/g)) {
  const a = m[1];
  const b = m[2] || m[3];
  if (b) {
    // intervalo: lia1…lia4, ar_rec1..ar_rec4
    const pa = /^(.*?)(\d+)$/.exec(a);
    const pb = /^(.*?)(\d+)$/.exec(b);
    if (pa && pb && pa[1] === pb[1]) {
      for (let i = +pa[2]; i <= +pb[2]; i++) ids.add(pa[1] + i);
      continue;
    }
    ids.add(b);
  }
  ids.add(a);
}
for (const w of PROSE) ids.delete(w);
ok(ids.size >= 75, `roteiro lista ${ids.size} domadores`);
for (const id of ids) ok(TRAINERS[id], `domador ${id} existe`);

// ---------------------------------------------------------------- cada domador
const isText = (v) => (typeof v === 'string' && v.trim().length > 0) || (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && x.trim()));
const MUSIC = ['trainer', 'boss', 'eclipse'];
const BGS = ['grass', 'forest', 'beach', 'cave', 'mountain', 'snow', 'desert', 'ruins', 'swamp', 'volcano', 'inside', 'temple'];
const pages = (v) => (Array.isArray(v) ? v : [v]);

for (const [id, t] of Object.entries(TRAINERS)) {
  ok(t && typeof t.name === 'string' && t.name.length > 1, `${id}: nome`);
  ok(LOOK_IDS.includes(t.look), `${id}: look '${t.look}' existe em LOOKS`);
  ok(Array.isArray(t.team) && t.team.length >= 1 && t.team.length <= 6, `${id}: time com 1 a 6 feras`);
  for (const entry of t.team || []) {
    const [sp, lv] = entry;
    ok(sp === '@lia' || SPECIES[sp], `${id}: espécie ${sp} existe`);
    ok(Number.isInteger(lv) && lv >= 2 && lv <= 70 && lv <= MAX_LEVEL, `${id}: nível ${lv} entre 2 e 70`);
    if (sp !== '@lia' && SPECIES[sp]) {
      // forma evoluída só a partir do nível em que a anterior evolui
      const from = SPECIES[sp].from && SPECIES[SPECIES[sp].from];
      ok(!from || lv >= from.evo.level, `${id}: ${sp} nv ${lv} evoluído cedo demais (evolui no ${from && from.evo.level})`);
      ok(!SPECIES[sp].legendary, `${id}: sem lendárias em times`);
      const mon = createMon(sp, lv);
      ok(mon.moves.length >= 1, `${id}: ${sp} tem golpes`);
    }
  }
  ok(Number.isInteger(t.prize) && t.prize > 0, `${id}: prêmio`);
  ok(isText(t.intro), `${id}: intro`);
  ok(typeof t.lose === 'string' && t.lose.trim().length > 0, `${id}: lose`);
  ok(isText(t.after), `${id}: after`);
  for (const p of [...pages(t.intro), t.lose, ...pages(t.after)]) ok(p.length <= 150, `${id}: fala longa demais (${p.length}): ${p}`);
  ok(!t.music || MUSIC.includes(t.music), `${id}: música válida`);
  ok(!t.bg || BGS.includes(t.bg), `${id}: fundo válido`);
}

// regras do roteiro
const music = (id) => TRAINERS[id]?.music || 'trainer';
for (const id of ['nyx', 'm_aurelio', 'lia_final']) ok(music(id) === 'boss', `${id} usa música boss`);
for (const id of ['mo_porta', 'mo_sargento', 'mo_recruta1', 'ar_porta', 'rasgo1', 'cinza', 'forja_porta', 'rasgo2', 'cv_recruta', 'ds_tuca', 'ru_rec1', 'pt_rec', 'fj_rec1'])
  ok(music(id) === 'eclipse', `${id} usa música eclipse`);
for (const id of ['g_brisa', 'g_marina', 'g_helio', 'g_duna', 'g_morvan', 'g_ignea']) {
  const n = TRAINERS[id].team.length;
  ok(n >= 3 && n <= 4, `${id}: Guardião com 3–4 feras`);
}
for (const id of ['m_celeste', 'm_ferro', 'm_umbra']) {
  const n = TRAINERS[id].team.length;
  ok(n >= 4 && n <= 5, `${id}: Mestre com 4–5 feras`);
}
ok(TRAINERS.m_aurelio.team.length === 6, 'Grão-Mestre com 6 feras');
ok(TRAINERS.lia_final.team.length === 6, 'Lia final com 6 feras');
for (const id of ['lia1', 'lia2', 'lia3', 'lia4', 'lia_final']) ok(TRAINERS[id].team.some(([s]) => s === '@lia'), `${id} usa a inicial da Lia`);

// Guardiões e chefes pagam mais que domadores comuns do mesmo trecho
ok(TRAINERS.g_brisa.prize > TRAINERS.tv_sol.prize * 3, 'Brisa paga mais');
ok(TRAINERS.g_ignea.prize > TRAINERS.tf_carvao.prize * 3, 'Ígnea paga mais');
ok(TRAINERS.nyx.prize > TRAINERS.fj_rec4.prize * 3, 'Nyx paga mais');

// níveis crescem ao longo da jornada
const top = (id) => Math.max(...TRAINERS[id].team.map(([, l]) => l));
const order = ['lia1', 'g_brisa', 'lia2', 'rasgo1', 'g_marina', 'lia3', 'g_helio', 'cinza', 'g_duna', 'lia4', 'g_morvan', 'rasgo2', 'nyx', 'g_ignea', 'm_celeste', 'm_aurelio', 'lia_final'];
for (let i = 1; i < order.length; i++) ok(top(order[i]) >= top(order[i - 1]), `nível de ${order[i]} ≥ ${order[i - 1]}`);

// Hélio sempre rima: o fim de cada fala (antes e depois da vírgula/exclamação) termina com o mesmo som
const helioLines = [...pages(TRAINERS.g_helio.intro), TRAINERS.g_helio.lose, ...pages(TRAINERS.g_helio.after)];
for (const l of helioLines) {
  // a última palavra rima com alguma outra palavra que fecha um trecho (antes de vírgula, dois-pontos etc.)
  const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  const ends = [...l.matchAll(/([A-Za-zÀ-ú]+)\s*[,:;!?.…]/g)].map((m) => norm(m[1]));
  const last = ends.pop() || '';
  ok(ends.some((w) => w !== last && w.slice(-2) === last.slice(-2)), `Hélio rima: ${l}`);
}

// recrutas do Eclipse reclamam de coisas diferentes (falas distintas)
const grunts = Object.entries(TRAINERS).filter(([, t]) => t.name === 'Recruta do Eclipse');
ok(new Set(grunts.map(([, t]) => pages(t.intro)[0])).size === grunts.length, 'cada recruta tem fala própria');

// sem nomes de outra franquia
const all = JSON.stringify(TRAINERS) + JSON.stringify(QUESTS);
for (const w of ['Pokémon', 'Pokemon', 'Pikachu', 'Ash', 'Kanto', 'Pokébola', 'Pokéball'])
  ok(!new RegExp(`\\b${w}\\b`, 'i').test(all), `sem a palavra ${w}`);

// ---------------------------------------------------------------- missões
const questIds = ['q_carta', 'q_moinho', 'q_flor', 'q_farol', 'q_cachecol', 'q_amuleto', 'q_eclipse', 'q_selos', 'q_torre', 'q_bestiario', 'q_lendas'];
for (const id of questIds) {
  const q = QUESTS[id];
  ok(q, `missão ${id} existe`);
  if (!q) continue;
  ok(typeof q.title === 'string' && q.title.length > 2 && q.title.length <= 32, `${id}: título curto`);
  ok(typeof q.desc === 'string' && q.desc.length > 10 && q.desc.length <= 160, `${id}: desc`);
  ok(typeof q.done === 'string' && q.done.length > 5 && q.done.length <= 160, `${id}: done`);
}

console.log(`\n${pass} ok, ${fail} falhas`);
if (fail) process.exit(1);
