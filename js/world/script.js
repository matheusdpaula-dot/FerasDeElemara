// A API `S` que os scripts de história usam (ver docs/API.md). Cada script recebe um S novo.
import { say, ask, askChoice, wait, fade, promptText, toast, esc } from '../ui/ui.js';
import { Audio } from '../engine/audio.js';
import { ITEMS } from '../data/items.js';
import { SPECIES } from '../data/species.js';
import { QUESTS } from '../data/quests.js';
import { createMon, monName } from '../battle/mon.js';
import { openShop, openStorage, showMonCard, hideMonCard } from '../ui/menus.js';
import { DX, DY, OPP } from './world.js';

/** Interrompe o script (por exemplo, depois de perder uma batalha e ir ao Posto). */
export class ScriptAbort extends Error {
  constructor() {
    super('script interrompido');
  }
}

export const SELO_NAMES = { vento: 'Selo do Vento', mare: 'Selo da Maré', geada: 'Selo da Geada', duna: 'Selo da Duna', nevoa: 'Selo da Névoa', brasa: 'Selo da Brasa' };

/** Troca {nome}, {inicial} e {lia_inicial} nas falas. */
export function fillText(game, text) {
  const st = game.state;
  const sp = (id) => (id && SPECIES[id] ? SPECIES[id].name : 'sua fera');
  return String(text)
    .replace(/\{nome\}/g, st.name || 'Ari')
    .replace(/\{inicial\}/g, sp(st.vars.inicial))
    .replace(/\{lia_inicial\}/g, sp(st.vars.lia_inicial));
}

export function itemLabel(id, n = 1) {
  const it = ITEMS[id];
  const name = it ? it.name : id;
  return n > 1 ? `${n}× ${name}` : name;
}

export function makeS(game, ctx = {}) {
  const st = game.state;
  const world = game.world;
  const fill = (t) => (Array.isArray(t) ? t.map((x) => fillText(game, x)) : fillText(game, t));
  const ent = (id) => {
    if (id === 'player' || id == null) return world.player;
    if (typeof id === 'object') return id;
    return world.npc(id);
  };
  const S = {
    get name() {
      return st.name;
    },
    get mapId() {
      return world.map ? world.map.id : null;
    },
    get selos() {
      return st.selos.length;
    },
    get caughtCount() {
      return Object.keys(st.caught).length;
    },
    get seenCount() {
      return Object.keys(st.seen).length;
    },
    get vars() {
      return st.vars;
    },
    get player() {
      const p = world.player;
      return { x: p.x, y: p.y, dir: p.dir };
    },
    get state() {
      return st;
    },
    ctx,
    hooks: game.hooks || {},
    /** Roda outro script aqui dentro (mesmo S). */
    async run(id, arg) {
      const f = game.scripts && game.scripts[id];
      if (f) await f(S, { ...ctx, arg });
    },

    say: (text, who = null) => say(fill(text), who ? fillText(game, who) : null),
    ask: (text, who = null) => ask(fillText(game, text), who),
    choose: (text, options, who = null) => askChoice(fillText(game, text), options.map((o) => fillText(game, o)), who),

    flag: (name) => !!st.flags[name],
    set(name, value = true) {
      if (value === false || value == null) delete st.flags[name];
      else st.flags[name] = value;
      world.refreshNpcs();
    },
    unset(name) {
      delete st.flags[name];
      world.refreshNpcs();
    },

    has: (item, n = 1) => game.hasItem(item, n),
    async give(item, n = 1) {
      game.giveItem(item, n);
      const it = ITEMS[item];
      Audio.jingle('item');
      if (it && it.kind === 'key') await say(`Você recebeu: ${itemLabel(item, n)}! Guardou na bolsa, no bolso dos itens importantes.`);
      else await say(`Você recebeu ${itemLabel(item, n)}!`);
    },
    take: (item, n = 1) => game.takeItem(item, n),

    async giveMon(speciesId, level, opts = {}) {
      const mon = createMon(speciesId, level);
      if (opts.nick) mon.nick = opts.nick;
      game.markSeen(speciesId);
      game.markCaught(speciesId);
      const where = game.addMon(mon);
      Audio.jingle('caught');
      await say(`Você recebeu ${monName(mon)}!`);
      if (where === 'box') await say(`Seu time está cheio, então ${monName(mon)} foi enviado para o Guarda-Cristal.`);
      game.save();
      return mon;
    },

    async money(n) {
      st.money = Math.max(0, st.money + n);
      if (n >= 0) {
        Audio.sfx('buy');
        await say(`Você recebeu ◎${n}!`);
      } else await say(`Você pagou ◎${-n}.`);
    },

    async heal() {
      game.healParty();
    },
    async healCenter() {
      await game.healSequence();
    },

    async battle(trainerId, { canLose = false } = {}) {
      const r = await game.trainerBattle(trainerId, { canLose, fromScript: true });
      if (r === 'lose' && !canLose) {
        await game.blackout();
        throw new ScriptAbort();
      }
      return r;
    },
    async wild(speciesId, level, { canRun = true, bg } = {}) {
      const mon = createMon(speciesId, level);
      const r = await game.wildBattle(mon, { canRun, bg });
      if (r === 'lose') {
        await game.blackout();
        throw new ScriptAbort();
      }
      return r;
    },

    npc: (id) => world.npc(id),
    facePlayer(id) {
      const n = ent(id);
      const p = world.player;
      if (!n || n === p) return;
      const dx = p.x - n.x;
      const dy = p.y - n.y;
      n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    },
    face(id, dir) {
      const e = ent(id);
      if (!e) return;
      if (dir === 'player') return S.facePlayer(id);
      if (typeof dir === 'string' && !DX.hasOwnProperty(dir)) {
        // olhar para outra pessoa
        const o = ent(dir);
        if (!o) return;
        const dx = o.x - e.x;
        const dy = o.y - e.y;
        e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        return;
      }
      e.dir = dir;
    },
    async walk(id, path, speed) {
      const e = ent(id);
      if (!e) return;
      await world.walk(e, path, speed);
    },
    async emote(id, kind = '!', ms) {
      const e = ent(id);
      if (!e) return;
      await world.emote(e, kind, ms);
    },
    hideNpc(id) {
      world.hidden.add(id);
      world.refreshNpcs();
    },
    showNpc(id) {
      world.hidden.delete(id);
      world.refreshNpcs();
    },
    async pushBack() {
      const p = world.player;
      const back = OPP[p.dir];
      const nx = p.x + DX[back];
      const ny = p.y + DY[back];
      if (!world.inBounds(nx, ny) || world.occupied(nx, ny, p)) return;
      const keep = p.dir;
      p.scripted = true;
      await new Promise((r) => {
        p.done = r;
        world.startMove(p, nx, ny, 0.24);
      });
      p.dir = keep;
      p.scripted = false;
    },
    async warp(mapId, x, y, dir) {
      await game.warp(mapId, x, y, dir, { fromScript: true });
    },
    fade: (out, ms) => fade(out, ms),
    wait: (ms) => wait(ms),
    music(track) {
      if (track) Audio.play(track);
      else Audio.stop();
    },
    sfx: (name) => Audio.sfx(name),
    async jingle(name) {
      const ms = Audio.jingle(name) || 0;
      await wait(ms);
    },
    async shop(tier) {
      await openShop(game, tier || (ctx.npc && ctx.npc.shop) || 'basico');
    },
    async storage() {
      await openStorage(game);
    },
    async selo(id) {
      const name = SELO_NAMES[id] || `Selo ${id}`;
      if (!st.selos.includes(id)) st.selos.push(id);
      st.flags[`selo_${id}`] = true;
      const ms = Audio.jingle('selo') || 0;
      await say(`${st.name} recebeu o ${name}!`);
      if (ms) await wait(Math.max(0, ms - 1500));
      if (st.selos.length === 1 && !st.quests.q_selos) S.quest('q_selos', 'ativa');
      if (st.selos.length >= 6 && st.quests.q_selos !== 'feita') S.quest('q_selos', 'feita');
      world.refreshNpcs();
      game.save();
    },
    quest(id, status = 'ativa') {
      const prev = st.quests[id];
      if (prev === status || (prev === 'feita' && status === 'ativa')) return;
      st.quests[id] = status;
      const q = QUESTS[id];
      const title = q ? q.title : id;
      if (status === 'feita') {
        Audio.sfx('level');
        toast(`✔ Missão concluída: ${title}`, 2400);
      } else {
        Audio.sfx('select');
        toast(`★ Nova missão: ${title}`, 2400);
      }
    },
    async showMon(speciesId, caption) {
      game.markSeen(speciesId);
      showMonCard(speciesId, { caption: caption ? fillText(game, caption) : '' });
      await wait(350);
    },
    hideMon() {
      hideMonCard();
    },
    credits: () => game.credits(),
    async askName() {
      let name = '';
      while (!name) name = (await promptText('Qual é o seu nome?', '', 10)).trim();
      st.name = name;
      return name;
    },
    esc,
  };
  return S;
}
