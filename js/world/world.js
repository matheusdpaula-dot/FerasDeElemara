// O mundo visto de cima: mapa em ladrilhos, o jogador, as pessoas, portas, grama alta e domadores.
import { TS, LEGEND, buildAtlas, tileSource } from '../art/tiles.js';
import { characterSheet, drawItemBall } from '../art/sprites.js';
import { creatureSVG } from '../art/creatures.js';
import { SPECIES } from '../data/species.js';
import { gfxMode, onGfxChange, loadPortraits } from '../art/gfx.js';
import { playerLook } from '../data/outfits.js';
import { RODS } from '../data/rods.js';

const ROD_COLORS = Object.fromEntries(RODS.map((r) => [r.lv, r.color]));
import { MAPS } from './maps.js';
import { Input } from '../engine/input.js';
import { Audio } from '../engine/audio.js';
import { currentObjective, arrowTarget } from '../data/guide.js';
import { SQ_BY_ID } from '../data/sidequests.js';

export const VW = 15;
export let VH = 11; // muda com o tamanho do visor (mais fileiras quando a tela é alta)
export const DX = { up: 0, down: 0, left: -1, right: 1 };
export const DY = { up: -1, down: 1, left: 0, right: 0 };
export const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const LETTER = { U: 'up', D: 'down', L: 'left', R: 'right' };
const WALK = 0.24;
const RUN = 0.13;

export function pathToDirs(path) {
  if (Array.isArray(path)) return path;
  return String(path)
    .replace(/\s+/g, '')
    .split('')
    .map((c) => LETTER[c.toUpperCase()])
    .filter(Boolean);
}

export class World {
  constructor(game, canvas) {
    this.g = game;
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = buildAtlas();
    this.map = null;
    this.npcs = [];
    this.player = null;
    this.emotes = [];
    this.monImgs = {};
    this.bumpT = 0;
    this.time = 0;
    this.borderCache = {};
    this.hidden = new Set();
    this.r3d = null;
    this.use3d = false;
    this._p3d = null;
    // o 3D só é montado depois da tela inicial (montar texturas e placa de vídeo trava a tela por um instante)
    this.gfxStarted = false;
    onGfxChange(() => this.gfxStarted && this.setupGfx());
  }

  /** Começa a preparar os gráficos; devolve uma promessa que termina quando o 3D (se ligado) está pronto. */
  startGfx() {
    this.gfxStarted = true;
    this.setupGfx();
    return this._p3d || Promise.resolve();
  }

  /** Liga ou desliga o mundo 3D (um segundo canvas, atrás deste, que vira só a camada de balões e setas). */
  setupGfx() {
    const want = gfxMode() === '3d';
    const screen = this.cv.parentElement;
    if (!want) {
      this.use3d = false;
      if (screen) screen.classList.remove('g3d');
      if (this.cv3d) this.cv3d.hidden = true;
      return;
    }
    loadPortraits();
    if (this.r3d) {
      this.use3d = true;
      this.cv3d.hidden = false;
      screen.classList.add('g3d');
      return;
    }
    if (this._loading3d) return;
    this._loading3d = true;
    this._p3d = import('../three/world3d.js')
      .then(({ World3D }) => {
        if (gfxMode() !== '3d') return;
        const cv = document.createElement('canvas');
        cv.id = 'world3d';
        this.cv.insertAdjacentElement('beforebegin', cv);
        this.cv3d = cv;
        this.r3d = new World3D(this, cv, this.atlas);
        this.use3d = true;
        screen.classList.add('g3d');
      })
      .catch((e) => {
        console.warn('Mundo 3D indisponível:', e);
      })
      .finally(() => {
        this._loading3d = false;
      });
  }

  /** Ajusta a altura do canvas ao visor: largura fixa de 15 ladrilhos, altura conforme a proporção da tela. */
  fit() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const h = Math.max(11 * TS, Math.min(26 * TS, Math.round((VW * TS * r.height) / r.width)));
    // a batalha foi desenhada para 240×176: o que sobrar de altura empurra a cena para o meio
    this.cv.parentElement.style.setProperty('--bt-dy', `${Math.max(0, Math.round((r.height - (r.width * 176) / 240) * 0.45))}px`);
    if (this.cv.height === h) return;
    this.cv.height = h;
    VH = h / TS;
    this.ctx.imageSmoothingEnabled = false;
    this._signCam = null;
    if (this.map) this.buildSigns();
  }

  get st() {
    return this.g.state;
  }

  load(id, x, y, dir = 'down') {
    const m = MAPS[id];
    if (!m) throw new Error(`mapa desconhecido: ${id}`);
    this.map = m;
    this.player = { x, y, px: x * TS, py: y * TS, dir, moving: false, t: 0, alt: false, hop: 0, turnT: 0, look: playerLook(this.st) };
    this.follower = null;
    this.placeFollower();
    this.npcs = [];
    this.hidden = new Set();
    this.refreshNpcs();
    this.buildSigns();
  }

  // ------------------------------------------------------------------ fera acompanhante

  /** A fera que passeia com o jogador: a escolhida (state.follow) ou a primeira do time; null se desligado. */
  followMon() {
    const st = this.st;
    if (!st || !st.party || !st.party.length || st.followOff) return null;
    return st.party.find((m) => m.uid === st.follow) || st.party[0];
  }

  /** Põe a fera logo atrás do jogador (ou no mesmo ladrilho, escondida, se atrás não der). */
  placeFollower() {
    const mon = this.followMon();
    const p = this.player;
    if (!mon || !p) return (this.follower = null);
    let fx = p.x - DX[p.dir];
    let fy = p.y - DY[p.dir];
    if (!this.inBounds(fx, fy) || !this.walkable(fx, fy, p) || this.occupied(fx, fy)) {
      fx = p.x;
      fy = p.y;
    }
    this.follower = { x: fx, y: fy, px: fx * TS, py: fy * TS, dir: p.dir, face: p.dir === 'right' ? 'right' : 'left', moving: false, t: 0, alt: false, hop: 0, look: 'mon:' + mon.species, uid: mon.uid, shiny: !!mon.shiny, follower: true };
  }

  /** Confere se a fera mudou (troca no time, desmaio, opção desligada) e acompanha o jogador. */
  syncFollower() {
    const mon = this.followMon();
    if (!mon) return (this.follower = null);
    const f = this.follower;
    if (!f) return this.placeFollower();
    if (f.uid !== mon.uid || f.look !== 'mon:' + mon.species) {
      f.uid = mon.uid;
      f.look = 'mon:' + mon.species;
      f.shiny = !!mon.shiny;
    }
  }

  /** Quando o jogador dá um passo, a fera anda para o ladrilho de onde ele saiu. */
  followStep(tx, ty, dur, hop) {
    const f = this.follower;
    if (!f) return;
    // longe demais (teleporte, cena): reaparece atrás
    if (Math.abs(f.x - tx) + Math.abs(f.y - ty) > 1) {
      f.x = tx;
      f.y = ty;
      f.px = tx * TS;
      f.py = ty * TS;
      return;
    }
    if (f.x === tx && f.y === ty) return;
    const dx = tx - f.x;
    const dy = ty - f.y;
    f.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    if (dx) f.face = dx > 0 ? 'right' : 'left';
    this.startMove(f, tx, ty, dur, hop);
  }

  /** A fera está escondida embaixo do jogador (acabou de entrar num lugar apertado). */
  followerHidden() {
    const f = this.follower;
    const p = this.player;
    return !f || (!f.moving && f.x === p.x && f.y === p.y);
  }

  /** Letreiros com o nome de cada prédio, em cima do telhado (texto nítido, em HTML por cima do mapa). */
  buildSigns() {
    let layer = document.getElementById('signs');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'signs';
      this.cv.insertAdjacentElement('afterend', layer);
    }
    this.signLayer = layer;
    this._signCam = null;
    layer.innerHTML = '';
    const m = this.map;
    const at = (x, y) => (m.rows[y] ? m.rows[y][x] : undefined);
    const isBuilding = (x, y) => {
      const d = LEGEND[at(x, y)];
      return !!d && (d.roof || d.door || ['wall', 'window'].includes(d.tile));
    };
    const W = VW * TS;
    const H = VH * TS;
    for (const w of m.warps || []) {
      if (at(w.x, w.y) !== 'D') continue;
      const dest = MAPS[w.to];
      if (!dest) continue;
      // topo do telhado: sobe enquanto for parede/telhado
      let top = w.y;
      while (top > 0 && isBuilding(w.x, top - 1)) top--;
      if (!LEGEND[at(w.x, top)] || !LEGEND[at(w.x, top)].roof) continue;
      // largura do prédio na fileira da porta
      let l = w.x;
      let r = w.x;
      while (l > 0 && isBuilding(l - 1, w.y) && !LEGEND[at(l - 1, w.y)].door) l--;
      while (r < m.w - 1 && isBuilding(r + 1, w.y) && !LEGEND[at(r + 1, w.y)].door) r++;
      const name = String(dest.name || '').replace(/\s+—.*$/, '');
      if (!name) continue;
      const kind = /^Posto/.test(name) ? 'posto' : /^Templo/.test(name) ? 'templo' : /^Torre/.test(name) ? 'torre' : 'casa';
      const el = document.createElement('div');
      el.className = `sign sign-${kind}`;
      el.innerHTML = `<span>${kind === 'posto' ? '<b>✚</b>' : ''}${name.replace(/[&<>]/g, '')}</span>`;
      el.style.left = `${(((l + r + 1) / 2) * TS * 100) / W}%`;
      el.style.top = `${((top * TS + 3) * 100) / H}%`;
      layer.appendChild(el);
    }
  }

  placeSigns(cx, cy) {
    const layer = this.signLayer;
    if (!layer) return;
    const key = `${cx},${cy}`;
    if (key === this._signCam) return;
    this._signCam = key;
    layer.style.transform = `translate(${(-cx * 100) / (VW * TS)}%, ${(-cy * 100) / (VH * TS)}%)`;
  }

  /** Acrescenta/retira pessoas conforme as condições (if) depois que a história muda. */
  refreshNpcs() {
    if (!this.map) return;
    const want = (this.map.npcs || []).filter((n) => this.g.check(n.if) && !this.hidden.has(n.id));
    const keep = this.npcs.filter((n) => want.includes(n.def));
    for (const def of want) {
      if (keep.some((n) => n.def === def)) continue;
      keep.push({
        def,
        id: def.id,
        name: def.name,
        shop: def.shop,
        arg: def.arg,
        x: def.x,
        y: def.y,
        px: def.x * TS,
        py: def.y * TS,
        dir: def.dir || 'down',
        look: def.look,
        moving: false,
        t: 0,
        alt: false,
        fx: def.x,
        fy: def.y,
        home: { x: def.x, y: def.y },
        wait: 1 + Math.random() * 3,
        hop: 0,
      });
    }
    this.npcs = keep;
  }

  npc(id) {
    return this.npcs.find((n) => n.id === id) || null;
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.map.w && y < this.map.h;
  }
  charAt(x, y) {
    return this.inBounds(x, y) ? this.map.rows[y][x] : null;
  }
  occupied(x, y, except) {
    if (this.player && except !== this.player && ((this.player.x === x && this.player.y === y) || (this.player.moving && this.player.fx === x && this.player.fy === y))) return true;
    return this.npcs.some((n) => n !== except && ((n.x === x && n.y === y) || (n.moving && n.fx === x && n.fy === y)));
  }
  walkable(x, y, who) {
    const ch = this.charAt(x, y);
    if (ch == null) return false;
    const def = LEGEND[ch];
    if (!def || !def.walk) return false;
    if ((this.map.items || []).some((it) => !it.hidden && !this.st.taken[it.id] && it.x === x && it.y === y)) return false;
    return !this.occupied(x, y, who);
  }

  // --------------------------------------------------------------------------------- movimento

  update(dt) {
    this.time += dt;
    const p = this.player;
    if (!p) return;
    this.bumpT = Math.max(0, this.bumpT - dt);
    for (const e of this.emotes) e.t -= dt;
    this.emotes = this.emotes.filter((e) => e.t > 0);
    // pessoas e a fera acompanhante
    for (const n of this.npcs) this.stepEntity(n, dt);
    this.syncFollower();
    if (this.follower) this.stepEntity(this.follower, dt);
    if (!this.g.locked) this.updateWander(dt);
    // jogador
    if (p.moving) {
      this.stepEntity(p, dt);
      if (!p.moving) this.g.onPlayerStep();
      return;
    }
    if (this.g.locked) return;
    const d = Input.dir();
    if (!d) {
      p.turnT = 0;
      p.wasWalking = false;
      return;
    }
    if (d !== p.dir && p.turnT <= 0 && !p.wasWalking) {
      p.dir = d;
      p.turnT = 0.1;
      return;
    }
    if (p.turnT > 0) {
      p.turnT -= dt;
      if (p.turnT > 0) return;
    }
    this.tryMove(d, Input.isHeld('b'));
  }

  stepEntity(e, dt) {
    if (!e.moving) {
      e.wasWalking = false;
      return;
    }
    e.t += dt / e.dur;
    const k = Math.min(1, e.t);
    e.px = (e.fx + (e.x - e.fx) * k) * TS;
    e.py = (e.fy + (e.y - e.fy) * k) * TS;
    e.hop = e.hopping ? Math.sin(k * Math.PI) * 6 : 0;
    if (k >= 1) {
      e.moving = false;
      e.hopping = false;
      e.hop = 0;
      e.px = e.x * TS;
      e.py = e.y * TS;
      e.wasWalking = true;
      if (e.done) {
        const f = e.done;
        e.done = null;
        f();
      }
    }
  }

  startMove(e, nx, ny, dur, hop = false) {
    if (e === this.player && this.follower) {
      const ox = e.x;
      const oy = e.y;
      queueMicrotask(() => this.followStep(ox, oy, dur, false));
    }
    e.fx = e.x;
    e.fy = e.y;
    e.x = nx;
    e.y = ny;
    e.t = 0;
    e.dur = dur;
    e.moving = true;
    e.hopping = hop;
    e.alt = !e.alt;
  }

  tryMove(d, run) {
    const p = this.player;
    p.dir = d;
    const nx = p.x + DX[d];
    const ny = p.y + DY[d];
    if (!this.inBounds(nx, ny)) {
      const side = d === 'up' ? 'n' : d === 'down' ? 's' : d === 'left' ? 'w' : 'e';
      const edge = this.map.edges && this.map.edges[side];
      if (edge) {
        this.g.edgeWarp(side, edge, nx, ny);
        return;
      }
      return this.bump();
    }
    const ch = this.map.rows[ny][nx];
    const def = LEGEND[ch];
    if (def && def.ledge) {
      if (d === 'down' && this.walkable(nx, ny + 1, p)) {
        Audio.sfx('jump');
        this.startMove(p, nx, ny + 1, 0.38, true);
        return;
      }
      return this.bump();
    }
    if (!this.walkable(nx, ny, p)) return this.bump();
    this.startMove(p, nx, ny, run ? RUN : WALK);
  }

  bump() {
    if (this.bumpT > 0) return;
    this.bumpT = 0.3;
    Audio.sfx('bump');
  }

  updateWander(dt) {
    for (const n of this.npcs) {
      if (n.moving || n.scripted) continue;
      const mv = n.def.move;
      if (!mv || mv === 'still') continue;
      n.wait -= dt;
      if (n.wait > 0) continue;
      n.wait = 1.5 + Math.random() * 3;
      if (mv === 'turn') {
        const dirs = n.def.turns || ['down', 'left', 'right', 'up'];
        n.dir = dirs[Math.floor(Math.random() * dirs.length)];
        continue;
      }
      if (mv === 'wander') {
        const dirs = ['up', 'down', 'left', 'right'];
        const d = dirs[Math.floor(Math.random() * 4)];
        n.dir = d;
        const nx = n.x + DX[d];
        const ny = n.y + DY[d];
        const r = n.def.radius ?? 2;
        if (Math.abs(nx - n.home.x) > r || Math.abs(ny - n.home.y) > r) continue;
        if (this.walkable(nx, ny, n) && !(this.map.warps || []).some((w) => w.x === nx && w.y === ny)) this.startMove(n, nx, ny, 0.32);
      }
    }
  }

  /** Faz alguém andar um caminho ('UULL'). Resolve ao chegar. */
  walk(e, path, dur = 0.26) {
    const dirs = pathToDirs(path);
    e.scripted = true;
    return new Promise((resolve) => {
      const next = () => {
        const d = dirs.shift();
        if (!d) {
          e.scripted = false;
          resolve();
          return;
        }
        e.dir = d;
        const nx = e.x + DX[d];
        const ny = e.y + DY[d];
        if (this.occupied(nx, ny, e)) {
          // alguém no caminho: espera um pouco e tenta de novo (no máximo 2 s)
          e.blocked = (e.blocked || 0) + 1;
          if (e.blocked > 20) {
            e.blocked = 0;
            e.scripted = false;
            resolve();
            return;
          }
          dirs.unshift(d);
          setTimeout(next, 100);
          return;
        }
        e.blocked = 0;
        e.done = next;
        this.startMove(e, nx, ny, dur);
      };
      next();
    });
  }

  /** Anda até ficar ao lado do alvo (para domadores que avistam o jogador). */
  approach(e, target) {
    const dist = Math.abs(target.x - e.x) + Math.abs(target.y - e.y);
    return this.walk(e, Array(Math.max(0, dist - 1)).fill(e.dir));
  }

  facing(e) {
    return { x: e.x + DX[e.dir], y: e.y + DY[e.dir] };
  }

  emote(e, kind = '!', ms = 800) {
    this.emotes.push({ e, kind, t: ms / 1000 });
    if (kind === '!') Audio.sfx('alert');
    return new Promise((r) => setTimeout(r, ms));
  }

  /** Domador que enxerga o jogador em linha reta. */
  trainerInSight() {
    const p = this.player;
    for (const n of this.npcs) {
      const t = n.def.trainer;
      if (!t || this.st.defeated[t] || n.moving) continue;
      const range = n.def.range ?? 4;
      for (let k = 1; k <= range; k++) {
        const x = n.x + DX[n.dir] * k;
        const y = n.y + DY[n.dir] * k;
        if (x === p.x && y === p.y) return n;
        const ch = this.charAt(x, y);
        if (ch == null || !LEGEND[ch] || !LEGEND[ch].walk) break;
        if (this.npcs.some((o) => o !== n && o.x === x && o.y === y)) break;
      }
    }
    return null;
  }

  // --------------------------------------------------------------------------------- desenho

  monImage(id, o = {}) {
    const key = `${id}|${o.back ? 1 : 0}|${o.wing || 0}|${o.shiny ? 1 : 0}`;
    if (!this.monImgs[key]) {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(creatureSVG(id, o));
      this.monImgs[key] = img;
    }
    return this.monImgs[key];
  }

  borderSrc(ch, frame) {
    const key = ch + frame;
    if (!this.borderCache[key]) this.borderCache[key] = tileSource({ rows: [ch + ch, ch + ch], w: 2, h: 2 }, 0, 0, frame);
    return this.borderCache[key];
  }

  render() {
    const ctx = this.ctx;
    const p = this.player;
    if (!p || !this.map) return;
    if (this.use3d && this.r3d) {
      try {
        this.render3d();
        return;
      } catch (e) {
        console.warn('3D falhou, voltando ao clássico:', e);
        this.use3d = false;
        this.cv.parentElement.classList.remove('g3d');
        if (this.cv3d) this.cv3d.hidden = true;
      }
    }
    const W = VW * TS;
    const H = VH * TS;
    // salas pequenas ficam paradas no meio da tela; mapas grandes seguem o jogador
    const cx = this.map.w <= VW && !this.map.border ? Math.round((this.map.w * TS - W) / 2) : Math.round(p.px + TS / 2 - W / 2);
    const cy = this.map.h <= VH && !this.map.border ? Math.round((this.map.h * TS - H) / 2) : Math.round(p.py + TS / 2 - H / 2);
    const frame = Math.floor(this.time * 2) % 2;
    this.placeSigns(cx, cy);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const x0 = Math.floor(cx / TS);
    const y0 = Math.floor(cy / TS);
    const border = this.map.border || null;
    for (let y = y0; y <= y0 + VH + 1; y++) {
      for (let x = x0; x <= x0 + VW + 1; x++) {
        let src;
        if (this.inBounds(x, y)) src = tileSource(this.map, x, y, frame);
        else if (border) src = this.borderSrc(border, frame);
        else continue;
        ctx.drawImage(this.atlas, src[0], src[1], TS, TS, x * TS - cx, y * TS - cy, TS, TS);
      }
    }
    // margens de água: espuma clara onde encosta na terra
    for (let y = y0; y <= y0 + VH + 1; y++) {
      for (let x = x0; x <= x0 + VW + 1; x++) {
        if (this.charAt(x, y) !== '~') continue;
        const sx = x * TS - cx;
        const sy = y * TS - cy;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        const land = (xx, yy) => {
          const c = this.charAt(xx, yy);
          return c != null && c !== '~' && c !== '=';
        };
        if (land(x, y - 1)) ctx.fillRect(sx, sy, TS, 2);
        if (land(x, y + 1)) ctx.fillRect(sx, sy + TS - 2, TS, 2);
        if (land(x - 1, y)) ctx.fillRect(sx, sy, 2, TS);
        if (land(x + 1, y)) ctx.fillRect(sx + TS - 2, sy, 2, TS);
      }
    }
    // itens no chão
    for (const it of this.map.items || []) {
      if (this.st.taken[it.id]) continue;
      if (it.hidden) continue;
      drawItemBall(ctx, it.x * TS - cx, it.y * TS - cy, this.time * 1000);
    }
    // pessoas e jogador, de cima para baixo
    const ents = [...this.npcs, p];
    if (this.follower && !this.followerHidden()) ents.push(this.follower);
    ents.sort((a, b) => a.py - b.py || (a.follower ? -1 : b.follower ? 1 : 0));
    for (const e of ents) this.drawEntity(e, cx, cy);
    // grama alta por cima das pernas
    for (const e of ents) {
      const ch = this.charAt(e.x, e.y);
      if (!ch || !LEGEND[ch] || !['tall', 'snowtall', 'ashtall', 'dune', 'swamp'].includes(LEGEND[ch].tile)) continue;
      if (e.moving && e.t < 0.5) continue;
      const src = tileSource(this.map, e.x, e.y, frame);
      ctx.drawImage(this.atlas, src[0], src[1] + 10, TS, 6, e.x * TS - cx, e.y * TS - cy + 10, TS, 6);
    }
    // balões
    for (const em of this.emotes) this.drawEmote(em, Math.round(em.e.px - cx) + 3, Math.round(em.e.py - cy) - 15);
    // escuridão das cavernas
    if (this.map.dark) {
      const r = this.st.bag.lanterna ? 78 : 34;
      const px = p.px - cx + 8;
      const py = p.py - cy + 8;
      const grd = ctx.createRadialGradient(px, py, r * 0.35, px, py, r);
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(1, 'rgba(5,3,10,0.94)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.map.tint) {
      ctx.fillStyle = this.map.tint;
      ctx.fillRect(0, 0, W, H);
    }
    this.drawGuide(cx, cy);
  }

  drawEmote(em, ex, ey) {
    const ctx = this.ctx;
    ctx.fillStyle = '#2a2238';
    ctx.fillRect(ex - 1, ey - 1, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex, ey, 10, 10);
    ctx.fillRect(ex + 3, ey + 10, 3, 2);
    if (em.kind === '!') {
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(ex + 4, ey + 2, 2, 4);
      ctx.fillRect(ex + 4, ey + 7, 2, 2);
    } else if (em.kind === '?') {
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(ex + 3, ey + 2, 4, 1);
      ctx.fillRect(ex + 6, ey + 3, 1, 2);
      ctx.fillRect(ex + 4, ey + 5, 2, 1);
      ctx.fillRect(ex + 4, ey + 7, 2, 2);
    } else if (em.kind === '♥') {
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(ex + 2, ey + 3, 2, 2);
      ctx.fillRect(ex + 6, ey + 3, 2, 2);
      ctx.fillRect(ex + 2, ey + 4, 6, 2);
      ctx.fillRect(ex + 3, ey + 6, 4, 1);
      ctx.fillRect(ex + 4, ey + 7, 2, 1);
    } else {
      ctx.fillStyle = '#475569';
      ctx.fillRect(ex + 2, ey + 6, 1, 1);
      ctx.fillRect(ex + 5, ey + 6, 1, 1);
      ctx.fillRect(ex + 8, ey + 6, 1, 1);
    }
  }

  /** Quadro no modo 3D: o mundo vai para o canvas 3D; aqui ficam só balões, escuridão, tom e seta. */
  render3d() {
    const ctx = this.ctx;
    const p = this.player;
    const W = VW * TS;
    const H = VH * TS;
    // durante a batalha o mapa fica escondido: não gasta a placa de vídeo
    this._bt = this._bt || document.getElementById('battle');
    if (this._bt && !this._bt.hidden && this._bt.childElementCount) return;
    const dt = Math.min(0.1, Math.max(0, this.time - (this._t3 ?? this.time)));
    this._t3 = this.time;
    const proj = this.r3d.render(dt, W, H);
    ctx.clearRect(0, 0, W, H);
    if (!proj) return;
    for (const em of this.emotes) {
      const [hx, hy] = proj(em.e.px + TS / 2, em.e.py + TS / 2, 1.75);
      this.drawEmote(em, Math.round(hx) - 5, Math.round(hy) - 12);
    }
    const [px, py] = proj(p.px + TS / 2, p.py + TS / 2, 0.5);
    if (this.map.dark) {
      const k = Math.abs(proj(p.px + TS * 1.5, p.py + TS / 2, 0.5)[0] - px) / TS || 1;
      const r = (this.st.bag.lanterna ? 78 : 34) * k;
      const grd = ctx.createRadialGradient(px, py, r * 0.35, px, py, r);
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(1, 'rgba(5,3,10,0.94)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.map.tint) {
      ctx.fillStyle = this.map.tint;
      ctx.fillRect(0, 0, W, H);
    }
    this.drawGuide(0, 0, proj);
  }

  /** Alvo da seta de objetivo (recalculado algumas vezes por segundo). */
  guideTarget() {
    const p = this.player;
    const key = `${this.map.id}:${p.x},${p.y}`;
    if (this._gKey === key && this.time - (this._gT || 0) < 0.5) return this._g;
    this._gKey = key;
    this._gT = this.time;
    try {
      const obj = currentObjective(this.st);
      this._g = arrowTarget(obj, this.map.id, p.x, p.y, (id) => this.npcs.find((n) => n.id === id));
    } catch {
      this._g = null;
    }
    return this._g;
  }

  drawGuide(cx, cy, proj = null) {
    const o = this.st && this.st.options;
    if (o && o.guide === false) return;
    if (this.g.lock > 0) return;
    const t = this.guideTarget();
    if (!t) return;
    const p = this.player;
    if (t.kind === 'goal' && Math.abs(t.x - p.x) + Math.abs(t.y - p.y) <= 1) return;
    const ctx = this.ctx;
    const W = VW * TS;
    const H = VH * TS;
    const bob = Math.sin(this.time * 6) * 2;
    // centro do alvo na tela
    const scr = proj ? (wx, wy, h = 0) => proj(wx, wy, h) : (wx, wy) => [wx - cx, wy - cy];
    const [tx, ty] = scr(t.x * TS + TS / 2, t.y * TS + TS / 2);
    const onScreen = tx > 4 && tx < W - 4 && ty > 4 && ty < H - 4;
    let x;
    let y;
    let ang;
    if (onScreen) {
      const SIDE_ANG = { n: -Math.PI / 2, s: Math.PI / 2, w: Math.PI, e: 0 };
      if (t.side) {
        ang = SIDE_ANG[t.side];
        x = tx - Math.cos(ang) * (2 - bob);
        y = ty - Math.sin(ang) * (2 - bob);
      } else {
        ang = Math.PI / 2; // apontando para baixo, em cima do alvo
        x = tx;
        y = (proj ? scr(t.x * TS + TS / 2, t.y * TS + TS / 2, 1.5)[1] - 6 : ty - TS - 2) + bob;
      }
    } else {
      const [px, py] = scr(p.px + TS / 2, p.py + TS / 2);
      ang = Math.atan2(ty - py, tx - px);
      const m = 11;
      // até onde a reta do jogador ao alvo vai antes de sair da tela
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const kx = dx > 0 ? (W - m - px) / dx : dx < 0 ? (m - px) / dx : Infinity;
      const ky = dy > 0 ? (H - m - py) / dy : dy < 0 ? (m - py) / dy : Infinity;
      const k = Math.min(kx, ky);
      x = px + dx * k - dx * bob;
      y = py + dy * k - dy * bob;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-2, -2.5);
    ctx.lineTo(-7, -2.5);
    ctx.lineTo(-7, 2.5);
    ctx.lineTo(-2, 2.5);
    ctx.lineTo(-2, 6);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3b1d06';
    ctx.stroke();
    ctx.fillStyle = t.kind === 'goal' ? '#facc15' : '#fb923c';
    ctx.fill();
    ctx.restore();
  }

  /** Vara de pesca em pixel art: vara saindo da mão e linha com boia na água à frente. */
  drawRod2D(e, x, y) {
    const ctx = this.ctx;
    const f = e.fishing;
    f.t2 = (f.t2 || 0) + 1 / 60;
    const rod = ROD_COLORS[f.rod] || ROD_COLORS[1];
    const [dx, dy] = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[e.dir] || [0, 1];
    const hx = x + 8 + dx * 4;
    const hy = y + 6 + (dy > 0 ? 2 : 0);
    const tx = hx + dx * 9 + (dy ? 5 : 0);
    const ty = hy - 9 + dy * 6;
    ctx.strokeStyle = '#2a2238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = rod;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (f.t2 < 0.4) return;
    const bx = x + 8 + dx * 16;
    const by = y + 9 + dy * 16 + (f.bite ? 2 + Math.round(Math.sin(this.time * 26)) : Math.round(Math.sin(this.time * 3) * 0.6));
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) + (f.bite ? 0 : 4), bx, by);
    ctx.stroke();
    ctx.fillStyle = '#2a2238';
    ctx.fillRect(bx - 2, by - 2, 4, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx - 1, by - 1, 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 1, by, 2, 1);
  }

  drawEntity(e, cx, cy) {
    const ctx = this.ctx;
    const x = Math.round(e.px - cx);
    const y = Math.round(e.py - cy);
    if (x < -24 || y < -24 || x > VW * TS + 8 || y > VH * TS + 8) return;
    const look = e.look;
    if (typeof look === 'string' && look.startsWith('mon:')) {
      const id = look.slice(4);
      const sp = SPECIES[id];
      const flyer = sp && (sp.feats.includes('wings') || (sp.plan === 'bird' && (sp.growth >= 0.85 || sp.legendary || (sp.types.includes('vento') && sp.growth >= 0.5)))) || (sp && ['wisp', 'fish'].includes(sp.plan));
      const flaps = sp && (sp.feats.includes('wings') || sp.plan === 'bird');
      // asas: dois quadros alternando (cima/baixo); andar: pulinho e balanço a cada passo
      const wing = flaps ? (Math.floor(this.time * (flyer ? 9 : 4)) % 2 ? 40 : 0) : 0;
      const back = e.follower ? e.face === 'right' : false;
      const img = this.monImage(id, { back, wing: flaps && (flyer || e.moving) ? wing : 0, shiny: e.shiny });
      const k = e.moving ? Math.min(1, e.t) : 0;
      const step = e.moving ? Math.abs(Math.sin(k * Math.PI)) : 0;
      const hover = flyer ? (e.follower ? 3 : 5) + Math.sin(this.time * 3) * (e.follower ? 1.2 : 2) : 0;
      const bob = flyer || (sp && sp.plan === 'serpent') ? 0 : e.moving ? -step * 2.5 : Math.sin(this.time * 3) * 0.6;
      // a acompanhante fica do tamanho de um bichinho de estimação ao lado do jogador
      const sz = e.follower ? 19 : 32;
      const sh = e.follower ? 0.65 : 1;
      ctx.fillStyle = `rgba(0,0,0,${flyer ? 0.12 : 0.2})`;
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 14, (flyer ? 5 : 7) * sh, 2 * sh, 0, 0, Math.PI * 2);
      ctx.fill();
      if (img.complete && img.naturalWidth) {
        ctx.save();
        ctx.translate(x + 8, y + 15 - hover + bob - Math.round(e.hop || 0));
        if (sp && sp.plan === 'serpent') {
          // serpente: o corpo estica e encolhe de leve, em ondas (rasteja em vez de pular)
          const w = Math.sin(this.time * (e.moving ? 12 : 2.5));
          ctx.transform(1 + w * (e.moving ? 0.07 : 0.02), 0, w * (e.moving ? 0.12 : 0.03), 1 - w * (e.moving ? 0.04 : 0.01), 0, 0);
        } else if (e.moving && !flyer) ctx.rotate((back ? 1 : -1) * Math.sin(k * Math.PI * 2) * 0.08);
        ctx.drawImage(img, -sz / 2, -sz + (e.follower ? 2 : 4), sz, sz);
        ctx.restore();
      }
      return;
    }
    if (look === 'none') return;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 3, y + 13, 10, 3);
    const sheet = characterSheet(look || 'man');
    let step = 0;
    if (e.moving && e.t > 0.15 && e.t < 0.8) step = e.alt ? 1 : 3;
    const row = ['down', 'up', 'left', 'right'].indexOf(e.dir);
    ctx.drawImage(sheet, step * TS, row * TS, TS, TS, x, y - 3 - Math.round(e.hop || 0), TS, TS);
    if (e.fishing) this.drawRod2D(e, x, y);
    // “!” sobre quem tem missão nova para oferecer
    const q = SQ_BY_ID[e.id];
    const fl = this.st && this.st.flags;
    if (q && fl && !fl[`${q.id}_on`] && !fl[`${q.id}_ok`] && (!q.req || fl[q.req]) && this.g.lock === 0) {
      const by = y - 13 + Math.round(Math.sin(this.time * 5) * 1.5);
      ctx.fillStyle = '#1d1b2e';
      ctx.fillRect(x + 4, by - 1, 8, 10);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 5, by, 6, 8);
      ctx.fillStyle = '#1d1b2e';
      ctx.fillRect(x + 7, by + 1, 2, 4);
      ctx.fillRect(x + 7, by + 6, 2, 1);
    }
  }
}
