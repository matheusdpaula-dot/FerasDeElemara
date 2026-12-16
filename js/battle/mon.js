// Uma fera do jogador ou de um adversário: atributos, experiência, níveis, golpes e evolução.
import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';

export const MAX_LEVEL = 70;
export const STATUS_NAMES = { qmd: 'queimado', env: 'envenenado', par: 'paralisado', son: 'dormindo', cng: 'congelado' };
export const STATUS_SHORT = { qmd: 'QMD', env: 'ENV', par: 'PAR', son: 'SON', cng: 'CNG' };
export const STAT_NAMES = { hp: 'Vida', atk: 'Ataque', def: 'Defesa', esp: 'Especial', vel: 'Velocidade' };

export function xpForLevel(l) {
  return l <= 1 ? 0 : Math.floor(0.8 * l * l * l);
}

let uidCounter = 0;
export function newUid() {
  uidCounter++;
  return `m${Date.now().toString(36)}${uidCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function calcStats(mon) {
  const sp = SPECIES[mon.species];
  const L = mon.level;
  const iv = mon.iv || {};
  const st = (k) => Math.floor(((2 * sp.base[k] + (iv[k] || 0)) * L) / 100) + 5;
  return {
    hp: Math.floor(((2 * sp.base.hp + (iv.hp || 0)) * L) / 100) + L + 10,
    atk: st('atk'),
    def: st('def'),
    esp: st('esp'),
    vel: st('vel'),
  };
}

export function maxHp(mon) {
  return calcStats(mon).hp;
}

/** Os últimos 4 golpes que a espécie aprende até o nível. */
export function movesAtLevel(speciesId, level) {
  const sp = SPECIES[speciesId];
  const ids = sp.learn.filter(([lv]) => lv <= level).map(([, m]) => m);
  return ids.slice(-4).map((id) => ({ id, pp: MOVES[id].pp }));
}

export function createMon(speciesId, level, { rng = Math.random, iv } = {}) {
  if (!SPECIES[speciesId]) throw new Error(`espécie desconhecida: ${speciesId}`);
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
  const mon = {
    uid: newUid(),
    species: speciesId,
    nick: null,
    level: lv,
    xp: xpForLevel(lv),
    iv: iv || { hp: r16(rng), atk: r16(rng), def: r16(rng), esp: r16(rng), vel: r16(rng) },
    hp: 0,
    status: null,
    moves: movesAtLevel(speciesId, lv),
  };
  mon.hp = maxHp(mon);
  return mon;
}

function r16(rng) {
  return Math.floor(rng() * 16);
}

export function monName(mon) {
  return mon.nick || SPECIES[mon.species].name;
}

export function healMon(mon) {
  mon.hp = maxHp(mon);
  mon.status = null;
  for (const m of mon.moves) m.pp = MOVES[m.id].pp;
}

/**
 * Soma experiência. Devolve os acontecimentos: níveis ganhos, golpes aprendidos e golpes que pedem escolha
 * (quando a fera já sabe 4). Mantém o dano já sofrido ao subir de nível.
 */
export function gainXp(mon, amount) {
  const out = [];
  if (mon.level >= MAX_LEVEL) return out;
  mon.xp += Math.max(0, Math.floor(amount));
  while (mon.level < MAX_LEVEL && mon.xp >= xpForLevel(mon.level + 1)) {
    const before = maxHp(mon);
    mon.level++;
    const after = maxHp(mon);
    if (mon.hp > 0) mon.hp = Math.min(after, mon.hp + (after - before));
    out.push({ t: 'level', level: mon.level });
    for (const [lv, id] of SPECIES[mon.species].learn) {
      if (lv !== mon.level || mon.moves.some((m) => m.id === id)) continue;
      if (mon.moves.length < 4) {
        mon.moves.push({ id, pp: MOVES[id].pp });
        out.push({ t: 'learned', move: id });
      } else {
        out.push({ t: 'learnPrompt', move: id });
      }
    }
  }
  if (mon.level >= MAX_LEVEL) mon.xp = xpForLevel(MAX_LEVEL);
  return out;
}

export function learnMove(mon, moveId, replaceIndex) {
  if (mon.moves.some((m) => m.id === moveId)) return false;
  const entry = { id: moveId, pp: MOVES[moveId].pp };
  if (mon.moves.length < 4) mon.moves.push(entry);
  else if (replaceIndex >= 0 && replaceIndex < 4) mon.moves[replaceIndex] = entry;
  else return false;
  return true;
}

export function canEvolve(mon) {
  const sp = SPECIES[mon.species];
  return !!(sp.evo && mon.level >= sp.evo.level && mon.hp > 0);
}

export function evolve(mon) {
  const sp = SPECIES[mon.species];
  if (!sp.evo) return null;
  const before = maxHp(mon);
  const from = mon.species;
  mon.species = sp.evo.to;
  const after = maxHp(mon);
  mon.hp = Math.min(after, mon.hp + (after - before));
  return { from, to: mon.species };
}

/** Cópia simples (para salvar). */
export function cloneMon(mon) {
  return JSON.parse(JSON.stringify(mon));
}
