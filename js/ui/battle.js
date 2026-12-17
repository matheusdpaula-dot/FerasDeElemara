// Tela de batalha: desenha o campo, as feras, as caixas de informação e os menus, e reproduz em ordem os
// acontecimentos que o motor (js/battle/engine.js) devolve — textos com máquina de escrever, barras animadas,
// efeitos de cada elemento, captura com a Orbe, subida de nível e, no fim, as evoluções.
import { Battle, captureRoll, bigOrbTry } from '../battle/engine.js';
import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { ELEMENTS, effectiveness } from '../data/elements.js';
import { maxHp, monName, xpForLevel, learnMove, canEvolve, evolve, STATUS_SHORT, STATUS_NAMES, MAX_LEVEL } from '../battle/mon.js';
import { creatureArt as creatureSVG, humanArt } from '../art/gfx.js';
import { playerLook } from '../data/outfits.js';
import { characterSheet, frameRect, LOOKS } from '../art/sprites.js';
import { Input } from '../engine/input.js';
import { Audio } from '../engine/audio.js';
import { choose, promptText, paginate, esc, wait } from './ui.js';
import * as Menus from './menus.js';

const BGS = ['grass', 'forest', 'beach', 'cave', 'mountain', 'snow', 'desert', 'ruins', 'swamp', 'volcano', 'inside', 'temple'];
const CHAR_MS = [0, 34, 17, 5]; // atraso por letra conforme options.textSpeed (1 lento … 3 rápido)
const AUTO_HOLD = [0, 900, 620, 380]; // pausa das falas que seguem sozinhas
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Folha de estilo: o index.html já inclui css/battle.css; isto só garante o estilo em páginas que não incluem.
if (typeof document !== 'undefined' && !document.querySelector('link[href*="battle.css"]')) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('../../css/battle.css', import.meta.url).href;
  document.head.appendChild(l);
}

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function restart(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
async function cssAnim(node, cls, ms) {
  restart(node, cls);
  await wait(ms);
  node.classList.remove(cls);
}
/** Web Animations com reserva (navegadores antigos só esperam). */
function animate(node, frames, opts) {
  try {
    const a = node.animate(frames, opts);
    if (a && a.finished) return { anim: a, done: a.finished.catch(() => {}) };
  } catch {
    /* sem suporte */
  }
  return { anim: null, done: wait(opts.duration || 0) };
}
function tween(ms, fn) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      fn(t);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}
const luminance = (hex) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
/** Variáveis CSS de um elemento: cor, cor escura e a cor de texto legível sobre a cor. */
const elVars = (id) => {
  const e = ELEMENTS[id] || ELEMENTS.comum;
  return `--el:${e.color};--el-dark:${e.dark};--el-ink:${luminance(e.color) > 0.6 ? e.dark : '#ffffff'}`;
};
function fillText(game, text) {
  const st = game.state || {};
  const vars = st.vars || {};
  const sp = (id) => (id && SPECIES[id] ? SPECIES[id].name : 'sua fera');
  return String(text)
    .replace(/\{nome\}/g, st.name || 'Ari')
    .replace(/\{inicial\}/g, sp(vars.inicial))
    .replace(/\{lia_inicial\}/g, sp(vars.lia_inicial));
}

/** Pessoa em pixel art (16×16) ampliada sem borrar. dir: 'down' (de frente) ou 'up' (de costas). */
function personCanvas(look, dir) {
  const url = humanArt(look, dir === 'up');
  if (url) {
    const img = document.createElement('img');
    img.className = 'bt-person3d';
    img.alt = '';
    img.src = url;
    return img;
  }
  const S = 8;
  const c = document.createElement('canvas');
  c.width = 16 * S;
  c.height = 16 * S;
  try {
    const sheet = characterSheet(LOOKS[look] ? look : 'man');
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const [sx, sy] = frameRect(dir, 0);
    ctx.drawImage(sheet, sx, sy, 16, 16, 0, 0, 16 * S, 16 * S);
  } catch {
    /* sem canvas: fica vazio */
  }
  return c;
}

const ICONS = {
  fight: '<svg viewBox="0 0 24 24"><path d="M4 20l3-1 11-11 1-4-4 1L4 16z" fill="#fff" stroke="#2a2238" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 15l6 6M5 21l-2-2" stroke="#2a2238" stroke-width="2" stroke-linecap="round"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M8 8V6a4 4 0 018 0v2" fill="none" stroke="#2a2238" stroke-width="2"/><rect x="4" y="8" width="16" height="13" rx="3" fill="#fff" stroke="#2a2238" stroke-width="1.6"/><path d="M4 13h16" stroke="#2a2238" stroke-width="1.6"/><rect x="10" y="11.5" width="4" height="3" rx="1" fill="#f5b301" stroke="#2a2238" stroke-width="1.2"/></svg>',
  party: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="16" rx="5" ry="4.2" fill="#fff" stroke="#2a2238" stroke-width="1.6"/><circle cx="5.5" cy="10" r="2.3" fill="#fff" stroke="#2a2238" stroke-width="1.5"/><circle cx="9.5" cy="6" r="2.3" fill="#fff" stroke="#2a2238" stroke-width="1.5"/><circle cx="14.5" cy="6" r="2.3" fill="#fff" stroke="#2a2238" stroke-width="1.5"/><circle cx="18.5" cy="10" r="2.3" fill="#fff" stroke="#2a2238" stroke-width="1.5"/></svg>',
  run: '<svg viewBox="0 0 24 24"><path d="M3 12h13M11 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 12h13M11 6l6 6-6 6" fill="none" stroke="#2a2238" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/><path d="M20 5v14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

// ---------------------------------------------------------------------------------------------- partículas
// Cada efeito: forma (classe s-*), movimento (função abaixo), quantidade, tamanho em cqw e cores.
const ELFX = {
  comum: { flash: null, parts: [{ shape: 'star', motion: 'burst', n: 7, size: 4.6, colors: ['#ffffff', '#fef3c7', '#fde68a'] }, { shape: 'dot', motion: 'burst', n: 8, size: 2.2, colors: ['#ffffff'] }] },
  fogo: { flash: '#fb923c', parts: [{ shape: 'flame', motion: 'rise', n: 14, size: 4.4, colors: ['#fb923c', '#f97316', '#ef4444'], dur: 820 }, { shape: 'dot', motion: 'burst', n: 6, size: 2, colors: ['#fde047'] }] },
  agua: { flash: '#7dd3fc', parts: [{ shape: 'bubble', motion: 'burst', n: 10, size: 4, colors: ['#7dd3fc', '#38bdf8', '#e0f2fe'] }, { shape: 'drop', motion: 'fall', n: 7, size: 2.6, colors: ['#38bdf8', '#7dd3fc'], dur: 600 }] },
  planta: { flash: null, parts: [{ shape: 'leaf', motion: 'swirl', n: 11, size: 3.8, colors: ['#4ade80', '#22c55e', '#a3e635'], dur: 860 }] },
  eletrico: { flash: '#fef08a', parts: [{ shape: 'bolt', motion: 'flicker', n: 7, size: 5.4, colors: ['#fde047', '#facc15', '#fef9c3'], dur: 700 }, { shape: 'spark', motion: 'burst', n: 8, size: 2.6, colors: ['#fef08a', '#ffffff'] }] },
  rocha: { flash: null, parts: [{ shape: 'rock', motion: 'fall', n: 7, size: 5, colors: ['#a8a29e', '#b08968', '#78716c'], dur: 620 }, { shape: 'dot', motion: 'burst', n: 6, size: 2, colors: ['#d6d3d1'] }] },
  vento: { flash: null, parts: [{ shape: 'arc', motion: 'spin', n: 5, size: 15, colors: ['#ecfeff', '#a5f3fc', '#ffffff'], dur: 760 }, { shape: 'streak', motion: 'wind', n: 8, size: 7, colors: ['#ffffff', '#cffafe'], dur: 520 }] },
  gelo: { flash: '#e0f2fe', parts: [{ shape: 'shard', motion: 'converge', n: 10, size: 4.2, colors: ['#e0f2fe', '#bae6fd', '#7dd3fc'] }, { shape: 'spark', motion: 'burst', n: 6, size: 2.8, colors: ['#ffffff'] }] },
  veneno: { flash: null, parts: [{ shape: 'bubble', motion: 'rise', n: 13, size: 3.4, colors: ['#c084fc', '#a855f7', '#e9d5ff'], dur: 860 }, { shape: 'drop', motion: 'burst', n: 6, size: 2.4, colors: ['#a855f7'] }] },
  metal: { flash: '#f1f5f9', parts: [{ shape: 'slash', motion: 'slash', n: 3, size: 11, colors: ['#e2e8f0', '#ffffff'], dur: 520 }, { shape: 'spark', motion: 'burst', n: 8, size: 2.4, colors: ['#f8fafc', '#fbbf24'] }] },
  sombra: { flash: '#1e1035', parts: [{ shape: 'ring', motion: 'ring', n: 3, size: 13, colors: ['#6d5a8c', '#a78bfa', '#3b2a5a'], dur: 760 }, { shape: 'dot', motion: 'converge', n: 10, size: 3, colors: ['#2e1f47', '#6d5a8c'] }] },
  luz: { flash: '#fffbeb', parts: [{ shape: 'ray', motion: 'rays', n: 12, size: 8, colors: ['#fef3c7', '#fde68a', '#ffffff'], dur: 720 }, { shape: 'spark', motion: 'burst', n: 8, size: 3, colors: ['#fffbeb', '#fde68a'] }] },
};

const STFX = {
  qmd: { cls: 'a-burn', sfx: 'weak', parts: [{ shape: 'flame', motion: 'rise', n: 9, size: 3.6, colors: ['#fb923c', '#ef4444', '#fde047'], dur: 760 }] },
  env: { cls: 'a-poison', sfx: 'weak', parts: [{ shape: 'bubble', motion: 'rise', n: 10, size: 3, colors: ['#c084fc', '#a855f7', '#e9d5ff'], dur: 820 }] },
  par: { cls: 'a-par', sfx: 'weak', parts: [{ shape: 'bolt', motion: 'flicker', n: 5, size: 4, colors: ['#fde047', '#facc15'], dur: 640 }] },
  son: { cls: 'a-sleep', sfx: null, parts: [{ shape: 'text', motion: 'z', n: 3, size: 4.6, colors: ['#f8fafc'], dur: 1100, text: 'Z' }] },
  cng: { cls: 'a-freeze', sfx: 'weak', parts: [{ shape: 'shard', motion: 'converge', n: 9, size: 3.6, colors: ['#e0f2fe', '#bae6fd', '#7dd3fc'] }] },
};

const MOTIONS = {
  burst(c, i, n) {
    const a = (i / n) * TAU + rnd(-0.3, 0.3);
    const r = rnd(0.35, 0.62) * c.w;
    return { x: c.x, y: c.y, dx: Math.cos(a) * r, dy: Math.sin(a) * r, r0: 0, r: rnd(-200, 200), d: rnd(0, 90), s0: 0.4, s1: 1 };
  },
  rise(c) {
    return { x: c.x + rnd(-0.45, 0.45) * c.w, y: c.y + rnd(0.05, 0.45) * c.h, dx: rnd(-0.1, 0.1) * c.w, dy: -rnd(0.45, 0.85) * c.h, r0: 0, r: rnd(-25, 25), d: rnd(0, 320), s0: 0.6, s1: 0.9 };
  },
  sink(c) {
    return { x: c.x + rnd(-0.45, 0.45) * c.w, y: c.y - rnd(0.25, 0.55) * c.h, dx: 0, dy: rnd(0.4, 0.7) * c.h, r0: 0, r: 0, d: rnd(0, 320), s0: 0.9, s1: 0.8 };
  },
  converge(c, i, n) {
    const a = (i / n) * TAU + rnd(-0.2, 0.2);
    const r = rnd(0.62, 0.82) * c.w;
    const rot = (a * 180) / Math.PI + 90;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, dx: -Math.cos(a) * r * 0.85, dy: -Math.sin(a) * r * 0.85, r0: rot, r: rot, d: rnd(0, 160), s0: 1, s1: 0.5 };
  },
  swirl(c, i, n) {
    const a = (i / n) * TAU;
    const r = 0.75 * c.w;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.6, dx: -Math.cos(a) * r + rnd(-0.1, 0.1) * c.w, dy: -Math.sin(a) * r * 0.6, r0: 0, r: 540, d: i * 40, s0: 0.8, s1: 0.6 };
  },
  fall(c, i) {
    return { x: c.x + rnd(-0.45, 0.45) * c.w, y: c.y - c.h * rnd(1.0, 1.3), dx: rnd(-0.05, 0.05) * c.w, dy: c.h * rnd(1.0, 1.2), r0: 0, r: rnd(-120, 120), d: i * 60, s0: 1, s1: 1, ease: 'cubic-bezier(.55,0,1,.45)' };
  },
  flicker(c) {
    const r = rnd(-30, 30);
    return { x: c.x + rnd(-0.5, 0.5) * c.w, y: c.y + rnd(-0.45, 0.3) * c.h, r0: r, r, d: rnd(0, 300), anim: 'flicker' };
  },
  spin(c, i) {
    return { x: c.x, y: c.y + rnd(-0.25, 0.25) * c.h, r0: rnd(0, 90), r: 600, d: i * 70, anim: 'spin', s0: 0.3, s1: 1.3 };
  },
  wind(c) {
    return { x: c.x - c.w * 0.9, y: c.y + rnd(-0.5, 0.5) * c.h, dx: c.w * 1.8, dy: rnd(-0.1, 0.1) * c.h, r0: 0, r: 0, d: rnd(0, 250), s0: 1, s1: 1 };
  },
  slash(c, i, n) {
    const r = -40 + (i * 80) / Math.max(1, n - 1);
    return { x: c.x, y: c.y + (i - (n - 1) / 2) * 0.16 * c.h, r0: r, r, d: i * 110, anim: 'slash' };
  },
  ring(c, i) {
    return { x: c.x, y: c.y, r0: 0, r: 0, d: i * 140, anim: 'ring' };
  },
  rays(c, i, n) {
    const r = (i / n) * 360;
    return { x: c.x, y: c.y, r0: r, r, d: rnd(0, 140), anim: 'ray' };
  },
  puff(c) {
    return { x: c.x, y: c.y, dx: rnd(-0.5, 0.5) * c.w, dy: rnd(-0.5, 0.2) * c.h, r0: 0, r: rnd(-90, 90), d: c.d || 0, s0: 1, s1: 0.15 };
  },
  dust(c, i, n) {
    const side = i % 2 ? 1 : -1;
    return { x: c.x + side * rnd(0.05, 0.3) * c.w, y: c.y, dx: side * rnd(0.35, 0.7) * c.w, dy: -rnd(0.05, 0.25) * c.h, r0: 0, r: 0, d: rnd(0, 120), s0: 0.6, s1: 1.4 };
  },
  streak(c) {
    return { x: c.x + rnd(-0.2, 0.2) * c.w, y: c.y + rnd(-0.5, 0.4) * c.h, dx: -c.dir * c.w * rnd(0.7, 1.1), dy: 0, r0: 0, r: 0, d: rnd(0, 120), s0: 1, s1: 1 };
  },
  z(c, i) {
    return { x: c.x + c.w * 0.15, y: c.y - c.h * 0.2, dx: c.w * (0.3 + i * 0.12), dy: -c.h * (0.45 + i * 0.12), r0: -10, r: 15, d: i * 260, s0: 0.5, s1: 1.2 };
  },
};

// ---------------------------------------------------------------------------------------------- a tela

class BattleScreen {
  constructor(game, opts) {
    this.game = game;
    this.kind = opts.kind === 'trainer' ? 'trainer' : 'wild';
    this.enemy = opts.enemy || [];
    this.trainer = opts.trainer || null;
    this.canRun = opts.canRun !== false;
    this.bg = BGS.includes(opts.bg) ? opts.bg : 'grass';
    this.party = game.state.party;
    this.shown = { player: null, enemy: null };
    this.known = new Set(); // espécies cuja eficácia já pode ser mostrada no menu de golpes
    this.leveled = new Set(); // uids que subiram de nível nesta batalha
    this.snap = new Map();
    this.sentOnce = { player: false, enemy: false };
    this.trainerOn = { player: false, enemy: false };
    this.mode = null;
    this.modeAt = 0;
    this.actSel = 0;
    this.mvSel = 0;
    this.capturedOrb = null;
  }

  // ------------------------------------------------------------------------------------ montagem

  build() {
    const host = document.getElementById('battle');
    this.host = host;
    host.innerHTML = '';
    const root = el('div', `bt-root bg-${this.bg} kind-${this.kind} pre`);
    root.innerHTML = `
      <div class="bt-field">
        <div class="bt-bg"><i class="d d1"></i><i class="d d2"></i><i class="d d3"></i><i class="d d4"></i></div>
        <div class="bt-plat enemy"></div>
        <div class="bt-plat player"></div>
        <div class="bt-trainer enemy gone"></div>
        <div class="bt-trainer player gone"></div>
        <div class="bt-mon enemy gone"><div class="bt-sprite"></div></div>
        <div class="bt-mon player gone"><div class="bt-sprite"></div></div>
      </div>
      <div class="bt-fx"></div>
      <div class="bt-balls enemy off"></div>
      <div class="bt-balls player off"></div>
      <div class="bt-info enemy off">
        <div class="bi-top"><span class="bi-name"></span><span class="bi-caught orb-s" title="Já capturada"></span><span class="bi-lv"></span></div>
        <div class="bi-mid"><span class="bi-els"></span><span class="bi-st"></span></div>
        <div class="bi-hp"><b>PV</b><div class="bar"><i></i></div></div>
        <div class="bi-num"></div>
      </div>
      <div class="bt-info player off">
        <div class="bi-top"><span class="bi-name"></span><span class="bi-st"></span><span class="bi-lv"></span></div>
        <div class="bi-hp"><b>PV</b><div class="bar"><i></i></div></div>
        <div class="bi-num"></div>
        <div class="bi-xp"><b>XP</b><div class="bar xp"><i></i></div></div>
      </div>
      <div class="bt-evo off">
        <div class="evo-rays"></div>
        <div class="evo-sprite a"></div>
        <div class="evo-sprite b"></div>
        <button class="evo-cancel" type="button">B: parar</button>
      </div>
      <div class="bt-text"><div class="bt-msg"></div><div class="bt-arrow"></div></div>
      <div class="bt-actions off">
        <button class="bt-act fight" data-i="0" type="button"><span class="ic">${ICONS.fight}</span>Lutar</button>
        <button class="bt-act bag" data-i="1" type="button"><span class="ic">${ICONS.bag}</span>Bolsa</button>
        <button class="bt-act party" data-i="2" type="button"><span class="ic">${ICONS.party}</span>Feras</button>
        <button class="bt-act run" data-i="3" type="button"><span class="ic">${ICONS.run}</span>Fugir</button>
      </div>
      <div class="bt-moves off"></div>
      <div class="bt-pick off"></div>
      <div class="bt-flash"></div>`;
    host.appendChild(root);
    this.root = root;
    const q = (s) => root.querySelector(s);
    this.field = q('.bt-field');
    this.fx = q('.bt-fx');
    this.plat = { player: q('.bt-plat.player'), enemy: q('.bt-plat.enemy') };
    this.trainerEl = { player: q('.bt-trainer.player'), enemy: q('.bt-trainer.enemy') };
    this.monEl = { player: q('.bt-mon.player'), enemy: q('.bt-mon.enemy') };
    this.sprite = { player: q('.bt-mon.player .bt-sprite'), enemy: q('.bt-mon.enemy .bt-sprite') };
    this.info = { player: q('.bt-info.player'), enemy: q('.bt-info.enemy') };
    this.balls = { player: q('.bt-balls.player'), enemy: q('.bt-balls.enemy') };
    this.textBox = q('.bt-text');
    this.msg = q('.bt-msg');
    this.arrow = q('.bt-arrow');
    this.actions = q('.bt-actions');
    this.moves = q('.bt-moves');
    this.pickEl = q('.bt-pick');
    this.flashEl = q('.bt-flash');
    this.evoEl = q('.bt-evo');
    host.hidden = false;
    this.popInput = Input.push((b) => this.mode && this.mode.onBtn && this.mode.onBtn(b));
    this.onClick = (e) => {
      if (!this.mode || !this.mode.onTap) return;
      if (performance.now() - this.modeAt < 140) return;
      this.mode.onTap(e);
    };
    root.addEventListener('click', this.onClick);
  }

  setMode(m) {
    this.mode = m;
    this.modeAt = performance.now();
  }

  destroy() {
    if (this.popInput) this.popInput();
    this.popInput = null;
    if (this.root) this.root.removeEventListener('click', this.onClick);
    for (const m of [...this.party, ...this.enemy]) if (m) delete m._fainted;
    if (this.host) {
      this.host.hidden = true;
      this.host.innerHTML = '';
    }
  }

  textSpeed() {
    const o = (this.game.state && this.game.state.options) || {};
    return clamp(Math.round(o.textSpeed || 2), 1, 3);
  }

  other(side) {
    return side === 'player' ? 'enemy' : 'player';
  }

  snapshot() {
    this.snap = new Map();
    for (const m of [...this.party, ...this.enemy]) this.snap.set(m, { hp: m.hp, status: m.status, level: m.level, xp: m.xp });
  }

  // ------------------------------------------------------------------------------------ fluxo

  async run() {
    const { game } = this;
    this.build();
    for (const m of this.party) delete m._fainted;
    Audio.play(this.kind === 'wild' ? 'battle' : (this.trainer && this.trainer.music) || 'trainer');
    this.battle = new Battle({
      party: this.party,
      enemy: this.enemy,
      kind: this.kind,
      trainer: this.trainer,
      xpShare: typeof game.hasItem === 'function' ? !!game.hasItem('pena') : false,
    });
    this.snapshot();
    await this.intro();
    await this.play(this.battle.start());
    while (!this.battle.over) {
      if (this.battle.needs === 'switch') {
        const idx = await this.forcedSwitch();
        this.clearText();
        this.snapshot();
        await this.play(this.battle.chooseSwitch(idx));
        continue;
      }
      const action = await this.chooseAction();
      if (!action) continue;
      this.clearText();
      this.snapshot();
      await this.play(this.battle.act(action));
    }
    return this.finish();
  }

  async intro() {
    const root = this.root;
    const tp = this.trainerEl.player;
    tp.appendChild(personCanvas(playerLook(this.game.state), 'up'));
    tp.classList.remove('gone');
    this.trainerOn.player = true;
    if (this.kind === 'trainer') {
      const te = this.trainerEl.enemy;
      te.appendChild(personCanvas((this.trainer && this.trainer.look) || 'man', 'down'));
      te.classList.remove('gone');
      this.trainerOn.enemy = true;
    } else if (this.enemy[0]) {
      this.sprite.enemy.innerHTML = creatureSVG(this.enemy[0].species);
      this.monEl.enemy.classList.remove('gone');
    }
    root.classList.remove('pre');
    restart(root, this.kind === 'trainer' ? 'reveal-bars' : 'reveal-circle');
    const enemyThing = this.kind === 'trainer' ? this.trainerEl.enemy : this.monEl.enemy;
    for (const n of [this.plat.enemy, enemyThing]) restart(n, 'a-enter-l');
    for (const n of [this.plat.player, tp]) restart(n, 'a-enter-r');
    await wait(1000);
    root.classList.remove('reveal-bars', 'reveal-circle');
    for (const n of [this.plat.enemy, enemyThing, this.plat.player, tp]) n.classList.remove('a-enter-l', 'a-enter-r');
    if (this.kind === 'trainer') {
      this.renderBalls('enemy', this.enemy);
      this.renderBalls('player', this.party);
      await wait(250);
    }
  }

  renderBalls(side, list) {
    const box = this.balls[side];
    let h = '';
    for (let i = 0; i < 6; i++) {
      const m = list[i];
      const cls = !m ? 'empty' : m.hp <= 0 ? 'ko' : m.status ? 'st' : '';
      h += `<i class="ball orb-s ${cls}" style="--i:${i}"></i>`;
    }
    box.innerHTML = h;
    restart(box, 'show');
    box.classList.remove('off');
  }

  ballsOut(side) {
    this.balls[side].classList.add('off');
    this.balls[side].classList.remove('show');
  }

  async chooseAction() {
    for (;;) {
      const pm = this.battle.pmon;
      const choice = await this.actionMenu(`O que ${monName(pm)} vai fazer?`);
      if (choice === 0) {
        const mv = await this.moveMenu();
        if (mv == null) continue;
        return { type: 'move', index: mv };
      }
      if (choice === 1) {
        const a = await this.bagAction();
        if (a) return a;
        continue;
      }
      if (choice === 2) {
        const a = await this.partyAction();
        if (a) return a;
        continue;
      }
      if (choice === 3) {
        if (this.kind === 'wild' && !this.canRun) {
          await this.say('Não dá para fugir!');
          continue;
        }
        return { type: 'run' };
      }
    }
  }

  async bagAction() {
    const { game } = this;
    const wild = this.kind === 'wild';
    let res = null;
    this.clearText();
    try {
      res = typeof Menus.openBag === 'function' ? await Menus.openBag(game, { inBattle: true, wild }) : await this.fallbackBag(wild);
    } catch (err) {
      console.error(err);
      res = null;
    }
    if (!res || !res.item) return null;
    const it = ITEMS[res.item];
    if (!it) return null;
    if (it.kind === 'orb') {
      if (!wild) {
        await this.say('Não dá para capturar a fera de outro domador!');
        return null;
      }
      game.takeItem(res.item, 1);
      return { type: 'capture', item: res.item };
    }
    if (['heal', 'revive', 'status', 'pp'].includes(it.kind)) {
      const target = res.target ?? this.battle.pi;
      const mon = this.party[target];
      if (!mon) return null;
      const why = uselessReason(it, mon);
      if (why) {
        await this.say(why);
        return null;
      }
      game.takeItem(res.item, 1);
      return { type: 'item', item: res.item, target };
    }
    await this.say('Agora não é hora de usar isso!');
    return null;
  }

  async partyAction() {
    let idx = null;
    this.clearText();
    try {
      idx = typeof Menus.openParty === 'function' ? await Menus.openParty(this.game, { mode: 'battle', active: this.battle.pi }) : await this.fallbackParty(false);
    } catch (err) {
      console.error(err);
      idx = null;
    }
    if (idx == null || idx < 0) return null;
    const m = this.party[idx];
    if (!m) return null;
    if (idx === this.battle.pi) {
      await this.say(`${monName(m)} já está lutando!`);
      return null;
    }
    if (m.hp <= 0) {
      await this.say(`${monName(m)} não tem forças para lutar!`);
      return null;
    }
    return { type: 'switch', index: idx };
  }

  async forcedSwitch() {
    for (;;) {
      this.showText('Escolha a próxima fera!');
      let idx = null;
      try {
        idx = typeof Menus.openParty === 'function' ? await Menus.openParty(this.game, { mode: 'battle', active: this.battle.pi, canCancel: false, title: 'Quem vai lutar agora?' }) : await this.fallbackParty(true);
      } catch (err) {
        console.error(err);
        idx = await this.fallbackParty(true);
      }
      const m = idx == null ? null : this.party[idx];
      if (m && m.hp > 0) return idx;
      if (m) await this.say(`${monName(m)} não tem forças para lutar!`);
      else await this.say('Escolha uma fera para continuar a batalha!');
    }
  }

  async fallbackBag(wild) {
    const bag = this.game.state.bag || {};
    const ids = Object.keys(bag).filter((id) => bag[id] > 0 && ITEMS[id] && ['heal', 'revive', 'status', 'pp', 'orb'].includes(ITEMS[id].kind));
    if (!ids.length) {
      await this.say('A bolsa não tem nada que sirva agora.');
      return null;
    }
    const items = ids.map((id) => ({ label: esc(ITEMS[id].name), right: `×${bag[id]}`, sub: esc(ITEMS[id].desc || ''), disabled: ITEMS[id].kind === 'orb' && !wild }));
    const i = await choose(items, { title: 'Bolsa', cls: 'bt-fallback' });
    if (i == null) return null;
    const id = ids[i];
    if (ITEMS[id].kind === 'orb') return { item: id };
    const target = await this.fallbackParty(false, `Usar ${esc(ITEMS[id].name)} em qual fera?`);
    if (target == null) return null;
    return { item: id, target };
  }

  fallbackParty(forced, title) {
    const items = this.party.map((m) => ({
      label: esc(monName(m)),
      right: `Nv ${m.level}`,
      sub: `Vida ${m.hp}/${maxHp(m)}${m.status ? ` · ${STATUS_NAMES[m.status]}` : ''}`,
    }));
    return choose(items, { title: title || (forced ? 'Escolha a próxima fera' : 'Feras'), cancel: !forced, cls: 'bt-fallback' });
  }

  async finish() {
    const { game } = this;
    let result = this.battle.over;
    this.clearMenus();
    if (result === 'win' && this.kind === 'wild' && (await this.faintedCapture())) result = 'caught';
    if (result === 'win' && this.trainer && this.trainer.prize) game.state.money = (game.state.money || 0) + this.trainer.prize;
    if (result === 'caught' && this.battle.caught) await this.deliverCaught(this.battle.caught);
    if (result !== 'lose') {
      for (const m of this.party) {
        if (this.leveled.has(m.uid) && canEvolve(m)) await this.evolveSeq(m);
      }
    }
    this.root.classList.add('closing');
    await wait(320);
    return result;
  }

  /** Fera selvagem desmaiada: dá para tentar capturar com uma Orbe (ela está fraquinha, então é mais fácil). */
  async faintedCapture() {
    const mon = this.battle.emon;
    if (!mon) return false;
    const bag = this.game.state.bag || {};
    const name = SPECIES[mon.species].name;
    let asked = false;
    for (;;) {
      const orbs = ['orbe', 'orbegrande', 'orbemestre'].filter((id) => (bag[id] || 0) > 0 && ITEMS[id]);
      if (!orbs.length) {
        if (asked) await this.say('Acabaram as Orbes…');
        return false;
      }
      const q = asked ? `Tentar de novo com outra Orbe?` : `${name} desmaiou. Quer tentar capturar com uma Orbe?`;
      if (!(await this.askYesNo(q))) return false;
      asked = true;
      let id = orbs[0];
      if (orbs.length > 1) {
        this.showText('Qual Orbe?');
        this.textBox.classList.add('with-pick');
        const i = await this.pickList(orbs.map((o) => ({ html: `${esc(ITEMS[o].name)} ×${bag[o]}` })), { cls: 'yesno' });
        this.textBox.classList.remove('with-pick');
        if (i == null || i < 0) return false;
        id = orbs[i];
      }
      bag[id] -= 1;
      if (bag[id] <= 0) delete bag[id];
      mon.hp = 1;
      mon.status = null;
      const r = captureRoll(mon, ITEMS[id].bonus, Math.random, bigOrbTry(this.battle, id));
      const wrap = this.monEl.enemy;
      wrap.classList.remove('gone');
      this.sprite.enemy.style.transform = '';
      this.sprite.enemy.style.opacity = '';
      await this.say(`Você lançou ${ITEMS[id].name === 'Orbe' ? 'uma Orbe' : `uma ${ITEMS[id].name}`}!`);
      await this.captureAnim(r.shakes, r.success);
      if (r.success) {
        await this.say(`Pronto! ${name} foi capturado!`);
        this.battle.caught = mon; // finish() entrega a fera (apelido + time)
        return true;
      }
      await this.say(['Ah, não! Escapou da Orbe!', 'Quase! Foi por pouco!', 'Ele se soltou da Orbe!'][Math.min(2, r.shakes)]);
      wrap.classList.add('gone');
    }
  }

  async deliverCaught(mon) {
    const { game } = this;
    delete mon._fainted;
    game.markCaught(mon.species);
    const name = SPECIES[mon.species].name;
    if (await this.askYesNo(`Quer dar um apelido para ${name}?`)) {
      let nick = '';
      try {
        nick = await promptText(`Apelido para ${esc(name)}`, '', 10);
      } catch (err) {
        console.error(err);
      }
      nick = String(nick || '').trim();
      if (nick && nick !== name) mon.nick = nick;
    }
    const where = game.addMon(mon);
    if (where === 'box') await this.say(`Seu time está cheio! A fera ${monName(mon)} foi enviada ao Guarda-Cristal.`);
  }

  // ------------------------------------------------------------------------------------ eventos do motor

  async play(ev) {
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      const next = ev[i + 1];
      try {
        switch (e.t) {
          case 'msg': {
            const auto = !!next && ((next.t === 'anim' && next.kind === 'attack') || next.t === 'recall' || next.t === 'capture');
            if (/^Você fugiu/.test(e.text)) Audio.sfx('run');
            if (this.trainer && e.text.startsWith(`Você venceu ${this.trainer.name}`)) this.trainerBack();
            await this.say(e.text, { auto });
            break;
          }
          case 'send': {
            let with_ = null;
            if (next && next.t === 'msg' && !(e.side === 'enemy' && this.kind === 'wild' && !this.sentOnce.enemy)) {
              with_ = next;
              i++;
            }
            await Promise.all([this.sendAnim(e.side, e.mon), with_ ? this.say(with_.text, { auto: true, delay: 380 }) : null]);
            break;
          }
          case 'recall':
            await this.recallAnim(e.side);
            break;
          case 'hp':
            await this.hpAnim(e.side, e.hp, e.max);
            break;
          case 'anim':
            await this.animEvent(e, ev, i);
            break;
          case 'status':
            await this.statusEvent(e);
            break;
          case 'xp':
            await this.xpEvent(e);
            break;
          case 'level':
            await this.levelEvent(e);
            break;
          case 'learnPrompt':
            await this.learnPrompt(e);
            break;
          case 'capture':
            await this.captureAnim(e.shakes, e.success);
            break;
          default:
            break; // needSwitch, end
        }
      } catch (err) {
        console.error('batalha: erro ao mostrar', e, err);
      }
    }
  }

  async animEvent(e, ev, i) {
    const { side, kind } = e;
    if (kind === 'attack') {
      const nx = ev[i + 1];
      const missed = !!nx && nx.t === 'msg' && nx.text === 'Mas errou!';
      await this.attackAnim(side, e, missed);
    } else if (kind === 'hit') {
      let crit = false;
      for (let j = i + 1; j < Math.min(ev.length, i + 4); j++) {
        if (ev[j].t === 'anim') break;
        if (ev[j].t === 'msg' && ev[j].text === 'Um golpe crítico!') crit = true;
      }
      if (side === 'enemy' && this.shown.enemy) this.known.add(this.shown.enemy.mon.species);
      await this.hitAnim(side, e.eff, crit);
    } else if (kind === 'heal') await this.healAnim(side);
    else if (kind === 'stat') await this.statAnim(side, e.up);
    else if (kind === 'status') await this.statusAnim(side, e.status);
    else if (kind === 'faint') {
      await this.faintAnim(side);
      const lastWin = side === 'enemy' && this.battle.over === 'win' && !ev.slice(i + 1).some((x) => x.t === 'send' && x.side === 'enemy');
      if (lastWin) {
        Audio.stop();
        Audio.jingle('victory');
      }
    }
  }

  // ------------------------------------------------------------------------------------ texto

  clearText() {
    this.msg.textContent = '';
    this.arrow.classList.remove('on');
  }

  showText(text) {
    this.textBox.classList.remove('off');
    this.msg.textContent = fillText(this.game, text);
    this.arrow.classList.remove('on');
  }

  async say(text, opts = {}) {
    const pages = paginate(fillText(this.game, text), 100);
    for (let p = 0; p < pages.length; p++) await this.typePage(pages[p], { ...opts, auto: opts.auto && p === pages.length - 1 });
  }

  /** Uma página: máquina de escrever; A/B/toque completa e depois avança. auto: segue sozinha após uma pausa. */
  typePage(text, { auto = false, delay = 0, noHold = false } = {}) {
    return new Promise((resolve) => {
      this.textBox.classList.remove('off');
      const msg = this.msg;
      const arrow = this.arrow;
      arrow.classList.remove('on');
      const speed = this.textSpeed();
      const d = CHAR_MS[speed];
      let i = 0;
      let typing = true;
      let timer = null;
      let ended = false;
      const render = () => {
        msg.innerHTML = `${esc(text.slice(0, i))}<span class="rest">${esc(text.slice(i))}</span>`;
      };
      const end = () => {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        if (this.mode === mode) this.setMode(null);
        arrow.classList.remove('on');
        resolve();
      };
      const finishTyping = () => {
        typing = false;
        clearTimeout(timer);
        msg.textContent = text;
        if (noHold) end();
        else if (auto) timer = setTimeout(end, Math.max(AUTO_HOLD[speed], delay));
        else arrow.classList.add('on');
      };
      const adv = () => {
        if (typing) finishTyping();
        else {
          if (!auto) Audio.sfx('blip');
          end();
        }
      };
      const mode = { onBtn: (b) => (b === 'a' || b === 'b') && adv(), onTap: adv };
      this.setMode(mode);
      const step = () => {
        i += text[i] === ' ' ? 2 : 1;
        if (i >= text.length) finishTyping();
        else {
          render();
          timer = setTimeout(step, d);
        }
      };
      if (!d) finishTyping();
      else {
        render();
        timer = setTimeout(step, d);
      }
    });
  }

  // ------------------------------------------------------------------------------------ menus

  clearMenus() {
    this.actions.classList.add('off');
    this.moves.classList.add('off');
    this.pickEl.classList.add('off');
    this.textBox.classList.remove('with-actions', 'off');
  }

  actionMenu(prompt) {
    this.clearMenus();
    this.textBox.classList.add('with-actions');
    this.showText(prompt);
    this.actions.classList.remove('off');
    restart(this.actions, 'pop');
    const btns = [...this.actions.querySelectorAll('.bt-act')];
    const runBtn = btns[3];
    runBtn.classList.toggle('dim', this.kind === 'trainer' || !this.canRun);
    return new Promise((resolve) => {
      let sel = this.actSel || 0;
      const paint = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const done = (i) => {
        this.actSel = i;
        this.actions.classList.add('off');
        this.textBox.classList.remove('with-actions');
        this.setMode(null);
        resolve(i);
      };
      this.setMode({
        onBtn: (b) => {
          if (b === 'a') {
            Audio.sfx('select');
            done(sel);
            return;
          }
          if (b === 'up' || b === 'down') sel ^= 2;
          else if (b === 'left' || b === 'right') sel ^= 1;
          else return;
          Audio.sfx('blip');
          paint();
        },
        onTap: (e) => {
          const b = e.target.closest('.bt-act');
          if (!b) return;
          sel = +b.dataset.i;
          paint();
          Audio.sfx('select');
          done(sel);
        },
      });
      paint();
    });
  }

  effHint(moveId) {
    const mv = MOVES[moveId];
    const em = this.battle.emon;
    if (!mv || mv.cat === 'est' || !em || !this.known.has(em.species)) return '';
    const m = effectiveness(mv.el, SPECIES[em.species].types);
    if (m === 0) return '<span class="mv-eff none">✕ Nulo</span>';
    if (m >= 2) return '<span class="mv-eff super">▲ Super</span>';
    if (m < 1) return '<span class="mv-eff weak">▼ Fraco</span>';
    return '<span class="mv-eff">Normal</span>';
  }

  moveMenu() {
    const mon = this.battle.pmon;
    if (!mon.moves.length || mon.moves.every((m) => m.pp <= 0)) return Promise.resolve(-1);
    this.clearMenus();
    this.textBox.classList.add('off');
    const cells = [];
    for (let i = 0; i < 4; i++) {
      const m = mon.moves[i];
      if (!m) {
        cells.push('<div class="mv empty"><span class="mv-name">—</span></div>');
        continue;
      }
      const mv = MOVES[m.id];
      const E = ELEMENTS[mv.el] || ELEMENTS.comum;
      const low = m.pp <= 0 ? 'out' : m.pp <= Math.ceil(mv.pp / 4) ? 'low' : '';
      cells.push(
        `<button type="button" class="mv ${m.pp <= 0 ? 'nopp' : ''}" data-i="${i}" style="${elVars(mv.el)}">` +
          `<span class="mv-name">${esc(mv.name)}</span>` +
          `<span class="mv-sub"><span class="mv-el">${E.name}</span><span class="mv-pp ${low}">PP ${m.pp}/${mv.pp}</span>${this.effHint(m.id)}</span>` +
          `</button>`,
      );
    }
    this.moves.innerHTML = `<div class="mv-grid">${cells.join('')}</div><button type="button" class="mv-back" aria-label="Voltar"><span>◀</span><small>B</small></button>`;
    this.moves.classList.remove('off');
    restart(this.moves, 'pop');
    const btns = [...this.moves.querySelectorAll('.mv')];
    const n = mon.moves.length;
    return new Promise((resolve) => {
      let sel = clamp(this.mvSel || 0, 0, n - 1);
      const paint = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const done = (v) => {
        this.moves.classList.add('off');
        this.textBox.classList.remove('off');
        this.setMode(null);
        resolve(v);
      };
      const choose_ = (i) => {
        const m = mon.moves[i];
        if (!m) return;
        if (m.pp <= 0) {
          Audio.sfx('bump');
          cssAnim(btns[i], 'nope', 360);
          return;
        }
        this.mvSel = i;
        Audio.sfx('select');
        done(i);
      };
      this.setMode({
        onBtn: (b) => {
          let to = sel;
          if (b === 'a') return choose_(sel);
          if (b === 'b') {
            Audio.sfx('back');
            return done(null);
          }
          if (b === 'up' || b === 'down') to = sel ^ 2;
          else if (b === 'left' || b === 'right') to = sel ^ 1;
          else return;
          if (to < n) {
            sel = to;
            Audio.sfx('blip');
            paint();
          }
        },
        onTap: (e) => {
          if (e.target.closest('.mv-back')) {
            Audio.sfx('back');
            return done(null);
          }
          const b = e.target.closest('.mv[data-i]');
          if (!b) return;
          sel = +b.dataset.i;
          paint();
          choose_(sel);
        },
      });
      paint();
    });
  }

  /** Lista própria da batalha (Sim/Não, esquecer golpe). items: [{html, cls}] → índice ou null. */
  pickList(items, { cls = '', cancel = true, start = 0 } = {}) {
    const box = this.pickEl;
    box.className = `bt-pick ${cls}`;
    box.innerHTML = items.map((it, i) => `<button type="button" class="pk ${it.cls || ''}" data-i="${i}">${it.html}</button>`).join('');
    restart(box, 'pop');
    const btns = [...box.querySelectorAll('.pk')];
    return new Promise((resolve) => {
      let sel = clamp(start, 0, items.length - 1);
      const paint = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const done = (v) => {
        box.classList.add('off');
        this.setMode(null);
        resolve(v);
      };
      this.setMode({
        onBtn: (b) => {
          if (b === 'a') {
            Audio.sfx('select');
            return done(sel);
          }
          if (b === 'b') {
            if (!cancel) return;
            Audio.sfx('back');
            return done(null);
          }
          if (b === 'up') sel = (sel - 1 + items.length) % items.length;
          else if (b === 'down') sel = (sel + 1) % items.length;
          else return;
          Audio.sfx('blip');
          paint();
        },
        onTap: (e) => {
          const b = e.target.closest('.pk');
          if (!b) return;
          sel = +b.dataset.i;
          paint();
          Audio.sfx('select');
          done(sel);
        },
      });
      paint();
    });
  }

  async askYesNo(text) {
    await this.typePage(fillText(this.game, text), { noHold: true });
    this.textBox.classList.add('with-pick');
    const v = await this.pickList([{ html: 'Sim' }, { html: 'Não' }], { cls: 'yesno' });
    this.textBox.classList.remove('with-pick');
    return v === 0;
  }

  moveRow(id, pp, tag = '') {
    const mv = MOVES[id];
    const E = ELEMENTS[mv.el] || ELEMENTS.comum;
    const pow = mv.cat === 'est' ? 'Efeito' : `Poder ${mv.pow}`;
    return `<span class="pk-mv" style="${elVars(mv.el)}"><span class="mv-el">${E.name}</span><span class="pk-name">${esc(mv.name)}</span>${tag}<span class="pk-info">${pow} · PP ${pp ?? mv.pp}/${mv.pp}</span></span>`;
  }

  async learnPrompt(e) {
    const mon = this.party.find((m) => m.uid === e.uid);
    const mv = MOVES[e.move];
    if (!mon || !mv) return;
    const name = monName(mon);
    await this.say(`${name} quer aprender ${mv.name}! Mas ${name} já sabe quatro golpes.`);
    for (;;) {
      this.showText(`Qual golpe ${name} deve esquecer para aprender ${mv.name}?`);
      const items = mon.moves.map((m) => ({ html: this.moveRow(m.id, m.pp) }));
      items.push({ html: this.moveRow(e.move, null, '<span class="pk-new">NOVO</span>'), cls: 'new' });
      const idx = await this.pickList(items, { cls: 'learn' });
      if (idx != null && idx < mon.moves.length) {
        const old = MOVES[mon.moves[idx].id].name;
        if (learnMove(mon, e.move, idx)) {
          await this.say('1, 2 e… pronto!');
          Audio.sfx('level');
          await this.say(`${name} esqueceu ${old} e aprendeu ${mv.name}!`);
        }
        return;
      }
      if (await this.askYesNo(`Desistir de aprender ${mv.name}?`)) {
        await this.say(`${name} não aprendeu ${mv.name}.`);
        return;
      }
    }
  }

  // ------------------------------------------------------------------------------------ caixas de informação

  renderInfo(side) {
    const s = this.shown[side];
    const box = this.info[side];
    if (!s) return;
    const sp = SPECIES[s.mon.species];
    box.querySelector('.bi-name').textContent = monName(s.mon);
    box.querySelector('.bi-lv').textContent = `Nv ${s.level}`;
    if (side === 'enemy') {
      box.querySelector('.bi-els').innerHTML = sp.types.map((t) => `<span class="bi-el" style="${elVars(t)}">${(ELEMENTS[t] || ELEMENTS.comum).name}</span>`).join('');
      const caught = !!(this.game.state.caught && this.game.state.caught[s.mon.species]);
      box.querySelector('.bi-caught').classList.toggle('on', caught);
    }
    this.renderStatus(side);
    this.setHpBar(side, s.hp, s.max);
    if (side === 'player') this.setXpBar(s.xpShown);
  }

  renderStatus(side) {
    const s = this.shown[side];
    const st = s && s.status;
    this.info[side].querySelector('.bi-st').innerHTML = st ? `<span class="st st-${st}">${STATUS_SHORT[st]}</span>` : '';
  }

  setHpBar(side, v, max) {
    const box = this.info[side];
    const pct = max > 0 ? clamp(v / max, 0, 1) : 0;
    const bar = box.querySelector('.bi-hp .bar');
    bar.firstElementChild.style.width = `${pct * 100}%`;
    bar.classList.toggle('y', pct <= 0.5 && pct > 0.2);
    bar.classList.toggle('r', pct <= 0.2);
    box.querySelector('.bi-num').textContent = `${Math.ceil(v)}/${max}`;
  }

  setXpBar(frac) {
    this.info.player.querySelector('.bi-xp .bar > i').style.width = `${clamp(frac || 0, 0, 1) * 100}%`;
  }

  xpFrac(level, xp) {
    if (level >= MAX_LEVEL) return 1;
    const a = xpForLevel(level);
    const b = xpForLevel(level + 1);
    return clamp((xp - a) / Math.max(1, b - a), 0, 1);
  }

  async infoIn(side) {
    const box = this.info[side];
    box.classList.remove('off');
    await wait(300);
  }

  infoOut(side) {
    this.info[side].classList.add('off');
  }

  async hpAnim(side, hp, max) {
    const s = this.shown[side];
    if (!s || s.hidden) return;
    const from = s.hp;
    s.max = max;
    s.hp = hp;
    if (from === hp) {
      this.setHpBar(side, hp, max);
      return;
    }
    this.dmgNum(side, Math.round(hp - from));
    const dur = Math.min(1300, 380 + (Math.abs(hp - from) / Math.max(1, max)) * 1000);
    await tween(dur, (t) => this.setHpBar(side, from + (hp - from) * t, max));
    await wait(120);
  }

  async xpAnim(to) {
    const s = this.shown.player;
    const from = s.xpShown || 0;
    if (Math.abs(to - from) < 0.001) return;
    const dur = 250 + Math.abs(to - from) * 1100;
    await tween(dur, (t) => this.setXpBar(from + (to - from) * t));
    s.xpShown = to;
  }

  async xpEvent(e) {
    const s = this.shown.player;
    if (!s || s.hidden || s.mon.uid !== e.uid) return;
    s.xpTarget = { level: e.level, xp: e.xp };
    await this.xpAnim(e.level > s.level ? 1 : this.xpFrac(s.level, e.xp));
  }

  async levelEvent(e) {
    this.leveled.add(e.uid);
    Audio.sfx('level');
    const s = this.shown.player;
    if (s && !s.hidden && s.mon.uid === e.uid) {
      s.level = e.level;
      this.info.player.querySelector('.bi-lv').textContent = `Nv ${e.level}`;
      restart(this.info.player, 'lvup');
      this.spawn('player', { shape: 'spark', motion: 'rise', n: 12, size: 3, colors: ['#fde047', '#fbbf24', '#ffffff'], dur: 900 });
      this.spawn('player', { shape: 'ring', motion: 'ring', n: 2, size: 14, colors: ['#fde047'], dur: 700 });
      cssAnim(this.sprite.player, 'a-levelup', 900);
      s.xpShown = 0;
      this.setXpBar(0);
      const tgt = s.xpTarget;
      if (tgt && e.level < tgt.level) await this.xpAnim(1);
      else if (tgt) await this.xpAnim(this.xpFrac(e.level, tgt.xp));
      else await wait(400);
      setTimeout(() => this.info.player.classList.remove('lvup'), 600);
    } else await wait(250);
  }

  async statusEvent(e) {
    const s = this.shown[e.side];
    if (!s) return;
    s.status = e.status;
    this.renderStatus(e.side);
    if (e.status) await this.statusAnim(e.side, e.status);
    else {
      this.spawn(e.side, { shape: 'spark', motion: 'rise', n: 7, size: 2.6, colors: ['#ffffff', '#bbf7d0'], dur: 700 });
      await wait(350);
    }
  }

  // ------------------------------------------------------------------------------------ geometria e efeitos

  center(side) {
    const R = this.root.getBoundingClientRect();
    const r = this.monEl[side].getBoundingClientRect();
    return { x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height * 0.6, w: r.width * 0.6, h: r.height * 0.6, W: R.width };
  }

  rootSize() {
    const R = this.root.getBoundingClientRect();
    return { W: R.width, H: R.height, u: R.width / 100 };
  }

  spawn(at, o) {
    const c = typeof at === 'string' ? this.center(at) : at;
    const n = o.n || 8;
    const u = c.W / 100;
    for (let i = 0; i < n; i++) {
      const m = MOTIONS[o.motion || 'burst'](c, i, n);
      const p = document.createElement('i');
      p.className = `bt-p s-${o.shape || 'dot'} pm-${m.anim || 'move'}`;
      const sz = (o.size || 3) * u * rnd(0.8, 1.2);
      const dur = (o.dur || 700) * rnd(0.88, 1.12);
      p.style.cssText =
        `--x:${m.x.toFixed(1)}px;--y:${m.y.toFixed(1)}px;--dx:${(m.dx || 0).toFixed(1)}px;--dy:${(m.dy || 0).toFixed(1)}px;` +
        `--r0:${(m.r0 || 0).toFixed(0)}deg;--r:${(m.r || 0).toFixed(0)}deg;--d:${(m.d || 0).toFixed(0)}ms;--t:${dur.toFixed(0)}ms;` +
        `--sz:${sz.toFixed(1)}px;--c:${pick(o.colors || ['#fff'])};--s0:${m.s0 ?? 0.6};--s1:${m.s1 ?? 1}` +
        (m.ease ? `;--ease:${m.ease}` : '');
      if (o.text) p.textContent = o.text;
      this.fx.appendChild(p);
      setTimeout(() => p.remove(), (m.d || 0) + dur + 100);
    }
  }

  /** Número de dano/cura que salta sobre a fera. */
  dmgNum(side, delta) {
    if (!delta) return;
    const c = this.center(side);
    const t = el('i', `bt-dmg ${delta > 0 ? 'heal' : ''}`, delta > 0 ? `+${delta}` : `${delta}`);
    t.style.cssText = `left:${(c.x + rnd(-0.15, 0.15) * c.w).toFixed(1)}px;top:${(c.y - c.h * 0.55).toFixed(1)}px`;
    this.fx.appendChild(t);
    setTimeout(() => t.remove(), 1100);
  }

  /** Onda de impacto no alvo. */
  impact(side, color = '#ffffff', big = false) {
    const c = this.center(side);
    const r = el('i', `bt-impact ${big ? 'big' : ''}`);
    r.style.cssText = `left:${c.x.toFixed(1)}px;top:${(c.y - c.h * 0.1).toFixed(1)}px;--c:${color}`;
    this.fx.appendChild(r);
    setTimeout(() => r.remove(), 650);
  }

  /** Rastro de partículas ao longo do arco de um projétil. */
  trail(a, b, lift, color, dur) {
    const steps = 9;
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t + lift * 4 * t * (1 - t);
      this.spawn({ x, y, w: a.w * 0.25, h: a.h * 0.25, W: a.W, d: t * dur * 0.9 }, { shape: 'dot', motion: 'puff', n: 2, size: 2.2, colors: [color, '#ffffff'], dur: 420 });
    }
  }

  flash(color = '#ffffff', strong = false) {
    this.flashEl.style.setProperty('--flash', color);
    restart(this.flashEl, strong ? 'on-strong' : 'on');
  }

  elementFx(side, elId, soft = false) {
    const cfg = ELFX[elId] || ELFX.comum;
    for (const p of cfg.parts) this.spawn(side, soft ? { ...p, n: Math.max(2, Math.ceil(p.n / 2)) } : p);
    if (cfg.flash && !soft) this.flash(cfg.flash);
    return wait(soft ? 380 : 480);
  }

  async projectile(from, to, elId, soft) {
    const a = this.center(from);
    const b = this.center(to);
    const E = ELEMENTS[elId] || ELEMENTS.comum;
    const p = el('i', `bt-proj ${soft ? 'soft' : ''}`);
    p.style.cssText = `--c:${E.color};--c2:${E.dark};left:${a.x}px;top:${a.y}px`;
    this.fx.appendChild(p);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lift = -Math.abs(dx) * 0.12;
    this.trail(a, b, lift, E.color, soft ? 460 : 380);
    const { done } = animate(
      p,
      [
        { transform: 'translate(0px, 0px) scale(0.3)', opacity: 0 },
        { transform: `translate(${dx * 0.1}px, ${dy * 0.1 + lift * 0.4}px) scale(1)`, opacity: 1, offset: 0.18 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 + lift}px) scale(1.1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.35)`, opacity: 0.9 },
      ],
      { duration: soft ? 460 : 380, easing: 'ease-in', fill: 'forwards' },
    );
    await done;
    p.remove();
  }

  async attackAnim(side, e, missed) {
    const mv = MOVES[e.move] || { el: e.el, cat: e.cat };
    const elId = e.el || mv.el || 'comum';
    const cat = e.cat || mv.cat;
    const target = this.other(side);
    const spr = this.sprite[side];
    if (cat === 'est' && (mv.self || mv.heal)) {
      const E = ELEMENTS[elId] || ELEMENTS.comum;
      this.spawn(side, { shape: 'ring', motion: 'ring', n: 2, size: 12, colors: [E.color], dur: 650 });
      await cssAnim(spr, 'a-charge', 520);
      return;
    }
    if (cat === 'fis') {
      restart(spr, side === 'player' ? 'a-lunge-p' : 'a-lunge-e');
      const c0 = this.center(side);
      this.spawn({ ...c0, dir: side === 'player' ? 1 : -1 }, { shape: 'streak', motion: 'streak', n: 6, size: 7, colors: ['#ffffff', '#f1f5f9'], dur: 320 });
      await wait(190);
      if (missed) cssAnim(this.sprite[target], 'a-dodge', 480);
      else {
        const E = ELEMENTS[elId] || ELEMENTS.comum;
        this.impact(target, E.color);
        this.spawn(target, { shape: 'slash', motion: 'slash', n: 2, size: 10, colors: ['#ffffff', E.color], dur: 420 });
        this.elementFx(target, elId);
      }
      await wait(330);
      spr.classList.remove('a-lunge-p', 'a-lunge-e');
      await wait(missed ? 200 : 180);
      return;
    }
    const E = ELEMENTS[elId] || ELEMENTS.comum;
    spr.style.setProperty('--glow', E.color);
    this.spawn(side, { shape: 'spark', motion: 'converge', n: 8, size: 2.4, colors: [E.color, '#ffffff'], dur: 320 });
    await cssAnim(spr, 'a-charge', 300);
    Audio.sfx('jump');
    if (missed) {
      cssAnim(this.sprite[target], 'a-dodge', 480);
      await this.projectile(side, target, elId, cat === 'est');
      await wait(200);
      return;
    }
    await this.projectile(side, target, elId, cat === 'est');
    if (cat !== 'est') this.impact(target, E.color);
    await this.elementFx(target, elId, cat === 'est');
  }

  async hitAnim(side, eff, crit) {
    Audio.sfx(eff > 1 ? 'super' : eff < 1 ? 'weak' : 'hit');
    const spr = this.sprite[side];
    if (eff > 1 || crit) {
      restart(this.field, eff > 1 ? 'a-shake-strong' : 'a-shake');
      this.flash(crit ? '#ffffff' : '#fff7d6', true);
      this.impact(side, eff > 1 ? '#fde047' : '#ffffff', true);
      restart(this.monEl[side], 'a-zoom');
      setTimeout(() => this.monEl[side].classList.remove('a-zoom'), 500);
    }
    if (eff > 1 || (eff > 0 && eff < 1)) {
      const c = this.center(side);
      const tag = el('i', `bt-tag ${eff > 1 ? 'super' : 'weak'}`, eff > 1 ? 'Super eficaz!' : 'Pouco eficaz…');
      tag.style.cssText = `left:${c.x}px;top:${c.y - c.h * (crit ? 1.25 : 0.95)}px`;
      this.fx.appendChild(tag);
      setTimeout(() => tag.remove(), 1000);
    }
    if (crit) {
      this.spawn(side, { shape: 'star', motion: 'burst', n: 9, size: 5.4, colors: ['#ffffff', '#fde047'], dur: 620 });
      const c = this.center(side);
      const tag = el('i', 'bt-tag', 'Crítico!');
      tag.style.cssText = `left:${c.x}px;top:${c.y - c.h * 0.9}px`;
      this.fx.appendChild(tag);
      setTimeout(() => tag.remove(), 1000);
    }
    const strong = eff > 1 || crit;
    await cssAnim(spr, strong ? 'a-hit-strong' : 'a-hit', strong ? 700 : 520);
    this.field.classList.remove('a-shake', 'a-shake-strong');
  }

  async healAnim(side) {
    Audio.sfx('heal');
    this.spawn(side, { shape: 'plus', motion: 'rise', n: 8, size: 3.4, colors: ['#86efac', '#4ade80', '#ffffff'], dur: 900 });
    this.spawn(side, { shape: 'spark', motion: 'rise', n: 8, size: 2.4, colors: ['#ffffff', '#bbf7d0'], dur: 900 });
    await cssAnim(this.sprite[side], 'a-heal', 800);
  }

  async statAnim(side, up) {
    Audio.sfx(up ? 'stat' : 'statdown');
    this.spawn(side, up
      ? { shape: 'arrow', motion: 'rise', n: 9, size: 3.6, colors: ['#fb923c', '#f43f5e', '#fbbf24'], dur: 820 }
      : { shape: 'arrowdn', motion: 'sink', n: 9, size: 3.6, colors: ['#60a5fa', '#3b82f6', '#93c5fd'], dur: 820 });
    await cssAnim(this.sprite[side], up ? 'a-statup' : 'a-statdown', 760);
  }

  async statusAnim(side, st) {
    const cfg = STFX[st];
    if (!cfg) return;
    if (cfg.sfx) Audio.sfx(cfg.sfx);
    for (const p of cfg.parts) this.spawn(side, p);
    await cssAnim(this.sprite[side], cfg.cls, st === 'son' ? 900 : 720);
  }

  async faintAnim(side) {
    Audio.sfx('faint');
    const wrap = this.monEl[side];
    const spr = this.sprite[side];
    wrap.classList.add('fainting');
    restart(spr, 'a-faint');
    const c = this.center(side);
    this.spawn({ ...c, y: c.y + c.h * 0.4 }, { shape: 'dot', motion: 'dust', n: 10, size: 3.6, colors: ['#e7e5e4', '#d6d3d1', '#a8a29e'], dur: 700 });
    await wait(650);
    wrap.classList.add('gone');
    wrap.classList.remove('fainting');
    spr.classList.remove('a-faint');
    this.infoOut(side);
    if (this.shown[side]) this.shown[side].hidden = true;
    await wait(250);
  }

  /** Uma Orbe voando em arco (px relativos à tela de batalha). */
  flyOrb(x0, y0, x1, y1, { dur = 520, peak = 0.25, spin = 540, size = 6 } = {}) {
    const { W, u } = this.rootSize();
    const orb = el('i', 'bt-orb orb-s');
    orb.style.fontSize = `${size * u}px`;
    this.fx.appendChild(orb);
    const frames = [];
    const N = 14;
    const lift = peak * W;
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t - lift * 4 * t * (1 - t);
      frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(spin * t).toFixed(0)}deg)` });
    }
    const { done } = animate(orb, frames, { duration: dur, easing: 'linear', fill: 'forwards' });
    return { orb, done };
  }

  orbOpen(x, y) {
    this.spawn({ x, y, w: 30, h: 30, W: this.rootSize().W }, { shape: 'spark', motion: 'burst', n: 8, size: 2.8, colors: ['#ffffff', '#bae6fd', '#fde68a'], dur: 520 });
    const ring = el('i', 'bt-open');
    ring.style.cssText = `left:${x}px;top:${y}px`;
    this.fx.appendChild(ring);
    setTimeout(() => ring.remove(), 600);
  }

  async sendAnim(side, mon) {
    const sn = this.snap.get(mon) || { hp: mon.hp, status: mon.status, level: mon.level, xp: mon.xp };
    const max = maxHp({ species: mon.species, level: sn.level, iv: mon.iv });
    this.shown[side] = { mon, hp: clamp(sn.hp, 0, max), max, status: sn.status, level: sn.level, xp: sn.xp, xpShown: this.xpFrac(sn.level, sn.xp) };
    if (side === 'enemy') {
      if (this.game.state.seen && this.game.state.seen[mon.species]) this.known.add(mon.species);
      if (typeof this.game.markSeen === 'function') this.game.markSeen(mon.species);
    }
    this.renderInfo(side);
    const wrap = this.monEl[side];
    const spr = this.sprite[side];
    const first = !this.sentOnce[side];
    this.sentOnce[side] = true;
    if (side === 'enemy' && this.kind === 'wild' && first) {
      wrap.classList.remove('gone');
      await this.infoIn(side);
      return;
    }
    if (this.trainerOn[side]) {
      this.trainerOn[side] = false;
      const t = this.trainerEl[side];
      restart(t, side === 'player' ? 'a-leave-l' : 'a-leave-r');
      this.ballsOut(side);
      setTimeout(() => {
        t.classList.add('gone');
        t.classList.remove('a-leave-l', 'a-leave-r');
      }, 520);
      await wait(200);
    }
    spr.innerHTML = creatureSVG(mon.species, { back: side === 'player' });
    spr.className = 'bt-sprite';
    const { W, H, u } = this.rootSize();
    const c = this.center(side);
    const gy = c.y + c.h * 0.35;
    const from = side === 'player' ? [-4 * u, H * 0.62] : [W + 4 * u, 4 * u];
    Audio.sfx('throw');
    const { orb, done } = this.flyOrb(from[0], from[1], c.x, gy - 6 * u, { dur: 480, peak: side === 'player' ? 0.16 : 0.06, size: 5 });
    await done;
    orb.remove();
    this.orbOpen(c.x, gy - 6 * u);
    Audio.sfx('select');
    const El = ELEMENTS[(SPECIES[mon.species] || {}).types?.[0]] || ELEMENTS.comum;
    this.spawn({ x: c.x, y: gy - 8 * u, w: c.w, h: c.h, W }, { shape: 'ray', motion: 'rays', n: 10, size: 9, colors: [El.color, '#ffffff'], dur: 620 });
    this.spawn({ x: c.x, y: gy - 8 * u, w: c.w, h: c.h, W }, { shape: 'spark', motion: 'burst', n: 8, size: 2.6, colors: [El.color, '#ffffff'], dur: 620 });
    wrap.classList.remove('gone');
    await cssAnim(spr, 'a-pop', 560);
    await this.infoIn(side);
  }

  async recallAnim(side) {
    Audio.sfx('back');
    this.infoOut(side);
    const spr = this.sprite[side];
    await cssAnim(spr, 'a-recall', 460);
    this.monEl[side].classList.add('gone');
    const { W, H, u } = this.rootSize();
    const c = this.center(side);
    const to = side === 'player' ? [-6 * u, H * 0.66] : [W + 6 * u, 2 * u];
    const { orb, done } = this.flyOrb(c.x, c.y + c.h * 0.2, to[0], to[1], { dur: 380, peak: 0.05, spin: -360, size: 4 });
    await done;
    orb.remove();
    this.shown[side] = null;
  }

  trainerBack() {
    const t = this.trainerEl.enemy;
    if (!t.firstChild) return;
    t.classList.remove('gone', 'a-leave-r');
    restart(t, 'a-enter-r2');
  }

  async captureAnim(shakes, success) {
    const { W, H, u } = this.rootSize();
    const c = this.center('enemy');
    const tx = c.x;
    const ty = c.y - c.h * 0.15;
    const gy = c.y + c.h * 0.45;
    const sprE = this.sprite.enemy;
    // o jogador arremessa
    Audio.sfx('throw');
    const { orb, done } = this.flyOrb(W * 0.08, H * 0.78, tx, ty, { dur: 640, peak: 0.22, spin: 900, size: 6.4 });
    await done;
    // a Orbe abre e a fera vira luz e entra
    this.orbOpen(tx, ty);
    this.flash('#e0f7ff');
    Audio.sfx('select');
    const sr = sprE.getBoundingClientRect();
    const R = this.root.getBoundingClientRect();
    const sx = sr.left - R.left + sr.width / 2;
    const sy = sr.top - R.top + sr.height / 2;
    const absorb = animate(
      sprE,
      [
        { transform: 'translate(0px, 0px) scale(1)', filter: 'brightness(1)', opacity: 1 },
        { transform: 'translate(0px, 0px) scale(1.05)', filter: 'brightness(2.4) saturate(0.4)', opacity: 1, offset: 0.35 },
        { transform: `translate(${tx - sx}px, ${ty - sy}px) scale(0.02)`, filter: 'brightness(3) saturate(0)', opacity: 0.2 },
      ],
      { duration: 520, easing: 'ease-in', fill: 'forwards' },
    );
    await absorb.done;
    // cai na plataforma com quiques
    const drop = animate(
      orb,
      [
        { transform: `translate(${tx}px, ${ty}px) rotate(0deg)`, easing: 'ease-in' },
        { transform: `translate(${tx}px, ${gy}px) rotate(0deg)`, offset: 0.5, easing: 'ease-out' },
        { transform: `translate(${tx}px, ${gy - 5 * u}px) rotate(0deg)`, offset: 0.7, easing: 'ease-in' },
        { transform: `translate(${tx}px, ${gy}px) rotate(0deg)`, offset: 0.85, easing: 'ease-out' },
        { transform: `translate(${tx}px, ${gy - 1.5 * u}px) rotate(0deg)`, offset: 0.93, easing: 'ease-in' },
        { transform: `translate(${tx}px, ${gy}px) rotate(0deg)` },
      ],
      { duration: 620, fill: 'forwards' },
    );
    await drop.done;
    Audio.sfx('bump');
    for (let k = 0; k < shakes; k++) {
      await wait(520);
      Audio.sfx('shake');
      const base = `translate(${tx}px, ${gy}px)`;
      const sh = animate(
        orb,
        [
          { transform: `${base} rotate(0deg)` },
          { transform: `${base} rotate(-24deg)`, offset: 0.25 },
          { transform: `${base} rotate(18deg)`, offset: 0.6 },
          { transform: `${base} rotate(-6deg)`, offset: 0.85 },
          { transform: `${base} rotate(0deg)` },
        ],
        { duration: 520, easing: 'ease-in-out', fill: 'forwards' },
      );
      await sh.done;
    }
    await wait(480);
    if (success) {
      Audio.sfx('save');
      orb.classList.add('locked');
      this.spawn({ x: tx, y: gy, w: 60 * (W / 390), h: 60 * (W / 390), W }, { shape: 'star', motion: 'burst', n: 7, size: 3.6, colors: ['#fde047', '#fbbf24', '#ffffff'], dur: 900 });
      this.capturedOrb = orb;
      this.infoOut('enemy');
      await wait(650);
      Audio.stop();
      Audio.jingle('caught');
      await wait(300);
    } else {
      Audio.sfx('back');
      this.orbOpen(tx, gy);
      this.flash('#ffffff');
      orb.remove();
      if (absorb.anim) absorb.anim.cancel();
      sprE.style.transform = '';
      await cssAnim(sprE, 'a-pop', 520);
    }
  }

  // ------------------------------------------------------------------------------------ evolução

  async evolveSeq(mon) {
    const fromId = mon.species;
    const sp = SPECIES[fromId];
    if (!sp || !sp.evo) return;
    const toId = sp.evo.to;
    const name = monName(mon);
    const evo = this.evoEl;
    const a = evo.querySelector('.evo-sprite.a');
    const b = evo.querySelector('.evo-sprite.b');
    a.innerHTML = creatureSVG(fromId);
    b.innerHTML = creatureSVG(toId);
    evo.className = 'bt-evo';
    this.clearMenus();
    for (const s of ['player', 'enemy']) this.infoOut(s);
    restart(evo, 'enter');
    await wait(500);
    await this.say(`Hã? ${name} está evoluindo!`);
    Audio.stop();
    const jms = Audio.jingle('evolve') || 0;
    let cancelled = false;
    evo.classList.add('flick', 'can-cancel');
    this.showText(`${name} está evoluindo…`);
    this.setMode({
      onBtn: (btn) => {
        if (btn === 'b') cancelled = true;
      },
      onTap: (e) => {
        if (e.target.closest('.evo-cancel')) cancelled = true;
      },
    });
    const total = Math.max(4600, jms);
    const t0 = performance.now();
    let showB = false;
    while (!cancelled && performance.now() - t0 < total) {
      const p = (performance.now() - t0) / total;
      showB = !showB;
      evo.classList.toggle('show-b', showB);
      const interval = 560 - 470 * p;
      await wait(showB ? interval * (0.35 + 0.6 * p) : interval);
    }
    this.setMode(null);
    evo.classList.remove('can-cancel');
    if (cancelled) {
      evo.classList.remove('flick', 'show-b');
      Audio.sfx('back');
      await this.say(`Ué? ${name} parou de evoluir.`);
    } else {
      this.flash('#ffffff', true);
      evolve(mon);
      if (typeof this.game.markSeen === 'function') this.game.markSeen(toId);
      if (typeof this.game.markCaught === 'function') this.game.markCaught(toId);
      evo.classList.remove('flick');
      evo.classList.add('show-b', 'done');
      Audio.sfx('level');
      await wait(700);
      await this.say(`Parabéns! ${name} evoluiu para ${SPECIES[toId].name}!`);
    }
    evo.classList.add('off');
    await wait(300);
  }
}

function uselessReason(item, mon) {
  const fainted = mon.hp <= 0;
  if (item.kind === 'revive') return fainted ? '' : 'Não vai ter nenhum efeito.';
  if (fainted) return `${monName(mon)} está desmaiada. Só um Reviver ajuda agora.`;
  if (item.kind === 'heal') return mon.hp >= maxHp(mon) ? 'A vida já está cheia!' : '';
  if (item.kind === 'status') return mon.status && (item.cures || []).includes(mon.status) ? '' : 'Não vai ter nenhum efeito.';
  if (item.kind === 'pp') return mon.moves.every((m) => m.pp >= MOVES[m.id].pp) ? 'A energia dos golpes já está cheia.' : '';
  return '';
}

/**
 * Batalha completa. Devolve 'win' | 'lose' | 'run' | 'caught'.
 * opts: { kind: 'wild'|'trainer', enemy: [mon], trainer, canLose, canRun = true, bg = 'grass' }
 */
export async function runBattle(game, opts = {}) {
  const screen = new BattleScreen(game, opts);
  try {
    return await screen.run();
  } catch (err) {
    console.error('batalha interrompida por erro:', err);
    return (screen.battle && screen.battle.over) || 'run';
  } finally {
    screen.destroy();
  }
}
