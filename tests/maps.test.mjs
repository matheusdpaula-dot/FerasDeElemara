// Testes dos mapas: forma, portas, bordas, alcance (busca em largura), encontros, domadores e scripts.
// Uso: node tests/maps.test.mjs        (mais detalhes: node tests/maps.test.mjs -v)
// Domadores e scripts que ainda não existem viram AVISOS (outras partes do jogo podem estar em construção).
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { MAPS, edgeDestination } from '../js/world/maps.js';
import { LEGEND } from '../js/art/tiles.js';
import { SPECIES } from '../js/data/species.js';
import { ITEMS } from '../js/data/items.js';
import { LOOKS } from '../js/art/sprites.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const verbose = process.argv.includes('-v');
let pass = 0;
const fails = [];
const warns = [];
function ok(cond, msg) {
  if (cond) pass++;
  else fails.push(msg);
  return cond;
}
const warn = (msg) => warns.push(msg);
const D4 = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
const key = (x, y) => `${x},${y}`;
const conds = (c) => (c == null ? [] : Array.isArray(c) ? c : [c]);

// ------------------------------------------------------------------ domadores e scripts (podem estar incompletos)
let TRAINERS = null;
try {
  ({ TRAINERS } = await import('../js/world/trainers.js'));
  if (!TRAINERS) warn('js/world/trainers.js não exporta TRAINERS');
} catch (e) {
  warn(`não deu para carregar js/world/trainers.js (${e.message.split('\n')[0]}) — domadores não conferidos`);
}
const SCRIPTS = {};
const storyFiles = [];
try {
  const dir = path.join(root, 'js/world/story');
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    try {
      const mod = await import(pathToFileURL(path.join(dir, f)).href);
      if (mod.SCRIPTS) Object.assign(SCRIPTS, mod.SCRIPTS);
      storyFiles.push(f);
    } catch (e) {
      warn(`não deu para carregar js/world/story/${f} (${e.message.split('\n')[0]})`);
    }
  }
} catch {
  warn('pasta js/world/story não encontrada — scripts não conferidos');
}
const haveScripts = Object.keys(SCRIPTS).length > 0;
const missingScripts = new Map(); // id → [onde]
const missingTrainers = new Map();
function needScript(id, where) {
  if (!haveScripts || SCRIPTS[id]) return;
  if (!missingScripts.has(id)) missingScripts.set(id, []);
  missingScripts.get(id).push(where);
}
function needTrainer(id, where) {
  if (!TRAINERS || TRAINERS[id]) return;
  if (!missingTrainers.has(id)) missingTrainers.set(id, []);
  missingTrainers.get(id).push(where);
}

// ------------------------------------------------------------------ ajudantes de ladrilho
const tileDef = (m, x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? LEGEND[m.rows[y][x]] : null);
const isWalk = (m, x, y) => !!(tileDef(m, x, y) && tileDef(m, x, y).walk);
const isDoor = (m, x, y) => !!(tileDef(m, x, y) && tileDef(m, x, y).door);
// pessoas que ficam sempre no lugar (sem `if`) bloqueiam; as que somem por flag não
const blockers = (m) => new Set(m.npcs.filter((n) => n.if == null).map((n) => key(n.x, n.y)));

/** Pontos onde o jogador aparece neste mapa (portas de outros mapas e aberturas das bordas). */
function arrivals(m) {
  const out = [];
  for (const o of Object.values(MAPS)) for (const wp of o.warps) if (wp.to === m.id) out.push({ x: wp.tx, y: wp.ty, from: `porta de ${o.id}` });
  for (const side of Object.keys(m.edges || {})) for (const t of openings(m, side)) out.push({ x: t.x, y: t.y, from: `borda ${side}` });
  return out;
}
function openings(m, side) {
  const out = [];
  if (side === 'n' || side === 's') {
    const y = side === 'n' ? 0 : m.h - 1;
    for (let x = 0; x < m.w; x++) if (isWalk(m, x, y)) out.push({ x, y, ox: x, oy: side === 'n' ? -1 : m.h });
  } else {
    const x = side === 'w' ? 0 : m.w - 1;
    for (let y = 0; y < m.h; y++) if (isWalk(m, x, y)) out.push({ x, y, ox: side === 'w' ? -1 : m.w, oy: y });
  }
  return out;
}

/** Busca em largura: bordas de pulo só para baixo, portas encerram o caminho, pessoas fixas bloqueiam. */
function reach(m, starts) {
  const block = blockers(m);
  const seen = new Set();
  const q = [];
  const pass = (x, y) => isWalk(m, x, y) && !block.has(key(x, y));
  for (const s of starts) {
    if (!pass(s.x, s.y) || seen.has(key(s.x, s.y))) continue;
    seen.add(key(s.x, s.y));
    q.push([s.x, s.y]);
  }
  while (q.length) {
    const [x, y] = q.shift();
    if (isDoor(m, x, y)) continue; // pisou na porta: troca de mapa
    for (const [dx, dy] of D4) {
      let nx = x + dx;
      let ny = y + dy;
      const td = tileDef(m, nx, ny);
      if (td && td.ledge) {
        if (dy !== 1) continue;
        ny += 1; // pulo
      }
      if (!pass(nx, ny) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      q.push([nx, ny]);
    }
  }
  return seen;
}
const near = (m, seen, x, y) =>
  D4.some(([dx, dy]) => {
    if (seen.has(key(x + dx, y + dy))) return true;
    // conversa por cima do balcão
    const td = tileDef(m, x + dx, y + dy);
    return !!(td && td.counter && seen.has(key(x + 2 * dx, y + 2 * dy)));
  });

// ------------------------------------------------------------------ por mapa
const itemIds = new Map();
const report = [];
for (const m of Object.values(MAPS)) {
  const where = (s) => `${m.id}: ${s}`;
  // forma
  ok(m.rows.length === m.h && m.h > 0, where('altura'));
  ok(m.rows.every((r) => r.length === m.w), where('largura constante'));
  const bad = new Set();
  m.rows.forEach((r) => [...r].forEach((ch) => !LEGEND[ch] && bad.add(ch)));
  ok(!bad.size, where(`caracteres fora da legenda: ${[...bad].join(' ')}`));
  ok(m.name && typeof m.name === 'string', where('tem nome'));
  if (m.border) ok(!!LEGEND[m.border], where(`borda desconhecida '${m.border}'`));

  // portas
  ok(m.linkTiles.length === (m.links || []).length, where('número de portas = ligações'));
  for (const wp of m.warps) {
    const o = MAPS[wp.to];
    if (!ok(!!o, where(`porta (${wp.x},${wp.y}) leva a mapa inexistente ${wp.to}`))) continue;
    ok(isWalk(o, wp.tx, wp.ty) && !isDoor(o, wp.tx, wp.ty), where(`porta (${wp.x},${wp.y}) → ${wp.to} (${wp.tx},${wp.ty}) não é chão andável`));
    ok(!blockers(o).has(key(wp.tx, wp.ty)), where(`porta (${wp.x},${wp.y}) → ${wp.to} (${wp.tx},${wp.ty}) cai em cima de uma pessoa fixa`));
  }

  // bordas
  for (const [side, to] of Object.entries(m.edges || {})) {
    const o = MAPS[to];
    if (!ok(!!o, where(`borda ${side} para mapa inexistente ${to}`))) continue;
    const ops = openings(m, side);
    ok(ops.length > 0, where(`borda ${side} sem aberturas`));
    for (const t of ops) {
      const d = edgeDestination(m, side, t.ox, t.oy);
      const good = d && d.map === to && isWalk(o, d.x, d.y) && !isDoor(o, d.x, d.y) && !blockers(o).has(key(d.x, d.y));
      ok(good, where(`borda ${side} (${t.x},${t.y}) → ${to} ${d ? `(${d.x},${d.y})` : '?'} não é chão andável`));
    }
  }

  // alcance
  const starts = arrivals(m);
  if (!starts.length) warn(where('ninguém chega neste mapa (sem portas nem bordas de entrada)'));
  const seen = reach(m, starts);
  for (const n of m.npcs) {
    const tileOk = n.if != null && seen.has(key(n.x, n.y));
    ok(tileOk || near(m, seen, n.x, n.y), where(`pessoa ${n.id} (${n.x},${n.y}) fora de alcance`));
  }
  for (const it of m.items) ok(near(m, seen, it.x, it.y) || seen.has(key(it.x, it.y)), where(`item ${it.id} (${it.x},${it.y}) fora de alcance`));
  for (const s of m.signs) ok(near(m, seen, s.x, s.y), where(`placa/objeto (${s.x},${s.y}) fora de alcance`));
  for (const t of m.linkTiles) ok(seen.has(key(t.x, t.y)), where(`porta '${t.ch}' (${t.x},${t.y}) fora de alcance`));
  for (const side of Object.keys(m.edges || {}))
    for (const t of openings(m, side)) ok(seen.has(key(t.x, t.y)), where(`abertura da borda ${side} (${t.x},${t.y}) fora de alcance`));
  m.triggers.forEach((t, i) => ok(t.tiles.some(([x, y]) => seen.has(key(x, y))), where(`gatilho ${t.script || i} fora de alcance`)));

  // pessoas
  const ids = new Set();
  for (const n of m.npcs) {
    ok(n.id && !ids.has(n.id), where(`pessoa sem id ou com id repetido: ${n.id}`));
    ids.add(n.id);
    const look = n.look || 'man';
    ok(LOOKS[look] || (look.startsWith('mon:') && SPECIES[look.slice(4)]) || look === 'none', where(`pessoa ${n.id}: visual desconhecido ${look}`));
    if (n.dir) ok(['up', 'down', 'left', 'right'].includes(n.dir), where(`pessoa ${n.id}: direção inválida ${n.dir}`));
    if (n.trainer) {
      needTrainer(n.trainer, where(n.id));
      // a linha de visão precisa enxergar pelo menos um ladrilho andável
      const range = n.range ?? 4;
      const dirs = n.move === 'turn' ? n.turns || ['down', 'left', 'right', 'up'] : [n.dir || 'down'];
      const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const sees = dirs.some((d) => {
        const [dx, dy] = V[d];
        return range > 0 && isWalk(m, n.x + dx, n.y + dy) && seen.has(key(n.x + dx, n.y + dy));
      });
      if (!sees) warn(where(`domador ${n.id} (${n.trainer}) não enxerga nenhum chão alcançável`));
    }
    if (typeof n.talk === 'string') needScript(n.talk, where(n.id));
    if (typeof n.script === 'string') needScript(n.script, where(n.id));
    if (!n.trainer && n.talk == null && n.script == null) warn(where(`pessoa ${n.id} não tem fala`));
    for (const c of conds(n.if)) ok(typeof c === 'string' && /^!?[a-z0-9_]+$/.test(c), where(`pessoa ${n.id}: condição estranha ${c}`));
  }
  // itens
  for (const it of m.items) {
    ok(!!ITEMS[it.item], where(`item desconhecido ${it.item}`));
    ok(!itemIds.has(it.id), where(`id de item repetido ${it.id} (também em ${itemIds.get(it.id)})`));
    itemIds.set(it.id, m.id);
  }
  // scripts
  if (m.onEnter) needScript(m.onEnter, where('onEnter'));
  m.triggers.forEach((t) => (ok(!!t.script, where('gatilho sem script')), t.script && needScript(t.script, where('gatilho'))));
  for (const s of m.signs) {
    if (s.script) needScript(s.script, where(`objeto (${s.x},${s.y})`));
    else ok(typeof s.text === 'string' && s.text.length > 3, where(`placa (${s.x},${s.y}) sem texto`));
  }

  // encontros
  const kinds = new Set();
  m.rows.forEach((r) => [...r].forEach((ch) => LEGEND[ch].enc && kinds.add(LEGEND[ch].enc)));
  const hasWater = m.rows.some((r) => [...r].some((ch) => LEGEND[ch].water));
  const enc = m.enc || {};
  for (const [kind, table] of Object.entries(enc)) {
    if (kind === 'rate') {
      ok(typeof table === 'number' && table >= 0 && table <= 1, where('taxa de encontros entre 0 e 1'));
      continue;
    }
    ok(Array.isArray(table), where(`tabela ${kind} não é lista`));
    for (const e of table) {
      const [id, lo, hi, wgt] = e;
      ok(!!SPECIES[id], where(`encontro: espécie desconhecida ${id}`));
      ok(SPECIES[id] && !SPECIES[id].legendary, where(`encontro: lendária ${id} não pode aparecer na grama`));
      ok(Number.isInteger(lo) && Number.isInteger(hi) && lo >= 1 && lo <= hi && hi <= 100, where(`encontro ${id}: níveis ${lo}-${hi}`));
      ok(wgt > 0, where(`encontro ${id}: peso`));
    }
    if (kind === 'fish' && table.length && !hasWater) warn(where('tem tabela de pesca mas não tem água'));
    if (kind !== 'fish' && table.length && !kinds.has(kind)) warn(where(`tem tabela '${kind}' mas nenhum ladrilho desse tipo`));
  }
  for (const k of kinds) if (!(enc[k] && enc[k].length) && (enc.rate ?? 0.1) > 0) warn(where(`ladrilhos de encontro '${k}' sem tabela (não haverá feras)`));

  report.push(`${m.id.padEnd(16)} ${String(m.w).padStart(2)}×${String(m.h).padEnd(2)} ${String(m.npcs.length).padStart(2)} pessoas, ${m.items.length} itens, ${m.signs.length} placas, ${m.warps.length} portas, bordas: ${Object.keys(m.edges || {}).join('') || '-'}, alcance ${seen.size} ladrilhos`);
}

// ------------------------------------------------------------------ roteiro: região 3 e convenções
const R3_MAPS = ['deserto', 'oasis', 'posto_oasis', 'templo_rocha', 'casa_salvia', 'casa_o2', 'ruinas', 'pantano', 'nevoa', 'posto_nevoa', 'templo_sombra', 'casa_n1', 'casa_n2', 'brasa', 'posto_brasa', 'templo_fogo', 'casa_dalva', 'forja', 'estrada', 'planalto', 'posto_planalto', 'torre1', 'torre2', 'torre3', 'torre4', 'torre5'];
for (const id of R3_MAPS) ok(!!MAPS[id], `roteiro: falta o mapa ${id}`);
const edgeLinks = [
  ['geada', 'e', 'deserto'],
  ['deserto', 'e', 'oasis'],
  ['oasis', 's', 'pantano'],
  ['pantano', 's', 'nevoa'],
  ['nevoa', 's', 'brasa'],
];
for (const [a, side, b] of edgeLinks) ok(MAPS[a] && MAPS[a].edges && MAPS[a].edges[side] === b, `roteiro: borda ${a} ${side} → ${b}`);
const doorLinks = [
  ['deserto', 'ruinas'],
  ['oasis', 'posto_oasis'],
  ['oasis', 'templo_rocha'],
  ['oasis', 'casa_salvia'],
  ['oasis', 'casa_o2'],
  ['nevoa', 'posto_nevoa'],
  ['nevoa', 'templo_sombra'],
  ['nevoa', 'casa_n1'],
  ['nevoa', 'casa_n2'],
  ['brasa', 'posto_brasa'],
  ['brasa', 'templo_fogo'],
  ['brasa', 'forja'],
  ['brasa', 'casa_dalva'],
  ['brasa', 'estrada'],
  ['estrada', 'planalto'],
  ['planalto', 'posto_planalto'],
  ['planalto', 'torre1'],
  ['torre1', 'torre2'],
  ['torre2', 'torre3'],
  ['torre3', 'torre4'],
  ['torre4', 'torre5'],
];
for (const [a, b] of doorLinks) ok(MAPS[a] && (MAPS[a].links || []).includes(b), `roteiro: porta ${a} → ${b}`);
const MAP_TRAINERS = {
  deserto: ['ds_kaio', 'ds_samira', 'ds_tuca'],
  templo_rocha: ['tr_areia', 'tr_seixo', 'tr_jaspe'],
  ruinas: ['ru_rec1', 'ru_rec2'],
  pantano: ['pt_joana', 'pt_lodo', 'pt_rec', 'pt_vitor'],
  templo_sombra: ['ts_corvo', 'ts_lua', 'ts_vela'],
  templo_fogo: ['tf_brasa', 'tf_faisca', 'tf_carvao'],
  forja: ['fj_rec1', 'fj_rec2', 'fj_rec3', 'fj_rec4'],
  estrada: ['er_ana', 'er_leo', 'er_mia', 'er_davi'],
  rota1: ['r1_caio', 'r1_bruno', 'r1_lara'],
  moinho: ['mo_recruta1'],
  templo_vento: ['tv_kiko', 'tv_sol'],
  bosque: ['bq_bia', 'bq_davi', 'bq_rui'],
  praia: ['pr_ingrid', 'pr_lu', 'pr_zeca', 'pr_beto'],
  templo_agua: ['ta_duda', 'ta_ondina', 'ta_caramujo'],
  armazem: ['ar_rec1', 'ar_rec2', 'ar_rec3', 'ar_rec4'],
  caverna: ['cv_gil', 'cv_nara', 'cv_recruta'],
  pico: ['pc_katia', 'pc_taiga', 'pc_bras', 'pc_lili'],
  templo_gelo: ['tg_inverno', 'tg_garoa', 'tg_floquio'],
};
for (const [mid, list] of Object.entries(MAP_TRAINERS)) for (const t of list) ok(MAPS[mid] && MAPS[mid].npcs.some((n) => n.trainer === t), `roteiro: domador ${t} no mapa ${mid}`);
// pessoas da região 3: [mapa, id da pessoa, script, condição esperada]
const R3_PEOPLE = [
  ['deserto', 'miragem', 'deserto_miragem'],
  ['oasis', null, 'oasis_guarda'],
  ['oasis', null, 'oasis_mercador'],
  ['oasis', null, 'oasis_crianca'],
  ['posto_oasis', null, 'posto_oasis_visitante'],
  ['templo_rocha', 'duna', 'guardia_duna'],
  ['casa_salvia', 'salvia', 'salvia'],
  ['casa_o2', null, 'oasis_contador'],
  ['ruinas', 'cinza', 'cinza_ruinas', '!ruinas_ok'],
  ['ruinas', 'duna_ruinas', 'duna_ruinas', 'ruinas_ok,!duna_volta'],
  ['ruinas', 'solarion', 'lenda_solarion', 'campeao,!solarion'],
  ['pantano', 'sapo_homem', 'pantano_sapo'],
  ['pantano', 'abismara', 'lenda_abismara', 'campeao,!abismara'],
  ['nevoa', null, 'nevoa_guarda'],
  ['nevoa', null, 'nevoa_coveiro'],
  ['nevoa', null, 'nevoa_menina'],
  ['posto_nevoa', null, 'posto_nevoa_visitante'],
  ['templo_sombra', 'morvan', 'guardiao_morvan'],
  ['casa_n1', null, 'nevoa_zuleica'],
  ['casa_n2', 'irmao1', 'nevoa_irmaos'],
  ['casa_n2', 'irmao2', 'nevoa_irmaos'],
  ['brasa', null, 'brasa_ferreiro'],
  ['brasa', null, 'brasa_crianca'],
  ['brasa', null, 'brasa_guarda'],
  ['brasa', 'recruta_forja', 'forja_porta', '!forja_porta'],
  ['templo_fogo', 'ignea', 'guardia_ignea'],
  ['casa_dalva', 'dalva', 'dalva'],
  ['forja', 'rasgo_forja', 'rasgo_forja', '!rasgo2'],
  ['forja', 'nyx', 'nyx_forja', '!eclipse_derrotado'],
  ['forja', 'iris_forja', 'iris_forja', 'eclipse_derrotado,!iris_forja_visto'],
  ['planalto', null, 'planalto_veterano'],
  ['torre5', 'lia_topo', 'lia_final'],
];
for (const [mid, pid, script, cond] of R3_PEOPLE) {
  const m = MAPS[mid];
  const n = m && m.npcs.find((p) => p.talk === script && (!pid || p.id === pid));
  if (!ok(!!n, `roteiro: ${mid} precisa de ${pid || 'alguém'} com o script ${script}`)) continue;
  if (cond) ok(conds(n.if).join(',') === cond, `roteiro: ${mid}/${n.id} deveria ter if ${cond} (tem ${conds(n.if).join(',') || 'nada'})`);
}
const R3_TRIGGERS = [
  ['oasis', 'oasis_portao', '!selo_duna'],
  ['nevoa', 'nevoa_portao', '!selo_nevoa'],
  ['nevoa', 'lia_batalha4', 'selo_duna,!lia4'],
  ['brasa', 'brasa_estrada', '!torre_liberada'],
];
for (const [mid, script, cond] of R3_TRIGGERS) {
  const t = MAPS[mid] && MAPS[mid].triggers.find((g) => g.script === script);
  if (ok(!!t, `roteiro: gatilho ${script} em ${mid}`)) ok(conds(t.if).join(',') === cond, `roteiro: gatilho ${script} deveria ter if ${cond}`);
}
ok(MAPS.ruinas && MAPS.ruinas.items.some((it) => it.id === 'amuleto' && it.item === 'amuleto'), 'roteiro: amuleto nas Ruínas (id amuleto)');
ok(MAPS.estrada && MAPS.estrada.dark === true, 'roteiro: Estrada Real escura');
const TORRE = { 1: ['mestra_celeste', 'celeste'], 2: ['mestre_ferro', 'ferro'], 3: ['mestra_umbra', 'umbra'], 4: ['grao_mestre', 'grao'] };
for (const [n, [script, look]] of Object.entries(TORRE)) {
  const m = MAPS[`torre${n}`];
  if (!m) continue;
  const a = m.npcs.find((p) => p.id === 'mestre');
  const b = m.npcs.find((p) => p.id === 'mestre_lado');
  ok(a && a.talk === script && a.look === look && conds(a.if).join() === `!torre${n}_ok`, `torre${n}: mestre (${script}, if !torre${n}_ok)`);
  ok(b && b.talk === script && conds(b.if).join() === `torre${n}_ok`, `torre${n}: mestre_lado (${script}, if torre${n}_ok)`);
  const up = m.warps.find((w) => w.to === (n < 4 ? `torre${+n + 1}` : 'torre5'));
  if (ok(!!up && !!a, `torre${n}: escada para cima`)) {
    // o mestre bloqueia o único acesso à escada
    const block = new Set(m.npcs.filter((p) => p.if == null || p.id === 'mestre').map((p) => key(p.x, p.y)));
    const access = D4.map(([dx, dy]) => [up.x + dx, up.y + dy]).filter(([x, y]) => isWalk(m, x, y) && !block.has(key(x, y)));
    ok(access.length === 0, `torre${n}: o mestre precisa bloquear a escada`);
  }
}

// ------------------------------------------------------------------ resumo
if (verbose) console.log(report.join('\n') + '\n');
if (!TRAINERS) warn('domadores: js/world/trainers.js ausente');
for (const [id, list] of missingTrainers) warn(`domador ${id} não existe em js/world/trainers.js (usado em ${list.join('; ')})`);
if (!haveScripts) warn('scripts: nenhum SCRIPTS carregado de js/world/story/*.js');
for (const [id, list] of missingScripts) warn(`script ${id} não existe em js/world/story/*.js (usado em ${list.join('; ')})`);

console.log(`Mapas: ${Object.keys(MAPS).length} · scripts carregados de ${storyFiles.join(', ') || 'nenhum arquivo'} (${Object.keys(SCRIPTS).length}) · domadores: ${TRAINERS ? Object.keys(TRAINERS).length : 0}`);
if (warns.length) {
  console.log(`\nAVISOS (${warns.length}):`);
  for (const w of warns) console.log('  · ' + w);
}
if (fails.length) {
  console.log(`\nFALHAS (${fails.length}):`);
  for (const f of fails) console.log('  ✗ ' + f);
}
console.log(`\n${pass} verificações ok, ${fails.length} falhas, ${warns.length} avisos.`);
process.exit(fails.length ? 1 : 0);
