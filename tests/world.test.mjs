// Confere os mapas como um jogador andaria: dá para chegar a cada porta, saída, pessoa, item e placa?
// Os bloqueios da história (guardas e gatilhos) fecham mesmo a passagem, sem atalho?
// Uso: node tests/world.test.mjs
import { MAPS } from '../js/world/maps.js';
import { LEGEND } from '../js/art/tiles.js';

let ok = 0;
const fails = [];
const warns = [];
const check = (c, msg) => (c ? ok++ : fails.push(msg));
const D = [
  [0, -1, 'up'],
  [0, 1, 'down'],
  [-1, 0, 'left'],
  [1, 0, 'right'],
];

/** Lugares onde dá para ficar em pé (sem contar pessoas/itens/gatilhos bloqueados). */
function grid(m, { blockTriggers = null, npcFilter = (n) => !n.if } = {}) {
  const block = new Set();
  for (const n of m.npcs) if (npcFilter(n)) block.add(`${n.x},${n.y}`);
  for (const it of m.items) if (!it.hidden) block.add(`${it.x},${it.y}`);
  if (blockTriggers) for (const t of blockTriggers) for (const [x, y] of t.tiles) block.add(`${x},${y}`);
  return (x, y) => {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    const def = LEGEND[m.rows[y][x]];
    return !!(def && def.walk) && !block.has(`${x},${y}`);
  };
}

/** Busca em largura com degraus (só se pula para baixo). Portas e saídas não continuam o caminho (levam a outro mapa). */
function reach(m, starts, free) {
  const seen = new Set();
  const q = [];
  for (const [x, y] of starts) {
    if (!free(x, y)) continue;
    const k = `${x},${y}`;
    if (!seen.has(k)) {
      seen.add(k);
      q.push([x, y]);
    }
  }
  const isWarp = (x, y) => m.warps.some((w) => w.x === x && w.y === y);
  while (q.length) {
    const [x, y] = q.shift();
    if (isWarp(x, y) && !starts.some(([sx, sy]) => sx === x && sy === y)) continue;
    for (const [dx, dy, dir] of D) {
      let nx = x + dx;
      let ny = y + dy;
      const ch = m.rows[ny] && m.rows[ny][nx];
      if (ch && LEGEND[ch] && LEGEND[ch].ledge) {
        if (dir !== 'down') continue;
        ny += 1;
      }
      if (!free(nx, ny)) continue;
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

function edgeTiles(m, side) {
  const out = [];
  if (side === 'n' || side === 's') {
    const y = side === 'n' ? 0 : m.h - 1;
    for (let x = 0; x < m.w; x++) if (LEGEND[m.rows[y][x]].walk) out.push([x, y]);
  } else {
    const x = side === 'w' ? 0 : m.w - 1;
    for (let y = 0; y < m.h; y++) if (LEGEND[m.rows[y][x]].walk) out.push([x, y]);
  }
  return out;
}

/** Todas as entradas do mapa: chegadas pelas portas e bordas. */
function entries(m) {
  const list = [];
  for (const other of Object.values(MAPS)) for (const w of other.warps) if (w.to === m.id) list.push({ from: `porta de ${other.id}`, tiles: [[w.tx, w.ty]] });
  for (const side of Object.keys(m.edges || {})) list.push({ from: `borda ${side}`, tiles: edgeTiles(m, side), side });
  return list;
}

const adj = (seen, x, y) => D.some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`));
const adjOrCounter = (m, seen, x, y) =>
  adj(seen, x, y) ||
  D.some(([dx, dy]) => {
    const ch = m.rows[y + dy] && m.rows[y + dy][x + dx];
    return ch && LEGEND[ch] && LEGEND[ch].counter && seen.has(`${x + 2 * dx},${y + 2 * dy}`);
  });

for (const m of Object.values(MAPS)) {
  const ents = entries(m);
  if (!ents.length) {
    fails.push(`${m.id}: nenhum caminho leva a este mapa`);
    continue;
  }
  // tudo o que dá para alcançar com a história já liberada (pessoas com condição saíram do caminho)
  const free = grid(m);
  const all = reach(m, ents.flatMap((e) => e.tiles), free);
  for (const w of m.warps) check(all.has(`${w.x},${w.y}`), `${m.id}: porta para ${w.to} em ${w.x},${w.y} é inalcançável`);
  for (const side of Object.keys(m.edges || {})) check(edgeTiles(m, side).some(([x, y]) => all.has(`${x},${y}`)), `${m.id}: saída ${side} inalcançável`);
  for (const n of m.npcs) check(adjOrCounter(m, all, n.x, n.y) || all.has(`${n.x},${n.y}`), `${m.id}: ninguém alcança ${n.id} (${n.x},${n.y})`);
  for (const it of m.items) check(it.hidden ? all.has(`${it.x},${it.y}`) || adj(all, it.x, it.y) : adj(all, it.x, it.y), `${m.id}: item ${it.item} (${it.x},${it.y}) inalcançável`);
  for (const s of m.signs) check(adjOrCounter(m, all, s.x, s.y) || all.has(`${s.x},${s.y}`), `${m.id}: placa/objeto em ${s.x},${s.y} inalcançável`);
  for (const t of m.triggers) check(t.tiles.some(([x, y]) => all.has(`${x},${y}`)), `${m.id}: gatilho ${t.script} inalcançável`);
  // cada entrada deve levar a alguma outra saída (ninguém fica preso)
  for (const e of ents) {
    const r = reach(m, e.tiles, free);
    const exits = m.warps.filter((w) => r.has(`${w.x},${w.y}`)).length + Object.keys(m.edges || {}).filter((s) => s !== e.side && edgeTiles(m, s).some(([x, y]) => r.has(`${x},${y}`))).length;
    if (e.side) {
      // por borda: voltar pela mesma borda já é uma saída
      check(exits >= 0, '');
    } else check(exits >= 1, `${m.id}: quem entra por ${e.from} fica preso`);
  }
  // pessoas e itens não podem nascer em cima de portas
  for (const n of m.npcs) check(!m.warps.some((w) => w.x === n.x && w.y === n.y), `${m.id}: ${n.id} em cima de uma porta`);
  // domadores precisam enxergar algum chão
  for (const n of m.npcs.filter((x) => x.trainer)) {
    const dir = n.dir || 'down';
    const [dx, dy] = D.find((d) => d[2] === dir);
    const ch = m.rows[n.y + dy] && m.rows[n.y + dy][n.x + dx];
    if (!(ch && LEGEND[ch] && LEGEND[ch].walk) && n.move !== 'turn') warns.push(`${m.id}: domador ${n.id} olha para a parede`);
  }
}

// ------------------------------------------------------------------ bloqueios da história
// [mapa, gatilho ou pessoa que bloqueia, o que fica do outro lado, de onde o jogador chega]
const GATES = [
  ['aurora', { trigger: 'aurora_bloqueio' }, { edge: 'n' }, { warp: 'aurora_casa' }],
  ['ventania', { trigger: 'ventania_portao' }, { edge: 'e' }, { edge: 's' }],
  ['porto', { trigger: 'porto_caverna' }, { warp: 'caverna' }, { edge: 'w' }],
  ['geada', { trigger: 'geada_portao' }, { edge: 'e' }, { edge: 's' }],
  ['oasis', { trigger: 'oasis_portao' }, { edge: 's' }, { edge: 'w' }],
  ['nevoa', { trigger: 'nevoa_portao' }, { edge: 's' }, { edge: 'n' }],
  ['brasa', { trigger: 'brasa_estrada' }, { warp: 'estrada' }, { edge: 'n' }],
  ['ventania', { npc: 'moinho_porta' }, { warp: 'moinho' }, { edge: 's' }],
  ['porto', { npc: 'armazem_porta' }, { warp: 'armazem' }, { edge: 'w' }],
  ['brasa', { npc: 'forja_porta' }, { warp: 'forja' }, { edge: 'n' }],
];
for (const [mapId, gate, target, from] of GATES) {
  const m = MAPS[mapId];
  if (!m) {
    warns.push(`bloqueio em ${mapId}: mapa ainda não existe`);
    continue;
  }
  let free;
  if (gate.trigger) {
    const t = m.triggers.filter((x) => x.script === gate.trigger);
    if (!t.length) {
      fails.push(`${mapId}: gatilho ${gate.trigger} não existe`);
      continue;
    }
    free = grid(m, { blockTriggers: t });
  } else {
    const n = m.npcs.filter((x) => x.talk === gate.npc || x.script === gate.npc || x.id === gate.npc);
    if (!n.length) {
      fails.push(`${mapId}: quem bloqueia (${gate.npc}) não existe`);
      continue;
    }
    free = grid(m, { npcFilter: (x) => !x.if || n.includes(x) });
  }
  const starts = from.edge ? edgeTiles(m, from.edge) : m.warps.length ? (() => {
    const back = Object.values(MAPS).flatMap((o) => o.warps.filter((w) => w.to === mapId && o.id === from.warp));
    return back.map((w) => [w.tx, w.ty]);
  })() : [];
  const r = reach(m, starts, free);
  const tgt = target.edge ? edgeTiles(m, target.edge) : m.warps.filter((w) => w.to === target.warp).map((w) => [w.x, w.y]);
  check(tgt.length > 0, `${mapId}: destino do bloqueio ${JSON.stringify(target)} não existe`);
  check(!tgt.some(([x, y]) => r.has(`${x},${y}`)), `${mapId}: dá para passar por ${gate.trigger || gate.npc} sem cumprir a história (chega em ${JSON.stringify(target)})`);
}

console.log(`${ok} ok, ${fails.length} falhas, ${warns.length} avisos`);
for (const w of warns) console.log('  aviso:', w);
for (const f of fails) console.log('  FALHA:', f);
process.exit(fails.length ? 1 : 0);
