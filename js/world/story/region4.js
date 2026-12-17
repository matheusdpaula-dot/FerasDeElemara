// Falas do Vale Celeste (Região 4): a passagem no Planalto, a chegada ao Vale e a Liga Celeste.
import { TRAINERS } from '../trainers.js';

export const ASES = ['as_verdana', 'as_boreas', 'as_maris'];
const beat = (S, id) => !!((S.state || {}).defeated || {})[id];

/** Atualiza a missão da Liga Celeste conforme os Ases vencidos. */
function ligaCheck(S) {
  if (beat(S, 'as_astra')) {
    S.set('liga_celeste');
    S.quest('q_celeste', 'feita');
  } else S.quest('q_celeste', 'ativa');
}

/** Um Ás: apresenta, pergunta, luta. Vencido, dá a dica do próximo passo. */
function as(id, { who, faceId, ready, notReady }) {
  return async (S) => {
    const t = TRAINERS[id];
    S.facePlayer(faceId);
    if (beat(S, id)) {
      await S.say(t.after, who);
      return;
    }
    if (ready && !ready(S)) {
      await S.say(notReady, who);
      S.quest('q_celeste', 'ativa');
      return;
    }
    await S.say(t.intro, who);
    if (!(await S.ask('Aceita o desafio da Liga Celeste?', who))) {
      await S.say('Tudo bem. A Liga não tem pressa. Mas eu tenho um pouquinho, então não demore.', who);
      S.quest('q_celeste', 'ativa');
      return;
    }
    const r = await S.battle(id);
    if (r === 'win') {
      await S.say(t.lose, who);
      S.set(`${id}_ok`);
      await S.say(t.after, who);
    }
    ligaCheck(S);
  };
}

export const SCRIPTS = {
  // a passagem a leste do Planalto dos Mestres
  guarda_vale: async (S) => {
    const W = 'Guardião da Trilha';
    S.facePlayer('guarda_vale');
    await S.say(
      [
        'Alto lá! Esta trilha leva ao Vale Celeste, escondido atrás das nuvens.',
        'Só a Lenda de Elemara pode passar. Ordem antiga. Muito antiga. Tão antiga que eu nem lembro quem deu.',
        'Volte quando tiver vencido a Torre dos Mestres. Aí eu saio da frente. Prometo. Até levo a cadeira.',
      ],
      W,
    );
  },

  // primeira vez na Trilha das Nuvens
  vale_chegada: async (S) => {
    if (S.flag('vale_visto')) return;
    S.set('vale_visto');
    await S.say([
      '(As nuvens se abrem devagar. Lá embaixo, um vale inteiro brilha: florestas, uma montanha nevada, um mar cheio de estrelas.)',
      '(No horizonte, uma cidade dourada reluz. Você chegou ao Vale Celeste!)',
    ]);
    S.quest('q_celeste', 'ativa');
  },

  as_verdana: as('as_verdana', { who: 'Ás Verdana', faceId: 'verdana' }),
  as_boreas: as('as_boreas', { who: 'Ás Bóreas', faceId: 'boreas' }),
  as_maris: as('as_maris', { who: 'Ás Maris', faceId: 'maris' }),
  as_astra: as('as_astra', {
    who: 'Soberana Astra',
    faceId: 'astra',
    ready: (S) => ASES.every((id) => beat(S, id)),
    notReady: [
      'Bem-vindo à Arena Celeste. Admiro a coragem, mas a Liga tem regras: primeiro, os três Ases.',
      'Verdana, na Floresta Anciã. Bóreas, no Cume da Aurora. Maris, na Costa Estelar. Volte com as três vitórias.',
    ],
  }),
};
