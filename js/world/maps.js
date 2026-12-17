// Mapas do mundo. Cada mapa é desenhado em texto (ver a legenda em art/tiles.js) e este arquivo liga tudo:
// - portas (D), entradas de caverna (E), tapetes de saída (e) e escadas (^) se ligam em pares, na ordem de leitura,
//   conforme a lista `links` de cada mapa;
// - as bordas (edges) se alinham pelas aberturas: a saída norte de um mapa encaixa na saída sul do vizinho;
// - dígitos e as letras d j n q r y z marcam pessoas (npcs), $ marca itens, I marca placas e ! marca gatilhos.
import { LEGEND } from '../art/tiles.js';
import { REGION1 } from './maps/region1.js';
import { REGION2 } from './maps/region2.js';
import { REGION3 } from './maps/region3.js';
import { REGION4 } from './maps/region4.js';
import { SIDEQUESTS } from '../data/sidequests.js';
import { NEW_LEGENDS, CREATOR, CREATOR_FLAG } from '../data/legends.js';

export const MAPS = {};
const NPC_MARKS = '0123456789djnqryz';
const LINK_TILES = 'DEe^';

function groundFor(rows, x, y, fallback) {
  const counts = {};
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const ch = rows[y + dy] && rows[y + dy][x + dx];
    if (ch && LEGEND[ch] && LEGEND[ch].walk && !LEGEND[ch].door && !LEGEND[ch].enc) counts[ch] = (counts[ch] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : fallback;
}

function build(def) {
  const raw = def.rows;
  const h = raw.length;
  const w = raw[0].length;
  raw.forEach((r, i) => {
    if (r.length !== w) throw new Error(`mapa ${def.id}: linha ${i} tem ${r.length} colunas (esperado ${w})`);
  });
  const ground = def.ground || '.';
  const grid = raw.map((r) => r.split(''));
  const npcs = [];
  const items = [];
  const signs = [];
  const trigTiles = [];
  const links = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (NPC_MARKS.includes(ch)) {
        const nd = def.npcs && def.npcs[ch];
        if (!nd) throw new Error(`mapa ${def.id}: marca de pessoa '${ch}' sem definição`);
        npcs.push({ ...nd, x, y, mark: ch });
        grid[y][x] = nd.on || groundFor(raw, x, y, ground);
      } else if (ch === '$') {
        const it = (def.items || [])[items.length];
        if (!it) throw new Error(`mapa ${def.id}: item ${items.length} sem definição`);
        items.push({ ...it, x, y, id: it.id || `${def.id}_item${items.length}` });
        grid[y][x] = it.on || groundFor(raw, x, y, ground);
      } else if (ch === '!') {
        trigTiles.push([x, y]);
        grid[y][x] = groundFor(raw, x, y, ground);
      } else if (ch === 'I') {
        signs.push({ x, y, text: (def.signs || [])[signs.length] || 'A placa está apagada pelo tempo.' });
      } else if (LINK_TILES.includes(ch)) {
        links.push({ x, y, ch });
      }
    }
  }
  // gatilhos: grupos de '!' vizinhos viram um gatilho cada, na ordem de leitura
  const triggers = [];
  const used = new Set();
  for (const [x, y] of trigTiles) {
    const key = `${x},${y}`;
    if (used.has(key)) continue;
    const group = [];
    const stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop();
      const k = `${cx},${cy}`;
      if (used.has(k) || !trigTiles.some(([tx, ty]) => tx === cx && ty === cy)) continue;
      used.add(k);
      group.push([cx, cy]);
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    const td = (def.triggers || [])[triggers.length];
    if (!td) throw new Error(`mapa ${def.id}: gatilho ${triggers.length} sem definição`);
    if (td.on) for (const [gx, gy] of group) grid[gy][gx] = td.on;
    triggers.push({ ...td, tiles: group });
  }
  if ((def.npcs ? Object.keys(def.npcs).length : 0) !== new Set(npcs.map((n) => n.mark)).size) {
    const missing = Object.keys(def.npcs || {}).filter((k) => !npcs.some((n) => n.mark === k));
    if (missing.length) throw new Error(`mapa ${def.id}: pessoas definidas mas não marcadas: ${missing.join(',')}`);
  }
  // pessoas postas por coordenada (sem marca no desenho), como as da história do Vale Celeste
  for (const n of def.people || []) npcs.push({ dir: 'down', ...n, mark: '+' });
  // missões dos lugares: pessoas e itens postos por coordenada (sem marca no desenho)
  for (const q of SIDEQUESTS) {
    if (q.map === def.id) npcs.push({ id: q.id, name: q.npc.name, look: q.npc.look, dir: q.npc.dir || 'down', talk: q.id, x: q.npc.x, y: q.npc.y, mark: '+' });
    if (q.kind === 'fetch' && (q.atMap || q.map) === def.id) items.push({ item: q.item, n: 1, id: q.item, x: q.at[0], y: q.at[1] });
  }
  // lendas esquecidas e a lenda criadora (aparecem quando despertam; somem depois de vencidas ou capturadas)
  for (const l of NEW_LEGENDS) {
    if (l.map === def.id) npcs.push({ id: l.id, name: l.name, look: `mon:${l.id}`, dir: l.dir, talk: `lenda_${l.id}`, if: [l.req, `!${l.id}`], x: l.x, y: l.y, mark: '+' });
  }
  if (CREATOR.map === def.id) npcs.push({ id: CREATOR.id, name: CREATOR.name, look: `mon:${CREATOR.id}`, dir: CREATOR.dir, talk: `lenda_${CREATOR.id}`, if: [CREATOR_FLAG, `!${CREATOR.id}`], x: CREATOR.x, y: CREATOR.y, mark: '+' });
  return {
    ...def,
    w,
    h,
    rows: grid.map((r) => r.join('')),
    npcs,
    items,
    signs: [...signs, ...(def.inspect || [])],
    triggers,
    linkTiles: links,
    warps: [],
  };
}

function arrivalFor(map, t) {
  const order = t.ch === 'e' ? ['up', 'down', 'left', 'right'] : ['down', 'up', 'left', 'right'];
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  for (const d of order) {
    const x = t.x + D[d][0];
    const y = t.y + D[d][1];
    const ch = map.rows[y] && map.rows[y][x];
    if (ch && LEGEND[ch] && LEGEND[ch].walk && !LEGEND[ch].door) return { x, y, dir: d };
  }
  throw new Error(`mapa ${map.id}: sem lugar para chegar perto de (${t.x},${t.y})`);
}

function linkAll() {
  // portas em pares
  for (const m of Object.values(MAPS)) {
    const list = m.links || [];
    if (list.length !== m.linkTiles.length) throw new Error(`mapa ${m.id}: ${m.linkTiles.length} portas mas ${list.length} ligações`);
  }
  for (const m of Object.values(MAPS)) {
    m.linkTiles.forEach((t, i) => {
      const to = m.links[i];
      const other = MAPS[to];
      if (!other) throw new Error(`mapa ${m.id}: liga para mapa inexistente ${to}`);
      // qual porta do outro mapa volta para cá? (a mesma ordem entre as que apontam para cá)
      const nth = m.links.slice(0, i).filter((x) => x === to).length;
      const backIdx = other.links.map((x, j) => (x === m.id ? j : -1)).filter((j) => j >= 0)[nth];
      if (backIdx == null) throw new Error(`mapa ${to} não tem porta de volta para ${m.id}`);
      const arr = arrivalFor(other, other.linkTiles[backIdx]);
      m.warps.push({ x: t.x, y: t.y, to, tx: arr.x, ty: arr.y, dir: arr.dir });
    });
  }
  // bordas alinhadas pelas aberturas
  const OPPOSITE = { n: 's', s: 'n', e: 'w', w: 'e' };
  const openings = (m, side) => {
    const out = [];
    if (side === 'n' || side === 's') {
      const y = side === 'n' ? 0 : m.h - 1;
      for (let x = 0; x < m.w; x++) if (LEGEND[m.rows[y][x]].walk) out.push(x);
    } else {
      const x = side === 'w' ? 0 : m.w - 1;
      for (let y = 0; y < m.h; y++) if (LEGEND[m.rows[y][x]].walk) out.push(y);
    }
    return out;
  };
  for (const m of Object.values(MAPS)) {
    for (const [side, to] of Object.entries(m.edges || {})) {
      const other = MAPS[to];
      if (!other) throw new Error(`mapa ${m.id}: borda para mapa inexistente ${to}`);
      if (!other.edges || other.edges[OPPOSITE[side]] !== m.id) throw new Error(`mapa ${to} não tem borda de volta para ${m.id}`);
      const a = openings(m, side);
      const b = openings(other, OPPOSITE[side]);
      if (!a.length || a.length !== b.length) throw new Error(`borda ${m.id}→${to}: aberturas diferentes (${a.length} x ${b.length})`);
      m.edgeLinks = m.edgeLinks || {};
      m.edgeLinks[side] = { to, offset: b[0] - a[0] };
    }
  }
}

for (const def of [...REGION1, ...REGION2, ...REGION3, ...REGION4]) {
  if (MAPS[def.id]) throw new Error(`mapa repetido: ${def.id}`);
  MAPS[def.id] = build(def);
}
linkAll();

/** Onde o jogador aparece ao atravessar a borda `side` de `map` na posição (x,y) fora do mapa. */
export function edgeDestination(map, side, x, y) {
  const link = map.edgeLinks && map.edgeLinks[side];
  if (!link) return null;
  const other = MAPS[link.to];
  if (side === 'n') return { map: link.to, x: x + link.offset, y: other.h - 1 };
  if (side === 's') return { map: link.to, x: x + link.offset, y: 0 };
  if (side === 'w') return { map: link.to, x: other.w - 1, y: y + link.offset };
  return { map: link.to, x: 0, y: y + link.offset };
}

