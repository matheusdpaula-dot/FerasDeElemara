// Testes do motor de batalha, das feras e dos dados. Rode com: node tests/battle.test.mjs
import { SPECIES, SPECIES_LIST, STARTERS } from '../js/data/species.js';
import { MOVES, POOLS } from '../js/data/moves.js';
import { ITEMS } from '../js/data/items.js';
import { ELEMENT_IDS, effectiveness } from '../js/data/elements.js';
import { createMon, calcStats, maxHp, gainXp, xpForLevel, canEvolve, evolve, learnMove, healMon, MAX_LEVEL } from '../js/battle/mon.js';
import { Battle, captureRoll, BIG_ORB_GUARANTEE } from '../js/battle/engine.js';

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) pass++;
  else {
    fail++;
    console.log('FALHOU:', msg);
  }
}
function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const IV = { hp: 8, atk: 8, def: 8, esp: 8, vel: 8 };

// ---------------------------------------------------------------- dados
ok(SPECIES_LIST.length >= 100, `há ${SPECIES_LIST.length} espécies`);
ok(STARTERS.length === 3, 'três iniciais');
const names = new Set();
for (const sp of SPECIES_LIST) {
  ok(!names.has(sp.name), `nome repetido ${sp.name}`);
  names.add(sp.name);
  ok(sp.types.every((t) => ELEMENT_IDS.includes(t)), `${sp.id} tem elemento válido`);
  ok(sp.learn.length >= 6, `${sp.id} aprende pelo menos 6 golpes`);
  ok(sp.learn.every(([lv, m]) => MOVES[m] && lv >= 1 && lv <= MAX_LEVEL), `${sp.id} golpes válidos`);
  ok(sp.learn.filter(([lv]) => lv === 1).length >= 1, `${sp.id} começa com golpe`);
  ok(sp.learn.some(([, m]) => MOVES[m].cat !== 'est'), `${sp.id} tem golpe de dano`);
  if (sp.evo) {
    ok(SPECIES[sp.evo.to] && SPECIES[sp.evo.to].from === sp.id, `${sp.id} evolui para algo válido`);
    ok(sp.evo.level > 1 && sp.evo.level < MAX_LEVEL, `${sp.id} nível de evolução`);
    ok(SPECIES[sp.evo.to].bst > sp.bst, `${sp.id} fica mais forte ao evoluir`);
  }
  ok(sp.desc && sp.desc.length > 10, `${sp.id} tem descrição`);
  ok(sp.catch > 0 && sp.catch <= 255, `${sp.id} taxa de captura`);
}
for (const [el, pool] of Object.entries(POOLS)) {
  for (const id of [...pool.fis, ...pool.esp, ...pool.est]) ok(MOVES[id] && (MOVES[id].el === el || el === 'comum'), `pool ${el}: ${id}`);
}
for (const mv of Object.values(MOVES)) {
  ok(ELEMENT_IDS.includes(mv.el), `golpe ${mv.id} elemento`);
  ok(mv.cat === 'est' ? mv.pow === 0 : mv.pow > 0, `golpe ${mv.id} poder`);
  ok(mv.pp > 0 && mv.acc > 0 && mv.acc <= 100, `golpe ${mv.id} pp/precisão`);
}
// tabela de elementos: cada elemento tem pelo menos uma força e uma fraqueza
for (const el of ELEMENT_IDS) {
  ok(ELEMENT_IDS.some((d) => effectiveness(el, [d]) > 1) || el === 'comum', `${el} é forte contra algo`);
  ok(ELEMENT_IDS.some((d) => effectiveness(d, [el]) > 1), `${el} é fraco contra algo`);
}
ok(effectiveness('agua', ['fogo']) === 2 && effectiveness('fogo', ['agua']) === 0.5, 'água > fogo');
ok(effectiveness('planta', ['agua', 'rocha']) === 4, 'planta x4 em água/rocha');

// ---------------------------------------------------------------- feras
{
  const m = createMon(STARTERS[0], 5, { iv: IV });
  ok(m.level === 5 && m.hp === maxHp(m) && m.moves.length >= 2 && m.moves.length <= 4, 'cria fera nível 5');
  ok(m.xp === xpForLevel(5), 'xp inicial bate com o nível');
  const s = calcStats(m);
  ok(Object.values(s).every((v) => v > 0), 'atributos positivos');
  m.hp -= 5;
  const ev = gainXp(m, xpForLevel(9) - m.xp);
  ok(m.level === 9, `subiu para o 9 (${m.level})`);
  ok(ev.filter((e) => e.t === 'level').length === 4, 'quatro níveis');
  ok(m.hp === maxHp(m) - 5, 'mantém o dano sofrido ao subir');
  ok(ev.some((e) => e.t === 'learned' || e.t === 'learnPrompt'), 'aprende golpe ao subir');
  const sp = SPECIES[m.species];
  gainXp(m, xpForLevel(sp.evo.level) - m.xp);
  ok(canEvolve(m), 'pode evoluir no nível certo');
  const r = evolve(m);
  ok(r && r.to === sp.evo.to && m.species === sp.evo.to, 'evoluiu');
  // 4 golpes cheios pedem escolha
  const full = createMon(STARTERS[1], 30, { iv: IV });
  ok(full.moves.length === 4, 'nível 30 sabe 4 golpes');
  const next = SPECIES[full.species].learn.find(([lv]) => lv > 30);
  if (next) {
    const e2 = gainXp(full, xpForLevel(next[0]) - full.xp);
    ok(e2.some((e) => e.t === 'learnPrompt' && e.move === next[1]), 'pede para trocar golpe');
    ok(learnMove(full, next[1], 0) && full.moves[0].id === next[1], 'troca o golpe');
  }
  const capped = createMon(STARTERS[2], MAX_LEVEL, { iv: IV });
  ok(gainXp(capped, 1e9).length === 0 && capped.level === MAX_LEVEL, 'não passa do nível máximo');
  capped.hp = 1;
  capped.status = 'env';
  capped.moves[0].pp = 0;
  healMon(capped);
  ok(capped.hp === maxHp(capped) && !capped.status && capped.moves[0].pp > 0, 'cura completa');
}

// ---------------------------------------------------------------- batalha
function wild(rng, pLevel = 12, eLevel = 5, pSp = STARTERS[0], eSp = 'investida') {
  const party = [createMon(pSp, pLevel, { iv: IV, rng })];
  const eId = SPECIES[eSp] ? eSp : SPECIES_LIST.find((s) => !s.starter && !s.from && !s.legendary).id;
  return new Battle({ party, enemy: [createMon(eId, eLevel, { iv: IV, rng })], kind: 'wild', rng });
}

{
  // forte contra fraco: vence e ganha experiência
  let wins = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    const b = wild(rng, 15, 3);
    const ev0 = b.start();
    ok(ev0.some((e) => e.t === 'msg' && /selvagem apareceu/.test(e.text)), 'mensagem de abertura');
    const xp0 = b.pmon.xp;
    let guard = 0;
    while (!b.over && guard++ < 50) {
      const idx = b.pmon.moves.findIndex((m) => MOVES[m.id].cat !== 'est' && m.pp > 0);
      const ev = b.act({ type: 'move', index: idx });
      for (const e of ev) if (e.t === 'hp') ok(e.hp >= 0 && e.hp <= e.max, 'barra de vida dentro do limite');
    }
    if (b.over === 'win') {
      wins++;
      ok(b.pmon.xp > xp0, 'ganhou experiência ao vencer');
    }
  }
  ok(wins >= 38, `nível 15 vence nível 3 quase sempre (${wins}/40)`);
}

{
  // dano: super eficaz causa mais; sem STAB causa menos
  const rng = seeded(7);
  const fire = SPECIES_LIST.find((s) => s.types.length === 1 && s.types[0] === 'fogo' && !s.from);
  const water = SPECIES_LIST.find((s) => s.types.length === 1 && s.types[0] === 'agua' && !s.from);
  const plant = SPECIES_LIST.find((s) => s.types.length === 1 && s.types[0] === 'planta' && !s.from);
  const b1 = new Battle({ party: [createMon(water.id, 20, { iv: IV })], enemy: [createMon(fire.id, 20, { iv: IV })], rng });
  const b2 = new Battle({ party: [createMon(water.id, 20, { iv: IV })], enemy: [createMon(plant.id, 20, { iv: IV })], rng });
  const jato = MOVES.jato;
  const d1 = b1.damage('player', jato).dmg;
  const d2 = b2.damage('player', jato).dmg;
  ok(d1 > d2 * 3, `água em fogo (${d1}) muito mais que em planta (${d2})`);
  ok(b1.damage('player', jato, { crit: true }).dmg > d1, 'crítico causa mais');
  b1.stages.player.esp = 2;
  ok(b1.damage('player', jato).dmg > d1 * 1.8, 'estágio +2 dobra o dano');
}

{
  // status: queimadura tira vida no fim do turno; imunidade de fogo
  const rng = seeded(3);
  const b = wild(rng, 10, 10);
  b.start();
  b.emon.status = 'qmd';
  const hp0 = b.emon.hp;
  const descanso = b.pmon.moves.findIndex((m) => MOVES[m.id].cat === 'est');
  b.act({ type: 'move', index: descanso >= 0 ? descanso : 0 });
  ok(b.emon.hp < hp0 || b.over, 'queimadura causou dano');
  const fire = SPECIES_LIST.find((s) => s.types.includes('fogo'));
  const b2 = new Battle({ party: [createMon(STARTERS[0], 10, { iv: IV })], enemy: [createMon(fire.id, 10, { iv: IV })], rng });
  const ev = [];
  ok(!b2.tryStatus('enemy', 'qmd', ev, true), 'fera de fogo não se queima');
  ok(b2.tryStatus('enemy', 'son', ev, true) && b2.emon.sleep >= 1 && b2.emon.sleep <= 3, 'adormece 1–3 turnos');
  // dormindo não age
  const hpP = b2.pmon.hp;
  b2.enemyTurn([]);
  ok(b2.pmon.hp === hpP, 'fera dormindo não ataca');
}

{
  // captura: vida baixa e status ajudam; orbe mestre sempre captura
  const m = createMon(SPECIES_LIST.find((s) => s.catch === 45).id, 20, { iv: IV });
  const full = captureRoll(m, 1, () => 0.5).chance;
  m.hp = 1;
  const low = captureRoll(m, 1, () => 0.5).chance;
  m.status = 'son';
  const sleep = captureRoll(m, 1, () => 0.5).chance;
  ok(low > full * 2 && sleep > low, `chance sobe com vida baixa e sono (${full.toFixed(3)} → ${low.toFixed(3)} → ${sleep.toFixed(3)})`);
  const leg = createMon(SPECIES_LIST.find((s) => s.legendary).id, 50, { iv: IV });
  ok(captureRoll(leg, 255, () => 0.99).success, 'orbe mestre nunca falha');
  ok(captureRoll(leg, 1, () => 0.5).chance < 0.05, 'lendária cheia é difícil');
  // no máximo 5 Orbes Grandes: a chance sobe a cada uma e a 5ª nunca falha
  ok(BIG_ORB_GUARANTEE === 5, 'garantia de 5 Orbes Grandes');
  ok(captureRoll(leg, 1.6, () => 0.5, 1).chance >= 0.2, '1ª Orbe Grande tem ao menos 20%');
  ok(captureRoll(leg, 1.6, () => 0.999, 5).success, '5ª Orbe Grande sempre captura (lendária cheia)');
  for (const sp of SPECIES_LIST) {
    const w = createMon(sp.id, 70, { iv: IV });
    if (!captureRoll(w, 1.6, () => 0.999999, 5).success) { ok(false, `${sp.id} escapa da 5ª Orbe Grande`); break; }
  }
  {
    const b = new Battle({ kind: 'wild', party: [createMon(SPECIES_LIST[0].id, 50, { iv: IV })], enemy: [leg], rng: () => 0.999999 });
    let n = 0;
    for (; n < 6 && !b.over; n++) { const ev = []; b.useItem({ item: 'orbegrande' }, ev); }
    ok(b.over === 'caught' && n === 5, `batalha: lendária capturada na ${n}ª Orbe Grande`);
  }
  // pela batalha
  let caught = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const rng = seeded(seed);
    const b = wild(rng, 5, 3);
    b.start();
    b.emon.hp = 1;
    let tries = 0;
    while (!b.over && tries++ < 10) b.act({ type: 'capture', item: 'orbe' });
    if (b.over === 'caught') {
      caught++;
      ok(b.caught === b.emon, 'guarda a fera capturada');
    }
  }
  ok(caught >= 28, `fera fraca com 1 de vida é capturada (${caught}/30)`);
}

{
  // fuga: mais rápido sempre foge; contra domador não foge nem captura
  const rng = seeded(11);
  const b = wild(rng, 40, 3);
  b.start();
  const ev = b.act({ type: 'run' });
  ok(b.over === 'run' && ev.some((e) => e.t === 'end' && e.result === 'run'), 'foge da fera lenta');
  const tr = new Battle({
    party: [createMon(STARTERS[0], 8, { iv: IV })],
    enemy: [createMon(STARTERS[1], 5, { iv: IV }), createMon(STARTERS[2], 5, { iv: IV })],
    kind: 'trainer',
    trainer: { name: 'Domador Téo', prize: 120, lose: 'Você é bom!' },
    rng,
  });
  tr.start();
  tr.act({ type: 'run' });
  ok(!tr.over, 'não foge de domador');
  tr.act({ type: 'capture', item: 'orbe' });
  ok(!tr.over && tr.turn === 0, 'não captura fera de domador');
  // domador envia a próxima fera
  tr.enemy[0].hp = 1;
  let guard = 0;
  let sent = false;
  while (!tr.over && guard++ < 60) {
    if (tr.needs === 'switch') break;
    const idx = tr.pmon.moves.findIndex((m) => MOVES[m.id].cat !== 'est' && m.pp > 0);
    const ev2 = tr.act({ type: 'move', index: idx });
    if (ev2.some((e) => e.t === 'send' && e.side === 'enemy')) sent = true;
  }
  ok(sent, 'domador enviou a segunda fera');
  if (tr.over === 'win') ok(tr.enemy.every((m) => m.hp === 0), 'venceu após derrotar todas');
}

{
  // derrota e troca obrigatória
  const rng = seeded(5);
  const party = [createMon(STARTERS[0], 3, { iv: IV }), createMon(STARTERS[1], 3, { iv: IV })];
  const strong = SPECIES_LIST.find((s) => s.stageIndex === 2 && !s.legendary);
  const b = new Battle({ party, enemy: [createMon(strong.id, 45, { iv: IV })], kind: 'trainer', trainer: { name: 'Mestre' }, rng });
  b.start();
  let guard = 0;
  while (!b.over && guard++ < 30) {
    if (b.needs === 'switch') {
      const i = b.party.findIndex((m) => m.hp > 0);
      const ev = b.chooseSwitch(i);
      ok(ev.some((e) => e.t === 'send'), 'enviou a próxima fera');
      continue;
    }
    b.act({ type: 'move', index: 0 });
  }
  ok(b.over === 'lose', `perde contra fera muito mais forte (${b.over})`);
  ok(party.every((m) => m.hp === 0), 'todas desmaiaram');
}

{
  // sem PP: usa Luta Desesperada
  const rng = seeded(9);
  const b = wild(rng, 10, 10);
  b.start();
  for (const m of b.pmon.moves) m.pp = 0;
  const ev = b.act({ type: 'move', index: -1 });
  ok(ev.some((e) => e.t === 'msg' && /Luta Desesperada/.test(e.text)), 'usa Luta Desesperada sem PP');
}

{
  // itens na batalha
  const rng = seeded(13);
  const b = wild(rng, 10, 2);
  b.start();
  b.pmon.hp = 3;
  b.pmon.status = 'env';
  b.act({ type: 'item', item: 'pocao', target: 0 });
  ok(b.pmon.hp > 3, 'poção curou');
  b.act({ type: 'item', item: 'antidoto', target: 0 });
  ok(b.pmon.status !== 'env', 'antídoto curou o veneno');
  ok(Object.values(ITEMS).every((it) => it.name && it.desc && it.kind), 'itens completos');
}

{
  // simulação longa: nada quebra e os eventos são coerentes
  let errors = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const rng = seeded(seed * 31);
    const pick = () => SPECIES_LIST[Math.floor(rng() * SPECIES_LIST.length)].id;
    const lv = 2 + Math.floor(rng() * 50);
    const party = [createMon(pick(), lv, { rng }), createMon(pick(), lv, { rng }), createMon(pick(), lv, { rng })];
    const enemy = [createMon(pick(), lv, { rng }), createMon(pick(), lv, { rng })];
    const b = new Battle({ party, enemy, kind: rng() < 0.5 ? 'wild' : 'trainer', trainer: { name: 'X', prize: 10 }, rng });
    try {
      b.start();
      let g = 0;
      while (!b.over && g++ < 300) {
        if (b.needs === 'switch') {
          b.chooseSwitch(b.party.findIndex((m) => m.hp > 0));
          continue;
        }
        const r = rng();
        const usable = b.pmon.moves.map((m, i) => (m.pp > 0 ? i : -1)).filter((i) => i >= 0);
        if (r < 0.05) b.act({ type: 'item', item: 'pocao', target: b.pi });
        else if (r < 0.08 && b.kind === 'wild') b.act({ type: 'capture', item: 'orbe' });
        else if (r < 0.1) {
          const other = b.party.findIndex((m, i) => i !== b.pi && m.hp > 0);
          if (other >= 0) b.act({ type: 'switch', index: other });
        } else b.act({ type: 'move', index: usable.length ? usable[Math.floor(rng() * usable.length)] : -1 });
        for (const m of [...party, ...enemy]) if (m.hp < 0 || m.hp > maxHp(m) || Number.isNaN(m.hp)) throw new Error('vida inválida');
      }
      if (!b.over) throw new Error('batalha não terminou');
    } catch (e) {
      errors++;
      if (errors < 4) console.log('seed', seed, e.message);
    }
  }
  ok(errors === 0, `300 batalhas aleatórias sem erro (${errors} erros)`);
}

console.log(`\n${pass} ok, ${fail} falhas`);
process.exit(fail ? 1 : 0);
