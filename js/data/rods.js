// Varas de pesca: a vara melhora conforme você pesca feras (vencidas ou capturadas depois de fisgadas).
// Cada nível fisga menos vezes no vazio, puxa feras mais fortes (nível maior, já evoluídas) e dá mais chance às raras.
import { SPECIES } from './species.js';
import { ITEMS } from './items.js';

export const RODS = [
  { lv: 1, name: 'Vara de Bambu', need: 0, miss: 0.3, bonus: 0, rare: 1, evolve: false, color: '#c08a52', tip: '#e7c58a', desc: 'Simples, mas fisga o básico.' },
  { lv: 2, name: 'Vara Boa', need: 5, miss: 0.2, bonus: 2, rare: 1.6, evolve: false, color: '#2563eb', tip: '#93c5fd', desc: 'Linha mais firme: feras um pouco mais fortes e raras aparecem mais.' },
  { lv: 3, name: 'Vara Super', need: 15, miss: 0.14, bonus: 5, rare: 2.5, evolve: true, extra: ['medusim', 'coralim'], color: '#16a34a', tip: '#86efac', desc: 'Fisga feras já evoluídas quando o nível permite.' },
  { lv: 4, name: 'Vara Mestra', need: 30, miss: 0.08, bonus: 8, rare: 4, evolve: true, extra: ['medusim', 'coralim', 'gotinho'], color: '#7c3aed', tip: '#d8b4fe', desc: 'Feras raras mordem com frequência, e vêm bem treinadas.' },
  { lv: 5, name: 'Vara Lendária', need: 50, miss: 0.04, bonus: 12, rare: 6, evolve: true, extra: ['medusim', 'coralim', 'gotinho', 'gotinho'], color: '#f59e0b', tip: '#fde68a', glow: true, desc: 'Dourada e brilhante. As feras mais raras e evoluídas das águas.' },
];

export const fishedCount = (st) => (st && st.vars && st.vars.fished) || 0;

export function rodFor(st) {
  const n = fishedCount(st);
  let r = RODS[0];
  for (const x of RODS) if (n >= x.need) r = x;
  return r;
}

export function nextRod(st) {
  return RODS.find((x) => x.need > fishedCount(st)) || null;
}

/**
 * Sorteia a fera fisgada pela vara: as raras (peso abaixo da média) ganham peso extra, o nível sobe com o bônus da
 * vara e, nas varas fortes, a fera já vem evoluída se o nível passar do ponto de evolução.
 */
export function rollFish(table0, rod, rng = Math.random) {
  // varas fortes atraem feras raras que não aparecem com vara comum (no nível das águas daqui)
  let table = table0;
  if (rod.extra) {
    const lo = Math.min(...table0.map((e) => e[1]));
    const hi = Math.max(...table0.map((e) => e[2]));
    const have = new Set(table0.map((e) => e[0]));
    table = [...table0];
    for (const id of rod.extra) if (!have.has(id) || id === 'gotinho') table.push([id, lo, hi, 3]);
  }
  const avg = table.reduce((s, e) => s + (e[3] ?? 1), 0) / table.length;
  const weights = table.map((e) => ((e[3] ?? 1) < avg ? (e[3] ?? 1) * rod.rare : e[3] ?? 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  let pick = table[table.length - 1];
  for (let i = 0; i < table.length; i++) {
    r -= weights[i];
    if (r < 0) {
      pick = table[i];
      break;
    }
  }
  const [sp0, lo, hi] = pick;
  let level = Math.round(lo + rng() * (hi - lo)) + rod.bonus;
  level = Math.min(70, level);
  let sp = sp0;
  if (rod.evolve) {
    for (let k = 0; k < 3 && SPECIES[sp] && SPECIES[sp].evo && SPECIES[sp].evo.level && level >= SPECIES[sp].evo.level; k++) sp = SPECIES[sp].evo.to;
  }
  const rare = (pick[3] ?? 1) < avg;
  return { species: sp, level, rare };
}

/** Nome e descrição da Vara na bolsa acompanham o nível dela. */
export function syncRodItem(st) {
  const it = ITEMS.vara;
  if (!it) return;
  const r = rodFor(st);
  const nx = nextRod(st);
  const n = fishedCount(st);
  it.name = r.name;
  it.desc = `Fique de frente para a água e aperte A para pescar. ${r.desc} Feras pescadas: ${n}.` + (nx ? ` Faltam ${nx.need - n} para a ${nx.name}.` : ' É a melhor vara de Elemara!');
}
