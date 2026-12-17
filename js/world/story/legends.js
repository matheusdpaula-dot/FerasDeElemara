// Falas das lendas esquecidas e da lenda criadora (dados em js/data/legends.js).
import { ALL_NEW, ALL_LEGENDS, NEW_LEGENDS, OLD_LEGENDS, CREATOR, CREATOR_FLAG, legendAwake } from '../../data/legends.js';

function questCheck(S) {
  const novas = NEW_LEGENDS.every((l) => S.flag(l.id));
  S.quest('q_lendas2', novas ? 'feita' : 'ativa');
  if (novas && OLD_LEGENDS.every((f) => S.flag(f)) && !S.flag(CREATOR.id)) {
    S.set(CREATOR_FLAG);
    S.quest('q_criador', 'ativa');
  }
  if (S.flag(CREATOR.id)) S.quest('q_criador', 'feita');
}

function legendScript(l) {
  return async (S) => {
    const flags = Object.fromEntries(ALL_LEGENDS.concat(l.req || []).map((k) => [k, S.flag(k)]));
    if (!legendAwake({ flags }, l)) return;
    S.facePlayer(l.id);
    S.sfx('alert');
    await S.say(l.intro);
    await S.say(l.cry, l.name);
    await S.say(l.look);
    if (!(await S.ask(`Enfrentar ${l.name}?`))) {
      await S.say(l.wait);
      return;
    }
    const r = await S.wild(l.id, l.level, { bg: l.bg });
    // perder já leva ao Posto. Fugir: a lenda continua esperando.
    if (r === 'caught') {
      S.set(l.id);
      await S.say(l.caught);
    } else if (r === 'win') {
      S.set(l.id);
      await S.say(l.won);
    } else {
      await S.say(l.ran);
    }
    if (S.flag(l.id)) questCheck(S);
  };
}

export const SCRIPTS = Object.fromEntries(ALL_NEW.map((l) => [`lenda_${l.id}`, legendScript(l)]));
