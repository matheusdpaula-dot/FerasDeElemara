// Confere se as partes se encaixam: mapas ↔ scripts ↔ domadores ↔ itens ↔ espécies ↔ missões,
// e roda cada script de história com um S de mentira para pegar erros de digitação e chamadas erradas.
// Uso: node tests/integration.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ALL_NEW, CREATOR_FLAG } from '../js/data/legends.js';
import { MAPS } from '../js/world/maps.js';
import { SCRIPTS } from '../js/world/story/index.js';
import { TRAINERS } from '../js/world/trainers.js';
import { QUESTS } from '../js/data/quests.js';
import { LOOKS } from '../js/art/sprites.js';
import { SPECIES } from '../js/data/species.js';
import { ITEMS } from '../js/data/items.js';
import { LEGEND } from '../js/art/tiles.js';
import { TRACK_NAMES } from '../js/engine/audio.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let ok = 0;
const fails = [];
const warns = [];
const check = (cond, msg) => (cond ? ok++ : fails.push(msg));
const warn = (msg) => warns.push(msg);
const ID = /^[a-z0-9_]+$/;
const SELOS = ['vento', 'mare', 'geada', 'duna', 'nevoa', 'brasa'];
const JINGLES = ['victory', 'heal', 'item', 'selo', 'evolve', 'caught'];
const BGS = ['grass', 'forest', 'beach', 'cave', 'mountain', 'snow', 'desert', 'ruins', 'swamp', 'volcano', 'inside', 'temple'];
const lookOk = (l) => !l || LOOKS[l] || (String(l).startsWith('mon:') && SPECIES[l.slice(4)]) || l === 'none';

// ------------------------------------------------------------------ mapas
const usedScripts = new Set();
const usedTrainers = new Set();
for (const m of Object.values(MAPS)) {
  check(!m.music || TRACK_NAMES.includes(m.music), `${m.id}: música desconhecida ${m.music}`);
  check(!m.bg || BGS.includes(m.bg), `${m.id}: fundo de batalha desconhecido ${m.bg}`);
  if (m.onEnter) {
    usedScripts.add(m.onEnter);
    check(!!SCRIPTS[m.onEnter], `${m.id}: onEnter ${m.onEnter} sem script`);
  }
  for (const n of m.npcs) {
    check(lookOk(n.look), `${m.id}: pessoa ${n.id} com visual desconhecido ${n.look}`);
    check(!!n.id, `${m.id}: pessoa sem id em ${n.x},${n.y}`);
    if (n.trainer) {
      usedTrainers.add(n.trainer);
      check(!!TRAINERS[n.trainer], `${m.id}: domador ${n.trainer} não existe em trainers.js`);
    }
    for (const key of ['talk', 'script']) {
      const t = n[key];
      if (typeof t === 'string' && ID.test(t)) {
        usedScripts.add(t);
        check(!!SCRIPTS[t], `${m.id}: pessoa ${n.id} fala com script ${t}, que não existe`);
      }
    }
    if (!n.trainer && !n.talk && !n.script) warn(`${m.id}: pessoa ${n.id} não diz nada`);
  }
  for (const t of m.triggers) {
    usedScripts.add(t.script);
    check(!!SCRIPTS[t.script], `${m.id}: gatilho ${t.script} sem script`);
  }
  for (const s of m.signs) {
    if (s.script) {
      usedScripts.add(s.script);
      check(!!SCRIPTS[s.script], `${m.id}: examinar ${s.x},${s.y} chama ${s.script}, que não existe`);
    }
  }
  for (const it of m.items) check(!!ITEMS[it.item], `${m.id}: item ${it.item} não existe`);
  for (const [kind, table] of Object.entries(m.enc || {})) {
    if (kind === 'rate') continue;
    for (const e of table) {
      check(!!SPECIES[e[0]], `${m.id}: encontro com espécie desconhecida ${e[0]}`);
      check(e[1] >= 1 && e[2] >= e[1] && e[2] <= 70, `${m.id}: níveis inválidos ${e}`);
    }
  }
}

// ------------------------------------------------------------------ domadores e missões
for (const [id, t] of Object.entries(TRAINERS)) {
  check(!!t.name, `domador ${id} sem nome`);
  check(!!LOOKS[t.look], `domador ${id}: visual ${t.look} não existe`);
  check(Array.isArray(t.team) && t.team.length >= 1 && t.team.length <= 6, `domador ${id}: time inválido`);
  for (const [sp, lv] of t.team || []) {
    check(sp === '@lia' || !!SPECIES[sp], `domador ${id}: espécie ${sp} não existe`);
    check(lv >= 2 && lv <= 70, `domador ${id}: nível ${lv}`);
  }
  check(typeof t.prize === 'number', `domador ${id} sem prêmio`);
  check(!t.music || TRACK_NAMES.includes(t.music), `domador ${id}: música ${t.music}`);
  check(!t.bg || BGS.includes(t.bg), `domador ${id}: fundo ${t.bg}`);
}
for (const [id, q] of Object.entries(QUESTS)) check(q.title && q.desc && q.done, `missão ${id} incompleta`);

// ------------------------------------------------------------------ código dos scripts (chamadas com ids)
const storyDir = path.join(root, 'js/world/story');
const src = readdirSync(storyDir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => [f, readFileSync(path.join(storyDir, f), 'utf8')]);
const setFlags = new Set();
const readFlags = new Set();
for (const m of Object.values(MAPS)) {
  for (const list of [m.npcs, m.triggers, m.signs]) {
    for (const x of list) [].concat(x.if || []).forEach((c) => readFlags.add(String(c).replace(/^!/, '')));
  }
}
for (const [file, code] of src) {
  const each = (re, fn) => {
    for (const mm of code.matchAll(re)) fn(mm[1], mm);
  };
  each(/S\.battle\(\s*'([^']+)'/g, (id) => {
    usedTrainers.add(id);
    check(!!TRAINERS[id], `${file}: S.battle('${id}') — domador não existe`);
  });
  each(/S\.(?:give|take|has)\(\s*'([^']+)'/g, (id) => check(!!ITEMS[id], `${file}: item '${id}' não existe`));
  each(/S\.(?:giveMon|wild|showMon)\(\s*'([^']+)'/g, (id) => check(!!SPECIES[id], `${file}: espécie '${id}' não existe`));
  each(/S\.quest\(\s*'([^']+)'/g, (id) => check(!!QUESTS[id], `${file}: missão '${id}' não existe`));
  each(/S\.selo\(\s*'([^']+)'/g, (id) => check(SELOS.includes(id), `${file}: selo '${id}' não existe`));
  each(/S\.music\(\s*'([^']+)'/g, (id) => check(TRACK_NAMES.includes(id), `${file}: música '${id}' não existe`));
  each(/S\.jingle\(\s*'([^']+)'/g, (id) => check(JINGLES.includes(id), `${file}: jingle '${id}' não existe`));
  each(/S\.warp\(\s*'([^']+)'\s*,\s*(\d+)\s*,\s*(\d+)/g, (id, mm) => {
    const m = MAPS[id];
    check(!!m, `${file}: S.warp para mapa inexistente ${id}`);
    if (m) {
      const ch = m.rows[+mm[3]] && m.rows[+mm[3]][+mm[2]];
      check(ch && LEGEND[ch] && LEGEND[ch].walk, `${file}: S.warp('${id}', ${mm[2]}, ${mm[3]}) cai em lugar que não dá para andar`);
    }
  });
  each(/S\.set\(\s*'([^']+)'/g, (id) => setFlags.add(id));
  each(/S\.flag\(\s*'([^']+)'/g, (id) => readFlags.add(id));
  each(/S\.(?:run)\(\s*'([^']+)'/g, (id) => check(!!SCRIPTS[id], `${file}: S.run('${id}') sem script`));
}
// lendas novas: js/world/story/legends.js liga S.set(l.id) e a flag da lenda criadora a partir dos dados
for (const l of ALL_NEW) setFlags.add(l.id);
setFlags.add(CREATOR_FLAG);
for (const f of readFlags) {
  if (/^selo_/.test(f) || /^bestiario_/.test(f)) continue;
  if (!setFlags.has(f)) warn(`a flag '${f}' é lida mas nunca é ligada por S.set`);
}
for (const id of Object.keys(TRAINERS)) if (!usedTrainers.has(id)) warn(`domador ${id} não aparece em nenhum mapa nem script`);

// ------------------------------------------------------------------ rodar cada script com um S de mentira
const PH = /\{(?!nome\}|inicial\}|lia_inicial\})[^}]*\}/;
function fakeS(flags, mapId, log) {
  let calls = 0;
  const vars = { inicial: 'fagulim', lia_inicial: 'gotinho' };
  const bag = {};
  const tick = (what) => {
    if (++calls > 600) throw new Error('script parece estar em laço infinito');
    log.push(what);
  };
  const text = (t, where) => {
    for (const x of [].concat(t)) {
      if (typeof x !== 'string') throw new Error(`${where}: fala não é texto (${typeof x})`);
      if (PH.test(x)) throw new Error(`${where}: marcador desconhecido em “${x.slice(0, 60)}”`);
      if (!x.trim()) throw new Error(`${where}: fala vazia`);
    }
  };
  const ent = (id) => ({ id, x: 5, y: 5, dir: 'down', name: 'Fulano', shop: 'basico' });
  let askN = 0;
  return {
    name: 'Ari',
    mapId,
    selos: 3,
    caughtCount: 30,
    seenCount: 50,
    vars,
    player: { x: 5, y: 6, dir: 'up' },
    hooks: {},
    say: async (t, who) => (tick('say'), text(t, 'say'), who != null && typeof who !== 'string' && (() => { throw new Error('who não é texto'); })()),
    ask: async (t) => (tick('ask'), text(t, 'ask'), askN++ % 2 === 0),
    choose: async (t, opts) => {
      tick('choose');
      text(t, 'choose');
      if (!Array.isArray(opts) || !opts.length) throw new Error('choose sem opções');
      text(opts, 'opção');
      return 0;
    },
    flag: (f) => !!flags[f],
    set: (f, v = true) => (tick('set'), (flags[f] = v)),
    unset: (f) => delete flags[f],
    has: (it) => {
      if (!ITEMS[it]) throw new Error(`S.has item desconhecido ${it}`);
      return !!bag[it] || !!flags.__allItems;
    },
    give: async (it, n = 1) => {
      tick('give');
      if (!ITEMS[it]) throw new Error(`S.give item desconhecido ${it}`);
      bag[it] = (bag[it] || 0) + n;
    },
    take: (it) => {
      if (!ITEMS[it]) throw new Error(`S.take item desconhecido ${it}`);
      return true;
    },
    giveMon: async (sp, lv) => {
      tick('giveMon');
      if (!SPECIES[sp]) throw new Error(`giveMon espécie desconhecida ${sp}`);
      if (!(lv >= 1 && lv <= 70)) throw new Error(`giveMon nível ${lv}`);
      return { species: sp, level: lv, nick: null };
    },
    money: async (n) => {
      tick('money');
      if (typeof n !== 'number' || Number.isNaN(n)) throw new Error('money sem número');
    },
    heal: async () => tick('heal'),
    healCenter: async () => tick('healCenter'),
    battle: async (id, o) => {
      tick('battle');
      if (!TRAINERS[id]) throw new Error(`battle domador desconhecido ${id}`);
      return 'win';
    },
    wild: async (sp, lv) => {
      tick('wild');
      if (!SPECIES[sp]) throw new Error(`wild espécie desconhecida ${sp}`);
      return 'caught';
    },
    npc: (id) => ent(id),
    facePlayer: () => tick('face'),
    face: () => tick('face'),
    walk: async (id, p) => {
      tick('walk');
      if (typeof p !== 'string' && !Array.isArray(p)) throw new Error('walk sem caminho');
      if (typeof p === 'string' && /[^UDLR\s]/i.test(p)) throw new Error(`walk caminho inválido ${p}`);
    },
    emote: async (id, k) => {
      tick('emote');
      if (k && !['!', '?', '♥', '…'].includes(k)) throw new Error(`emote desconhecido ${k}`);
    },
    hideNpc: () => tick('hide'),
    showNpc: () => tick('show'),
    pushBack: async () => tick('pushBack'),
    warp: async (m, x, y) => {
      tick('warp');
      if (!MAPS[m]) throw new Error(`warp para mapa inexistente ${m}`);
    },
    fade: async () => tick('fade'),
    wait: async () => tick('wait'),
    music: (t) => {
      if (t && !TRACK_NAMES.includes(t)) throw new Error(`música desconhecida ${t}`);
    },
    sfx: () => {},
    jingle: async (j) => {
      if (!JINGLES.includes(j)) throw new Error(`jingle desconhecido ${j}`);
    },
    shop: async () => tick('shop'),
    storage: async () => tick('storage'),
    selo: async (id) => {
      tick('selo');
      if (!SELOS.includes(id)) throw new Error(`selo desconhecido ${id}`);
      flags[`selo_${id}`] = true;
    },
    quest: (id, st) => {
      if (!QUESTS[id]) throw new Error(`missão desconhecida ${id}`);
      if (st && !['ativa', 'feita'].includes(st)) throw new Error(`estado de missão ${st}`);
    },
    showMon: async (sp) => {
      if (!SPECIES[sp]) throw new Error(`showMon espécie desconhecida ${sp}`);
    },
    hideMon: () => {},
    credits: async () => tick('credits'),
    askName: async () => 'Ari',
    run: async () => {},
    esc: (s) => s,
  };
}

// cada script roda em três situações: começo do jogo, meio (flags ligadas pelo próprio script) e fim de jogo
const allFlags = {};
for (const f of [...setFlags, ...readFlags]) allFlags[f] = true;
for (const [id, fn] of Object.entries(SCRIPTS)) {
  check(typeof fn === 'function', `script ${id} não é função`);
  const mapGuess = Object.values(MAPS).find((m) => m.npcs.some((n) => n.talk === id) || m.triggers.some((t) => t.script === id))?.id || 'aurora';
  for (const [label, flags] of [
    ['começo', {}],
    ['fim', { ...allFlags, __allItems: true }],
  ]) {
    for (const arg of [undefined, 0, 1, 2]) {
      if (arg !== undefined && id !== 'inicial_mesa') continue;
      const log = [];
      const S = fakeS({ ...flags }, mapGuess, log);
      try {
        await fn(S, { npc: { id: 'x', name: 'Fulano', x: 5, y: 5, dir: 'down', shop: 'basico' }, arg, mapId: mapGuess });
        ok++;
        // segunda vez seguida (o jogador fala de novo) também não pode quebrar
        await fn(S, { npc: { id: 'x', name: 'Fulano', x: 5, y: 5, dir: 'down', shop: 'basico' }, arg, mapId: mapGuess });
        ok++;
      } catch (e) {
        fails.push(`script ${id} (${label}${arg !== undefined ? ', arg ' + arg : ''}): ${e.message}`);
      }
    }
  }
}

// ids que o roteiro promete
const promised = readFileSync(path.join(root, 'docs/ROTEIRO.md'), 'utf8');
const section = (promised.split('## Ids já usados')[1] || '').split('## Região 3')[0];
for (const mm of section.matchAll(/`([a-z][a-z0-9_]+)`/g)) {
  const id = mm[1];
  if (/^selo_/.test(id) || MAPS[id] || TRAINERS[id] || QUESTS[id] || ITEMS[id] || SPECIES[id] || /^(torre\d|torreN|q_)/.test(id)) continue;
  if (['inicial', 'campeao', 'mestre', 'mestre_lado', 'ruinas_ok', 'duna_volta', 'eclipse_derrotado', 'iris_forja_visto', 'torre_liberada', 'forja_porta_ok', 'rasgo2', 'lia1', 'lia4', 'selo_duna', 'selo_nevoa', 'terravox', 'voltempest', 'solarion', 'abismara'].includes(id)) continue;
  if (usedScripts.has(id) || SCRIPTS[id]) continue;
  warn(`o roteiro cita '${id}', que não é script, mapa, domador nem item`);
}
for (const id of usedScripts) check(!!SCRIPTS[id], `script ${id} usado mas não existe`);

console.log(`${ok} ok, ${fails.length} falhas, ${warns.length} avisos`);
for (const w of warns.slice(0, 60)) console.log('  aviso:', w);
if (warns.length > 60) console.log(`  … e mais ${warns.length - 60} avisos`);
for (const f of fails) console.log('  FALHA:', f);
process.exit(fails.length ? 1 : 0);
