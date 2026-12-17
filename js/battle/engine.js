// Motor de batalha por turnos. Não desenha nada: cada ação devolve uma lista de acontecimentos (mensagens,
// barras de vida, animações) que a tela de batalha reproduz em ordem. Assim ele é testado sozinho.
import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { effectiveness, effectivenessText } from '../data/elements.js';
import { calcStats, maxHp, monName, gainXp, STATUS_NAMES } from './mon.js';

export const STRUGGLE = { id: 'desespero', name: 'Luta Desesperada', el: 'comum', cat: 'fis', pow: 50, acc: 100, pp: 1, recoil: 0.25 };
const STAT_LABEL = { atk: 'Ataque', def: 'Defesa', esp: 'Especial', vel: 'Velocidade' };
const IMMUNE = { qmd: ['fogo'], cng: ['gelo'], env: ['veneno', 'metal'], par: ['eletrico'], son: [] };
const stageMult = (n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
const freshStages = () => ({ atk: 0, def: 0, esp: 0, vel: 0 });

export class Battle {
  constructor({ party, enemy, kind = 'wild', trainer = null, rng = Math.random, xpShare = false }) {
    this.xpShare = xpShare;
    this.party = party;
    this.enemy = enemy;
    this.kind = kind;
    this.trainer = trainer;
    this.rng = rng;
    this.pi = party.findIndex((m) => m.hp > 0);
    this.ei = 0;
    this.stages = { player: freshStages(), enemy: freshStages() };
    this.turn = 0;
    this.runAttempts = 0;
    this.over = null; // 'win' | 'lose' | 'run' | 'caught'
    this.needs = null; // 'switch' quando a fera do jogador desmaia e há outra
    this.participants = new Set();
    this.caught = null;
  }

  get pmon() {
    return this.party[this.pi];
  }
  get emon() {
    return this.enemy[this.ei];
  }
  mon(side) {
    return side === 'player' ? this.pmon : this.emon;
  }
  other(side) {
    return side === 'player' ? 'enemy' : 'player';
  }
  label(side) {
    const n = monName(this.mon(side));
    if (side === 'player') return n;
    return this.kind === 'wild' ? `${n} selvagem` : `${n} adversário`;
  }

  start() {
    const ev = [];
    if (this.kind === 'wild') {
      ev.push({ t: 'send', side: 'enemy', mon: this.emon });
      ev.push({ t: 'msg', text: `Um ${monName(this.emon)} selvagem apareceu!` });
    } else {
      ev.push({ t: 'msg', text: `${this.trainer.name} quer lutar!` });
      ev.push({ t: 'send', side: 'enemy', mon: this.emon });
      ev.push({ t: 'msg', text: `${this.trainer.name} enviou ${monName(this.emon)}!` });
    }
    ev.push({ t: 'send', side: 'player', mon: this.pmon });
    ev.push({ t: 'msg', text: `Vai, ${monName(this.pmon)}!` });
    this.participants = new Set([this.pmon.uid]);
    return ev;
  }

  speed(side) {
    const m = this.mon(side);
    let v = calcStats(m).vel * stageMult(this.stages[side].vel);
    if (m.status === 'par') v *= 0.5;
    return v;
  }

  usableMoves(mon) {
    return mon.moves.map((m, i) => ({ i, m })).filter(({ m }) => m.pp > 0);
  }

  /** Escolha do adversário: selvagem escolhe ao acaso; treinador escolhe o melhor golpe quase sempre. */
  chooseEnemyMove() {
    const e = this.emon;
    const usable = this.usableMoves(e);
    if (!usable.length) return -1;
    if (this.kind === 'wild' || this.rng() < (this.trainer && this.trainer.boss ? 0.2 : 0.35)) return usable[Math.floor(this.rng() * usable.length)].i;
    const p = this.pmon;
    const es = calcStats(e);
    const ps = calcStats(p);
    let best = usable[0].i;
    let bestScore = -1;
    for (const { i, m } of usable) {
      const mv = MOVES[m.id];
      let score;
      if (mv.cat === 'est') {
        if (mv.heal) score = e.hp / maxHp(e) < 0.4 ? 140 : 0;
        else if (mv.st) score = p.status || IMMUNE[mv.st].some((t) => SPECIES[p.species].types.includes(t)) ? 0 : mv.st === 'son' ? 70 : 45;
        else if (mv.self) score = this.stages.enemy[mv.stat] < 2 ? 30 : 0;
        else score = this.stages.player[mv.stat] > -2 ? 22 : 0;
      } else {
        const a = mv.cat === 'fis' ? es.atk : es.esp;
        const d = mv.cat === 'fis' ? ps.def : ps.esp;
        const stab = SPECIES[e.species].types.includes(mv.el) ? 1.5 : 1;
        score = mv.pow * stab * effectiveness(mv.el, SPECIES[p.species].types) * (mv.acc / 100) * (a / d);
      }
      score *= 0.9 + this.rng() * 0.2;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  /** Dano de um golpe (exportado para os testes). */
  damage(userSide, move, { crit = false, roll = 1 } = {}) {
    const user = this.mon(userSide);
    const target = this.mon(this.other(userSide));
    const us = calcStats(user);
    const ts = calcStats(target);
    const physical = move.cat === 'fis';
    let A = (physical ? us.atk : us.esp) * stageMult(this.stages[userSide][physical ? 'atk' : 'esp']);
    const D = (physical ? ts.def : ts.esp) * stageMult(this.stages[this.other(userSide)][physical ? 'def' : 'esp']);
    if (physical && user.status === 'qmd') A *= 0.5;
    const eff = effectiveness(move.el, SPECIES[target.species].types);
    const stab = SPECIES[user.species].types.includes(move.el) ? 1.5 : 1;
    let dmg = Math.floor(Math.floor((Math.floor((2 * user.level) / 5 + 2) * move.pow * A) / D) / 50) + 2;
    dmg = Math.floor(dmg * stab * eff * (crit ? 1.5 : 1) * roll);
    if (eff > 0) dmg = Math.max(1, dmg);
    return { dmg, eff };
  }

  // ------------------------------------------------------------------ turno

  act(action) {
    if (this.over) return [];
    if (this.needs) throw new Error(`a batalha espera: ${this.needs}`);
    const ev = [];
    if (action.type === 'run') {
      if (this.kind !== 'wild') {
        ev.push({ t: 'msg', text: 'Não dá para fugir de uma batalha contra um domador!' });
        return ev;
      }
      this.runAttempts++;
      const ratio = this.speed('player') / Math.max(1, this.speed('enemy'));
      if (ratio >= 1 || this.rng() < Math.min(0.95, 0.35 + ratio * 0.4 + this.runAttempts * 0.12)) {
        ev.push({ t: 'msg', text: 'Você fugiu em segurança!' });
        this.over = 'run';
        ev.push({ t: 'end', result: 'run' });
        return ev;
      }
      ev.push({ t: 'msg', text: 'Não conseguiu fugir!' });
      this.turn++;
      this.enemyTurn(ev);
      this.endOfTurn(ev);
      return ev;
    }
    if (action.type === 'capture' && this.kind !== 'wild') {
      ev.push({ t: 'msg', text: 'Não dá para capturar a fera de outro domador!' });
      return ev;
    }
    this.turn++;
    if (action.type === 'switch') {
      const old = this.pmon;
      ev.push({ t: 'msg', text: `Volte, ${monName(old)}!` });
      ev.push({ t: 'recall', side: 'player' });
      this.pi = action.index;
      this.stages.player = freshStages();
      this.participants.add(this.pmon.uid);
      ev.push({ t: 'send', side: 'player', mon: this.pmon });
      ev.push({ t: 'msg', text: `Vai, ${monName(this.pmon)}!` });
      this.enemyTurn(ev);
    } else if (action.type === 'item' || action.type === 'capture') {
      this.useItem(action, ev);
      if (this.over) return ev;
      this.enemyTurn(ev);
    } else if (action.type === 'move') {
      const eIdx = this.chooseEnemyMove();
      const pMove = action.index === -1 ? STRUGGLE : MOVES[this.pmon.moves[action.index].id];
      const eMove = eIdx === -1 ? STRUGGLE : MOVES[this.emon.moves[eIdx].id];
      const pp = pMove.prio || 0;
      const ep = eMove.prio || 0;
      let playerFirst = pp !== ep ? pp > ep : this.speed('player') !== this.speed('enemy') ? this.speed('player') > this.speed('enemy') : this.rng() < 0.5;
      const order = playerFirst ? [['player', action.index], ['enemy', eIdx]] : [['enemy', eIdx], ['player', action.index]];
      const startPlayer = this.pmon;
      const startEnemy = this.emon;
      for (const [side, idx] of order) {
        if (this.over || this.needs) break;
        // quem desmaiou (ou foi trocado) antes de agir não age
        if (side === 'player' && (this.pmon !== startPlayer || this.pmon.hp <= 0)) continue;
        if (side === 'enemy' && (this.emon !== startEnemy || this.emon.hp <= 0)) continue;
        this.useMove(side, idx, ev);
        this.checkFaints(ev);
      }
    }
    if (!this.over && !this.needs) this.endOfTurn(ev);
    return ev;
  }

  enemyTurn(ev) {
    if (this.over || this.needs || this.emon.hp <= 0) return;
    this.useMove('enemy', this.chooseEnemyMove(), ev);
    this.checkFaints(ev);
  }

  useMove(side, idx, ev) {
    const user = this.mon(side);
    const tSide = this.other(side);
    const target = this.mon(tSide);
    const name = this.label(side);
    if (user.hp <= 0) return;
    if (user.status === 'son') {
      if ((user.sleep || 0) > 0) {
        user.sleep--;
        ev.push({ t: 'anim', side, kind: 'status', status: 'son' });
        ev.push({ t: 'msg', text: `${name} está dormindo profundamente…` });
        return;
      }
      user.status = null;
      ev.push({ t: 'status', side, status: null });
      ev.push({ t: 'msg', text: `${name} acordou!` });
    } else if (user.status === 'cng') {
      if (this.rng() < 0.2) {
        user.status = null;
        ev.push({ t: 'status', side, status: null });
        ev.push({ t: 'msg', text: `${name} descongelou!` });
      } else {
        ev.push({ t: 'anim', side, kind: 'status', status: 'cng' });
        ev.push({ t: 'msg', text: `${name} está congelado!` });
        return;
      }
    } else if (user.status === 'par' && this.rng() < 0.25) {
      ev.push({ t: 'anim', side, kind: 'status', status: 'par' });
      ev.push({ t: 'msg', text: `${name} está paralisado e não consegue se mexer!` });
      return;
    }
    let move;
    if (idx === -1 || idx == null || !user.moves[idx]) {
      move = STRUGGLE;
      ev.push({ t: 'msg', text: `${name} está sem energia para os golpes!` });
    } else {
      move = MOVES[user.moves[idx].id];
      user.moves[idx].pp = Math.max(0, user.moves[idx].pp - 1);
    }
    ev.push({ t: 'msg', text: `${name} usou ${move.name}!` });
    ev.push({ t: 'anim', side, kind: 'attack', el: move.el, cat: move.cat, move: move.id });
    const selfMove = move.cat === 'est' && (move.self || move.heal);
    if (!selfMove && move.acc < 100 && this.rng() * 100 >= move.acc) {
      ev.push({ t: 'msg', text: 'Mas errou!' });
      return;
    }
    if (move.cat === 'est') {
      this.applyEffect(side, move, ev, true);
      return;
    }
    const crit = this.rng() < (move.crit ? 1 / 8 : 1 / 16);
    const roll = 0.85 + this.rng() * 0.15;
    const { dmg, eff } = this.damage(side, move, { crit, roll });
    if (eff === 0) {
      ev.push({ t: 'msg', text: `Não teve efeito em ${this.label(tSide)}…` });
      return;
    }
    target.hp = Math.max(0, target.hp - dmg);
    ev.push({ t: 'anim', side: tSide, kind: 'hit', eff });
    ev.push({ t: 'hp', side: tSide, hp: target.hp, max: maxHp(target) });
    if (crit) ev.push({ t: 'msg', text: 'Um golpe crítico!' });
    const et = effectivenessText(eff);
    if (et) ev.push({ t: 'msg', text: et });
    if (move.drain && user.hp > 0) {
      const h = Math.max(1, Math.floor(dmg * move.drain));
      user.hp = Math.min(maxHp(user), user.hp + h);
      ev.push({ t: 'hp', side, hp: user.hp, max: maxHp(user) });
      ev.push({ t: 'msg', text: `${name} drenou a energia do oponente!` });
    }
    if (move.recoil) {
      const r = Math.max(1, Math.floor(dmg * move.recoil));
      user.hp = Math.max(0, user.hp - r);
      ev.push({ t: 'hp', side, hp: user.hp, max: maxHp(user) });
      ev.push({ t: 'msg', text: `${name} se machucou com o impacto!` });
    }
    if (target.hp > 0) this.applyEffect(side, move, ev, false);
  }

  applyEffect(side, move, ev, isStatusMove) {
    const tSide = this.other(side);
    const target = this.mon(tSide);
    const chanceOk = isStatusMove || this.rng() * 100 < (move.ch || 0);
    if (move.heal) {
      const user = this.mon(side);
      const max = maxHp(user);
      if (user.hp >= max) {
        ev.push({ t: 'msg', text: 'A vida já está cheia!' });
        return;
      }
      user.hp = Math.min(max, user.hp + Math.floor(max * move.heal));
      ev.push({ t: 'anim', side, kind: 'heal' });
      ev.push({ t: 'hp', side, hp: user.hp, max });
      ev.push({ t: 'msg', text: `${this.label(side)} recuperou vida!` });
      return;
    }
    if (move.st && chanceOk) {
      this.tryStatus(tSide, move.st, ev, isStatusMove);
    }
    if (move.stat && (isStatusMove || this.rng() * 100 < (move.ch || 100))) {
      const s = move.self ? side : tSide;
      const cur = this.stages[s][move.stat];
      const next = Math.max(-6, Math.min(6, cur + move.n));
      const who = this.label(s);
      if (next === cur) {
        ev.push({ t: 'msg', text: `${STAT_LABEL[move.stat]} de ${who} não vai ${move.n > 0 ? 'subir' : 'cair'} mais!` });
        return;
      }
      this.stages[s][move.stat] = next;
      const d = next - cur;
      const how = d >= 2 ? 'aumentou muito' : d > 0 ? 'aumentou' : d <= -2 ? 'caiu muito' : 'caiu';
      ev.push({ t: 'anim', side: s, kind: 'stat', up: d > 0 });
      ev.push({ t: 'msg', text: `${STAT_LABEL[move.stat]} de ${who} ${how}!` });
    }
  }

  tryStatus(side, st, ev, loud) {
    const m = this.mon(side);
    const who = this.label(side);
    if (m.hp <= 0) return false;
    if (m.status) {
      if (loud) ev.push({ t: 'msg', text: 'Mas não funcionou!' });
      return false;
    }
    if (IMMUNE[st].some((t) => SPECIES[m.species].types.includes(t))) {
      if (loud) ev.push({ t: 'msg', text: `${who} não foi afetado.` });
      return false;
    }
    m.status = st;
    if (st === 'son') m.sleep = 1 + Math.floor(this.rng() * 3);
    ev.push({ t: 'status', side, status: st });
    ev.push({ t: 'msg', text: `${who} ficou ${STATUS_NAMES[st]}!` });
    return true;
  }

  endOfTurn(ev) {
    for (const side of ['player', 'enemy']) {
      if (this.over || this.needs) return;
      const m = this.mon(side);
      if (!m || m.hp <= 0) continue;
      if (m.status === 'qmd' || m.status === 'env') {
        const d = Math.max(1, Math.floor(maxHp(m) / (m.status === 'qmd' ? 16 : 8)));
        m.hp = Math.max(0, m.hp - d);
        ev.push({ t: 'anim', side, kind: 'status', status: m.status });
        ev.push({ t: 'hp', side, hp: m.hp, max: maxHp(m) });
        ev.push({ t: 'msg', text: `${this.label(side)} sofre com ${m.status === 'qmd' ? 'a queimadura' : 'o veneno'}!` });
        this.checkFaints(ev);
      }
    }
  }

  checkFaints(ev) {
    if (this.emon.hp <= 0 && !this.emon._fainted) {
      const e = this.emon;
      e._fainted = true;
      e.status = null;
      ev.push({ t: 'anim', side: 'enemy', kind: 'faint' });
      ev.push({ t: 'msg', text: `${this.label('enemy')} desmaiou!` });
      this.giveXp(e, ev);
      const next = this.enemy.findIndex((m) => m.hp > 0);
      if (next >= 0 && this.kind === 'trainer') {
        this.ei = next;
        this.stages.enemy = freshStages();
        this.participants = new Set(this.pmon.hp > 0 ? [this.pmon.uid] : []);
        ev.push({ t: 'send', side: 'enemy', mon: this.emon });
        ev.push({ t: 'msg', text: `${this.trainer.name} enviou ${monName(this.emon)}!` });
      } else {
        this.over = 'win';
        if (this.kind === 'trainer') {
          ev.push({ t: 'msg', text: `Você venceu ${this.trainer.name}!` });
          if (this.trainer.lose) ev.push({ t: 'msg', text: `${this.trainer.name}: “${this.trainer.lose}”` });
          if (this.trainer.prize) ev.push({ t: 'msg', text: `Você ganhou ◎${this.trainer.prize}.` });
        }
        ev.push({ t: 'end', result: 'win' });
        return;
      }
    }
    if (this.pmon.hp <= 0 && !this.pmon._fainted) {
      const p = this.pmon;
      p._fainted = true;
      p.status = null;
      p.sleep = 0;
      ev.push({ t: 'anim', side: 'player', kind: 'faint' });
      ev.push({ t: 'msg', text: `${monName(p)} desmaiou!` });
      this.participants.delete(p.uid);
      if (this.party.some((m) => m.hp > 0)) {
        this.needs = 'switch';
        ev.push({ t: 'needSwitch' });
      } else {
        this.over = 'lose';
        ev.push({ t: 'msg', text: 'Você não tem mais feras em condição de lutar…' });
        ev.push({ t: 'end', result: 'lose' });
      }
    }
  }

  giveXp(enemyMon, ev) {
    const alive = [...this.participants].map((uid) => this.party.find((m) => m.uid === uid)).filter((m) => m && m.hp > 0);
    if (!alive.length) return;
    const sp = SPECIES[enemyMon.species];
    const base = ((sp.xp * enemyMon.level) / 5) * (this.kind === 'trainer' ? 1.5 : 1);
    const each = Math.max(1, Math.floor(base / alive.length));
    // o time todo aprende vendo: quem não lutou ganha 35% (60% com a Pena Partilha)
    const shared = this.party.filter((m) => m.hp > 0 && !alive.includes(m));
    const part = this.xpShare ? 0.6 : 0.35;
    const gains = [...alive.map((m) => [m, each]), ...shared.map((m) => [m, Math.max(1, Math.floor(base * part))])];
    for (const [m, amount] of gains) {
      const res = gainXp(m, amount);
      ev.push({ t: 'xp', uid: m.uid, gained: amount, level: m.level, xp: m.xp });
      ev.push({ t: 'msg', text: `${monName(m)} ganhou ${amount} de experiência!` });
      for (const r of res) {
        if (r.t === 'level') {
          ev.push({ t: 'level', uid: m.uid, level: r.level });
          ev.push({ t: 'msg', text: `${monName(m)} subiu para o nível ${r.level}!` });
        } else if (r.t === 'learned') {
          ev.push({ t: 'msg', text: `${monName(m)} aprendeu ${MOVES[r.move].name}!` });
        } else if (r.t === 'learnPrompt') {
          ev.push({ t: 'learnPrompt', uid: m.uid, move: r.move });
        }
      }
      if (m === this.pmon) ev.push({ t: 'hp', side: 'player', hp: m.hp, max: maxHp(m) });
    }
  }

  /** Depois que a fera do jogador desmaiou: escolher a próxima. */
  chooseSwitch(index) {
    if (this.needs !== 'switch') return [];
    const m = this.party[index];
    if (!m || m.hp <= 0) throw new Error('fera inválida para entrar');
    this.needs = null;
    this.pi = index;
    this.stages.player = freshStages();
    this.participants.add(m.uid);
    return [
      { t: 'send', side: 'player', mon: m },
      { t: 'msg', text: `Vai, ${monName(m)}!` },
    ];
  }

  useItem(action, ev) {
    const item = ITEMS[action.item];
    if (!item) return;
    if (item.kind === 'orb') {
      ev.push({ t: 'msg', text: `Você lançou uma ${item.name}!` });
      const big = bigOrbTry(this, action.item);
      const r = captureRoll(this.emon, item.bonus, this.rng, big);
      ev.push({ t: 'capture', shakes: r.shakes, success: r.success });
      if (r.success) {
        ev.push({ t: 'msg', text: `Pronto! ${monName(this.emon)} foi capturado!` });
        this.caught = this.emon;
        this.over = 'caught';
        this.giveXp(this.emon, ev);
        ev.push({ t: 'end', result: 'caught' });
      } else {
        ev.push({ t: 'msg', text: ['Ah, não! Ele escapou!', 'Quase! Foi por pouco!', 'Ele se soltou da orbe!'][Math.min(2, r.shakes)] });
      }
      return;
    }
    const target = this.party[action.target ?? this.pi];
    if (!target) return;
    const name = monName(target);
    const isActive = target === this.pmon;
    ev.push({ t: 'msg', text: `Você usou ${item.name} em ${name}.` });
    if (item.kind === 'heal') {
      const max = maxHp(target);
      const before = target.hp;
      target.hp = Math.min(max, target.hp + item.amount);
      if (isActive) ev.push({ t: 'hp', side: 'player', hp: target.hp, max });
      ev.push({ t: 'anim', side: 'player', kind: 'heal' });
      ev.push({ t: 'msg', text: `${name} recuperou ${target.hp - before} de vida.` });
    } else if (item.kind === 'revive') {
      target.hp = Math.max(1, Math.floor(maxHp(target) / 2));
      target._fainted = false;
      ev.push({ t: 'msg', text: `${name} voltou a ficar de pé!` });
    } else if (item.kind === 'status') {
      if (target.status && item.cures.includes(target.status)) {
        target.status = null;
        target.sleep = 0;
        if (isActive) ev.push({ t: 'status', side: 'player', status: null });
        ev.push({ t: 'msg', text: `${name} está curado!` });
      } else ev.push({ t: 'msg', text: 'Não teve efeito.' });
    } else if (item.kind === 'pp') {
      for (const m of target.moves) m.pp = MOVES[m.id].pp;
      ev.push({ t: 'msg', text: `A energia dos golpes de ${name} foi recarregada.` });
    }
  }
}

/** Conta a Orbe Grande lançada nesta batalha e devolve o total (0 para outras orbes). */
export function bigOrbTry(battle, itemId) {
  if (itemId !== 'orbegrande') return 0;
  battle.bigOrbs = (battle.bigOrbs || 0) + 1;
  return battle.bigOrbs;
}

/** Quantas Orbes Grandes, no máximo, para capturar qualquer fera selvagem. */
export const BIG_ORB_GUARANTEE = 5;

/** Tentativa de captura: até 3 balançadas e o resultado. bonus 255 = sempre captura.
 *  bigTries = quantas Orbes Grandes já foram lançadas nesta batalha, contando esta:
 *  a chance nunca fica abaixo de bigTries/5, então a 5ª sempre captura. */
export function captureRoll(mon, bonus, rng = Math.random, bigTries = 0) {
  const sp = SPECIES[mon.species];
  const max = maxHp(mon);
  const statusBonus = mon.status === 'son' || mon.status === 'cng' ? 2 : mon.status ? 1.5 : 1;
  const a = (((3 * max - 2 * mon.hp) * sp.catch * bonus) / (3 * max)) * statusBonus;
  if (bonus >= 255 || a >= 255) return { success: true, shakes: 3, chance: 1 };
  const p = Math.max(0.01, a / 255, Math.min(1, bigTries / BIG_ORB_GUARANTEE));
  if (p >= 1) return { success: true, shakes: 3, chance: 1 };
  const perShake = Math.pow(p, 1 / 4);
  let shakes = 0;
  for (let i = 0; i < 4; i++) {
    if (rng() < perShake) shakes++;
    else break;
  }
  return { success: shakes === 4, shakes: Math.min(3, shakes), chance: p };
}
