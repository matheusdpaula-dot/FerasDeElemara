// Feras de Elemara — o núcleo: liga o mundo, os scripts, as batalhas, os menus e o salvamento.
import { setupInput, Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { newState, hasSave, loadSave, writeSave, deleteSave, exportSave, parseSaveCode } from './engine/save.js';
import { prewarm } from './art/gfx.js';
import { unlockOutfits } from './data/outfits.js';
import { NEW_LEGENDS, legendAwake, creatorReady, CREATOR_FLAG } from './data/legends.js';
import { rodFor, rollFish, fishedCount, syncRodItem } from './data/rods.js';
import { World, DX, DY } from './world/world.js';
import { MAPS, edgeDestination } from './world/maps.js';
import { LEGEND } from './art/tiles.js';
import { SCRIPTS, HOOKS } from './world/story/index.js';
import { makeS, ScriptAbort, fillText, itemLabel, SELO_NAMES } from './world/script.js';
import { TRAINERS } from './world/trainers.js';
import { runBattle } from './ui/battle.js';
import { openStartMenu, hideMonCard } from './ui/menus.js';
import { say, ask, choose, fade, banner, wait, setTextSpeed, closeDialog, esc, toast, saveCodePanel } from './ui/ui.js';
import { createMon, healMon, maxHp, monName } from './battle/mon.js';
import { SPECIES } from './data/species.js';
import { ITEMS } from './data/items.js';
import { creatureSVG } from './art/creatures.js';
import { healAnimation } from './ui/healfx.js';

const $ = (s) => document.querySelector(s);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function weighted(table) {
  const total = table.reduce((s, e) => s + (e[3] ?? 1), 0);
  let r = Math.random() * total;
  for (const e of table) {
    r -= e[3] ?? 1;
    if (r < 0) return e;
  }
  return table[table.length - 1];
}
const SHOW_NAME = new Set(['town', 'route', 'cave']);

class Game {
  constructor() {
    this.state = null;
    this.lock = 0;
    this.scripts = SCRIPTS;
    this.hooks = HOOKS;
    this.canvas = $('#world');
    this.world = new World(this, this.canvas);
    const fit = () => this.world.fit();
    fit();
    addEventListener('resize', fit);
    addEventListener('orientationchange', () => setTimeout(fit, 250));
    if (window.ResizeObserver) new ResizeObserver(fit).observe(this.canvas.parentElement);
    this.mapMusic = 'town';
    this.pendingWarp = null;
    this.trainers = TRAINERS;
    this.maps = MAPS;
  }

  get locked() {
    return this.lock > 0 || !this.state || !this.world.map;
  }

  // ------------------------------------------------------------------ estado

  check(cond) {
    if (cond == null || cond === '') return true;
    if (Array.isArray(cond)) return cond.every((c) => this.check(c));
    if (typeof cond === 'function') return !!cond(this.state);
    const neg = cond.startsWith('!');
    const name = neg ? cond.slice(1) : cond;
    const v = !!this.state.flags[name];
    return neg ? !v : v;
  }

  save() {
    if (!this.state) return false;
    const p = this.world.player;
    if (p && this.world.map) {
      this.state.map = this.world.map.id;
      this.state.x = p.x;
      this.state.y = p.y;
      this.state.dir = p.dir;
    }
    this.state.time = Math.floor(this.state.time);
    syncRodItem(this.state);
    this.announceOutfits();
    this.announceLegends();
    return writeSave(this.state);
  }

  /** Lendas esquecidas despertando (e a lenda criadora): abre a missão e avisa com um balão. */
  announceLegends() {
    const st = this.state;
    const q = st.quests || (st.quests = {});
    let text = null;
    if (!q.q_lendas2 && NEW_LEGENDS.some((l) => legendAwake(st, l))) {
      q.q_lendas2 = 'ativa';
      text = '★ Nova missão: Lendas esquecidas! Algo despertou em Elemara…';
    }
    if (creatorReady(st)) st.flags[CREATOR_FLAG] = true;
    if (!q.q_criador && creatorReady(st)) {
      q.q_criador = 'ativa';
      text = '★ Nova missão: A lenda criadora! Volte para Vila Aurora.';
    }
    if (text) setTimeout(() => { Audio.sfx('level'); toast(text, 3600); }, 1400);
  }

  /** Mostra o código do jogo salvo para copiar (Opções → Cópia do save). */
  async backupSave() {
    if (this.state) this.save();
    const st = this.state || loadSave();
    if (!st) return say('Ainda não há jogo salvo neste aparelho.');
    await saveCodePanel('export', exportSave(st));
  }

  /** Pede um código de save e, se for válido, troca o jogo deste aparelho por ele (recarrega a página). */
  async restoreSave() {
    const code = await saveCodePanel('import');
    if (code == null) return false;
    const st = parseSaveCode(code);
    if (!st) {
      await say('Esse código não é um save de Feras de Elemara. Confira se copiou o código inteiro.');
      return false;
    }
    const sub = `${st.name || 'sem nome'} · ${st.selos.length} selos · ${st.party.length} feras no time`;
    if (!(await ask(`Carregar este jogo? (${sub}) O jogo salvo atual deste aparelho será trocado.`))) return false;
    this.state = null; // não deixa o jogo atual se gravar por cima
    writeSave(st);
    toast('✔ Save carregado! Abrindo o jogo…', 1500);
    await wait(900);
    location.reload();
    return true;
  }

  /** Roupas novas conquistadas (templos, nível das feras, conquistas): avisa com um balão. */
  announceOutfits() {
    const fresh = unlockOutfits(this.state);
    if (!fresh.length) return;
    const names = fresh.map((o) => o.name);
    const text = names.length === 1 ? `👕 Roupa nova: ${names[0]}! Menu → Roupas.` : `👕 ${names.length} roupas novas! Veja em Menu → Roupas.`;
    setTimeout(() => {
      Audio.sfx('level');
      toast(text, 3200);
    }, 900);
  }

  healParty() {
    for (const m of this.state.party) healMon(m);
  }

  /** Depois de cada vitória, as feras do time voltam com vida e energia cheias (e sem problemas de estado). */
  healAfterWin() {
    if (!this.state.party.length) return;
    this.healParty();
    setTimeout(() => toast('✚ Vitória! Vida e energia das suas feras recuperadas.', 2000), 350);
  }

  addMon(mon) {
    if (this.state.party.length < 6) {
      this.state.party.push(mon);
      return 'party';
    }
    this.state.box.push(mon);
    return 'box';
  }

  markSeen(id) {
    this.state.seen[id] = true;
  }
  markCaught(id) {
    this.state.seen[id] = true;
    this.state.caught[id] = true;
  }
  giveItem(id, n = 1) {
    this.state.bag[id] = (this.state.bag[id] || 0) + n;
  }
  takeItem(id, n = 1) {
    if ((this.state.bag[id] || 0) < n) return false;
    this.state.bag[id] -= n;
    if (this.state.bag[id] <= 0) delete this.state.bag[id];
    return true;
  }
  hasItem(id, n = 1) {
    return (this.state.bag[id] || 0) >= n;
  }
  leadLevel() {
    const m = this.state.party.find((x) => x.hp > 0) || this.state.party[0];
    return m ? m.level : 1;
  }
  livingParty() {
    return this.state.party.some((m) => m.hp > 0);
  }

  applyOptions() {
    const o = this.state ? this.state.options : newState().options;
    setTextSpeed(o.textSpeed);
    Audio.setMusic(o.music);
    Audio.setSfx(o.sfx);
  }

  // ------------------------------------------------------------------ mapas

  enterMap(id, x, y, dir) {
    const prev = this.world.map;
    this.world.load(id, x, y, dir || (this.world.player && this.world.player.dir) || 'down');
    const m = this.world.map;
    this.state.map = id;
    this.state.x = x;
    this.state.y = y;
    if (m.music) this.mapMusic = m.music;
    Audio.play(this.mapMusic);
    if (m.healPoint) this.state.heal = { map: id, x, y };
    if (SHOW_NAME.has(m.type) && (!prev || prev.name !== m.name)) banner(m.name);
    // prepara os retratos 3D do time e das feras daqui (sem travar a abertura das batalhas)
    try {
      const want = this.state.party.map((x) => ({ id: x.species, back: true }));
      for (const list of Object.values(m.enc || {})) if (Array.isArray(list)) for (const e of list) want.push({ id: e[0] });
      prewarm(want);
    } catch {}
  }

  restoreMusic() {
    Audio.play(this.mapMusic);
  }

  async warp(to, x, y, dir, opts = {}) {
    this.lock++;
    try {
      if (opts.sound !== false) Audio.sfx('door');
      await fade(true, 220);
      this.enterMap(to, x, y, dir);
      await wait(60);
      await fade(false, 220);
    } finally {
      this.lock--;
    }
    this.save();
    if (!opts.fromScript) await this.afterArrive();
  }

  async afterArrive() {
    const m = this.world.map;
    if (m.onEnter) await this.runScript(m.onEnter);
    if (!this.locked) this.checkTrainers();
  }

  edgeWarp(side, edge, nx, ny) {
    const d = edgeDestination(this.world.map, side, nx, ny);
    if (!d) return this.world.bump();
    const dir = this.world.player.dir;
    this.enterMap(d.map, d.x, d.y, dir);
    const p = this.world.player;
    // entra andando a partir da borda, sem corte
    p.x = d.x - DX[dir];
    p.y = d.y - DY[dir];
    p.px = p.x * 16;
    p.py = p.y * 16;
    this.world.startMove(p, d.x, d.y, Input.isHeld('b') ? 0.13 : 0.24);
    if (this.world.map.onEnter) this.runScript(this.world.map.onEnter);
  }

  onPlayerStep() {
    const w = this.world;
    const p = w.player;
    const m = w.map;
    if (p.scripted || this.lock) return;
    const st = this.state;
    st.steps++;
    const warp = m.warps.find((wp) => wp.x === p.x && wp.y === p.y);
    if (warp) {
      this.warp(warp.to, warp.tx, warp.ty, warp.dir);
      return;
    }
    if (st.repel > 0) {
      st.repel--;
      if (st.repel === 0) {
        this.lockWhile(() => say('O efeito do Repelente acabou. As feras selvagens voltaram a farejar por aí.'));
        return;
      }
    }
    const trig = (m.triggers || []).find((t) => t.tiles.some(([x, y]) => x === p.x && y === p.y) && this.check(t.if));
    if (trig) {
      this.runScript(trig.script, { arg: trig.arg });
      return;
    }
    if (this.checkTrainers()) return;
    const def = LEGEND[m.rows[p.y][p.x]];
    if (def && def.enc && m.enc && this.livingParty()) this.tryEncounter(def.enc);
  }

  async lockWhile(fn) {
    this.lock++;
    try {
      return await fn();
    } finally {
      this.lock--;
    }
  }

  // ------------------------------------------------------------------ scripts

  async runScript(id, ctx = {}) {
    const f = this.scripts[id];
    const npc = ctx.npc || null;
    if (!f) {
      console.warn('script não encontrado:', id);
      if (npc && npc.name) await this.lockWhile(() => say('…', npc.name));
      return;
    }
    this.lock++;
    const S = makeS(this, { npc, arg: ctx.arg, mapId: this.world.map ? this.world.map.id : null });
    try {
      await f(S, S.ctx);
    } catch (e) {
      if (!(e instanceof ScriptAbort)) console.error(`erro no script ${id}:`, e);
    } finally {
      this.lock--;
      closeDialog();
      if (this.world.map) this.world.refreshNpcs();
    }
    if (this.world.map) this.save();
  }

  // ------------------------------------------------------------------ conversar e examinar

  async interact() {
    const w = this.world;
    const p = w.player;
    const f = w.facing(p);
    const fol = w.follower;
    if (fol && !w.followerHidden() && fol.x === f.x && fol.y === f.y && !fol.moving) return this.talkFollower(fol);
    let npc = w.npcs.find((n) => n.x === f.x && n.y === f.y);
    if (!npc) {
      const ch = w.charAt(f.x, f.y);
      if (ch && LEGEND[ch] && LEGEND[ch].counter) {
        const f2 = { x: f.x + DX[p.dir], y: f.y + DY[p.dir] };
        npc = w.npcs.find((n) => n.x === f2.x && n.y === f2.y);
      }
    }
    if (npc) return this.talkTo(npc);
    const sign = (w.map.signs || []).find((s) => s.x === f.x && s.y === f.y && this.check(s.if));
    if (sign) {
      if (sign.script) return this.runScript(sign.script, { arg: sign.arg });
      Audio.sfx('blip');
      return this.lockWhile(() => say(fillText(this, sign.text)));
    }
    const item = (w.map.items || []).find((it) => it.x === f.x && it.y === f.y && !this.state.taken[it.id]);
    if (item) return this.pickItem(item);
    const ch = w.charAt(f.x, f.y);
    if (ch && LEGEND[ch] && LEGEND[ch].water) return this.fish();
  }

  /** Conversa com a fera acompanhante: ela olha para você e reage conforme a vida e o lugar. */
  talkFollower(fol) {
    const mon = this.state.party.find((m) => m.uid === fol.uid);
    if (!mon) return;
    const p = this.world.player;
    fol.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir];
    if (fol.dir === 'left' || fol.dir === 'right') fol.face = fol.dir;
    const name = monName(mon);
    const sp = SPECIES[mon.species];
    const hpK = mon.hp / Math.max(1, maxHp(mon));
    const map = this.world.map;
    let lines;
    if (mon.hp <= 0) lines = [`${name} está desmaiado, mas quis vir junto mesmo assim. Que tal passar num Posto de Cura?`];
    else if (hpK < 0.35) lines = [`${name} está cansado e se encosta em você…`, `${name} solta um gemidinho. Precisa descansar.`];
    else if (mon.status) lines = [`${name} não parece muito bem. Será que está com algum problema de saúde?`];
    else {
      lines = [
        `${name} pula de alegria ao te ver!`,
        `${name} esfrega a cabeça na sua perna.`,
        `${name} olha em volta, curioso com tudo.`,
        `${name} está animado para a próxima aventura!`,
        `${name} fareja o ar… parece que tem feras selvagens por perto.`,
      ];
      if (map.type === 'cave') lines.push(`${name} fica bem pertinho de você no escuro.`);
      if (map.type === 'inside') lines.push(`${name} está tentando não derrubar nada aqui dentro.`);
      if (sp && sp.types.includes('fogo')) lines.push(`${name} solta uma faísca de felicidade. Cuidado com o tapete!`);
      if (sp && sp.types.includes('agua')) lines.push(`${name} te dá um borrifo de água de brincadeira.`);
      if (sp && sp.plan === 'bird') lines.push(`${name} dá uma voltinha no ar e pousa no seu ombro.`);
      if (mon.level >= 50) lines.push(`${name} estufa o peito, cheio de confiança.`);
    }
    Audio.sfx('blip');
    return this.lockWhile(() => say(lines[Math.floor(Math.random() * lines.length)]));
  }

  faceEachOther(npc) {
    const p = this.world.player;
    const dx = p.x - npc.x;
    const dy = p.y - npc.y;
    npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[npc.dir];
  }

  async talkTo(npc) {
    const def = npc.def;
    if (!def.noturn) {
      const p = this.world.player;
      const dx = p.x - npc.x;
      const dy = p.y - npc.y;
      npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    }
    Audio.sfx('blip');
    if (def.trainer && !this.state.defeated[def.trainer]) return this.trainerEncounter(npc, false);
    if (def.trainer && !def.talk) {
      const t = TRAINERS[def.trainer];
      return this.lockWhile(() => say(fillText(this, (t && (t.after || t.lose)) || '…'), (t && t.name) || def.name));
    }
    const talk = def.talk || def.script;
    if (typeof talk === 'string' && this.scripts[talk]) return this.runScript(talk, { npc, arg: def.arg });
    if (talk) {
      const text = Array.isArray(talk) ? talk.map((t) => fillText(this, t)) : fillText(this, talk);
      return this.lockWhile(() => say(text, def.name));
    }
    return this.lockWhile(() => say('…', def.name));
  }

  async pickItem(it) {
    await this.lockWhile(async () => {
      this.state.taken[it.id] = true;
      const n = it.n || 1;
      this.giveItem(it.item, n);
      Audio.jingle('item');
      await say(`Você encontrou ${itemLabel(it.item, n)}!`);
      const def = ITEMS[it.item];
      if (def && def.kind === 'key') await say(`Guardou ${def.name} no bolso dos itens importantes.`);
    });
    this.save();
  }

  async fish() {
    if (!this.hasItem('vara')) return;
    const table = this.world.map.enc && this.world.map.enc.fish;
    const rod = rodFor(this.state);
    const p = this.world.player;
    this.lock++;
    let hooked = null;
    let catchInfo = null;
    try {
      // a vara aparece na mão e a linha vai até a água à frente
      p.fishing = { rod: rod.lv, t: 0, bite: false };
      await say(`${this.state.name} lançou a ${rod.name}…`);
      if (!table || !table.length) {
        await say('Nenhuma fera parece morar nesta água. Só um peixinho comum, que deu tchau.');
        return;
      }
      await wait(500 + Math.random() * (1300 - rod.lv * 150));
      if (Math.random() < rod.miss) {
        const misses = [
          'Nada mordeu a isca… Só veio uma bota velha. Melhor devolver.',
          'Nada… A isca voltou intacta, meio ofendida.',
          'Escapou! Era grande. Pelo menos foi isso que você vai contar para todo mundo.',
        ];
        await say(misses[Math.floor(Math.random() * misses.length)]);
        return;
      }
      p.fishing.bite = true;
      this.world.emote(p, '!', 900);
      Audio.sfx('alert');
      catchInfo = rollFish(table, rod);
      await say(catchInfo.rare ? 'Uau! A vara envergou toda… é uma fera rara!' : 'Opa! Alguma coisa mordeu a isca!');
      hooked = createMon(catchInfo.species, catchInfo.level);
    } finally {
      p.fishing = null;
      this.lock--;
    }
    if (!hooked) return;
    const r = await this.wildFlow(hooked, 'beach');
    if (r === 'win' || r === 'caught') {
      const before = rodFor(this.state);
      this.state.vars.fished = fishedCount(this.state) + 1;
      const after = rodFor(this.state);
      syncRodItem(this.state);
      if (after.lv > before.lv) {
        await this.lockWhile(async () => {
          Audio.jingle('item');
          await say(`Depois de ${this.state.vars.fished} feras pescadas, sua vara evoluiu: agora é a ${after.name}!`);
          await say(after.desc);
        });
      }
      this.save();
    }
  }

  // ------------------------------------------------------------------ batalhas

  resolveSpecies(sp, level) {
    if (sp !== '@lia') return sp;
    let id = this.state.vars.lia_inicial || 'gotinho';
    while (SPECIES[id] && SPECIES[id].evo && level >= SPECIES[id].evo.level) id = SPECIES[id].evo.to;
    return id;
  }

  buildTeam(t) {
    return t.team.map(([sp, lv]) => createMon(this.resolveSpecies(sp, lv), lv));
  }

  checkTrainers() {
    if (!this.livingParty()) return false;
    const n = this.world.trainerInSight();
    if (!n) return false;
    this.trainerEncounter(n, true);
    return true;
  }

  async trainerEncounter(npc, spotted) {
    const id = npc.def.trainer;
    const t = TRAINERS[id];
    this.lock++;
    let result = 'win';
    try {
      const p = this.world.player;
      if (spotted) {
        Audio.play(t && t.music === 'boss' ? 'boss' : 'trainer');
        await this.world.emote(npc, '!', 700);
        await this.world.approach(npc, p);
      }
      this.faceEachOther(npc);
      const name = (t && t.name) || npc.def.name;
      if (t && t.intro) await say(Array.isArray(t.intro) ? t.intro.map((x) => fillText(this, x)) : fillText(this, t.intro), name);
      result = await this.trainerBattle(id, { canLose: false });
      if (result === 'lose') await this.blackout();
    } finally {
      this.lock--;
    }
  }

  async battleTransition() {
    Audio.sfx('alert');
    for (let i = 0; i < 2; i++) {
      await fade(true, 70, '#fff');
      await fade(false, 70, '#fff');
    }
  }

  async trainerBattle(id, { canLose = false } = {}) {
    const t = TRAINERS[id];
    if (!t) {
      console.warn('domador não encontrado:', id);
      return 'win';
    }
    this.lock++;
    let r;
    try {
      await this.battleTransition();
      r = await runBattle(this, {
        kind: 'trainer',
        enemy: this.buildTeam(t),
        trainer: { id, ...t },
        canLose,
        canRun: false,
        bg: t.bg || this.world.map.bg || 'grass',
      });
    } finally {
      this.lock--;
    }
    if (r === 'win') this.state.defeated[id] = true;
    if (r === 'lose' && canLose) this.healParty();
    if (r === 'win') this.healAfterWin();
    this.restoreMusic();
    this.save();
    return r;
  }

  async wildBattle(mon, { canRun = true, bg } = {}) {
    this.lock++;
    let r;
    try {
      await this.battleTransition();
      r = await runBattle(this, { kind: 'wild', enemy: [mon], trainer: null, canLose: false, canRun, bg: bg || this.encounterBg() });
    } finally {
      this.lock--;
    }
    if (r === 'win' || r === 'caught') this.healAfterWin();
    this.restoreMusic();
    this.save();
    return r;
  }

  encounterBg() {
    const m = this.world.map;
    const p = this.world.player;
    const def = LEGEND[m.rows[p.y][p.x]];
    if (def && def.enc === 'cave' && !['ruins', 'volcano'].includes(m.bg)) return 'cave';
    return m.bg || 'grass';
  }

  /** Batalha selvagem completa: se perder, volta ao Posto. */
  async wildFlow(mon, bg) {
    const r = await this.wildBattle(mon, { bg });
    if (r === 'lose') await this.blackout();
    return r;
  }

  tryEncounter(kind) {
    const enc = this.world.map.enc;
    const table = enc[kind];
    if (!table || !table.length) return;
    if (Math.random() >= (enc.rate ?? 0.1)) return;
    const e = weighted(table);
    const lv = rnd(e[1], e[2]);
    if (this.state.repel > 0 && lv < this.leadLevel()) return;
    this.wildFlow(createMon(e[0], lv));
  }

  async blackout() {
    this.lock++;
    try {
      const st = this.state;
      const lost = Math.floor(st.money / 2);
      st.money -= lost;
      await say(`${st.name} não tem mais feras em condições de lutar!`);
      await say(lost ? `Na correria, ${st.name} deixou cair ◎${lost} e voltou depressa para cuidar das feras…` : `${st.name} voltou depressa para cuidar das feras…`);
      await fade(true, 500);
      this.healParty();
      const h = st.heal || { map: 'aurora_casa', x: 3, y: 5 };
      this.enterMap(h.map, h.x, h.y, 'up');
      await wait(400);
      await fade(false, 500);
      if (h.map === 'aurora_casa') await say('Ai, meu amor, que susto! Já cuidei das suas feras. Agora descansa um pouquinho antes de sair de novo, tá?', 'Mãe');
      else await say('Suas feras chegaram exaustas, mas já estão novinhas em folha. Vá com calma por aí, tá bom?', 'Curandeira');
    } finally {
      this.lock--;
    }
    this.save();
  }

  /** Cura completa do Posto (S.healCenter). */
  async healSequence() {
    await healAnimation(this.state.party, () => this.healParty());
    if (this.world.map && this.world.map.healPoint) this.state.heal = { map: this.world.map.id, x: this.world.player.x, y: this.world.player.y };
    this.save();
  }

  // ------------------------------------------------------------------ itens de campo (usados pela Bolsa)

  async useFieldItem(id) {
    const st = this.state;
    if (id === 'repelente') {
      if (st.repel > 0) {
        await say('Ainda tem Repelente fazendo efeito. Usar dois só deixa você cheirando a hortelã.');
        return false;
      }
      if (!this.takeItem('repelente')) return false;
      st.repel = ITEMS.repelente.steps || 150;
      Audio.sfx('heal');
      await say('Você borrifou o Repelente. As feras selvagens fracas vão ficar longe por um tempo.');
      return true;
    }
    if (id === 'cordafuga') {
      const m = this.world.map;
      if (m.type !== 'cave') {
        await say('A Corda de Fuga só funciona dentro de cavernas e ruínas.');
        return false;
      }
      if (!this.takeItem('cordafuga')) return false;
      Audio.sfx('run');
      await say(`${st.name} amarrou a Corda de Fuga e escalou de volta para a luz!`);
      this.pendingWarp = { ...(st.heal || { map: 'aurora_casa', x: 3, y: 5 }) };
      this.closeMenusSoon();
      return true;
    }
    await say('Agora não é hora de usar isso.');
    return false;
  }

  async closeMenusSoon() {
    for (let i = 0; i < 12; i++) {
      await wait(40);
      if (!Input.busy) break;
      if (!$('#dialog').hidden) continue;
      Input.tap('b');
    }
  }

  async openMenu() {
    this.lock++;
    try {
      Audio.sfx('select');
      await openStartMenu(this);
    } finally {
      this.lock--;
    }
    this.applyOptions();
    if (this.pendingWarp) {
      const w = this.pendingWarp;
      this.pendingWarp = null;
      await this.warp(w.map, w.x, w.y, 'down');
    }
  }

  onWorldPress(btn) {
    if (this.locked || !this.world.player || this.world.player.moving) return;
    if (btn === 'a') this.interact();
    else if (btn === 'start') this.openMenu();
  }

  // ------------------------------------------------------------------ créditos

  credits() {
    return new Promise((resolve) => {
      const st = this.state;
      const inicial = st.vars.inicial && SPECIES[st.vars.inicial] ? SPECIES[st.vars.inicial].name : 'sua fera';
      const lead = st.party[0] ? st.party[0].species : st.vars.inicial || 'fagulim';
      const block = (title, ...lines) => `<div class="cr-block"><div class="cr-title">${esc(title)}</div>${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
      const el = document.createElement('div');
      el.className = 'credits';
      el.innerHTML = `<div class="cr-roll">
        <div class="cr-logo">Feras de Elemara</div>
        <div class="cr-art">${creatureSVG(lead)}</div>
        ${block('Estrelando', st.name, `e ${inicial}`)}
        ${block('A rival mais dramática de Elemara', 'Lia — Campeã por cinco minutos inteiros')}
        ${block('Pesquisa, chá e conselhos não pedidos', 'Anciã Íris', 'Téo, o assistente das estatísticas')}
        ${block('Cuidando de tudo lá em casa', 'Mãe')}
        ${block('Os Guardiões', 'Brisa, do Vento', 'Marina, da Maré', 'Hélio, da Geada (que rima até dormindo)', 'Duna, das Areias', 'Morvan, da Névoa', 'Ígnea, da Brasa')}
        ${block('Os Mestres da Torre', 'Mestra Celeste', 'Mestre Ferro', 'Mestra Umbra', 'Grão-Mestre Aurélio')}
        ${block('A ex-Ordem do Eclipse', 'Mestra Nyx', 'Comandante Rasgo e seus lanches', 'Tenente Cinza (99,7% arrependido)', 'Sargento Fumaça, que ainda tem medo de vento', 'Os recrutas, agora em busca de um emprego melhor')}
        ${block('E também', 'Seu Zé e o Moinho', 'Inventor Pistão e o Farol', 'Vô Bóris e seu cachecol', 'Dra. Sálvia', 'Mineira Dalva', 'e todas as 108 feras de Elemara')}
        ${block('Jogo', 'Feras de Elemara — uma aventura original', `Tempo de jogo: ${fmtTime(st.time)}`, `Feras capturadas: ${Object.keys(st.caught).length} de 108`)}
        <div class="cr-end">Obrigado por jogar!</div>
      </div>`;
      $('#overlay').appendChild(el);
      Audio.play('ending');
      const roll = el.querySelector('.cr-roll');
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        pop();
        el.remove();
        resolve();
      };
      let fast = false;
      const pop = Input.push((btn) => {
        if (btn !== 'a' && btn !== 'b') return;
        if (roll.classList.contains('ended')) return finish();
        // A/B acelera (ou volta ao normal) sem pular o texto
        fast = !fast;
        const anim = roll.getAnimations ? roll.getAnimations()[0] : null;
        if (anim) anim.playbackRate = fast ? 5 : 1;
      });
      el.addEventListener('click', () => roll.classList.contains('ended') && finish());
      roll.addEventListener('animationend', () => roll.classList.add('ended'));
    });
  }

  // ------------------------------------------------------------------ início

  async titleScreen() {
    this.applyOptions();
    Audio.play('title');
    const el = document.createElement('div');
    el.className = 'title-screen';
    const trio = ['fagulim', 'gotinho', 'brotim'].map((id, i) => `<div class="t-mon t-mon${i}">${creatureSVG(id)}</div>`).join('');
    el.innerHTML = `<div class="t-sky"></div><div class="t-logo"><span class="t-small">Feras de</span><span class="t-big">Elemara</span></div><div class="t-trio">${trio}</div><div class="t-press">Toque para começar</div>`;
    $('#overlay').appendChild(el);
    await new Promise((resolve) => {
      const go = () => {
        pop();
        el.removeEventListener('click', go);
        Audio.unlock();
        Audio.play('title');
        Audio.sfx('select');
        resolve();
      };
      const pop = Input.push((b) => (b === 'a' || b === 'start') && go());
      el.addEventListener('click', go);
    });
    el.querySelector('.t-press').remove();
    // com a tela parada (menu), prepara o mundo 3D em segundo plano
    this.gfxReady = new Promise((r) => setTimeout(r, 60)).then(() => this.world.startGfx());
    for (;;) {
      const saved = hasSave() ? loadSave() : null;
      const items = [];
      if (saved) items.push({ label: 'Continuar', value: 'cont', sub: `${esc(saved.name)} · ${saved.selos.length} selos · ${fmtTime(saved.time)}` });
      items.push({ label: 'Novo jogo', value: 'new' });
      items.push({ label: 'Colar save', value: 'restore', sub: 'Recuperar um jogo copiado' });
      const v = await choose(items, { cls: 'title-menu', cancel: false, parent: el });
      if (v === 'restore') {
        await this.restoreSave();
        continue;
      }
      if (v === 'cont') {
        el.remove();
        return this.continueGame(saved);
      }
      if (v === 'new') {
        if (saved) {
          const ok = await ask('Começar um jogo novo apaga o jogo salvo. Tem certeza?');
          if (!ok) continue;
          deleteSave();
        }
        el.remove();
        return this.newGame();
      }
    }
  }

  async newGame() {
    this.state = newState('');
    this.applyOptions();
    await fade(true, 300);
    Audio.play('title');
    if (this.scripts.intro) await this.runScript('intro');
    if (!this.state.name) {
      const S = makeS(this, {});
      await S.say('Bem-vindo ao mundo de Elemara! Antes de tudo… como você se chama?');
      await S.askName();
    }
    hideMonCard();
    closeDialog();
    await this.gfxReady;
    this.enterMap('quarto', 3, 3, 'down');
    this.save();
    await wait(200);
    await fade(false, 500);
    await this.afterArrive();
  }

  async continueGame(saved) {
    this.state = saved;
    this.applyOptions();
    await fade(true, 200);
    if (!MAPS[saved.map]) {
      const h = saved.heal;
      saved.map = h.map;
      saved.x = h.x;
      saved.y = h.y;
    }
    await this.gfxReady;
    this.enterMap(saved.map, saved.x, saved.y, saved.dir);
    banner(this.world.map.name);
    await wait(150);
    await fade(false, 400);
  }

  loop() {
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (this.state && this.world.map) {
        this.state.time += dt;
        this.world.update(dt);
        this.world.render();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

export function fmtTime(sec) {
  const s = Math.floor(sec || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h${String(m).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ partida

const game = new Game();
window.game = game; // ajuda nos testes
window.__elemara = { createMon, MAPS, TRAINERS, SPECIES, ITEMS };
setupInput(document);
Input.onFirstGesture(() => Audio.unlock());
Input.onWorldPress = (btn) => game.onWorldPress(btn);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state && game.world.map && !game.lock) game.save();
});
game.loop();
game.titleScreen();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => reg.update())
    .catch(() => {});
  // o service worker busca sempre a versão nova na rede primeiro: não precisa recarregar a página (o recarregamento
  // automático fazia a tela inicial piscar quando saía versão nova)
}

export { game, SELO_NAMES };
