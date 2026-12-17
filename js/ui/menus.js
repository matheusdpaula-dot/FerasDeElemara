// Menus do jogo: menu principal, Feras, ficha, Bolsa, Bestiário, Missões, Cartão, Opções, Loja, Guarda-Cristal e o
// cartão grande de fera. Tudo é HTML dentro de #overlay, navegável pelo direcional/A/B (Input.push) e por toque.
import { SPECIES, SPECIES_LIST } from '../data/species.js';
import { MOVES, moveDesc } from '../data/moves.js';
import { ITEMS, SHOP_STOCK } from '../data/items.js';
import { ELEMENTS } from '../data/elements.js';
import { QUESTS } from '../data/quests.js';
import { questSteps, mainSteps, mainObjective, currentObjective, bossTip } from '../data/guide.js';
import { calcStats, maxHp, monName, healMon, xpForLevel, STATUS_SHORT, STATUS_NAMES, MAX_LEVEL } from '../battle/mon.js';
import { creatureArt as creatureSVG, gfxMode, setGfxMode, webglAvailable, humanArt } from '../art/gfx.js';
import { OUTFITS, OUTFIT_BY_ID, GROUPS, outfitProgress, playerLook, unlockOutfits } from '../data/outfits.js';
import { characterSheet, frameRect } from '../art/sprites.js';
import { choose, say, toast, esc, setTextSpeed } from './ui.js';
import { Input } from '../engine/input.js';
import { Audio } from '../engine/audio.js';

export const BOX_MAX = 240;
const PARTY_MAX = 6;

// =================================================================================================== utilidades
const overlay = () => document.getElementById('overlay');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const money = (n) => `◎ ${Number(n || 0).toLocaleString('pt-BR')}`;

/** Item da bolsa (com reserva para ids que ainda não estão em ITEMS). */
const EXTRA_ITEMS = {
  vara: { name: 'Vara de Pesca', kind: 'key', desc: 'Fique de frente para a água e aperte A para pescar.' },
  pena: { name: 'Pena Partilha', kind: 'key', desc: 'Divide a experiência das batalhas com o time inteiro.' },
};
export function itemDef(id) {
  return ITEMS[id] || EXTRA_ITEMS[id] || { name: id, kind: 'key', desc: '' };
}
export function itemName(id) {
  return itemDef(id).name;
}

function badges(types) {
  return types
    .map((t) => {
      const e = ELEMENTS[t] || ELEMENTS.comum;
      return `<span class="el-badge m-el" style="--el:${e.color};--el-dark:${e.dark}">${e.name}</span>`;
    })
    .join('');
}

function hpClass(f) {
  return f > 0.5 ? 'ok' : f > 0.2 ? 'mid' : 'low';
}
function hpBar(mon) {
  const max = maxHp(mon);
  const f = Math.max(0, Math.min(1, mon.hp / max));
  return `<span class="m-hp"><span class="m-hp-l">VIDA</span><span class="m-hp-t"><i class="${hpClass(f)}" style="width:${(f * 100).toFixed(1)}%"></i></span></span>`;
}
function statusChip(mon) {
  if (mon.hp <= 0) return '<span class="m-st m-st-desm">DESM</span>';
  if (mon.status) return `<span class="m-st m-st-${mon.status}" title="${STATUS_NAMES[mon.status]}">${STATUS_SHORT[mon.status]}</span>`;
  return '';
}

/** Mantém o item visível dentro da lista que rola (sem mexer no resto da tela). */
function scrollIntoList(el) {
  const box = el && el.closest('.m-scroll');
  if (!box) return;
  const top = el.offsetTop - box.offsetTop;
  const bottom = top + el.offsetHeight;
  if (top < box.scrollTop) box.scrollTop = top - 2;
  else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight + 2;
}

/**
 * Navegação de uma tela: itens `.item` (seleção com `.sel`), botões de toque `[data-act]`, direcional, A e B.
 * onPick/onBack/onAct/onLeft/onRight podem ser async: enquanto rodam, a tela ignora toques e botões.
 */
class Nav {
  constructor(root, o) {
    this.root = root;
    this.o = o;
    this.i = o.start || 0;
    this.busy = false;
    this.closed = false;
    this.pop = Input.push((b) => this.key(b));
    this.onClick = (e) => {
      if (this.busy || this.closed) return;
      const act = e.target.closest('[data-act]');
      if (act && root.contains(act)) {
        e.preventDefault();
        Audio.sfx(act.dataset.act === 'close' ? 'back' : 'blip');
        this.run(() => (act.dataset.act === 'close' ? o.onBack && o.onBack() : o.onAct && o.onAct(act.dataset.act, act)));
        return;
      }
      const it = e.target.closest(o.itemSel || '.item');
      if (!it || !root.contains(it)) return;
      const i = this.items().indexOf(it);
      if (i < 0) return;
      this.i = i;
      this.paint();
      this.pick();
    };
    root.addEventListener('click', this.onClick);
  }
  items() {
    return [...this.root.querySelectorAll(this.o.itemSel || '.item')];
  }
  clamp() {
    const n = this.items().length;
    if (this.i >= n) this.i = Math.max(0, n - 1);
    if (this.i < 0) this.i = 0;
  }
  paint() {
    this.clamp();
    const its = this.items();
    its.forEach((b, k) => b.classList.toggle('sel', k === this.i));
    if (its[this.i]) scrollIntoList(its[this.i]);
    if (this.o.onMove) this.o.onMove(this.i, its[this.i]);
  }
  move(d, wrap = true) {
    const n = this.items().length;
    if (!n) return;
    let j = this.i + d;
    if (wrap) j = ((j % n) + n) % n;
    else j = Math.max(0, Math.min(n - 1, j));
    if (j === this.i) return;
    this.i = j;
    Audio.sfx('blip');
    this.paint();
  }
  key(b) {
    if (this.busy || this.closed) return;
    const o = this.o;
    const c = o.columns || 1;
    if (b === 'up') this.move(-c);
    else if (b === 'down') this.move(c);
    else if (b === 'left' || b === 'right') {
      const fn = b === 'left' ? o.onLeft : o.onRight;
      if (fn) this.run(fn);
      else if (c > 1) this.move(b === 'left' ? -1 : 1);
      else if (o.page) this.move(b === 'left' ? -o.page : o.page, false);
    } else if (b === 'a') this.pick();
    else if (b === 'b') {
      Audio.sfx('back');
      if (o.onBack) this.run(o.onBack);
    } else if (b === 'start' && o.onStart) this.run(o.onStart);
  }
  pick() {
    const it = this.items()[this.i];
    if (!it || !this.o.onPick) return;
    if (it.classList.contains('disabled') && !this.o.pickDisabled) {
      Audio.sfx('bump');
      return;
    }
    Audio.sfx('select');
    this.run(() => this.o.onPick(this.i, it));
  }
  async run(fn) {
    this.busy = true;
    try {
      await fn();
    } finally {
      this.busy = false;
    }
  }
  close() {
    this.closed = true;
    this.pop();
    this.root.removeEventListener('click', this.onClick);
  }
}

/** Cria uma tela cheia (painel) dentro de #overlay. */
function screen(cls, title, extra = '', body = '') {
  const p = document.createElement('div');
  p.className = `panel m-screen ${cls}`;
  p.innerHTML = `<div class="m-head"><span class="m-title">${title}</span><span class="m-extra">${extra}</span><button class="m-x" data-act="close" aria-label="Fechar">✕</button></div>${body}`;
  overlay().appendChild(p);
  return p;
}

/**
 * Tela de lista genérica: cabeçalho, abas opcionais, lista que rola e um quadro de detalhes (ao lado ou embaixo).
 * rows(tab) → [{ html, cls, disabled }] · detail(i, tab) → html · onPick(i, tab, api) · resolve com api.finish(v).
 */
function listScreen(o) {
  return new Promise((resolve) => {
    const tabs = o.tabs ? `<div class="m-tabs">${o.tabs.map((t, k) => `<button class="m-tab" data-act="tab:${k}">${t}</button>`).join('')}</div>` : '';
    const p = screen(
      `m-list-screen m-${o.layout || 'stack'} ${o.cls || ''}`,
      o.title,
      '',
      `${tabs}<div class="m-body"><div class="m-scroll items m-rows"></div><div class="m-detail"></div></div>${o.hint ? `<div class="m-hint">${o.hint}</div>` : ''}`,
    );
    const rowsEl = p.querySelector('.m-rows');
    const detailEl = p.querySelector('.m-detail');
    const extraEl = p.querySelector('.m-extra');
    let tab = o.tab || 0;
    let nav = null;
    const api = {
      panel: p,
      get tab() {
        return tab;
      },
      get index() {
        return nav ? nav.i : 0;
      },
      render,
      finish(v) {
        nav.close();
        p.remove();
        resolve(v);
      },
      select(j) {
        nav.i = j;
        nav.paint();
      },
      setTab(k) {
        if (!o.tabs) return;
        Audio.sfx('blip');
        tab = (k + o.tabs.length) % o.tabs.length;
        nav.i = 0;
        rowsEl.scrollTop = 0;
        render();
      },
    };
    function render() {
      if (o.extra) extraEl.innerHTML = o.extra(tab);
      if (o.tabs) p.querySelectorAll('.m-tab').forEach((b, k) => b.classList.toggle('on', k === tab));
      const rows = o.rows(tab);
      rowsEl.innerHTML = rows.length
        ? rows.map((r, k) => `<button class="item ${r.cls || ''}${r.disabled ? ' disabled' : ''}" data-i="${k}">${r.html}</button>`).join('')
        : `<div class="m-empty">${o.empty ? o.empty(tab) : 'Nada por aqui.'}</div>`;
      if (nav) nav.paint();
      if (!rows.length) detailEl.innerHTML = o.detail ? o.detail(-1, tab) : '';
    }
    nav = new Nav(p, {
      start: o.start || 0,
      page: o.page || 6,
      pickDisabled: o.pickDisabled,
      onMove: (i) => {
        if (o.detail && o.rows(tab).length) detailEl.innerHTML = o.detail(i, tab);
      },
      onPick: (i) => o.onPick && o.onPick(i, tab, api),
      onBack: () => api.finish(o.backValue ?? null),
      onLeft: o.tabs ? () => api.setTab(tab - 1) : o.onLeft && (() => o.onLeft(api)),
      onRight: o.tabs ? () => api.setTab(tab + 1) : o.onRight && (() => o.onRight(api)),
      onAct: (act) => {
        if (act.startsWith('tab:')) api.setTab(+act.slice(4));
        else if (o.onAct) return o.onAct(act, api);
      },
    });
    render();
    nav.paint();
  });
}

/** Pequena lista de opções por cima de uma tela (usa o choose de ui.js). */
function subMenu(options, title) {
  return choose(options, { cls: 'm-sub', title });
}

// =================================================================================================== menu principal
let closeAll = false;

export async function openStartMenu(game) {
  closeAll = false;
  let start = 0;
  for (;;) {
    const st = game.state;
    const dex = st.flags.bestiario || Object.keys(st.caught || {}).length > 0;
    const entries = [
      { label: 'Feras', value: 'party', right: `${st.party.length}/${PARTY_MAX}`, disabled: !st.party.length },
      { label: 'Bolsa', value: 'bag' },
      dex && { label: 'Bestiário', value: 'dex', right: `${Object.keys(st.caught || {}).length}` },
      { label: 'Missões', value: 'quests' },
      { label: 'Roupas', value: 'wardrobe', right: `${unlockedCount(st)}/${OUTFITS.length}` },
      { label: esc(st.name || 'Cartão'), value: 'card', sub: 'Cartão de Domador' },
      { label: 'Salvar', value: 'save' },
      { label: 'Opções', value: 'options' },
      { label: 'Fechar', value: 'close' },
    ].filter(Boolean);
    const what = await choose(entries, { cls: 'm-start', start, startCloses: true });
    if (what == null || what === 'close') return;
    start = Math.max(0, entries.findIndex((e) => e.value === what));
    if (what === 'party') await openParty(game, { mode: 'view' });
    else if (what === 'bag') await openBag(game);
    else if (what === 'dex') await openBestiario(game);
    else if (what === 'quests') await openQuests(game);
    else if (what === 'wardrobe') await openWardrobe(game);
    else if (what === 'card') await openCard(game);
    else if (what === 'options') await openOptions(game);
    else if (what === 'save') {
      const ok = game.save();
      Audio.sfx(ok ? 'save' : 'bump');
      toast(ok ? 'Jogo salvo!' : 'Não deu para salvar… o navegador recusou.');
    }
    if (closeAll || game.pendingWarp) return;
  }
}

// =================================================================================================== Feras (time)
function partyCard(mon, i, { active = false, swap = false, nouse = false } = {}) {
  const max = maxHp(mon);
  const cls = ['m-pcard', mon.hp <= 0 ? 'fainted' : '', active ? 'active' : '', swap ? 'swap' : '', nouse ? 'm-nouse' : ''].join(' ');
  return `<button class="item ${cls}" data-i="${i}">
    <span class="m-pc-art">${creatureSVG(mon.species)}</span>
    <span class="m-pc-info">
      <span class="m-pc-name">${esc(monName(mon))}</span>
      <span class="m-pc-lv">Nv ${mon.level} ${statusChip(mon)}${active ? '<span class="m-st m-st-on">EM CAMPO</span>' : ''}</span>
      ${hpBar(mon)}
      <span class="m-pc-hp">${Math.max(0, mon.hp)}/${max}</span>
    </span>
  </button>`;
}

/** Problema ao usar um item numa fera (null = pode usar). */
export function itemProblem(itemId, mon) {
  const it = itemDef(itemId);
  const name = monName(mon);
  if (it.kind === 'heal') {
    if (mon.hp <= 0) return `${name} desmaiou. Só um Reviver ajuda agora.`;
    if (mon.hp >= maxHp(mon)) return 'Não vai fazer efeito. A vida já está cheia!';
    return null;
  }
  if (it.kind === 'revive') return mon.hp > 0 ? `Não vai fazer efeito. ${name} está de pé!` : null;
  if (it.kind === 'status') {
    if (mon.hp <= 0) return `${name} desmaiou. Só um Reviver ajuda agora.`;
    return mon.status && it.cures.includes(mon.status) ? null : 'Não vai fazer efeito.';
  }
  if (it.kind === 'pp') return mon.moves.some((m) => m.pp < MOVES[m.id].pp) ? null : 'Não vai fazer efeito. A energia já está cheia!';
  return 'Não dá para usar isso numa fera.';
}
export const canUseItemOn = (itemId, mon) => !itemProblem(itemId, mon);

/** Usa o item (fora da batalha): aplica o efeito, gasta 1 e devolve a mensagem. */
function applyItem(game, itemId, mon) {
  const it = itemDef(itemId);
  const name = monName(mon);
  const max = maxHp(mon);
  let msg = '';
  if (it.kind === 'heal') {
    const before = mon.hp;
    mon.hp = Math.min(max, mon.hp + it.amount);
    msg = mon.hp >= max ? `${name} recuperou toda a vida!` : `${name} recuperou ${mon.hp - before} de vida!`;
  } else if (it.kind === 'revive') {
    mon.hp = Math.max(1, Math.floor(max / 2));
    mon.status = null;
    msg = `${name} voltou a ficar de pé!`;
  } else if (it.kind === 'status') {
    const was = mon.status;
    mon.status = null;
    mon.sleep = 0;
    msg = { son: `${name} acordou!`, cng: `${name} descongelou!`, par: `${name} não está mais paralisado.`, env: `O veneno saiu do corpo de ${name}!`, qmd: `A queimadura de ${name} sarou!` }[was] || `${name} está curado!`;
  } else if (it.kind === 'pp') {
    for (const m of mon.moves) m.pp = MOVES[m.id].pp;
    msg = `A energia dos golpes de ${name} foi recarregada!`;
  }
  game.takeItem(itemId);
  Audio.sfx('heal');
  return msg;
}

/**
 * Lista do time. mode: 'view' (ficha, trocar ordem) · 'battle' (enviar; opts.active = índice em campo,
 * opts.canCancel = false para troca obrigatória) · 'select' (devolve o índice; opts.check(mon, i) → texto de erro|null)
 * · 'item' (opts.item: só aceita feras em que o item faz efeito). Devolve o índice escolhido ou null.
 */
export function openParty(game, opts = {}) {
  const mode = opts.mode || 'view';
  const party = game.state.party;
  const titles = { view: 'Feras', battle: 'Qual fera vai lutar?', select: 'Escolha uma fera', item: `Usar ${opts.item ? itemName(opts.item) : 'item'} em…` };
  const title = opts.title || titles[mode] || 'Feras';
  const hints = {
    view: 'A: opções · B: voltar',
    battle: opts.canCancel === false ? 'Escolha quem entra na batalha' : 'A: opções · B: voltar',
    select: 'A: escolher · B: voltar',
    item: 'A: usar aqui · B: voltar',
  };
  const p = screen('m-party', esc(title), `${party.length}/${PARTY_MAX}`, `<div class="m-grid m-scroll"></div><div class="m-hint"></div>`);
  const grid = p.querySelector('.m-grid');
  const hint = p.querySelector('.m-hint');
  let swapFrom = -1;
  const render = () => {
    grid.innerHTML =
      party.map((m, i) => partyCard(m, i, { active: mode === 'battle' && i === opts.active, swap: i === swapFrom, nouse: mode === 'item' && !!itemProblem(opts.item, m) })).join('') +
      Array.from({ length: Math.max(0, PARTY_MAX - party.length) }, () => '<div class="m-pcard m-pempty"><span>vazio</span></div>').join('');
    hint.textContent = swapFrom >= 0 ? `Trocar ${monName(party[swapFrom])} com quem? (B cancela)` : hints[mode];
    if (nav) nav.paint();
  };
  let nav = null;
  return new Promise((resolve) => {
    const finish = (v) => {
      nav.close();
      p.remove();
      resolve(v);
    };
    nav = new Nav(p, {
      columns: 2,
      start: Math.min(opts.start ?? (mode === 'item' ? Math.max(0, party.findIndex((m) => !itemProblem(opts.item, m))) : 0), Math.max(0, party.length - 1)),
      onBack: () => {
        if (swapFrom >= 0) {
          swapFrom = -1;
          render();
          return;
        }
        if (mode === 'battle' && opts.canCancel === false) return;
        finish(null);
      },
      onStart: () => mode === 'view' && swapFrom < 0 && finish(null),
      onPick: async (i) => {
        const mon = party[i];
        if (!mon) return;
        if (mode === 'view') {
          if (swapFrom >= 0) {
            if (i !== swapFrom) {
              [party[i], party[swapFrom]] = [party[swapFrom], party[i]];
              Audio.sfx('select');
            }
            swapFrom = -1;
            render();
            return;
          }
          const walking = game.world && game.world.follower && game.world.follower.uid === mon.uid;
          const v = await subMenu(['Ficha', 'Trocar ordem', walking ? 'Parar de passear' : 'Passear comigo', 'Voltar'], esc(monName(mon)));
          if (v === 0) await openSummary(game, mon, { list: party, index: i });
          else if (v === 1) {
            if (party.length < 2) return toast('Só tem uma fera no time!');
            swapFrom = i;
          } else if (v === 2) {
            if (walking) {
              game.state.followOff = true;
              toast(`${monName(mon)} voltou para a orbe.`);
            } else {
              game.state.follow = mon.uid;
              game.state.followOff = false;
              toast(`${monName(mon)} vai passear com você!`);
            }
            Audio.sfx('select');
            game.save();
          }
          render();
          return;
        }
        if (mode === 'battle') {
          const v = await subMenu(['Enviar', 'Ficha', 'Voltar'], esc(monName(mon)));
          if (v === 1) {
            await openSummary(game, mon, { list: party, index: i });
            render();
            return;
          }
          if (v !== 0) return;
          if (mon.hp <= 0) return say(`${monName(mon)} não tem forças para lutar!`);
          if (i === opts.active) return say(`${monName(mon)} já está na batalha!`);
          return finish(i);
        }
        if (mode === 'item') {
          const why = itemProblem(opts.item, mon);
          if (why) return say(why);
          return finish(i);
        }
        const why = opts.check ? opts.check(mon, i) : null;
        if (why) return say(why);
        finish(i);
      },
    });
    render();
  });
}

// =================================================================================================== ficha
function summaryHTML(mon, n, total) {
  const sp = SPECIES[mon.species];
  const s = calcStats(mon);
  const max = s.hp;
  const big = Math.max(s.atk, s.def, s.esp, s.vel, 1);
  const stat = (label, v) => `<div class="m-srow"><span>${label}</span><b>${v}</b><span class="m-sbar"><i style="width:${Math.round((v / big) * 100)}%"></i></span></div>`;
  const lo = xpForLevel(mon.level);
  const hi = xpForLevel(mon.level + 1);
  const xpf = mon.level >= MAX_LEVEL ? 1 : Math.max(0, Math.min(1, (mon.xp - lo) / (hi - lo)));
  const xpTxt = mon.level >= MAX_LEVEL ? 'Nível máximo!' : `faltam ${Math.max(0, hi - mon.xp)} XP`;
  const moves = mon.moves
    .map(({ id, pp }) => {
      const m = MOVES[id];
      const e = ELEMENTS[m.el] || ELEMENTS.comum;
      const cat = { fis: 'Físico', esp: 'Especial', est: 'Efeito' }[m.cat];
      return `<div class="m-move" style="--el:${e.color};--el-dark:${e.dark}"><span class="m-mv-n">${esc(m.name)}</span><span class="m-mv-i">${e.name} · ${cat}${m.pow ? ` · ${m.pow}` : ''}</span><span class="m-mv-pp">PP ${pp}/${m.pp}</span><span class="m-mv-d">${esc(moveDesc(m))}</span></div>`;
    })
    .join('');
  const el = ELEMENTS[sp.types[0]] || ELEMENTS.comum;
  const evo = sp.evo ? `Evolui no nível ${sp.evo.level}` : sp.from ? 'Forma final' : 'Não evolui';
  return `
    <div class="m-sum-l">
      <div class="m-sum-art" style="--el:${el.color};--el-dark:${el.dark}">${creatureSVG(mon.species)}</div>
      <div class="m-sum-name">${esc(monName(mon))}${mon.nick ? `<small>${esc(sp.name)}</small>` : ''}</div>
      <div class="m-sum-tags">Nv ${mon.level} ${badges(sp.types)} ${statusChip(mon)}</div>
    </div>
    <div class="m-sum-r">
      <div class="m-sum-hp">${hpBar(mon)}<b>${Math.max(0, mon.hp)}/${max}</b></div>
      ${stat('Ataque', s.atk)}${stat('Defesa', s.def)}${stat('Especial', s.esp)}${stat('Velocidade', s.vel)}
      <div class="m-xp"><span>XP</span><span class="m-xp-t"><i style="width:${(xpf * 100).toFixed(1)}%"></i></span><small>${xpTxt}</small></div>
      <div class="m-sum-evo">${evo}${total > 1 ? ` · ${n + 1}/${total}` : ''}</div>
    </div>
    <div class="m-moves">${moves || '<div class="m-empty">Nenhum golpe.</div>'}</div>`;
}

/** Ficha de uma fera. opts.list + opts.index: ↑/↓ passa pelas outras feras da lista. */
export function openSummary(game, mon, opts = {}) {
  const list = opts.list && opts.list.length ? opts.list : [mon];
  let idx = Math.max(0, list.indexOf(mon));
  const nums = (m) => `Nº ${String(SPECIES[m.species].num).padStart(3, '0')}`;
  const arrows = list.length > 1 ? '<button class="m-arrow" data-act="prev" aria-label="Anterior">▲</button><button class="m-arrow" data-act="next" aria-label="Próxima">▼</button>' : '';
  const p = screen('m-summary', 'Ficha', '', '<div class="m-sum"></div>');
  const body = p.querySelector('.m-sum');
  const extra = p.querySelector('.m-extra');
  const render = () => {
    const m = list[idx];
    body.innerHTML = summaryHTML(m, idx, list.length);
    extra.innerHTML = `${nums(m)} ${arrows}`;
  };
  render();
  return new Promise((resolve) => {
    const step = (d) => {
      if (list.length < 2) return;
      idx = (idx + d + list.length) % list.length;
      Audio.sfx('blip');
      render();
    };
    const nav = new Nav(p, {
      itemSel: '.m-none',
      onBack: () => {
        nav.close();
        p.remove();
        resolve();
      },
      onAct: (a) => step(a === 'prev' ? -1 : 1),
    });
    nav.key = ((orig) => (b) => {
      if (nav.busy || nav.closed) return;
      if (b === 'up' || b === 'left') step(-1);
      else if (b === 'down' || b === 'right') step(1);
      else if (b === 'a') orig.call(nav, 'b');
      else orig.call(nav, b);
    })(nav.key);
  });
}

// =================================================================================================== Bolsa
const POCKETS = [
  { name: 'Itens', kinds: ['heal', 'revive', 'status', 'pp', 'field'] },
  { name: 'Orbes', kinds: ['orb'] },
  { name: 'Especiais', kinds: ['key'] },
];
const ICON_COLORS = {
  pocao: '#f472b6', superpocao: '#60a5fa', pocaomax: '#facc15', reviver: '#fde047', antidoto: '#a855f7', pomada: '#fb923c',
  despertador: '#facc15', curatotal: '#34d399', elixir: '#c084fc', orbe: '#7dd3fc', orbegrande: '#c4b5fd', orbemestre: '#fde047',
  repelente: '#4ade80', cordafuga: '#d6a26b',
};

/** Ícone vetorial do item (24×24). */
export function itemIcon(id) {
  const it = itemDef(id);
  const c = ICON_COLORS[id] || '#e7c28b';
  const O = 'stroke="#2a2238" stroke-width="1.8" stroke-linejoin="round"';
  let g = '';
  if (it.kind === 'orb') {
    const band = id === 'orbemestre' ? '#7c3aed' : '#f5b301';
    g = `<circle cx="12" cy="12" r="9" fill="${c}" ${O}/><path d="M3.5 12h17" stroke="${band}" stroke-width="3"/><path d="M3 12h18" stroke="#2a2238" stroke-width="0.8" opacity=".5"/><circle cx="12" cy="12" r="2.8" fill="#fff" ${O}/><circle cx="8.6" cy="7.8" r="1.7" fill="#fff" opacity=".85"/>`;
  } else if (it.kind === 'heal') {
    g = `<rect x="9" y="2.5" width="6" height="3.5" rx="1" fill="#cbd5e1" ${O}/><path d="M9 6h6v3l3.5 4v6.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V13L9 9z" fill="#fff" ${O}/><path d="M6.3 14h11.4v5.5a1.2 1.2 0 0 1-1.2 1.2h-9a1.2 1.2 0 0 1-1.2-1.2z" fill="${c}"/><path d="M12 14.6v4.2M9.9 16.7h4.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (it.kind === 'revive') {
    g = `<path d="M12 2.5l2.6 6.2 6.6.5-5 4.3 1.6 6.5L12 16.5 6.2 20l1.6-6.5-5-4.3 6.6-.5z" fill="${c}" ${O}/><circle cx="12" cy="11.5" r="2" fill="#fff"/>`;
  } else if (it.kind === 'status') {
    g = `<g transform="rotate(-35 12 12)"><rect x="4" y="8" width="16" height="8" rx="4" fill="#fff" ${O}/><path d="M12 8.9h3.9a3.1 3.1 0 0 1 0 6.2H12z" fill="${c}"/></g>`;
  } else if (it.kind === 'pp') {
    g = `<path d="M12 2.8c3.4 4.6 6.2 8 6.2 11.4a6.2 6.2 0 0 1-12.4 0C5.8 10.8 8.6 7.4 12 2.8z" fill="${c}" ${O}/><path d="M9.2 14.5a3 3 0 0 0 2.6 3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  } else if (id === 'repelente') {
    g = `<rect x="7" y="8" width="10" height="13" rx="2" fill="${c}" ${O}/><rect x="9.5" y="4" width="5" height="4" fill="#e2e8f0" ${O}/><path d="M15 5h3.5" ${O}/><circle cx="20.5" cy="4" r=".9" fill="#2a2238"/><circle cx="20.5" cy="7" r=".9" fill="#2a2238"/><path d="M9.5 13h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (id === 'cordafuga') {
    g = `<ellipse cx="12" cy="13" rx="8.5" ry="7" fill="${c}" ${O}/><ellipse cx="12" cy="13" rx="5" ry="4" fill="none" ${O}/><ellipse cx="12" cy="13" rx="1.8" ry="1.4" fill="#2a2238"/><path d="M19 9.5l3-4" ${O}/>`;
  } else if (id === 'carta') {
    g = `<rect x="3" y="6" width="18" height="13" rx="1.6" fill="#fef3c7" ${O}/><path d="M3.5 7l8.5 6.5L20.5 7" fill="none" ${O}/><circle cx="12" cy="13.4" r="2.2" fill="#dc2626"/>`;
  } else if (id === 'vara') {
    g = `<path d="M4 21L19 4" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/><path d="M19 4v11" stroke="#2a2238" stroke-width="1"/><path d="M19 15a1.6 1.6 0 1 1-1.6 1.6" stroke="#2a2238" stroke-width="1.4" fill="none"/><circle cx="8" cy="17" r="1.8" fill="#e2e8f0" ${O}/>`;
  } else if (id === 'lanterna') {
    g = `<rect x="7" y="7" width="10" height="12" rx="2" fill="#fde68a" ${O}/><path d="M9 7V5h6v2M9 3.5h6" ${O} fill="none"/><circle cx="12" cy="13" r="2.4" fill="#f59e0b"/><rect x="6" y="19" width="12" height="2.5" rx="1" fill="#57534e" ${O}/>`;
  } else {
    g = `<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="${c}" ${O}/><path d="M12 6.8l1.5 3.4 3.7.3-2.8 2.4.9 3.6L12 14.6l-3.3 1.9.9-3.6-2.8-2.4 3.7-.3z" fill="#fff" stroke="#2a2238" stroke-width="1"/>`;
  }
  return `<svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true">${g}</svg>`;
}

/**
 * Bolsa. Fora da batalha usa o item ali mesmo (cura, campo) e devolve null.
 * Na batalha devolve { item, target } (target = índice no time, ou null para orbes) sem gastar o item;
 * quem gasta é a tela de batalha. Orbes só valem com `wild`.
 */
export function openBag(game, { inBattle = false, wild = false } = {}) {
  const st = game.state;
  const pocketItems = (k) =>
    Object.keys(st.bag)
      .filter((id) => st.bag[id] > 0 && POCKETS[k].kinds.includes(itemDef(id).kind))
      .sort((a, b) => order(a) - order(b));
  const order = (id) => (ITEMS[id] ? Object.keys(ITEMS).indexOf(id) : 999);
  let list = [];
  const usableHere = (id) => {
    const k = itemDef(id).kind;
    if (inBattle) return k === 'orb' ? wild : ['heal', 'revive', 'status', 'pp'].includes(k);
    return k !== 'orb';
  };
  return listScreen({
    cls: 'm-bag',
    title: inBattle ? 'Bolsa — batalha' : 'Bolsa',
    layout: 'stack',
    tabs: POCKETS.map((p) => p.name),
    tab: inBattle && wild && pocketItems(1).length ? 1 : 0,
    pickDisabled: true,
    extra: () => money(st.money),
    hint: '◀ ▶ troca de bolso · A: usar · B: voltar',
    rows: (tab) => {
      list = pocketItems(tab);
      return list.map((id) => ({
        html: `${itemIcon(id)}<span class="lbl">${esc(itemName(id))}</span>${itemDef(id).kind === 'key' && st.bag[id] === 1 ? '' : `<span class="right">×${st.bag[id]}</span>`}`,
        cls: 'm-irow',
        disabled: !usableHere(id),
      }));
    },
    empty: (tab) => ['Nenhum item por enquanto.', 'Nenhuma orbe! Dá para comprar na loja do Posto.', 'Nenhum item especial ainda.'][tab],
    detail: (i) => {
      const id = list[i];
      if (!id) return '';
      const it = itemDef(id);
      return `<div class="m-desc">${itemIcon(id)}<div><b>${esc(it.name)}</b><p>${esc(it.desc || '')}</p></div></div>`;
    },
    onPick: async (i, tab, api) => {
      const id = list[i];
      if (!id) return;
      const it = itemDef(id);
      if (it.kind === 'key') return say(it.desc || 'Um item importante. Melhor guardar com carinho.', it.name);
      if (inBattle) {
        if (it.kind === 'orb') {
          if (!wild) return say('Não dá para capturar a fera de outro domador! Que feio.');
          return api.finish({ item: id, target: null });
        }
        if (it.kind === 'field') return say('Agora não é hora de usar isso!');
        const t = await openParty(game, { mode: 'item', item: id });
        if (t != null) api.finish({ item: id, target: t });
        return;
      }
      if (it.kind === 'orb') return say('Guarde as orbes para quando encontrar uma fera selvagem!');
      if (it.kind === 'field') {
        if (typeof game.useFieldItem === 'function') await game.useFieldItem(id);
        else await say('Agora não é hora de usar isso.');
        if (game.pendingWarp) {
          closeAll = true;
          return api.finish(null);
        }
        return api.render();
      }
      if (!st.party.length) return say('Você ainda não tem nenhuma fera.');
      const t = await openParty(game, { mode: 'item', item: id });
      if (t == null) return;
      const msg = applyItem(game, id, st.party[t]);
      api.render();
      await say(msg);
    },
  });
}

// =================================================================================================== Bestiário
function dexArt(spId, state) {
  return `<span class="m-dart${state === 'none' ? ' m-sil' : ''}">${creatureSVG(spId)}</span>`;
}
function dexState(st, id) {
  return st.caught[id] ? 'caught' : st.seen[id] ? 'seen' : 'none';
}
const orbMark = '<svg class="m-orbmark" viewBox="0 0 10 10" aria-label="capturada"><circle cx="5" cy="5" r="4" fill="#7dd3fc" stroke="#2a2238" stroke-width="1.2"/><path d="M1 5h8" stroke="#f5b301" stroke-width="1.6"/><circle cx="5" cy="5" r="1.3" fill="#fff" stroke="#2a2238" stroke-width=".8"/></svg>';

function evoChain(sp, st) {
  let root = sp;
  while (root.from) root = SPECIES[root.from];
  const chain = [root];
  while (chain[chain.length - 1].evo) chain.push(SPECIES[chain[chain.length - 1].evo.to]);
  if (chain.length < 2) return '<div class="m-evo m-evo-none">Esta fera não evolui.</div>';
  return `<div class="m-evo">${chain
    .map((s, k) => {
      const ds = dexState(st, s.id);
      const arrow = k > 0 ? `<span class="m-evo-arrow">➜<small>Nv ${chain[k - 1].evo.level}</small></span>` : '';
      return `${arrow}<span class="m-evo-st${s.id === sp.id ? ' cur' : ''}">${dexArt(s.id, ds)}<small>${ds === 'none' ? '???' : s.name}</small></span>`;
    })
    .join('')}</div>`;
}

function dexEntry(game, startId) {
  const st = game.state;
  const known = SPECIES_LIST.filter((s) => st.seen[s.id] || st.caught[s.id]);
  let k = Math.max(0, known.findIndex((s) => s.id === startId));
  const p = screen('m-dexentry', 'Bestiário', '', '<div class="m-de"></div>');
  const body = p.querySelector('.m-de');
  const extra = p.querySelector('.m-extra');
  const render = () => {
    const sp = known[k];
    const ds = dexState(st, sp.id);
    const el = ELEMENTS[sp.types[0]] || ELEMENTS.comum;
    extra.innerHTML = `Nº ${String(sp.num).padStart(3, '0')}${known.length > 1 ? ' <button class="m-arrow" data-act="prev">▲</button><button class="m-arrow" data-act="next">▼</button>' : ''}`;
    body.innerHTML = `
      <div class="m-de-art" style="--el:${el.color};--el-dark:${el.dark}">${creatureSVG(sp.id)}</div>
      <div class="m-de-info">
        <div class="m-de-name">${sp.name}${ds === 'caught' ? orbMark : ''}</div>
        <div class="m-de-types">${badges(sp.types)}${sp.legendary ? '<span class="m-st m-st-leg">LENDÁRIA</span>' : ''}</div>
        <p class="m-de-desc">${ds === 'caught' ? esc(sp.desc) : 'Você só viu esta fera de longe. Capture uma para saber mais sobre ela!'}</p>
      </div>
      ${evoChain(sp, st)}`;
  };
  render();
  return new Promise((resolve) => {
    const step = (d) => {
      if (known.length < 2) return;
      k = (k + d + known.length) % known.length;
      Audio.sfx('blip');
      render();
    };
    const nav = new Nav(p, {
      itemSel: '.m-none',
      onBack: () => {
        nav.close();
        p.remove();
        resolve(known[k].id);
      },
      onAct: (a) => step(a === 'prev' ? -1 : 1),
    });
    nav.key = ((orig) => (b) => {
      if (nav.busy || nav.closed) return;
      if (b === 'up' || b === 'left') step(-1);
      else if (b === 'down' || b === 'right') step(1);
      else if (b === 'a') orig.call(nav, 'b');
      else orig.call(nav, b);
    })(nav.key);
  });
}

export function openBestiario(game) {
  const st = game.state;
  const seen = () => SPECIES_LIST.filter((s) => st.seen[s.id] || st.caught[s.id]).length;
  const caught = () => SPECIES_LIST.filter((s) => st.caught[s.id]).length;
  return listScreen({
    cls: 'm-dex',
    title: 'Bestiário',
    layout: 'side',
    page: 10,
    extra: () => `Vistas ${seen()} · ${orbMark} ${caught()}`,
    hint: '◀ ▶ pula 10 · A: ficha · B: voltar',
    rows: () =>
      SPECIES_LIST.map((s) => {
        const ds = dexState(st, s.id);
        return {
          html: `<span class="m-num">${String(s.num).padStart(3, '0')}</span><span class="lbl">${ds === 'none' ? '???' : s.name}</span>${ds === 'caught' ? orbMark : ''}`,
          cls: `m-drow m-d-${ds}`,
          disabled: ds === 'none',
        };
      }),
    detail: (i) => {
      const s = SPECIES_LIST[i];
      const ds = dexState(st, s.id);
      return `<div class="m-dprev">${dexArt(s.id, ds)}<b>${ds === 'none' ? '???' : s.name}</b><div class="m-dtypes">${ds === 'none' ? '<span class="m-unk">não vista</span>' : badges(s.types)}</div></div>`;
    },
    onPick: async (i, tab, api) => {
      const id = await dexEntry(game, SPECIES_LIST[i].id);
      const j = SPECIES_LIST.findIndex((s) => s.id === id);
      api.render();
      if (j >= 0) api.select(j);
    },
  }).then(() => null);
}

// =================================================================================================== Missões
export function openQuests(game) {
  const st = game.state;
  const qs = st.quests || {};
  const ids = () => {
    const known = Object.keys(QUESTS).filter((id) => qs[id]);
    const extra = Object.keys(qs).filter((id) => !QUESTS[id]);
    const all = [...known, ...extra];
    return ['principal', ...all.filter((id) => qs[id] !== 'feita'), ...all.filter((id) => qs[id] === 'feita')];
  };
  let list = [];
  const progress = (id) => {
    if (id === 'q_selos') {
      const n = new Set([...(st.selos || []), ...SEALS.filter((s) => st.flags[`selo_${s.id}`]).map((s) => s.id)]).size;
      return `Selos: ${n}/6`;
    }
    if (id === 'q_bestiario') {
      const n = Object.keys(st.caught || {}).length;
      const next = [10, 25, 50, 80].find((x) => !st.flags[`bestiario_${x}`]);
      return next ? `Capturadas: ${n} · próximo prêmio: ${next}` : `Capturadas: ${n}`;
    }
    if (id === 'q_lendas') return `Lendas: ${['terravox', 'voltempest', 'solarion', 'abismara'].filter((f) => st.flags[f]).length}/4`;
    return '';
  };
  const tracked = () => {
    const o = currentObjective(st);
    return o ? o.quest : null;
  };
  const stepList = (steps, { showAll = true } = {}) => {
    let cur = false;
    const li = steps
      .map((s) => {
        const done = s.done(st);
        let cls = done ? 'ok' : '';
        let mark = done ? '✔' : '○';
        if (!done && !cur) {
          cur = true;
          cls = 'cur';
          mark = '▶';
        } else if (!done && !showAll) return '';
        const tip = cls === 'cur' && s.boss ? `<small class="m-gtip">💡 ${esc(bossTip(s.boss, st.vars && st.vars.lia_inicial))}</small>` : '';
        return `<li class="${cls}"><span class="m-gmark">${mark}</span><span>${esc(s.text)}${tip}</span></li>`;
      })
      .join('');
    return `<ol class="m-guide">${li}</ol>`;
  };
  return listScreen({
    cls: 'm-quests',
    title: 'Missões',
    layout: 'stack',
    hint: 'A: seguir com a seta · B: voltar',
    extra: () => {
      const all = Object.values(qs);
      return `${all.filter((v) => v !== 'feita').length} ativas · ${all.filter((v) => v === 'feita').length} feitas`;
    },
    rows: () => {
      list = ids();
      const tr = tracked();
      return list.map((id) => {
        if (id === 'principal') {
          const fim = !mainObjective(st);
          return { html: `<span class="m-qmark m-qstar">★</span><span class="lbl">Jornada principal</span>${tr === 'principal' ? '<span class="right m-qst m-qtrack">➜ Seta</span>' : `<span class="right m-qst ${fim ? 'feita' : 'ativa'}">${fim ? 'Feita' : 'Ativa'}</span>`}`, cls: 'm-qrow m-qmain' };
        }
        const q = QUESTS[id] || { title: id };
        const done = qs[id] === 'feita';
        const tag = !done && tr === id ? '<span class="right m-qst m-qtrack">➜ Seta</span>' : `<span class="right m-qst ${done ? 'feita' : 'ativa'}">${done ? 'Feita' : 'Ativa'}</span>`;
        return { html: `<span class="m-qmark">${done ? '✔' : '!'}</span><span class="lbl">${esc(q.title)}</span>${tag}`, cls: `m-qrow ${done ? 'feita' : ''}` };
      });
    },
    detail: (i) => {
      const id = list[i];
      if (!id) return '';
      if (id === 'principal') {
        const obj = mainObjective(st);
        if (!obj) return `<div class="m-desc m-qdesc"><div><b>Jornada principal</b><p>Você venceu a Torre e encontrou as quatro lendas. Elemara é sua! Continue completando o Bestiário.</p></div></div>`;
        const ms = mainSteps(st);
        const body = ms.index >= ms.total ? stepList([obj]) : stepList(ms.steps);
        return `<div class="m-desc m-qdesc"><div><b>Jornada principal <span class="m-getapas">· ${Math.min(ms.index, ms.total)}/${ms.total} etapas</span></b><p class="m-gnow">Agora: ${esc(obj.where)}</p>${body}</div></div>`;
      }
      const q = QUESTS[id] || { title: id, desc: '', done: '' };
      const done = qs[id] === 'feita';
      const pr = progress(id);
      const steps = questSteps(id, st);
      const guide = steps.length ? `<p class="m-gtitle">${done ? 'Como foi:' : 'Como fazer:'}</p>${stepList(steps)}` : '';
      return `<div class="m-desc m-qdesc"><div><b>${esc(q.title)}</b><p>${esc(done ? q.done : q.desc)}</p>${pr ? `<small>${pr}</small>` : ''}${guide}</div></div>`;
    },
    onPick: (i, tab, api) => {
      const id = list[i];
      if (!id) return;
      if (id !== 'principal' && qs[id] === 'feita') {
        Audio.sfx('bump');
        toast('Essa missão já está feita!');
        return;
      }
      if (id !== 'principal') {
        const step = questSteps(id, st).find((s) => !s.done(st));
        if (!step || !step.target) {
          Audio.sfx('bump');
          toast(id === 'q_bestiario' ? 'Capture mais feras primeiro!' : 'Siga a jornada principal para avançar nesta missão.');
          return;
        }
      }
      st.track = id;
      if (st.options) st.options.guide = true;
      if (game.world) game.world._gKey = null;
      Audio.sfx('select');
      toast(id === 'principal' ? 'A seta vai seguir a jornada principal.' : `A seta vai seguir: ${(QUESTS[id] || {}).title || id}`);
      api.render();
    },
  }).then(() => null);
}

// =================================================================================================== Cartão
const SEALS = [
  { id: 'vento', name: 'Vento', el: 'vento' },
  { id: 'mare', name: 'Maré', el: 'agua' },
  { id: 'geada', name: 'Geada', el: 'gelo' },
  { id: 'duna', name: 'Duna', el: 'rocha' },
  { id: 'nevoa', name: 'Névoa', el: 'sombra' },
  { id: 'brasa', name: 'Brasa', el: 'fogo' },
];

/** Selo em SVG simples, na cor do elemento (cinza se ainda não foi conquistado). */
export function sealSVG(id, got = true) {
  const s = SEALS.find((x) => x.id === id) || SEALS[0];
  const e = ELEMENTS[s.el];
  const fill = got ? e.color : '#d6d3d1';
  const dark = got ? e.dark : '#a8a29e';
  const ink = got ? '#fff' : '#eeeae4';
  const O = `stroke="${dark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const W = `stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const shapes = {
    vento: `<circle cx="20" cy="20" r="16" fill="${fill}" ${O}/><path d="M11 17c4-6 14-6 15 0 .6 4-4 6-7 4M9 24h14c3 0 4 3 2 4" ${W}/>`,
    mare: `<path d="M20 3c7 9 14 15 14 22a14 14 0 0 1-28 0C6 18 13 12 20 3z" fill="${fill}" ${O}/><path d="M11 25c3-3 5-3 8 0s5 3 9 0" ${W}/>`,
    geada: `<path d="M20 3l14.7 8.5v17L20 37 5.3 28.5v-17z" fill="${fill}" ${O}/><path d="M20 10v20M11.3 15l17.4 10M11.3 25l17.4-10M17 11.5l3 2.5 3-2.5M17 28.5l3-2.5 3 2.5" ${W}/>`,
    duna: `<path d="M20 3l16 17-16 17L4 20z" fill="${fill}" ${O}/><path d="M11 25l6-8 4 5 3-3 5 6" ${W}/>`,
    nevoa: `<circle cx="20" cy="20" r="16" fill="${fill}" ${O}/><path d="M24 10a10 10 0 1 0 6 15 8 8 0 0 1-6-15z" fill="${ink}" stroke="none"/><circle cx="13" cy="13" r="1.4" fill="${ink}"/>`,
    brasa: `<path d="M20 3c2 6 12 10 12 20a12 12 0 0 1-24 0c0-6 4-8 5-13 2 3 3 5 5 5-1-5 0-9 2-12z" fill="${fill}" ${O}/><path d="M20 21c3 3 5 5 5 8a5 5 0 0 1-10 0c0-3 2-5 5-8z" fill="${ink}" stroke="none" opacity=".9"/>`,
  };
  return `<svg class="m-seal${got ? ' got' : ''}" viewBox="0 0 40 40" aria-label="Selo ${s.name}">${shapes[s.id]}</svg>`;
}

function playerAvatar(look = 'player') {
  try {
    const sheet = characterSheet(look);
    const [sx, sy] = frameRect('down', 0);
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    c.getContext('2d').drawImage(sheet, sx, sy, 16, 16, 0, 0, 16, 16);
    c.className = 'm-avatar';
    return c;
  } catch {
    return null;
  }
}

function playTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

export function openCard(game) {
  const st = game.state;
  const has = (id) => (st.selos || []).includes(id) || !!st.flags[`selo_${id}`];
  const n = SEALS.filter((s) => has(s.id)).length;
  const seen = SPECIES_LIST.filter((s) => st.seen[s.id] || st.caught[s.id]).length;
  const caught = SPECIES_LIST.filter((s) => st.caught[s.id]).length;
  const idNum = String(10000 + (Math.floor((st.created || 0) / 997) % 90000));
  const title = st.flags.campeao ? '★ Lenda de Elemara ★' : n ? `${plural(n, 'selo conquistado', 'selos conquistados')}` : 'Início da jornada';
  const p = screen(
    'm-card',
    'Cartão de Domador',
    `Nº ${idNum}`,
    `<div class="m-card-body">
      <div class="m-card-pic"></div>
      <div class="m-card-info">
        <div class="m-card-name">${esc(st.name || '???')}</div>
        <div class="m-card-title">${title}</div>
        <div class="m-card-row"><span>Dinheiro</span><b>${money(st.money)}</b></div>
        <div class="m-card-row"><span>Tempo de jogo</span><b>${playTime(st.time)}</b></div>
        <div class="m-card-row"><span>Feras vistas</span><b>${seen}</b></div>
        <div class="m-card-row"><span>Feras capturadas</span><b>${caught}</b></div>
      </div>
    </div>
    <div class="m-seals">${SEALS.map((s) => `<div class="m-seal-slot${has(s.id) ? ' got' : ''}">${sealSVG(s.id, has(s.id))}<small>${s.name}</small></div>`).join('')}</div>`,
  );
  const av = playerAvatar(playerLook(st));
  if (av) p.querySelector('.m-card-pic').appendChild(av);
  return new Promise((resolve) => {
    const nav = new Nav(p, {
      itemSel: '.m-none',
      onBack: () => {
        nav.close();
        p.remove();
        resolve();
      },
    });
    nav.key = ((orig) => (b) => orig.call(nav, b === 'a' || b === 'start' ? 'b' : b))(nav.key);
    p.addEventListener('click', (e) => {
      if (!e.target.closest('[data-act]')) nav.key('b');
    });
  });
}

// =================================================================================================== Roupas
function unlockedCount(st) {
  unlockOutfits(st);
  return (st.outfits || []).length;
}

/** Imagem da roupa: retrato 3D (ou a figura em pixel art no modo clássico). */
function outfitPicture(o, locked) {
  const look = o.id === 'classico' ? 'player' : `roupa_${o.id}`;
  let src = humanArt(look, false);
  let cls = 'm-fit-img';
  if (!src) {
    try {
      const sheet = characterSheet(look);
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      c.getContext('2d').drawImage(sheet, 0, 0, 16, 16, 0, 0, 16, 16);
      src = c.toDataURL();
      cls += ' px';
    } catch {
      return '';
    }
  }
  return `<img class="${cls}${locked ? ' locked' : ''}" alt="" src="${src}">`;
}

export function openWardrobe(game) {
  const st = game.state;
  unlockOutfits(st);
  if (!st.outfit) st.outfit = 'classico';
  const has = (o) => (st.outfits || []).includes(o.id);
  const tabs = GROUPS.map((g) => g.name);
  const list = (tab) => OUTFITS.filter((o) => o.group === GROUPS[tab].id || (tab === 0 && o.group === 'inicio'));
  const cur = OUTFIT_BY_ID[st.outfit] || OUTFITS[0];
  const startTab = Math.max(0, GROUPS.findIndex((g) => g.id === cur.group));
  return listScreen({
    cls: 'm-wardrobe',
    title: 'Guarda-roupa',
    layout: 'stack',
    tabs,
    tab: startTab,
    hint: '◀ ▶ categorias · A: vestir · B: voltar',
    rows: (tab) =>
      list(tab).map((o) => {
        const ok = has(o);
        const pr = outfitProgress(st, o);
        const right = st.outfit === o.id ? '<span class="m-opt m-tog on">Vestindo</span>' : ok ? '' : `<span class="m-fit-lock">🔒 ${pr.max > 1 ? `${pr.cur}/${pr.max}` : ''}</span>`;
        return { html: `<span class="lbl">${esc(o.name)}</span>${right}`, cls: `m-fit-row${ok ? '' : ' m-fit-off'}` };
      }),
    detail: (i, tab) => {
      const o = list(tab)[i];
      if (!o) return '';
      const ok = has(o);
      const pr = outfitProgress(st, o);
      const bar = pr.max > 1 && !ok ? `<div class="m-fit-bar"><i style="width:${Math.round((100 * pr.cur) / pr.max)}%"></i></div><small>${pr.cur} de ${pr.max}</small>` : '';
      return `<div class="m-desc m-fit-detail">${outfitPicture(o, !ok)}<div><p><b>${esc(o.name)}</b></p><p>${esc(ok ? o.desc : '???')}</p><p class="m-fit-how">${ok ? '✔ ' : '🔒 '}${esc(o.how)}</p>${bar}</div></div>`;
    },
    onPick: (i, tab, api) => {
      const o = list(tab)[i];
      if (!o) return;
      if (!has(o)) {
        Audio.sfx('bump');
        toast(`Ainda não: ${o.how}`);
        return;
      }
      st.outfit = o.id;
      if (game.world.player) game.world.player.look = playerLook(st);
      Audio.sfx('select');
      toast(`Você vestiu: ${o.name}`);
      game.save();
      api.render();
    },
  });
}

// =================================================================================================== Opções
const SPEEDS = ['', 'Lenta', 'Normal', 'Rápida'];
function toggleGfx() {
  if (!webglAvailable()) return;
  setGfxMode(gfxMode() === '3d' ? '2d' : '3d');
}
export function openOptions(game) {
  const st = game.state;
  const o = (st.options = { textSpeed: 2, music: true, sfx: true, ...(st.options || {}) });
  const rows = [
    { key: 'textSpeed', label: 'Velocidade do texto' },
    { key: 'music', label: 'Música' },
    { key: 'sfx', label: 'Efeitos sonoros' },
    { key: 'guide', label: 'Seta de objetivo' },
    { key: 'gfx', label: 'Gráficos' },
    { key: 'follow', label: 'Fera acompanhante' },
    { key: 'backup', label: 'Cópia do save' },
    { key: 'restore', label: 'Colar save' },
    { key: 'done', label: 'Pronto' },
  ];
  const val = (k) => {
    if (k === 'textSpeed') return `<span class="m-opt"><b class="m-optarrow" data-act="dec">◀</b>${SPEEDS[o.textSpeed]}<b class="m-optarrow" data-act="inc">▶</b></span>`;
    if (k === 'music') return `<span class="m-opt m-tog ${o.music ? 'on' : ''}">${o.music ? 'Ligada' : 'Desligada'}</span>`;
    if (k === 'sfx') return `<span class="m-opt m-tog ${o.sfx ? 'on' : ''}">${o.sfx ? 'Ligados' : 'Desligados'}</span>`;
    if (k === 'guide') return `<span class="m-opt m-tog ${o.guide !== false ? 'on' : ''}">${o.guide !== false ? 'Ligada' : 'Desligada'}</span>`;
    if (k === 'gfx') return `<span class="m-opt m-tog ${gfxMode() === '3d' ? 'on' : ''}">${gfxMode() === '3d' ? '3D' : 'Clássico'}</span>`;
    if (k === 'follow') return `<span class="m-opt m-tog ${!st.followOff ? 'on' : ''}">${!st.followOff ? 'Ligada' : 'Desligada'}</span>`;
    return '';
  };
  const apply = () => {
    setTextSpeed(o.textSpeed);
    Audio.setMusic(o.music);
    Audio.setSfx(o.sfx);
  };
  const change = (k, d) => {
    if (k === 'textSpeed') o.textSpeed = Math.max(1, Math.min(3, o.textSpeed + d));
    else if (k === 'music' || k === 'sfx') o[k] = !o[k];
    else if (k === 'guide') o.guide = o.guide === false;
    else if (k === 'gfx') toggleGfx();
    else if (k === 'follow') st.followOff = !st.followOff;
    else return;
    apply();
    Audio.sfx('select');
  };
  return listScreen({
    cls: 'm-options',
    title: 'Opções',
    layout: 'stack',
    hint: '◀ ▶ muda · A: confirma · B: voltar',
    rows: () => rows.map((r) => ({ html: `<span class="lbl">${r.label}</span>${val(r.key)}`, cls: `m-orow ${r.key === 'done' ? 'm-done' : ''}` })),
    detail: (i) => {
      const k = rows[i].key;
      const t = {
        textSpeed: 'Quanto mais rápido, menos espera entre as letras das falas.',
        music: 'Liga ou desliga as músicas do jogo.',
        sfx: 'Liga ou desliga os sons de botões, golpes e passos.',
        guide: 'Mostra uma seta no mapa apontando para o próximo objetivo (e para a saída certa).',
        follow: 'Uma fera do time anda atrás de você pelo mapa. Para escolher qual, abra o Time, toque na fera e escolha “Passear comigo”.',
        gfx: webglAvailable() ? '3D: mundo, pessoas e feras em modelos 3D. Clássico: o visual em pixel art, mais leve para aparelhos antigos.' : 'Este aparelho não tem suporte a 3D; o jogo usa o visual clássico.',
        backup: 'Gera um código com todo o seu jogo. Copie e guarde (Notas, WhatsApp) antes de reinstalar o app ou trocar de celular.',
        restore: 'Cola um código copiado antes e troca o jogo deste aparelho por ele.',
        done: 'Volta para o menu.',
      }[k];
      return `<div class="m-desc"><div><p>${t}</p></div></div>`;
    },
    onLeft: (api) => {
      change(rows[api.index].key, -1);
      api.render();
    },
    onRight: (api) => {
      change(rows[api.index].key, 1);
      api.render();
    },
    onAct: (a, api) => {
      change('textSpeed', a === 'dec' ? -1 : 1);
      api.render();
    },
    onPick: (i, tab, api) => {
      const k = rows[i].key;
      if (k === 'done') return api.finish(null);
      if (k === 'backup') return game.backupSave();
      if (k === 'restore') return game.restoreSave();
      if (k === 'textSpeed') o.textSpeed = (o.textSpeed % 3) + 1;
      else if (k === 'guide') o.guide = o.guide === false;
      else if (k === 'gfx') toggleGfx();
      else if (k === 'follow') st.followOff = !st.followOff;
      else o[k] = !o[k];
      apply();
      api.render();
    },
  }).then(() => {
    apply();
    return null;
  });
}

// =================================================================================================== quantidade (loja)
function askQuantity({ title, max, price = 0, sell = false, have = 0 }) {
  const p = document.createElement('div');
  p.className = 'panel m-qty';
  p.innerHTML = `<div class="panel-title">${title}</div>
    <div class="m-qty-row"><button class="btn" data-act="minus">−</button><span class="m-qty-n"></span><button class="btn" data-act="plus">+</button></div>
    <div class="m-qty-total"></div>
    <div class="m-qty-btns"><button class="btn m-qty-no" data-act="close">Voltar</button><button class="btn m-qty-ok" data-act="ok">${sell ? 'Vender' : 'Comprar'}</button></div>`;
  overlay().appendChild(p);
  let n = 1;
  const nEl = p.querySelector('.m-qty-n');
  const tEl = p.querySelector('.m-qty-total');
  const render = () => {
    nEl.textContent = `×${n}`;
    tEl.innerHTML = `${sell ? 'Você recebe' : 'Total'}: <b>${money(n * price)}</b>${have ? ` <small>(na bolsa: ${have})</small>` : ''}`;
  };
  render();
  return new Promise((resolve) => {
    const set = (v) => {
      const m = Math.max(1, Math.min(max, v > max && n === max ? 1 : v < 1 && n === 1 ? max : v));
      if (m !== n) Audio.sfx('blip');
      n = m;
      render();
    };
    const nav = new Nav(p, {
      itemSel: '.m-none',
      onBack: () => {
        nav.close();
        p.remove();
        resolve(null);
      },
      onAct: (a) => {
        if (a === 'minus') set(n - 1);
        else if (a === 'plus') set(n + 1);
        else if (a === 'ok') {
          nav.close();
          p.remove();
          resolve(n);
        }
      },
    });
    nav.key = ((orig) => (b) => {
      if (nav.busy || nav.closed) return;
      if (b === 'up') set(n + 1);
      else if (b === 'down') set(n - 1);
      else if (b === 'right') set(Math.min(max, n + 10));
      else if (b === 'left') set(Math.max(1, n - 10));
      else if (b === 'a') {
        Audio.sfx('select');
        nav.close();
        p.remove();
        resolve(n);
      } else orig.call(nav, b);
    })(nav.key);
  });
}

// =================================================================================================== Loja
export async function openShop(game, tier = 'basico') {
  const st = game.state;
  const stock = SHOP_STOCK[tier] || SHOP_STOCK.basico;
  const clerk = 'Lojista';
  let start = 0;
  for (;;) {
    const v = await choose(['Comprar', 'Vender', 'Sair'], { cls: 'm-shopmenu', title: money(st.money), start });
    if (v == null || v === 2) {
      await say('Volte sempre! E cuide bem das suas feras!', clerk);
      return;
    }
    start = v;
    if (v === 0) await shopBuy(game, stock, clerk);
    else await shopSell(game, clerk);
  }
}

function shopBuy(game, stock, clerk) {
  const st = game.state;
  return listScreen({
    cls: 'm-shop',
    title: 'Comprar',
    layout: 'stack',
    extra: () => money(st.money),
    hint: 'A: comprar · B: voltar',
    rows: () =>
      stock.map((id) => ({
        html: `${itemIcon(id)}<span class="lbl">${esc(itemName(id))}</span><span class="right">${money(itemDef(id).price)}</span>`,
        cls: 'm-irow',
        disabled: itemDef(id).price > st.money,
      })),
    pickDisabled: true,
    detail: (i) => {
      const id = stock[i];
      const it = itemDef(id);
      return `<div class="m-desc">${itemIcon(id)}<div><b>${esc(it.name)}</b><p>${esc(it.desc)}</p><small>Na bolsa: ${st.bag[id] || 0}</small></div></div>`;
    },
    onPick: async (i, tab, api) => {
      const id = stock[i];
      const it = itemDef(id);
      if (it.price > st.money) return say('Hmm… o dinheiro não dá. Que tal vender alguma coisa?', clerk);
      const max = Math.max(1, Math.min(99, Math.floor(st.money / it.price)));
      const n = await askQuantity({ title: `${esc(it.name)}: quantos?`, max, price: it.price, have: st.bag[id] || 0 });
      if (!n) return;
      st.money -= n * it.price;
      game.giveItem(id, n);
      Audio.sfx('buy');
      api.render();
      toast(`Você comprou ${n}× ${it.name}!`);
    },
  });
}

function shopSell(game, clerk) {
  const st = game.state;
  let list = [];
  const sellPrice = (id) => Math.floor((itemDef(id).price || 0) / 2);
  return listScreen({
    cls: 'm-shop',
    title: 'Vender',
    layout: 'stack',
    extra: () => money(st.money),
    hint: 'A: vender · B: voltar',
    rows: () => {
      list = Object.keys(st.bag).filter((id) => st.bag[id] > 0 && itemDef(id).kind !== 'key');
      return list.map((id) => ({
        html: `${itemIcon(id)}<span class="lbl">${esc(itemName(id))} <small>×${st.bag[id]}</small></span><span class="right">${sellPrice(id) ? money(sellPrice(id)) : '—'}</span>`,
        cls: 'm-irow',
        disabled: !sellPrice(id),
      }));
    },
    pickDisabled: true,
    empty: () => 'Você não tem nada para vender.',
    detail: (i) => {
      const id = list[i];
      if (!id) return '';
      const it = itemDef(id);
      return `<div class="m-desc">${itemIcon(id)}<div><b>${esc(it.name)}</b><p>${esc(it.desc)}</p><small>Pago ${money(sellPrice(id))} por unidade</small></div></div>`;
    },
    onPick: async (i, tab, api) => {
      const id = list[i];
      const it = itemDef(id);
      if (!sellPrice(id)) return say('Isso aí não tem preço! Melhor guardar.', clerk);
      const n = await askQuantity({ title: `Vender ${esc(it.name)}: quantos?`, max: st.bag[id], price: sellPrice(id), sell: true });
      if (!n) return;
      if (!game.takeItem(id, n)) return;
      st.money += n * sellPrice(id);
      Audio.sfx('buy');
      api.render();
      toast(`Vendido! +${money(n * sellPrice(id))}`);
    },
  });
}

// =================================================================================================== Guarda-Cristal
function monRow(mon) {
  return `<span class="m-mini">${creatureSVG(mon.species)}</span><span class="lbl">${esc(monName(mon))}</span>${statusChip(mon)}<span class="right">Nv ${mon.level}</span>`;
}
function monPreview(mon) {
  if (!mon) return '';
  const sp = SPECIES[mon.species];
  const el = ELEMENTS[sp.types[0]] || ELEMENTS.comum;
  return `<div class="m-dprev"><span class="m-dart" style="--el:${el.color}">${creatureSVG(mon.species)}</span><b>${esc(monName(mon))}</b><div class="m-dtypes">${badges(sp.types)}</div><small>Nv ${mon.level} · ${Math.max(0, mon.hp)}/${maxHp(mon)} de vida</small></div>`;
}

export async function openStorage(game) {
  const st = game.state;
  if (!Array.isArray(st.box)) st.box = [];
  let start = 0;
  for (;;) {
    const v = await choose(['Retirar fera', 'Depositar fera', 'Sair'], {
      cls: 'm-storemenu',
      title: 'Guarda-Cristal',
      start,
      footer: `Time ${st.party.length}/${PARTY_MAX} · Caixa ${st.box.length}/${BOX_MAX}`,
    });
    if (v == null || v === 2) return;
    start = v;
    if (v === 0) {
      if (!st.box.length) {
        await say('O cristal está vazio. Nenhuma fera guardada por enquanto.');
        continue;
      }
      await storageList(game, 'take');
    } else await storageList(game, 'put');
  }
}

function storageList(game, kind) {
  const st = game.state;
  const src = () => (kind === 'take' ? st.box : st.party);
  return listScreen({
    cls: 'm-storage',
    title: kind === 'take' ? 'Retirar fera' : 'Depositar fera',
    layout: 'side',
    page: 8,
    extra: () => (kind === 'take' ? `Caixa ${st.box.length}/${BOX_MAX}` : `Time ${st.party.length}/${PARTY_MAX}`),
    hint: kind === 'take' ? 'A: retirar · B: voltar' : 'A: depositar · B: voltar',
    rows: () => src().map((m) => ({ html: monRow(m), cls: 'm-mrow' })),
    empty: () => (kind === 'take' ? 'O cristal está vazio.' : 'Seu time está vazio.'),
    detail: (i) => monPreview(src()[i]),
    onPick: async (i, tab, api) => {
      const mon = src()[i];
      if (!mon) return;
      const name = monName(mon);
      const v = await subMenu([kind === 'take' ? 'Retirar' : 'Depositar', 'Ficha', 'Voltar'], esc(name));
      if (v === 1) return openSummary(game, mon, { list: src(), index: i });
      if (v !== 0) return;
      if (kind === 'take') {
        if (st.party.length >= PARTY_MAX) return say('Seu time já está cheio! Deposite uma fera antes.');
        st.party.push(st.box.splice(i, 1)[0]);
        Audio.sfx('select');
        toast(`${name} voltou para o time!`);
        if (!st.box.length) return api.finish(null);
      } else {
        if (st.party.length <= 1) return say('Você não pode ficar sem nenhuma fera!');
        if (!st.party.some((m, j) => j !== i && m.hp > 0)) return say('Fique com pelo menos uma fera que ainda consiga lutar!');
        if (st.box.length >= BOX_MAX) return say('O Guarda-Cristal está lotado! Retire alguma fera antes.');
        const [m] = st.party.splice(i, 1);
        healMon(m);
        st.box.push(m);
        Audio.sfx('select');
        toast(`${name} foi para o Guarda-Cristal.`);
      }
      api.render();
    },
  });
}

// =================================================================================================== cartão grande de fera
export function showMonCard(speciesId, { caption = '' } = {}) {
  hideMonCard(true);
  const sp = SPECIES[speciesId];
  if (!sp) return;
  const el = ELEMENTS[sp.types[0]] || ELEMENTS.comum;
  const d = document.createElement('div');
  d.className = 'm-moncard';
  d.style.setProperty('--el', el.color);
  d.style.setProperty('--el-dark', el.dark);
  d.innerHTML = `<div class="m-mc-art">${creatureSVG(speciesId)}</div>
    <div class="m-mc-info"><small>Nº ${String(sp.num).padStart(3, '0')}</small><b>${sp.name}</b><div class="m-mc-types">${badges(sp.types)}</div>${caption ? `<p>${esc(caption)}</p>` : ''}</div>`;
  overlay().appendChild(d);
}

export function hideMonCard(now = false) {
  document.querySelectorAll('.m-moncard').forEach((e) => {
    if (now) return e.remove();
    e.classList.add('out');
    setTimeout(() => e.remove(), 220);
  });
}
