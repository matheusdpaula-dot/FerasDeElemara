// Simulador de equilíbrio: joga a história inteira com o motor de batalha (XP, capturas, evolução, poções e
// troca de fera pelo elemento) e mostra a chance de vencer cada chefe.
// Uso: node tools/balance-sim.mjs <fagulim|gotinho|brotim> [partidas]

const R = new URL('../js/', import.meta.url).href;
const { Battle } = await import(R + 'battle/engine.js');
const { createMon, calcStats, maxHp, canEvolve, evolve, healMon, cloneMon } = await import(R + 'battle/mon.js');
const { SPECIES, STARTERS } = await import(R + 'data/species.js');
const { MOVES } = await import(R + 'data/moves.js');
const { effectiveness } = await import(R + 'data/elements.js');
const { MAPS } = await import(R + 'world/maps.js');
const { TRAINERS } = await import(R + 'world/trainers.js');

const START = process.argv[2] || 'fagulim';
const COUNTER = { fagulim: 'gotinho', gotinho: 'brotim', brotim: 'fagulim' };
const resolve = (sp, lv) => { if (sp !== '@lia') return sp; let id = COUNTER[START]; while (SPECIES[id].evo && lv >= SPECIES[id].evo.level) id = SPECIES[id].evo.to; return id; };
const A = +(process.env.ACE || 0), O = +(process.env.OTH || 0), T = +(process.env.TRD || 0);
const lvOf = (id) => { const t = TRAINERS[id]; const mx = Math.max(...t.team.map((x) => x[1])); return t.team.map(([s, l]) => [s, t.boss ? (l === mx ? l - A : l - O) : l - T]); };
const team = (id) => lvOf(id).map(([s, l]) => createMon(resolve(s, l), l));
const heal = (p) => p.forEach((m) => { healMon(m); delete m._fainted; });

function bestMove(b) {
  const p = b.pmon, e = b.emon, ps = calcStats(p), es = calcStats(e);
  let best = 0, bs = -1;
  p.moves.forEach((m, i) => {
    if (m.pp <= 0) return;
    const mv = MOVES[m.id];
    let s = 1;
    if (mv.cat !== 'est') s = mv.pow * (SPECIES[p.species].types.includes(mv.el) ? 1.5 : 1) * effectiveness(mv.el, SPECIES[e.species].types) * (mv.acc / 100) * (mv.cat === 'fis' ? ps.atk / es.def : ps.esp / es.esp);
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}
// força de um golpe de a contra b (o melhor que a tem)
function edge(a, b) {
  const as = calcStats(a), bs = calcStats(b);
  let best = 0;
  for (const m of a.moves) {
    const mv = MOVES[m.id];
    if (mv.cat === 'est' || m.pp <= 0) continue;
    const v = (((2 * a.level) / 5 + 2) * mv.pow * (mv.cat === 'fis' ? as.atk / bs.def : as.esp / bs.esp)) / 50 * (SPECIES[a.species].types.includes(mv.el) ? 1.5 : 1) * effectiveness(mv.el, SPECIES[b.species].types) * (mv.acc / 100);
    best = Math.max(best, v);
  }
  return best;
}
// quem aguenta mais turnos a mais que o adversário
const matchup = (p, e) => (p.hp / Math.max(1, edge(e, p))) / (e.hp / Math.max(1, edge(p, e)));
const bestFor = (party, e) => party.map((m, i) => [m, i]).filter(([m]) => m.hp > 0).sort((x, y) => matchup(y[0], e) - matchup(x[0], e))[0][1];

function fight(party, enemy, kind, trainer, pots = 0, item = 'pocao') {
  const order = [...party];
  const lead = bestFor(order, enemy[0]);
  [order[0], order[lead]] = [order[lead], order[0]];
  const b = new Battle({ party: order, enemy, kind, trainer: trainer || { name: 'x' } });
  b.start();
  for (let t = 0; t < 300 && !b.over; t++) {
    if (b.needs === 'switch') { b.chooseSwitch(bestFor(order, b.emon)); continue; }
    if (pots > 0 && b.pmon.hp < maxHp(b.pmon) * 0.33 && b.party.some((m) => m.hp > 0 && m !== b.pmon) === false || (pots > 0 && b.pmon.hp < maxHp(b.pmon) * 0.25)) { pots--; b.act({ type: 'item', item, target: b.pi }); continue; }
    // troca se o adversário atual é muito ruim para a fera em campo e há outra bem melhor
    if (kind === 'trainer' && matchup(b.pmon, b.emon) < 0.5) {
      const j = bestFor(order, b.emon);
      if (j !== b.pi && matchup(order[j], b.emon) > 1.5) { b.act({ type: 'switch', index: j }); continue; }
    }
    b.act({ type: 'move', index: bestMove(b) });
    if (b.needs === 'learnPrompt') b.needs = null;
  }
  for (const m of party) { delete m._fainted; while (canEvolve(m)) evolve(m); }
  return b.over;
}
const pick = (tab) => { const tot = tab.reduce((s, x) => s + x[3], 0); let r = Math.random() * tot; for (const x of tab) if ((r -= x[3]) < 0) return x; return tab[0]; };
const wildOf = (map) => { const e = MAPS[map].enc; const tab = e.grass && e.grass.length ? e.grass : e.cave; const [sp, a, b] = pick(tab); return createMon(sp, a + Math.floor(Math.random() * (b - a + 1))); };

const routeTr = (map) => MAPS[map].npcs.filter((n) => n.trainer).map((n) => n.trainer);
const PLAN = [
  ['boss', 'lia1'], ['wild', 'rota1', 8], ['catch', 'rota1'], ['trs', 'rota1'], ['boss', 'mo_porta'], ['trs', 'moinho'], ['boss', 'mo_sargento'], ['wild', 'bosque', 6], ['catch', 'bosque'], ['trs', 'bosque'], ['trs', 'templo_vento'], ['boss', 'g_brisa'],
  ['wild', 'praia', 8], ['catch', 'praia'], ['trs', 'praia'], ['boss', 'lia2'], ['boss', 'ar_porta'], ['trs', 'armazem'], ['boss', 'rasgo1'], ['trs', 'templo_agua'], ['boss', 'g_marina'],
  ['wild', 'caverna', 6], ['catch', 'caverna'], ['trs', 'caverna'], ['wild', 'pico', 8], ['catch', 'pico'], ['trs', 'pico'], ['boss', 'lia3'], ['trs', 'templo_gelo'], ['boss', 'g_helio'],
  ['wild', 'deserto', 8], ['catch', 'deserto'], ['trs', 'deserto'], ['trs', 'ruinas'], ['boss', 'cinza'], ['trs', 'templo_rocha'], ['boss', 'g_duna'],
  ['wild', 'pantano', 8], ['trs', 'pantano'], ['boss', 'lia4'], ['trs', 'templo_sombra'], ['boss', 'g_morvan'], ['boss', 'forja_porta'], ['trs', 'forja'], ['boss', 'rasgo2'], ['boss', 'nyx'],
  ['wild', 'brasa', 6], ['trs', 'templo_fogo'], ['boss', 'g_ignea'], ['wild', 'estrada', 6], ['trs', 'estrada'], ['wild', 'planalto', 8],
  ['boss', 'm_celeste'], ['boss', 'm_ferro'], ['boss', 'm_umbra'], ['boss', 'm_aurelio'], ['boss', 'lia_final'],
];
const CUT = +(process.env.CUT || 999);
const RUNS = +(process.argv[3] || 6);
const stats = {};
for (let run = 0; run < RUNS; run++) {
  const party = [createMon(START, 5)];
  for (const [pi, [k, a, n]] of PLAN.entries()) {
    if (pi >= CUT) break;
    const item = pi < 21 ? 'pocao' : pi < 44 ? 'superpocao' : 'pocaomax';
    if (k === 'wild') for (let i = 0; i < n; i++) { heal(party); const low = [...party].sort((x, y) => x.level - y.level)[0]; const others = party.filter((m) => m !== low); fight([low, ...others], [wildOf(a)], 'wild'); }
    if (k === 'catch' || (k === 'wild' && ['pantano', 'brasa', 'estrada', 'planalto'].includes(a))) {
      const c = wildOf(a); while (canEvolve(c)) evolve(c);
      if (party.length < 6) party.push(c);
      else { // troca a fera mais fraca (nunca a inicial) se a nova for mais forte
        const power = (m) => SPECIES[m.species].bst * m.level;
        const weak = party.slice(1).sort((x, y) => power(x) - power(y))[0];
        if (power(c) > power(weak)) party[party.indexOf(weak)] = c;
      }
    }
    if (k === 'trs') for (const id of routeTr(a)) { heal(party); const r = fight(party, team(id), 'trainer', TRAINERS[id], 1, item); (stats['~' + a] = stats['~' + a] || { w: 0, n: 0 }).n++; if (r === 'win') stats['~' + a].w++; }
    if (k === 'boss') {
      heal(party);
      const s = (stats[a] = stats[a] || { w: 0, n: 0, lv: [], ace: Math.max(...TRAINERS[a].team.map((x) => x[1])), avg: [] });
      // chance: 20 tentativas com cópias do time, sem gastar o time real
      let w = 0;
      for (let k2 = 0; k2 < 20; k2++) { const cp = party.map((m) => JSON.parse(JSON.stringify(m))); if (fight(cp, team(a), 'trainer', TRAINERS[a], 3, item) === 'win') w++; }
      s.w += w; s.n += 20;
      const top = [...party].sort((x, y) => y.level - x.level);
      s.lv.push(top[0].level); s.avg.push(Math.round(top.slice(0, 3).reduce((q, m) => q + m.level, 0) / Math.min(3, top.length)));
      heal(party);
      fight(party, team(a), 'trainer', TRAINERS[a], 3, item); // XP da vitória (ou tentativa)
    }
  }
}
const avg = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1);
for (const [k, s] of Object.entries(stats)) console.log(k.padEnd(16), `vitória ${Math.round((100 * s.w) / s.n)}%`.padEnd(14), s.lv ? `líder Nv ${avg(s.lv)} · top3 ${avg(s.avg)} · ás inimigo ${s.ace}` : '');
