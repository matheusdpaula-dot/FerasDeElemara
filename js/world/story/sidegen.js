// Transforma as missões de js/data/sidequests.js em conversas: a fala de quem pede e, nas entregas, um trecho
// que roda antes da fala de sempre de quem recebe.
import { SIDEQUESTS } from '../../data/sidequests.js';
import { SPECIES } from '../../data/species.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const who = (ctx, fallback) => (ctx && ctx.npc && ctx.npc.name) || fallback;
const party = (S) => ((S.state || {}).party || []);

/** A condição da missão já está cumprida? (fetch e deliver dependem da bolsa) */
function ready(S, q) {
  const st = S.state || {};
  switch (q.kind) {
    case 'fetch': return S.has(q.item);
    case 'catch': return !!(st.caught || {})[q.species];
    case 'show': return party(S).some((m) => ((SPECIES[m.species] || {}).types || []).includes(q.el));
    case 'level': return party(S).some((m) => m.level >= q.level);
    case 'count': return Object.keys(st.caught || {}).length >= q.count;
    default: return false;
  }
}

async function payout(S, q) {
  const r = q.reward || {};
  for (const [it, n] of r.items || []) await S.give(it, n);
  if (r.money) await S.money(r.money);
  if (r.mon) await S.giveMon(r.mon[0], r.mon[1]);
}

async function finish(S, q, w, lines) {
  S.sfx('alert');
  await S.say(lines, w);
  await payout(S, q);
  S.set(`${q.id}_ok`);
  S.quest(q.id, 'feita');
}

function giverScript(q) {
  return async (S, ctx) => {
    const w = who(ctx, q.npc.name);
    S.facePlayer(q.id);
    if (S.flag(`${q.id}_ok`)) {
      await S.say(pick(q.after), w);
      return;
    }
    if (q.req && !S.flag(q.req)) {
      await S.say(pick(q.locked || ['Agora não posso conversar, estou ocupado. Volte mais tarde!']), w);
      return;
    }
    const first = !S.flag(`${q.id}_on`);
    if (first) {
      S.set(`${q.id}_on`);
      S.quest(q.id, 'ativa');
      await S.say(q.intro, w);
    }
    if (q.kind === 'deliver') {
      if (first) {
        await S.give(q.item);
        await S.say(q.give, w);
      } else await S.say(pick(q.wait), w);
      return;
    }
    if (q.kind === 'battle') {
      if (!(await S.ask(q.ask, w))) {
        await S.say(q.no, w);
        return;
      }
      const r = await S.battle(q.id, { canLose: true });
      if (r === 'win') await finish(S, q, w, q.ok);
      else await S.say('Boa luta! Cure as suas feras e volte para a revanche. Eu espero aqui.', w);
      return;
    }
    if (ready(S, q)) {
      if (q.kind === 'fetch') {
        S.take(q.item);
        await S.say(`Você entregou: ${q.itemName}.`);
      }
      await finish(S, q, w, q.ok);
      return;
    }
    if (!first) await S.say(pick(q.wait), w);
  };
}

function receiverPart(q) {
  return async (S, ctx) => {
    if (!S.flag(`${q.id}_on`) || S.flag(`${q.id}_ok`) || !S.has(q.item)) return false;
    const w = who(ctx, q.to.name);
    S.take(q.item);
    await S.say(`Você entregou: ${q.itemName}.`);
    await finish(S, q, w, q.toOk);
    return true;
  };
}

/** Falas novas (uma por missão) e trechos para encaixar antes de falas que já existem. */
export function sideScripts(ITEMS) {
  const scripts = {};
  const before = {};
  for (const q of SIDEQUESTS) {
    q.itemName = q.item && ITEMS[q.item] ? ITEMS[q.item].name : q.item;
    scripts[q.id] = giverScript(q);
    if (q.kind === 'deliver') (before[q.to.talk] = before[q.to.talk] || []).push(receiverPart(q));
  }
  return { scripts, before };
}
