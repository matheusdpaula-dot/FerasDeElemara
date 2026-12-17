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

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Missão da história do Vale: O Cometa de Cem Anos. */
function cometaCheck(S) {
  S.quest('q_cometa', S.flag('cometa_fim') ? 'feita' : 'ativa');
}

/** Batalha de história: fala antes, luta, fala depois. Perdeu: volta ao Posto (S.battle cuida disso). */
async function storyBattle(S, id, who, before, after) {
  await S.say(before, who);
  const r = await S.battle(id);
  if (r === 'win') await S.say(after, who);
  return r === 'win';
}

export const SCRIPTS = {
  // ================================================================== O Cometa de Cem Anos
  // 1) a Lia chega ao Vale e conta dos Caçadores de Estrelas
  lia_vale: async (S) => {
    const L = 'Lia';
    S.facePlayer('lia_vale');
    S.sfx('alert');
    await S.say(
      [
        '{nome}!!! Achei você! Plano 100: seguir a Lenda de Elemara até o fim do mundo. Funcionou! O fim do mundo é bonito, né?',
        'Depois que você me venceu no topo da Torre, eu fiquei três dias pensando. Dois deles comendo bolo. Mas pensando!',
        'Aí ouvi falar do Vale Celeste e vim correndo. Só que cheguei e… tem coisa estranha acontecendo aqui.',
      ],
      L,
    );
    await S.say(
      [
        'O povo da vila diz que um grupo chamado Caçadores de Estrelas está arrancando os cristais da Gruta de Cristal.',
        'E o Astrônomo Galileu falou que o Cometa de Cem Anos passa pelo Vale ESTA SEMANA. Coincidência? Eu acho que não!',
        'Dizem que o cometa é uma fera lendária. Se alguém prender ela, o cometa nunca mais passa no céu. Nunca mais!',
      ],
      L,
    );
    await S.say(
      [
        'A Gruta fica no fundo da Floresta Anciã, ao norte. Vai na frente que eu vou… avisar o pessoal. É. Avisar. Não é medo de caverna.',
        'Plano 101: você expulsa os vilões, eu fico com a fama. Brincadeira! Metade da fama. Tá bom, um terço.',
      ],
      L,
    );
    S.set('cometa_lia');
    S.quest('q_cometa', 'ativa');
  },

  // 2) o Capitão Pólux, na Gruta de Cristal
  polux: async (S) => {
    const P = 'Capitão Pólux';
    S.facePlayer('polux');
    if (S.flag('cometa_gruta')) return;
    S.sfx('alert');
    await S.say(
      [
        'Ora, ora. Uma visita. Ninguém te avisou que a gruta está em “manutenção”? Meus recrutas são péssimos em placas.',
        'Sou Pólux, Capitão dos Caçadores de Estrelas. Estes cristais guardam a luz que o cometa deixou da última vez que passou.',
        'Com eles, a Comandante Vega vai montar uma rede. Quando o cometa descer no Cume, PLAFT. Uma estrela só nossa. Para sempre.',
      ],
      P,
    );
    const won = await storyBattle(
      S,
      'cc_polux',
      P,
      'Uma estrela no céu é de todo mundo. Uma estrela no bolso é muito mais prática! Vamos!',
      [
        'Rachou… o meu plano rachou que nem cristal ruim.',
        'Tanto faz! A Comandante Vega já levou cristais suficientes para o topo do Cume da Aurora.',
        'Ela vai esperar o cometa lá em cima. E ninguém vence a Vega. Ninguém! Bom, ninguém até hoje.',
      ],
    );
    if (!won) return;
    S.set('cometa_gruta');
    await S.say('(O Capitão Pólux sai correndo pela escuridão, deixando cair um punhado de cristais que voltam a brilhar nas paredes.)');
    cometaCheck(S);
  },

  // 3) a Comandante Vega, no topo do Cume da Aurora
  vega: async (S) => {
    const V = 'Comandante Vega';
    S.facePlayer('vega');
    if (S.flag('cometa_vega')) return;
    S.sfx('alert');
    await S.say(
      [
        '…Então você é quem fez o Pólux chorar. Ele chora fácil. Mas não costuma chorar de verdade.',
        'Eu sou Vega, Comandante dos Caçadores de Estrelas. Quando eu era pequena, vi o cometa passar. Foi a coisa mais linda da minha vida.',
        'Ele passou em um minuto. E depois foi embora por cem anos. Cem anos! Eu chorei a noite inteira.',
        'Então eu prometi: na próxima vez, ele não vai embora. Vou guardar ele. Só para mim. Para sempre.',
      ],
      V,
    );
    const won = await storyBattle(
      S,
      'cc_vega',
      V,
      'Você não entende. Algumas coisas são bonitas demais para deixar ir. Saia da minha frente!',
      [
        'Perdi… Mas por quê? Eu só queria que a coisa mais bonita do mundo ficasse.',
        '(Lá no alto, um rastro de luz corta o céu. O cometa está chegando… e passa livre pela rede quebrada.)',
        '…Olha. Ele está brilhando mais do que eu lembrava. Talvez… talvez seja bonito justamente porque vai embora.',
        'Os Caçadores de Estrelas acabam aqui. Vou devolver todos os cristais à gruta. Eu prometo. Promessa de verdade, dessa vez.',
      ],
    );
    if (!won) return;
    S.set('cometa_vega');
    S.sfx('alert');
    await S.say(['(O céu fica claro como o dia. Uma fera feita de luz e gelo desce devagar e pousa no lago congelado do Cume.)', '(É Caudastra, a fera-cometa! Ela olha para você como quem diz obrigada.)']);
    cometaCheck(S);
  },

  // 4) Caudastra, a fera-cometa
  lenda_caudastra: async (S) => {
    if (S.flag('caudastra') || !S.flag('cometa_vega')) return;
    S.facePlayer('caudastra');
    S.sfx('alert');
    await S.say(['(Caudastra flutua sobre o gelo. A cauda dela deixa estrelinhas no ar que caem como neve morna.)', '(Ela vai partir em breve. Cem anos é muito tempo… mas ela parece curiosa sobre você.)']);
    await S.say('KIIIIIRIIIIN…', 'Caudastra');
    if (!(await S.ask('Enfrentar Caudastra?'))) {
      await S.say('(Caudastra gira no ar, paciente. O cometa ainda vai brilhar por um tempinho.)');
      return;
    }
    const r = await S.wild('caudastra', 62, { bg: 'snow' });
    if (r === 'caught') {
      S.set('caudastra');
      await S.say(['(Caudastra escolheu ficar com você. Agora o cometa passa por Elemara todos os dias: do seu lado.)']);
    } else if (r === 'win') {
      S.set('caudastra');
      await S.say(['(Caudastra sobe ao céu num rastro de luz e some atrás das nuvens. Daqui a cem anos, ela volta.)']);
    } else {
      await S.say('(Você recua. Caudastra continua girando sobre o lago, como se esperasse por você.)');
    }
  },

  // 5) a Lia na praça da Cidade Áurea: a revanche
  lia_aurea: async (S) => {
    const L = 'Lia';
    S.facePlayer('lia_aurea');
    if (S.flag('cometa_fim')) {
      await S.say(pick([
        'Plano 103: virar Ás da Liga Celeste. Estou treinando com a Verdana. Ela me fez abraçar uma árvore por duas horas.',
        'Você viu o cometa de pertinho, né? Me conta de novo! Não, espera, conta devagar. Com efeitos sonoros.',
        'Sabe o que eu aprendi no Vale? Que a gente não precisa guardar as coisas bonitas. Só lembrar delas. E tirar foto.',
      ]), L);
      return;
    }
    S.sfx('alert');
    await S.say(
      [
        '{nome}! Eu vi tudo lá de baixo! A luz no Cume, o cometa passando… Foi você, né? FOI VOCÊ!',
        'Eu avisei o pessoal da vila, viu? Todo mundo saiu para ver o céu. Teve gente chorando. Tá, fui eu. Mas teve gente!',
        'E agora que o Vale está em paz… você sabe o que vem, né? Plano 102: a revanche mais bonita da história!',
      ],
      L,
    );
    if (!(await S.ask('Batalha com a Lia na praça da Cidade Áurea?', L))) {
      await S.say('Tudo bem! Eu espero. Mas espero aquecendo. Aquecimento de Lia é intenso.', L);
      return;
    }
    const won = await storyBattle(
      S,
      'lia_celeste',
      L,
      'Vai, {lia_inicial}! Mostra que a gente cresceu junto com {nome}! Desde Vila Aurora até o céu!',
      [
        'Perdi. De novo. E sabe o que é estranho? Estou feliz. Muito feliz.',
        'Lembra quando a gente saiu de Vila Aurora com uma fera cada uma? Olha onde a gente chegou.',
        'Você é a minha rival favorita. A única, mas favorita. Promete que a gente vai continuar viajando por aí?',
        'Plano 1000: ser sua amiga para sempre. Esse plano não tem como dar errado!',
      ],
    );
    if (!won) return;
    S.set('cometa_fim');
    cometaCheck(S);
  },

  // ================================================================== falas que mudam com a história
  celso: async (S) => {
    const C = 'Ancião Celso';
    if (S.flag('cometa_fim')) {
      await S.say(['O cometa passou livre e o céu ficou mais bonito. E você nem cobrou ingresso.', 'Há cem anos, uma domadora fez o mesmo que você. Ela virou estátua aqui na praça. Cuidado: você é a próxima.'], C);
    } else if (S.flag('cometa_vega')) {
      await S.say('Eu vi a luz descendo no Cume! Igualzinho a cem anos atrás. Eu era um menino. Agora sou um menino com rugas.', C);
    } else if (S.flag('cometa_lia')) {
      await S.say(['Caçadores de Estrelas… No meu tempo, a gente caçava só estrela-do-mar. E devolvia para o mar.', 'Se eles prenderem o cometa, o céu do Vale vai ficar triste para sempre. Conto com você.'], C);
    } else {
      await S.say(
        [
          'Você é aquela Lenda de Elemara? Hm. Mais baixinha do que eu imaginava. Ou eu estou mais alto.',
          'Antigamente o Vale era escondido atrás das nuvens. Só quem vencia a Torre conseguia enxergar a trilha.',
          'Agora você enxerga. Isso quer dizer que tem muita coisa nova para você ver. Vá com calma. E vá longe.',
        ],
        C,
      );
    }
  },

  galileu: async (S) => {
    const G = 'Astrônomo Galileu';
    if (S.flag('cometa_vega')) {
      await S.say(['EU VI! O Cometa de Cem Anos! Passou bem em cima da minha luneta. Contei 4.813 estrelas na cauda dele!', 'Agora vou esperar o próximo. Faltam 99 anos, 364 dias e umas horinhas. Vou anotar na agenda.'], G);
    } else if (S.flag('cometa_lia')) {
      await S.say(['O cometa está chegando! Pelos meus cálculos, ele vai descer bem no topo do Cume da Aurora.', 'Mas os meus instrumentos mostram algo estranho lá em cima: uma rede de cristal. Isso não é natural. Nem bonito.'], G);
    } else {
      await S.say(['Eu conto estrelas. Já contei 4.812. Aí espirrei e perdi a conta. Recomecei ontem.', 'E tem mais: o Cometa de Cem Anos vai passar pelo Vale muito em breve. Esta semana, pelos meus cálculos!'], G);
    }
  },

  clio: async (S) => {
    const C = 'Historiadora Clio';
    if (S.flag('cometa_fim')) {
      await S.say(['Estou escrevendo um capítulo novo do livro do Vale: “A Lenda que deixou o cometa passar”. Que título, hein?', 'Ainda falta decidir a capa. Estou entre você fazendo pose e você fazendo pose diferente.'], C);
    } else if (S.flag('cometa_lia')) {
      await S.say(['Os Caçadores de Estrelas? Existiram há cem anos também. Tentaram prender o cometa e uma domadora impediu.', 'Dizem que ela era da Vila Celeste. A estátua com a estrela na mão, na praça, é ela. Coincidência ou destino?'], C);
    } else {
      await S.say(['A Liga Celeste foi criada há trezentos anos por domadores que já tinham vencido tudo. Eles ficaram entediados.', 'Aí inventaram desafios novos. Hoje a Astra é a Soberana. Dizem que ela nunca perdeu. Dizem muita coisa.'], C);
    }
  },

  guarda_nuvem: async (S) => {
    const G = 'Guarda Nuvem';
    if (S.flag('liga_celeste')) {
      await S.say('Você venceu a Liga Celeste? A Soberana Astra? Vou precisar sentar. E contar para todo mundo. Sentado.', G);
    } else if (S.flag('cometa_lia') && !S.flag('cometa_vega')) {
      await S.say(['Dobramos a patrulha por causa dos Caçadores de Estrelas. Dobramos de um guarda para… um guarda. Eu sou os dois.', 'A Liga continua, viu? Verdana na Floresta, Bóreas no Cume, Maris na Costa. Os Ases não fogem de desafio.'], G);
    } else {
      await S.say(
        [
          'A Liga Celeste tem três Ases: Verdana, na Floresta Anciã; Bóreas, no Cume da Aurora; e Maris, na Costa Estelar.',
          'Vença os três e a Soberana Astra te recebe na Arena Celeste, lá na Cidade Áurea. Boa sorte! Leve lanche.',
        ],
        G,
      );
    }
  },

  porteiro_aureo: async (S) => {
    const P = 'Porteiro Áureo';
    if (S.flag('liga_celeste')) {
      await S.say('Bem-vinda(o) de volta, estrela da Liga! Tem lugar reservado na arena para você. O melhor. Na frente. Com almofada.', P);
    } else {
      await S.say(
        [
          'Esta é a Arena Celeste! Só entra para lutar com a Soberana Astra quem venceu os três Ases do Vale.',
          'Mas pode entrar para olhar. A vista lá de dentro é dourada. O chão também. A conta da limpeza, nem te conto.',
        ],
        P,
      );
    }
  },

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
