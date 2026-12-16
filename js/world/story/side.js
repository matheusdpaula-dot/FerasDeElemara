// Missões secundárias extras. SCRIPTS: falas novas. SIDE: trechos que rodam ANTES da fala de sempre de um NPC
// que já existia; devolvem true quando cuidaram da conversa (aí a fala antiga não roda).
import { pick } from './region1.js';
import { SPECIES } from '../../data/species.js';

const who = (ctx, fallback) => (ctx && ctx.npc && ctx.npc.name) || fallback;

export const SCRIPTS = {
  // ---------------------------------------------------------------- As cartas perdidas (Cidade Ventania)
  carteiro_ivo: async (S, ctx) => {
    const w = who(ctx, 'Carteiro Ivo');
    S.facePlayer('carteiro');
    if (S.flag('cartas_entregues')) {
      await S.say(pick([
        'Agora eu amarro as cartas com barbante. Três nós. E um quarto, de reserva. A ventania que tente!',
        'A Dona Cida respondeu a carta da irmã. Adivinha quem vai levar? Eu. De novo. Pela ventania. Socorro.',
        'Você é o melhor ajudante que os Correios de Ventania já tiveram. Também foi o único. Mas é o melhor!',
      ]), w);
      return;
    }
    const n = S.has('carta_perdida', 3) ? 3 : S.has('carta_perdida', 2) ? 2 : S.has('carta_perdida') ? 1 : 0;
    if (!S.flag('cartas_pedidas')) {
      S.set('cartas_pedidas');
      S.quest('q_cartas', 'ativa');
      await S.say([
        'Ai, que vergonha… Sou o Ivo, carteiro de Ventania. Vinte anos de profissão e nunca perdi uma carta.',
        'Até hoje. Uma ventania abriu a minha bolsa e TRÊS cartas saíram voando feito passarinhos.',
        'Uma caiu na Rota 1, outra no Bosque Sussurrante e a última foi parar lá na Praia Coral.',
        'Se achar alguma, traz pra mim? Tem até carta de amor no meio. Não leia! …Tá, pode ler. Mas não conte.',
      ], w);
      if (!n) return;
    }
    if (n >= 3) {
      S.sfx('alert');
      await S.say(['AS TRÊS CARTAS! Você é um herói dos Correios!', 'Deixa eu ver… amassadinhas, com cheiro de mar, mas inteiras. Perfeitas!'], w);
      S.take('carta_perdida', n);
      await S.say('Você entregou as três Cartas Perdidas ao Carteiro Ivo.');
      await S.say('Os Correios agradecem. Quer dizer, eu agradeço. Os Correios sou eu. Toma, é o meu bônus do ano!', w);
      await S.give('orbegrande', 4);
      await S.money(1500);
      S.set('cartas_entregues');
      S.quest('q_cartas', 'feita');
      return;
    }
    if (n > 0) {
      await S.say([
        `Achou ${n === 1 ? 'uma' : 'duas'}! Que maravilha! Faltam ${3 - n === 1 ? 'só uma' : 'duas'}.`,
        'Lembra: Rota 1, Bosque Sussurrante e Praia Coral. Os destinatários já estão roendo as unhas.',
      ], w);
      return;
    }
    await S.say(pick([
      'As cartas estão na Rota 1, no Bosque Sussurrante e na Praia Coral. A ventania é uma péssima carteira.',
      'Uma das cartas é pro Seu Zé. Acho que é a conta de luz do moinho. Talvez ele prefira que você não ache.',
    ]), w);
  },
};

export const SIDE = {
  // ---------------------------------------------------------------- O desafio da Rita (Porto Maré)
  porto_rita: async (S, ctx) => {
    const w = who(ctx, 'Pescadora Rita');
    if (!S.flag('farol_ok') || !S.flag('rita_vara') || S.flag('rita_desafio_ok')) return false;
    if (!S.flag('rita_desafio')) {
      S.set('rita_desafio');
      S.quest('q_pesca', 'ativa');
      await S.say([
        'Já pegou alguma fera com essa vara? Que bom! Agora, uma de verdade: aposto que você NÃO pesca uma Serpemar.',
        'Ela é rara, brava e escorregadia. Aparece na água funda da Praia Coral e aqui no porto, nos dias bons.',
        'Se você conseguir, me mostra. Eu pago a aposta com o meu estoque secreto de Elixires!',
      ], w);
      return true;
    }
    if (((S.state || {}).caught || {}).serpemar) {
      S.sfx('alert');
      await S.say([
        'Espera… isso é… uma SERPEMAR?! Pescada por você?!',
        'Trinta anos de cais e eu só peguei uma bota. E você chega e… tá bom. Aposta é aposta.',
      ], w);
      await S.give('elixir', 3);
      await S.money(800);
      await S.say('Agora some daqui antes que eu chore na frente das gaivotas. Parabéns, viu? De coração.', w);
      S.set('rita_desafio_ok');
      S.quest('q_pesca', 'feita');
      return true;
    }
    await S.say(pick([
      'E aí, cadê a Serpemar? Ela gosta de água funda. Paciência, e não desiste no primeiro peixinho!',
      'Dica de pescadora: se pegar Barbatim dez vezes seguidas, continua. A Serpemar adora aparecer na décima primeira.',
    ]), w);
    return true;
  },

  // ---------------------------------------------------------------- O ovo da Capitã (Porto Maré → Oásis Âmbar)
  capita_iara: async (S, ctx) => {
    const w = who(ctx, 'Capitã Iara');
    if (!S.flag('iara_premio') || S.flag('ovo_pedido')) return false;
    S.facePlayer('capitao');
    S.set('ovo_pedido');
    S.quest('q_ovo', 'ativa');
    await S.say([
      'Ah, que bom que você voltou! Aconteceu uma coisa estranha no Gaivota Valente.',
      'Achamos um ovo no meio das cordas do convés. Quentinho, com pintas vermelhas. E ele se mexe!',
      'O cozinheiro quis fazer omelete. Eu quase joguei o cozinheiro no mar.',
      'Dizem que a Dra. Sálvia, lá do Oásis Âmbar, entende tudo de feras antigas. Leva o ovo até ela?',
    ], w);
    await S.give('ovo');
    await S.say('Mantenha ele quentinho. No deserto não deve ser difícil. Boa viagem, marujo!', w);
    return true;
  },
  salvia: async (S, ctx) => {
    const w = who(ctx, 'Dra. Sálvia');
    if (!S.has('ovo')) return false;
    S.sfx('alert');
    await S.say([
      'Hã? Esse ovo… pintas vermelhas, casca morna… Pela minha avó! É um ovo de Lagartim!',
      'São raríssimos. Os ninhos ficavam nos vulcões, muito antes de existir a Cidade Brasa.',
      'Ele está quentinho demais. Acho que… ai, ai, ai! Está rachando! Segura aqui comigo!',
    ], w);
    S.take('ovo');
    await S.jingle('item');
    await S.showMon('lagartim', 'Nasceu um Lagartim!');
    await S.say('Olha só: a primeira coisa que ele viu foi você. Agora ele acha que você é a mãe. Ou o pai. Ou a mãe-pai.', w);
    S.hideMon();
    await S.giveMon('lagartim', 22);
    await S.say('Cuide bem dele. E agradeça à Capitã Iara: ela salvou esse pequeno de virar omelete!', w);
    S.set('ovo_chocado');
    S.quest('q_ovo', 'feita');
    return true;
  },

  // ---------------------------------------------------------------- Um calorzinho pro Tico (Vila Geada)
  geada_tico: async (S, ctx) => {
    const w = who(ctx, 'Tico');
    if (S.flag('tico_aquecido')) return false;
    if (!S.flag('tico_pediu')) {
      S.set('tico_pediu');
      S.quest('q_tico', 'ativa');
      await S.say([
        'B-b-b-oa t-t-tarde… Eu f-fiquei parado na neve treinando pra ser Guardião do Gelo.',
        'Acho que t-treinei demais. Não sinto o nariz. Ele ainda está aí? Que bom.',
        'Você tem uma fera de F-fogo? Se tiver, traz no seu time e deixa eu me esquentar um pouquinho?',
      ], w);
      if (!hasFire(S)) return true;
    }
    if (hasFire(S)) {
      await S.say([
        'É UMA FERA DE FOGO! Vem cá, vem cá! Aaaah… que quentinho…',
        'Meu nariz voltou! E as orelhas! E um dedo do pé que eu nem sabia que tinha!',
        'Toma, é o meu tesouro: as Curas Totais que a minha mãe guarda pra quando eu faço besteira.',
        'Ela tem MUITAS. Eu faço muita besteira.',
      ], w);
      await S.give('curatotal', 3);
      await S.give('superpocao', 2);
      S.set('tico_aquecido');
      S.quest('q_tico', 'feita');
      return true;
    }
    await S.say(pick([
      'Ainda c-congelado… Uma fera de Fogo no seu time resolveria. Elas são tipo lareira com pernas.',
      'Minha mãe disse que eu pareço um picolé. Um picolé corajoso, mas um picolé.',
    ]), w);
    return true;
  },

  // ---------------------------------------------------------------- A bola de cristal (Vila Névoa)
  nevoa_zuleica: async (S, ctx) => {
    const w = who(ctx, 'Madame Zuleica');
    if (!S.flag('zuleica_falou') || S.flag('zuleica_cogumelo_ok')) return false;
    if (S.has('cogumelo')) {
      await S.say([
        'Eu SENTI que você vinha! E senti cheiro de chuva… É o Cogumelo Lunar! Me dá, me dá!',
        'Um pouquinho de pó de cogumelo na bola de cristal, três sopros, um espirro… Pronto!',
      ], w);
      S.take('cogumelo');
      S.sfx('select');
      await S.say([
        'A bola está limpinha! Eu vejo… eu vejo… você, no topo de uma torre, com a multidão gritando seu nome!',
        'Essa é certeira. Vale cada esporo. Toma, minha gratidão em forma de Reviveres.',
      ], w);
      await S.give('reviver', 3);
      S.set('zuleica_cogumelo_ok');
      S.quest('q_cogumelo', 'feita');
      return true;
    }
    if (!S.flag('zuleica_cogumelo')) {
      S.set('zuleica_cogumelo');
      S.quest('q_cogumelo', 'ativa');
      await S.say([
        'Antes da previsão, um segredo: minha bola de cristal anda nublada. Vejo tudo… com neblina.',
        'Ontem previ um dragão. Era um pombo. Um pombo muito confiante, mas um pombo.',
        'Preciso de um Cogumelo Lunar. Ele cresce no Pântano Névoa, perto da saída para a vila.',
        'Traz um pra mim? Prometo uma previsão de verdade. E presentes. Presentes eu prevejo sempre certo.',
      ], w);
      return true;
    }
    return false;
  },

  // ---------------------------------------------------------------- A revanche do Veterano (Planalto)
  planalto_veterano: async (S, ctx) => {
    const w = who(ctx, 'Veterano Osvaldo');
    if (!S.flag('campeao')) return false;
    if (S.flag('osvaldo_vencido')) {
      if (!(await S.ask('Mais uma revanche? Eu trouxe o lanche!', w))) {
        await S.say('Tudo bem. Eu fico aqui treinando com as pedras. Elas estão melhorando, sabia?', w);
        return true;
      }
      await S.battle('osvaldo', { canLose: true });
      return true;
    }
    if (!S.flag('osvaldo_pediu')) {
      S.set('osvaldo_pediu');
      S.quest('q_veterano', 'ativa');
      await S.say([
        'Você é a nova campeã de Elemara! Ou campeão. Minha vista já não é a mesma, mas o coração bate igual!',
        'Sabe… ver você subir aquela Torre me deu uma coragem que eu não sentia há quarenta anos.',
      ], w);
    }
    if (!(await S.ask('Aceita lutar com um velho Veterano? Eu nunca usei estas feras fora do Planalto!', w))) {
      await S.say('Entendo, entendo. Eu também precisei de quarenta anos para criar coragem. Estou aqui quando quiser.', w);
      return true;
    }
    const r = await S.battle('osvaldo', { canLose: true });
    if (r === 'win') {
      await S.say([
        'Ha! Perdi! E nunca fiquei tão feliz de perder. Finalmente lutei como nos velhos tempos!',
        'Toma: guardei isto por quarenta anos para dar a quem me vencesse de verdade.',
      ], w);
      await S.give('pocaomax', 3);
      await S.give('orbegrande', 5);
      S.set('osvaldo_vencido');
      S.quest('q_veterano', 'feita');
    } else {
      await S.say('Ainda tenho lenha pra queimar, hein? Cure suas feras e volte. Eu não saio daqui. Literalmente: meu joelho travou.', w);
    }
    return true;
  },
};

function hasFire(S) {
  return ((S.state || {}).party || []).some((m) => ((SPECIES[m.species] || {}).types || []).includes('fogo'));
}
