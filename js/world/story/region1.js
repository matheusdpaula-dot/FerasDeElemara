// Falas e eventos da Região 1: introdução, Vila Aurora, Rota 1, Cidade Ventania e Bosque Sussurrante.
// Cada script recebe (S, ctx). Ver docs/API.md e docs/ROTEIRO.md.

// ------------------------------------------------------------------------------------------ ajudantes

/** Progresso da história: 0 sem fera · 1 com fera · 2 Selo do Vento · 3 Selo da Maré · 4 Selo da Geada ·
 *  5 Eclipse derrotado · 6 campeão. */
export function fase(S) {
  if (S.flag('campeao')) return 6;
  if (S.flag('eclipse_derrotado')) return 5;
  if (S.flag('selo_geada')) return 4;
  if (S.flag('selo_mare')) return 3;
  if (S.flag('selo_vento')) return 2;
  if (S.flag('inicial')) return 1;
  return 0;
}

/** Verdadeiro só na primeira vez (marca a flag `key`). */
export function once(S, key) {
  if (S.flag(key)) return false;
  S.set(key);
  return true;
}

export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Caminho mais curto ('UDLR') numa grade de texto, desviando de quem estiver em `blocked`. */
export function bfsPath(rows, from, to, blocked = [], walk = '_e') {
  if (!from || !to || !rows || !rows.length) return '';
  const H = rows.length;
  const W = rows[0].length;
  const free = (x, y) =>
    x >= 0 && y >= 0 && x < W && y < H && walk.includes(rows[y][x]) && !blocked.some((b) => b && b.x === x && b.y === y);
  if (from.x === to.x && from.y === to.y) return '';
  if (!free(to.x, to.y)) return '';
  const key = (x, y) => y * W + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [[from.x, from.y]];
  const DIRS = [
    ['U', 0, -1],
    ['D', 0, 1],
    ['L', -1, 0],
    ['R', 1, 0],
  ];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === to.x && y === to.y) break;
    for (const [c, dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!free(nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), [x, y, c]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(to.x, to.y))) return '';
  let out = '';
  let cur = [to.x, to.y];
  for (let guard = 0; guard < W * H; guard++) {
    const p = prev.get(key(cur[0], cur[1]));
    if (!p) break;
    out = p[2] + out;
    cur = [p[0], p[1]];
  }
  return out;
}

/** Caminho até ficar ao lado do jogador (de preferência acima dele). */
export function approachPath(rows, from, player, blocked = [], walk = '_e') {
  if (!from || !player) return '';
  const spots = [
    { x: player.x, y: player.y - 1 },
    { x: player.x - 1, y: player.y },
    { x: player.x + 1, y: player.y },
    { x: player.x, y: player.y + 1 },
  ];
  for (const s of spots) {
    if (s.x === from.x && s.y === from.y) return '';
    const p = bfsPath(rows, from, s, [...blocked, player], walk);
    if (p) return p;
  }
  return '';
}

const pos = (e, fallback) => (e && typeof e.x === 'number' ? { x: e.x, y: e.y } : fallback);

// Casa da Anciã Íris já montada (pessoas e gatilho trocados pelo chão) — para a Lia andar sem atravessar a mesa.
const LAB = ['XXXXXXXXXX', 'QQQQ__QQQQ', '__________', '__________', '_LLL______', '__________', 'p________p', '__________', '____e_____'];
const MOINHO = ['XXXXXXXX', 'QQ__u___', '________', '________', '_L______', '___e____'];

const INICIAIS = ['fagulim', 'gotinho', 'brotim'];
const NOME = { fagulim: 'Fagulim', gotinho: 'Gotinho', brotim: 'Brotim' };
const LIA_ESCOLHE = { fagulim: 'gotinho', gotinho: 'brotim', brotim: 'fagulim' };

const I = 'Anciã Íris';
const L = 'Lia';
const M = 'Mãe';

// ------------------------------------------------------------------------------------------ cenas longas

async function irisExplica(S) {
  S.facePlayer('iris');
  await S.say(
    [
      'Ah, {nome}! Chegou! E bem na hora. Bom, mais ou menos na hora. Que horas são mesmo? Deixa pra lá.',
      'Hoje é um dia especial: o dia em que você ganha a sua primeira fera! Eu ensaiei esse discurso a semana toda.',
      'Pena que esqueci o discurso. Vou improvisar!',
    ],
    I,
  );
  await S.say(
    [
      'Está vendo aquelas três orbes na mesa? Em cada uma dorme uma fera filhote, esperando alguém para chamar de seu.',
      'O Fagulim é de fogo: um filhote de lobo cuja cauda solta faíscas quando ele fica feliz. Ou seja, o tempo todo.',
      'O Gotinho é de água: adora espirrar água em quem passa. Inclusive em mim. Principalmente em mim.',
      'E o Brotim é de planta: tem um broto na cabeça que sempre vira para o sol. É o meu ajudante de jardinagem favorito.',
      'Fogo vence planta, planta vence água e água vence fogo. Mas o mais importante é o carinho! E o treino. Os dois.',
    ],
    I,
  );
  await S.emote('lia', '!');
  await S.say('E eu? E EU?! Eu cheguei primeiro!', L);
  await S.say('Calma, Lia. Quem chegou por último escolhe primeiro. É a regra da casa. Inventei agora, mas é a regra.', I);
  await S.say('Isso nem faz sentido! …Tá bom. Mas eu escolho logo depois. Eu tenho um plano!', L);
  await S.say('Vai, {nome}: chegue perto da mesa e escolha a orbe que falar com o seu coração.', I);
  S.set('iris_explicou');
}

async function liaSaiDoLab(S) {
  const lia = pos(S.npc('lia'), null);
  if (lia) {
    const blocked = [pos(S.npc('iris'), { x: 4, y: 2 }), pos(S.npc('teo'), { x: 7, y: 4 }), S.player];
    const route = bfsPath(LAB, lia, { x: 4, y: 8 }, blocked);
    if (route) await S.walk('lia', route, 0.15);
  }
  S.sfx('door');
  S.set('lia1');
}

async function liaBatalha1(S, viaConversa = false) {
  if (!viaConversa) {
    await S.emote('lia', '!');
    await S.say('{nome}! ESPERA AÍ!', L);
    const lia = pos(S.npc('lia'), null);
    if (lia) {
      const blocked = [pos(S.npc('iris'), { x: 4, y: 2 }), pos(S.npc('teo'), { x: 7, y: 4 })];
      const route = approachPath(LAB, lia, S.player, blocked);
      if (route) await S.walk('lia', route, 0.18);
    }
    S.facePlayer('lia');
    S.face('player', 'lia');
  }
  await S.say(
    [
      'Achou que ia sair assim, de fininho? Nada disso!',
      'Plano 1-A: a primeira batalha de feras da história de Vila Aurora! Bom, a nossa primeira. Mas vai entrar pra história!',
      'Vamos lá, {lia_inicial}! Mostra o que a gente treinou nos últimos… cinco minutos!',
    ],
    L,
  );
  const r = await S.battle('lia1', { canLose: true });
  await S.heal();
  if (r === 'win') {
    S.set('venceu_lia1');
    await S.say(
      [
        'O quê?! Perdi?! Mas eu tinha vantagem! Eu tinha um PLANO!',
        '…Tá. Tudo bem. Respira, Lia. Uma grande domadora não desiste na primeira. Nem na segunda. Na terceira eu penso.',
      ],
      L,
    );
  } else {
    await S.say(
      [
        'GANHEI! Ganhei, ganhei, ganhei! Viu, {lia_inicial}? O Plano 1-A funcionou!',
        'Mas olha… você foi bem, viu? Quase me pegou. Quase! Na próxima, quem sabe.',
      ],
      L,
    );
  }
  await S.say(
    [
      'Que batalha! Fiquei até sem fôlego, e olha que eu só assisti.',
      'Pronto: um chazinho, um cafuné e as feras de vocês estão novinhas em folha. Eu cuidei delas enquanto vocês comemoravam.',
    ],
    I,
  );
  await S.say(
    [
      'Bom, eu vou na frente! Vou capturar umas vinte feras antes de você chegar em Ventania!',
      'Plano 2: virar a melhor domadora de Elemara! Tchau, {nome}! Tchau, Íris! Tchau, Téo!',
    ],
    L,
  );
  await S.say('Tchau, Lia! Amarra o tênis! …Ela nunca amarra o tênis.', 'Téo');
  await liaSaiDoLab(S);
  await S.say(
    [
      'Essa menina… igualzinha a mim na idade dela. Só que eu chegava atrasada de propósito. Para fazer suspense.',
      'Não esqueça a carta, {nome}! O Curandeiro Tomé, no Posto de Cura de Ventania. Rota 1, sempre para o norte.',
    ],
    I,
  );
}

async function ninaRecompensa(S) {
  const N = 'Nina';
  S.take('flordalua');
  await S.say('Você entregou a Flor-da-Lua para a Nina.');
  await S.say(
    [
      'Ela é ainda mais linda de perto! Prateada, cheirosa… e brilha um pouquinho! A minha vó vai amar!',
      'Eu prometi uma coisa especial, né? Então… vem cá, Lumim!',
    ],
    N,
  );
  await S.showMon('lumim', 'Lumim, a fera de luz da Nina');
  await S.say(
    [
      'Esse Lumim apareceu na minha janela mês passado. De noite ele brilha e espanta os meus pesadelos.',
      'Mas toda vez que passa um viajante, ele fica olhando pela janela, todo animado. Acho que ele quer conhecer o mundo.',
      'Leva ele com você? Promete que ele vai ver o mar, a neve e tudo mais? E que vai dar boa-noite pra ele?',
    ],
    N,
  );
  S.hideMon();
  await S.giveMon('lumim', 10);
  await S.say('E isso aqui também! Achei na gaveta do vovô. Ele disse que é pra quem ajuda os outros.', N);
  await S.give('orbegrande', 3);
  S.set('flor_entregue');
  S.quest('q_flor', 'feita');
  await S.say('Obrigada, obrigada, obrigada! Tchau, Lumim! Seja corajoso! Mais corajoso que eu, pelo menos.', N);
}

// ------------------------------------------------------------------------------------------ scripts

export const SCRIPTS = {
  // ---------------------------------------------------------------- introdução (tela preta)
  intro: async (S) => {
    await S.wait(500);
    await S.say(
      [
        'Olá? Olá! Tem alguém aí?',
        'Ai, que escuridão! Eu sabia que devia ter trocado essa lâmpada… há uns doze anos.',
        'Lumim, meu bem, faz uma luzinha pra gente?',
      ],
      I,
    );
    S.sfx('stat');
    await S.showMon('lumim', 'Lumim, a fera de luz');
    await S.say(
      [
        'Pronto, bem melhor! Este é o Lumim, uma fera de luz.',
        'Ele adora seguir viajantes perdidos. Por isso vive atrás de mim: eu me perco até dentro de casa.',
      ],
      I,
    );
    await S.say(
      [
        'Boas-vindas ao mundo de Elemara! Eu sou a Anciã Íris.',
        'Uns me chamam de pesquisadora de feras. Outros, de “aquela senhora que conversa com as plantas”.',
        'As duas coisas são verdade. E as plantas respondem! Bom, as mais educadas.',
      ],
      I,
    );
    await S.say(
      [
        'Feras são as criaturas que vivem em todo canto deste mundo: na grama alta, nos rios, nas cavernas, no alto das montanhas…',
        'Tem fera de fogo, de água, de planta, de vento, de gelo, de luz, de sombra… são doze elementos ao todo.',
        'Eu contei duas vezes. Uma vez deu treze, mas era o meu chá.',
      ],
      I,
    );
    await S.say(
      [
        'Muita gente vive e viaja junto com as feras. São os domadores: treinam, batalham e, principalmente, cuidam uns dos outros.',
        'Espalhados por Elemara existem seis templos. Em cada um mora um Guardião, que protege um Cristal Elemental.',
        'Quem vence os seis Guardiões ganha seis Selos… e pode subir a Torre dos Mestres, onde vivem os domadores mais fortes!',
      ],
      I,
    );
    S.hideMon();
    await S.say(['Mas olha eu aqui falando, falando… e nem perguntei o principal!', 'Qual é o seu nome?'], I);
    for (let i = 0; i < 3; i++) {
      await S.askName();
      if (await S.ask('{nome}! É esse mesmo o seu nome?', I)) break;
      await S.say('Não? Desculpa, meu ouvido anda igual ao meu chá: morninho. Me fala de novo, bem devagarinho.', I);
    }
    const raw = String(S.name || '').trim();
    const n = raw
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
    if (n === 'nomelio') {
      await S.say(['Nomélio?! É sério?! Eu ia fazer exatamente essa piada!', 'Você estragou a minha piada. Mas ganhou o meu respeito.'], I);
    } else {
      await S.say(['{nome}… {nome}… Nomélio?', 'Brincadeira! {nome}. Que nome bonito. Tem cara de nome de quem vai longe.'], I);
      if (n === 'iris') await S.say('Espera… igual a mim?! Que honra! Vou te chamar de Íris Júnior. Ou de Irisinha. Ou de Íris Dois: A Missão.', I);
      else if (n === 'lia') await S.say('Igualzinho à minha vizinha, a Lia! Ai, ai… isso vai dar uma confusão daquelas. Já estou achando ótimo.', I);
      else if (n === 'teo') await S.say('Igual ao meu assistente! Ele vai ficar todo emocionado. E vai fazer uma planilha sobre isso.', I);
      else if (raw.length >= 9) await S.say('Que nome comprido e chique! Vou precisar de um chá inteiro só para falar ele de uma vez.', I);
      else if (raw.length && raw.length <= 2) await S.say('Curtinho e prático! Cabe em qualquer bilhete. Até naqueles que eu esqueço onde guardei.', I);
    }
    await S.say(
      [
        'Bom, {nome}, a sua aventura começa amanhã cedinho, em Vila Aurora.',
        'Passa lá em casa, que eu tenho uma surpresa. Uma surpresa com pelos, escamas ou folhas…',
        '…e eu espero lembrar qual é até lá. Durma bem!',
      ],
      I,
    );
  },

  // ---------------------------------------------------------------- Vila Aurora
  quarto_inicio: async (S) => {
    if (S.flag('acordou')) return;
    S.set('acordou');
    await S.wait(400);
    await S.say(
      [
        '{nome}!!! Acorda, meu bem! O sol já levantou, o galo já cantou e o vizinho já reclamou do galo!',
        'Hoje é o grande dia! A Anciã Íris mandou avisar: é hoje que você ganha a sua primeira fera!',
      ],
      M,
    );
    await S.emote('player', '!');
    await S.say(
      [
        'Desce pra tomar café, que eu fiz panqueca!',
        'E arruma esse quarto! Tem uma meia pendurada no ventilador de novo. Como? COMO?!',
      ],
      M,
    );
    await S.say('Você se espreguiça. Lá fora, um passarinho canta e alguma fera ronca. Hoje é o dia em que tudo começa!');
  },

  mae: async (S) => {
    if (!S.flag('inicial')) {
      if (once(S, 'mae_cafe')) {
        await S.say(
          [
            'Bom dia, meu raio de sol! Dormiu bem? Pela marca do travesseiro na sua bochecha, dormiu ótimo.',
            'Come uma panqueca e corre pra casa da Anciã Íris! É a casa grande de telhado cinza, lá no sul da vila.',
            'Ela vai te dar uma fera hoje! Uma fera de verdade! Ai, eu vou chorar. Já tô chorando. É a cebola. Não tem cebola.',
          ],
          M,
        );
      } else {
        await S.say(
          pick([
            'Ainda aqui? A Íris não vai esperar pra sempre! Bom, ela vai, porque esquece que estava esperando. Mas vai logo!',
            'A casa da Íris é a de telhado cinza, no sul da vila. Se se perder, siga o cheiro de chá de camomila.',
            'Vai, vai, vai! E não come o bolo da mesa. Aquele bolo NÃO É PARA VOCÊ. Por enquanto.',
          ]),
          M,
        );
      }
      return;
    }
    if (once(S, 'mae_viu_inicial')) {
      await S.say(
        [
          'AI, QUE COISA MAIS FOFA! É o {inicial}? Oi, {inicial}! Eu sou a… a… sou da família!',
          'Olha esse focinho! Essas patinhas! Esse jeito de quem vai bagunçar o meu tapete!',
        ],
        M,
      );
    }
    await S.say(
      pick([
        'Vem cá, deixa a mamãe dar um trato nessas feras. Ninguém sai desta casa cansado!',
        'Que carinha de cansaço! Senta aí. Vocês todos. Sim, as feras também.',
        'Chegou a hora do mimo! Um pouco de comida, um pouco de cafuné e muito, muito colo.',
      ]),
      M,
    );
    await S.heal();
    await S.jingle('heal');
    await S.say(
      pick([
        'Pronto! Todo mundo descansado, alimentado e de orelha limpa. Quem tem orelha.',
        'Prontinho! Suas feras estão tinindo. Uma delas até lavou a louça. Brincadeira. Mas bem que podia.',
        'Novinhas em folha! E eu coloquei um lanchinho na sua bolsa. Mentira, comi no caminho. Mas a intenção valeu.',
      ]),
      M,
    );
    const f = fase(S);
    if (f === 1 && !S.flag('carta_entregue')) {
      await S.say(
        [
          'A Íris te deu uma carta pra entregar em Ventania? Que responsabilidade! É só seguir a Rota 1, sempre pro norte.',
          'E não fala com estranhos. A não ser que sejam domadores querendo batalhar. Aí pode. Mas com educação.',
        ],
        M,
      );
    } else if (f === 1) {
      await S.say(
        [
          'Ventania está sem vento? Que estranho… Lá venta tanto que uma vez o meu chapéu voou até outra cidade.',
          'Até hoje ele me manda cartão-postal.',
        ],
        M,
      );
    } else if (f === 2) {
      await S.say(
        [
          'Um Selo do Vento! Vou pendurar uma foto sua na geladeira. Do lado daquela foto sua fantasiada de Brotim.',
          'O quê? É uma foto linda! Todo mundo que vem aqui elogia. Eu obrigo, mas elogiam.',
        ],
        M,
      );
    } else if (f === 3) {
      await S.say(
        [
          'Disseram que o farol de Porto Maré acendeu de novo graças a você! Contei pra vila inteira: essa é a minha cria!',
          'A Dona Cida já está cansada de ouvir. Amanhã eu conto de novo.',
        ],
        M,
      );
    } else if (f === 4) {
      await S.say(
        [
          'Vila Geada?! Você levou casaco? Diz que levou casaco. Mente pra mim se for preciso.',
          'Tricotei meias para as suas feras. Ninguém me disse quantas patas elas têm, então fiz umas quarenta.',
        ],
        M,
      );
    } else if (f === 5) {
      await S.say(
        [
          'Disseram no rádio que a tal Ordem do Eclipse acabou! E que foi alguém de Vila Aurora que resolveu tudo!',
          'Eu sabia que era você. Ninguém mais daqui sai de casa antes do almoço.',
        ],
        M,
      );
    } else if (f === 6) {
      await S.say(
        [
          'A pessoa mais forte de Elemara mora nesta casa… e ainda não arrumou o quarto.',
          'Brincadeira, meu bem. Estou orgulhosa até a ponta dos cabelos. Fiz um bolo gigante. Esse, sim, é PARA VOCÊ.',
        ],
        M,
      );
    }
  },

  aurora_menino: async (S) => {
    const W = 'Menino';
    const f = fase(S);
    const falas = {
      0: [
        'Hoje a Anciã Íris vai dar feras pra vocês, né? Que inveja!',
        'Eu tenho sete anos. Ela disse que só com dez. Faltam três anos, dois meses e… um montão de dias. Eu conto todo dia.',
      ],
      1: [
        'Uau, é um {inicial} de verdade! Posso fazer carinho?',
        '…Ele me mordeu de levinho. Isso quer dizer que ele gostou de mim, né? Né?!',
      ],
      2: [
        'Você ganhou um Selo?! Deixa eu ver! Brilha muito!',
        'Eu tenho uma tampinha de garrafa que também brilha. Quer trocar? Não? Tá bom, eu ia sentir saudade dela mesmo.',
      ],
      3: [
        'Meu primo de Porto Maré disse que alguém acendeu o farol e derrotou um comandante GIGANTE.',
        'Foi você? Foi? FOI?! Eu sabia! Vou contar pra todo mundo que eu te conheço!',
      ],
      4: ['Vila Geada tem neve de verdade? Me traz um pouco no bolso? Promete que não vai derreter?'],
      5: [
        'A Ordem do Eclipse acabou! Agora, quando eu crescer, vou ser Guardião.',
        'Ou vendedor de picolé. Ainda não decidi. Os dois são trabalhos muito importantes.',
      ],
      6: ['Você venceu a Torre dos Mestres! Quando eu crescer, quero ser igualzinho a você! Só que mais alto.'],
    };
    await S.say(falas[f], W);
  },

  aurora_vizinha: async (S) => {
    const W = 'Dona Cida';
    const f = fase(S);
    if (f === 0) {
      await S.say(
        [
          'Bom dia, {nome}! Hoje é o grande dia, né? Escolha bem a sua fera.',
          'Minha prima escolheu uma fera que comia meias. Ela anda descalça até hoje.',
        ],
        W,
      );
    } else if (f === 1) {
      await S.say('Que fera linda! O {inicial} tem a sua cara. Bem, mais ou menos. Tem mais dentes.', W);
      if (S.flag('lia1')) {
        if (S.flag('venceu_lia1')) await S.say('E soube que você ganhou da Lia! Ela passou aqui bufando que nem chaleira.', W);
        else await S.say('A Lia passou aqui cantando vitória. Literalmente: inventou uma música. Não era boa.', W);
      }
    } else if (f === 2) {
      await S.say('Sua mãe me contou do Selo do Vento. Três vezes. Hoje. E ainda nem deu meio-dia.', W);
    } else if (f === 3) {
      await S.say(
        [
          'Diz que agora você pesca! Meu marido pescava também.',
          'Já pescou uma bota, uma chaleira e um resfriado. Boa sorte!',
        ],
        W,
      );
    } else if (f === 4) {
      await S.say(
        [
          'Vila Geada, é? Fui lá na minha lua de mel. Fazia tanto frio que a gente passava o dia abraçado.',
          'Deu certo: quarenta anos de casados! Recomendo o frio.',
        ],
        W,
      );
    } else if (f === 5) {
      await S.say('Dizem que você enfrentou a líder daquela tal Ordem. Corajoso mesmo era quem enfrentasse sua mãe falando de você.', W);
    } else {
      await S.say('Alguém de Vila Aurora venceu a Torre dos Mestres! Vou bordar isso numa almofada. Com o seu nome. Em dourado.', W);
    }
  },

  aurora_tonho: async (S) => {
    const W = 'Seu Tonho';
    const f = fase(S);
    if (f <= 1) {
      await S.say(
        [
          'Shhh… estou pescando.',
          'Peixe? Ah, neste laguinho não tem peixe faz trinta anos. Mas é ótimo pra pensar na vida.',
          'Se um dia você arranjar uma vara de pesca, vai pro mar. Lá os peixes são enormes. Alguns são maiores que você!',
        ],
        W,
      );
    } else if (f === 2 && !S.flag('farol_ok')) {
      await S.say(
        [
          'Ventania voltou a ter vento, é? Senti a brisa daqui. Meu chapéu me avisou: tentou fugir.',
          'Dizem que em Porto Maré tem um inventor que faz varas de pesca. Mas anda ocupado com o farol.',
        ],
        W,
      );
    } else if (f <= 3) {
      await S.say(
        [
          'Isso aí é uma Vara de Pesca do Pistão? Que beleza! Fica de frente pra água, aperta A e espera.',
          'Mas aqui no laguinho não adianta, viu? Só tem girino e uma bota velha. A bota é minha. Fico com ela de lembrança.',
        ],
        W,
      );
    } else if (f <= 5) {
      await S.say('Pesquei uma coisa hoje! Era a bota. De novo. A gente já é quase amigo.', W);
    } else {
      await S.say(
        [
          'Dizem que, lá no Pântano Névoa, acordou uma fera tão grande quanto um lago.',
          'Se você encontrar com ela, manda lembranças. E pergunta se ela viu a outra bota.',
        ],
        W,
      );
    }
  },

  aurora_bloqueio: async (S) => {
    if (once(S, 'lia_bloqueou')) {
      await S.say('Passos apressados se aproximam…');
      await S.emote('player', '!');
      await S.say('EI! {nome}! PARA TUDO!', L);
      await S.say('A Lia, sua vizinha, chega correndo e freia derrapando bem na sua frente.');
      await S.say(
        [
          'Você ia sair da vila assim? SEM FERA? Pela grama alta?! Quer virar almoço de Roedim?',
          'Feras selvagens pulam da grama sem avisar! Sem uma fera pra te proteger, não dá pra passar.',
          'Hoje a Anciã Íris vai dar uma fera pra mim e pra você! É na casa dela, a de telhado cinza, lá no sul da vila.',
          'Plano 12: chegar lá antes de você! Tchauzinho!',
        ],
        L,
      );
      await S.say('A Lia sai correndo… volta… pega o sapato que ficou para trás… e sai correndo de novo.');
    } else {
      await S.say(
        pick([
          'Você lembra do que a Lia disse: sem fera, nada de grama alta. Melhor ir à casa da Anciã Íris primeiro.',
          'Lá na grama, alguma coisa faz “nhac”. Melhor não ir sem uma fera. A casa da Íris fica no sul da vila.',
          'Uma voz ecoa ao longe: “SEM FERA NÃO, {nome}!” A Lia tem ouvidos em todo lugar.',
        ]),
      );
    }
    await S.pushBack();
  },

  mae_lia: async (S) => {
    const W = 'Mãe da Lia';
    const f = fase(S);
    if (f === 0) {
      await S.say(
        [
          'Oi, {nome}! A Lia saiu correndo hoje cedo. Esqueceu o lanche, o casaco e um pé de sapato.',
          'Ela disse que tinha um plano. Ela sempre tem um plano. Os planos nunca incluem tomar café.',
        ],
        W,
      );
    } else if (f === 1) {
      if (!S.flag('lia1')) await S.say('A Lia ainda está na casa da Íris? Fala pra ela voltar pra pegar o sapato!', W);
      else if (S.flag('venceu_lia1'))
        await S.say('A Lia passou aqui dizendo que perdeu porque “o sol estava no olho dela”. A batalha foi dentro de casa.', W);
      else await S.say('A Lia passou aqui dizendo que ganhou de você. Fez discurso e agradeceu ao público. O público era eu e o Vovô Juca.', W);
      await S.say('Ela já está escrevendo o Plano 2. São doze páginas. Com desenhos.', W);
    } else if (f === 2) {
      await S.say('A Lia mandou uma carta: “Mãe, estou bem, comendo direitinho e venci quinhentas batalhas”. Ela sempre arredonda pra cima.', W);
    } else if (f === 3) {
      await S.say('A Lia escreveu que “quase” consertou o farol de Porto Maré antes de você. Quase. Ela usa muito essa palavra.', W);
    } else if (f === 4) {
      await S.say(
        [
          'Mandei um casaco pra Lia em Vila Geada. Ela respondeu: “Mãe, não preciso, tenho o meu {lia_inicial}”.',
          'Então mandei dois casacos. Um pra ela e um pro {lia_inicial}.',
        ],
        W,
      );
    } else if (f === 5) {
      await S.say('Obrigada por cuidar da minha filha lá fora, {nome}. Ela nunca vai admitir, mas fala de você em toda carta.', W);
    } else {
      await S.say('A Lia virou Campeã… por cinco minutos! Depois perdeu pra você. Ela disse que foram os cinco minutos mais felizes da vida dela.', W);
    }
  },

  vovo_juca: async (S) => {
    const W = 'Vovô Juca';
    const f = fase(S);
    if (f === 0) {
      await S.say(
        [
          'Hã? Ah, é você, {nome}. No meu tempo, a gente ganhava a primeira fera e ia a pé até Ventania. Na neve! Subindo!',
          'Ventania nem tem neve. Mas a gente ia assim mesmo.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'juca_presente')) {
      await S.say(
        [
          'Olha só, uma fera de verdade! Me lembra o meu primeiro companheiro. Ele também tinha cara de quem ia aprontar.',
          'Toma, isso é do meu tempo de domador. Ainda estão na validade. Acho.',
        ],
        W,
      );
      await S.give('pocao', 2);
      await S.say('A Lia é igualzinha a mim quando jovem: competitiva, barulhenta e com um penteado duvidoso.', W);
      return;
    }
    const falas = {
      1: 'No meu tempo, a Rota 1 era tão perigosa que os Pipilos andavam em grupo. Hoje continuam andando em grupo. Mas por fofoca.',
      2: 'Selo do Vento… Enfrentei a Guardiã do Vento uma vez. Perdi. Mas perdi com estilo. A Lia herdou isso de mim.',
      3: 'Porto Maré! Foi lá que conheci minha esposa. Ela me salvou de uma gaivota que roubou meu sanduíche. Amor à primeira vista.',
      4: 'Vila Geada… lá tem um Guardião que só fala rimando, né? No meu tempo era o pai dele. Também rimava. Família curiosa.',
      5: 'Uma Ordem pra “libertar as feras”? Bobagem. Fera que gosta da gente fica porque quer. Igual neto: vai embora e volta pro almoço.',
      6: 'Venceu a Torre dos Mestres, hein? No meu tempo… não, no meu tempo ninguém chegou tão longe. Parabéns, {nome}.',
    };
    await S.say(falas[f], W);
  },

  // ---------------------------------------------------------------- Casa da Anciã Íris
  iris: async (S) => {
    S.facePlayer('iris');
    if (!S.flag('inicial')) {
      if (!S.flag('iris_explicou')) await irisExplica(S);
      else
        await S.say(
          pick([
            'As três orbes estão na mesa, {nome}. Fagulim, Gotinho e Brotim. Escolha com o coração. E com os olhos, que ajuda.',
            'Sem pressa! Quer dizer… um pouco de pressa. A Lia está roendo as unhas ali do lado.',
            'Eu escolhi a minha primeira fera há tanto tempo que ela já era avó quando eu era jovem. Ou algo assim. Escolha a sua!',
          ]),
          I,
        );
      return;
    }
    const f = fase(S);
    if (!S.flag('carta_entregue')) {
      await S.say(
        [
          'A carta é para o Curandeiro Tomé, do Posto de Cura de Cidade Ventania. É só seguir a Rota 1 para o norte.',
          'No caminho, capture umas feras! Enfraqueça um pouquinho, jogue uma Orbe e torça. Com carinho, sempre.',
        ],
        I,
      );
      return;
    }
    if (f === 1) {
      await S.say(
        [
          'O Tomé recebeu a minha carta? Ótimo! E devolveu a minha chaleira? Não? Típico.',
          'Ventania está sem vento? Os ventos de lá são mais velhos que eu! Bom… quase.',
          'Ordem do Eclipse, você disse? Hum… Que nome mais dramático. Tome cuidado, {nome}.',
        ],
        I,
      );
    } else if (f === 2) {
      await S.say(
        [
          'O Selo do Vento! A Brisa é um amor, né? Meio sonolenta. Uma vez dormiu no meio de uma frase e acordou terminando outra.',
          'Cristais… energia… uma tal de Mestra Nyx… Ai, isso me lembra uma coisa que eu preferia não lembrar.',
          'Deixa pra lá. Tome um chá comigo outra hora, que eu conto. Ou esqueço. Um dos dois.',
        ],
        I,
      );
    } else if (f === 3) {
      await S.say(
        [
          'Porto Maré com luz de novo! Os navios trouxeram o meu chá importado. Você salvou o meu chá!',
          'Digo… a cidade. Salvou a cidade. E o chá. Os dois são importantes.',
        ],
        I,
      );
    } else if (f === 4) {
      await S.say(
        [
          'Três selos… você está crescendo tão rápido. Parece que foi ontem que escolheu uma orbe aqui. Foi ontem? Perdi a conta.',
          'Essa Mestra Nyx… se um dia encontrar com ela, diga que… não. Deixa. Quando chegar a hora, eu mesma digo.',
        ],
        I,
      );
    } else if (f === 5) {
      await S.say(
        [
          'Obrigada por cuidar da Nyx. Ela sempre foi teimosa, desde quando era minha aprendiz e mandava as plantas falarem baixo.',
          'Agora vá: a Torre dos Mestres espera por você. E leve um casaquinho, que lá em cima venta.',
        ],
        I,
      );
    } else {
      await S.say(
        [
          'A pessoa que venceu a Torre dos Mestres está tomando chá na minha cozinha. Que dia!',
          'Ouvi falar de tremores na Caverna Eco, raios no Pico Granito, luzes nas Ruínas de Âmbar e uma sombra enorme no Pântano.',
          'As quatro lendárias acordaram, {nome}. Elas não querem briga: querem conhecer quem tem o coração mais forte de Elemara.',
          'E eu acho que sei quem é.',
        ],
        I,
      );
    }
  },

  lia_lab: async (S) => {
    S.facePlayer('lia');
    if (!S.flag('iris_explicou')) {
      await S.say(
        [
          'Finalmente! Eu cheguei faz HORAS. Tá, uns três minutos. Mas cheguei antes, e é isso que importa.',
          'A Íris está esperando você pra começar a explicação. Ela disse que não vai repetir. Ela vai repetir. Ela sempre repete.',
        ],
        L,
      );
      return;
    }
    if (!S.flag('inicial')) {
      await S.say(
        [
          'Pode escolher primeiro. Eu sou educada. E também tenho um plano: o Plano 47-B.',
          'Não posso contar. É secreto. Mas é ótimo. Tem até um diagrama.',
        ],
        L,
      );
      return;
    }
    await S.say(
      [
        'Meu {lia_inicial} e eu já somos melhores amigos. Ele já sabe o meu nome! Acho. Fez um barulho bem parecido.',
        'Quando você for sair, me espera, hein? Plano 1-A: a nossa primeira batalha!',
      ],
      L,
    );
    if (await S.ask('Ou… quer lutar agora mesmo?', L)) {
      await S.say('Isso! Gostei da atitude! Mas não pense que eu vou pegar leve!', L);
      await liaBatalha1(S, true);
    } else {
      await S.say('Tá bom, tá bom. Mas eu vou estar te esperando. Bem ali na porta. Encarando. Com cara de quem tem um plano.', L);
    }
  },

  teo: async (S) => {
    const T = 'Téo';
    S.facePlayer('teo');
    if (!S.flag('bestiario')) {
      await S.say(
        pick([
          [
            'Oi! Sou o Téo, assistente da Íris. Sabia que existem 108 espécies conhecidas de feras em Elemara?',
            'Eu tenho uma planilha. Com cores. E gráficos. Quer ver? Não? Tudo bem. Um dia você vai querer.',
          ],
          [
            'Estatisticamente, 87% das pessoas escolhem a fera inicial pela carinha fofa.',
            'Os outros 13% mentem.',
          ],
          [
            'A Íris passou a manhã conversando com uma samambaia sobre qual orbe você ia escolher.',
            'A samambaia apostou no Brotim. Ela é suspeita, né?',
          ],
        ]),
        T,
      );
      return;
    }
    if (once(S, 'teo_explicou')) {
      await S.say(
        [
          'O Bestiário! Ele registra cada fera que você vê e captura. Cada captura é um dado novo pra ciência! E pra minha planilha.',
          'Faz assim: quando tiver 10, 25, 50 e 80 feras capturadas, vem falar comigo. Tenho prêmios guardados!',
          'A Íris deixou. Bom, ela disse “pode”, mas estava falando com a samambaia. Vou considerar um sim.',
        ],
        T,
      );
      S.quest('q_bestiario', 'ativa');
    }
    const n = S.caughtCount || 0;
    const PREMIOS = [
      { meta: 10, flag: 'bestiario_10', itens: [['orbegrande', 5]], fala: 'Dez feras capturadas! Isso é estatisticamente significativo! Toma: Orbes Grandes, pras feras mais teimosas.' },
      { meta: 25, flag: 'bestiario_25', itens: [['pocaomax', 3]], fala: 'Vinte e cinco! Você já tem mais feras do que eu tenho canetas. E eu tenho MUITAS canetas. Leva essas Poções Máximas!' },
      {
        meta: 50,
        flag: 'bestiario_50',
        itens: [
          ['reviver', 3],
          ['curatotal', 3],
        ],
        fala: 'CINQUENTA! Quase metade do Bestiário! Tive que criar uma aba nova na planilha. Toma: Reviver e Cura Total, pras horas difíceis.',
      },
      {
        meta: 80,
        flag: 'bestiario_80',
        itens: [['orbemestre', 1]],
        fala: 'Oitenta feras… eu… eu preciso sentar. Esse é o prêmio mais raro do laboratório: a Orbe Mestre. Só existe uma.',
      },
    ];
    let deu = false;
    for (const p of PREMIOS) {
      if (n < p.meta || S.flag(p.flag)) continue;
      await S.say(p.fala, T);
      for (const [item, qtd] of p.itens) await S.give(item, qtd);
      S.set(p.flag);
      deu = true;
      if (p.meta === 80) {
        await S.say('Ela captura qualquer fera, sem falhar. Use com sabedoria. Ou numa fera lendária. Dá no mesmo.', T);
        S.quest('q_bestiario', 'feita');
      }
    }
    if (deu) return;
    const prox = PREMIOS.find((p) => !S.flag(p.flag));
    if (!prox) {
      await S.say('Você ganhou todos os meus prêmios! A planilha ficou tão feliz que ficou verde. Eu formatei ela pra ficar verde. Mas ainda assim!', T);
      return;
    }
    const pct = Math.round((n / 108) * 100);
    await S.say(
      [
        `Você já capturou ${n} ${n === 1 ? 'fera' : 'feras'}! Isso é ${pct}% das feras conhecidas de Elemara.`,
        `Faltam ${prox.meta - n} pro próximo prêmio. Eu acredito em você! E em números. Mais em números. Mas em você também!`,
        pick([
          'Curiosidade: o Roedim guarda até 40 sementes nas bochechas. Eu contei. Ele não gostou.',
          'Dado do dia: feras de gelo espirram 30% menos no inverno. Ninguém sabe por quê. Nem elas.',
          'Você sabia que o Pipilo canta em dó maior? Testei com um diapasão. A Íris disse que eu preciso de um passatempo.',
          'Estatística confirmada: 100% das vezes que a Íris diz “só um chazinho”, são três bules.',
          'Feras de água ficam 12% mais felizes depois de um banho. As de fogo ficam 100% mais bravas.',
        ]),
      ],
      T,
    );
  },

  inicial_mesa: async (S, ctx) => {
    const id = INICIAIS[(ctx && ctx.arg) | 0] || INICIAIS[0];
    if (S.flag('inicial')) {
      const sobra = INICIAIS.find((x) => x !== S.vars.inicial && x !== S.vars.lia_inicial);
      if (id === sobra)
        await S.say(`Dentro da orbe, o ${NOME[id]} ronca baixinho. Ele vai ficar aqui, ajudando a Anciã Íris. E roncando.`);
      else await S.say('A orbe está vazia. Ainda está morninha, como uma xícara que acabou de ser usada.');
      return;
    }
    if (!S.flag('iris_explicou')) {
      await S.emote('iris', '!');
      await S.say('Opa, opa! Antes de mexer nas orbes, deixa eu explicar! Senão a samambaia fica brava comigo.', I);
      await irisExplica(S);
    }
    const info = {
      fagulim: ['Fagulim — fera de fogo', 'O Fagulim! Corajoso, agitado e quentinho. Ótimo pra noites frias. Péssimo pra cortinas.'],
      gotinho: ['Gotinho — fera de água', 'O Gotinho! Brincalhão e esperto. Se ele espirrar água em você, quer dizer que gostou. Ou que está com sede.'],
      brotim: ['Brotim — fera de planta', 'O Brotim! Calmo e resistente. Aguenta tudo, menos ficar longe do sol. E de abraços.'],
    }[id];
    await S.showMon(id, info[0]);
    await S.say(info[1], I);
    const ok = await S.ask(`Você escolhe o ${NOME[id]}?`, I);
    S.hideMon();
    if (!ok) {
      await S.say(
        pick([
          'Sem pressa! Escolher uma fera é como escolher um chá: tem que combinar com a alma.',
          'Tudo bem, olhe as outras. Elas não se importam. Bom, o Gotinho se importa um pouco, mas logo esquece.',
        ]),
        I,
      );
      return;
    }
    const liaId = LIA_ESCOLHE[id];
    const sobra = INICIAIS.find((x) => x !== id && x !== liaId);
    S.vars.inicial = id;
    S.vars.lia_inicial = liaId;
    await S.giveMon(id, 5);
    S.set('inicial');
    await S.say(`Ótima escolha! O ${NOME[id]} já está olhando pra você com cara de “e agora, vamos aonde?”.`, I);
    await S.emote('lia', '!');
    await S.say('Minha vez! Minha vez!', L);
    const lia = pos(S.npc('lia'), null);
    if (lia) {
      const blocked = [pos(S.npc('iris'), { x: 4, y: 2 }), pos(S.npc('teo'), { x: 7, y: 4 }), S.player];
      const alvo = { x: INICIAIS.indexOf(liaId) + 1, y: 3 };
      const route = bfsPath(LAB, lia, alvo, blocked);
      if (route) await S.walk('lia', route, 0.18);
      S.face('lia', 'down');
    }
    await S.showMon(liaId, `${NOME[liaId]} — a escolha da Lia`);
    const falaLia = {
      gotinho: 'Então eu fico com o Gotinho! Água apaga fogo, sabia? Plano 47-B: concluído com sucesso!',
      brotim: 'Então eu fico com o Brotim! Planta bebe água, sabia? Seu Gotinho vai virar meu regador! Plano 47-B: concluído!',
      fagulim: 'Então eu fico com o Fagulim! Fogo queima planta, sabia? Seu Brotim vai virar churrasquinho de salada! Plano 47-B: concluído!',
    }[liaId];
    await S.say(falaLia, L);
    S.hideMon();
    await S.say('Lia, querida, isso se chama “ter vantagem”, não “ter um plano”.', I);
    await S.say('Planejar a vantagem É um plano!', L);
    const falaSobra = {
      fagulim: 'E o Fagulim fica comigo. Ele vai esquentar o meu chá, que sempre esfria enquanto eu procuro o açúcar.',
      gotinho: 'E o Gotinho fica comigo. Ele vai regar as minhas plantas. Elas reclamam que eu esqueço.',
      brotim: 'E o Brotim fica comigo. Ele é ótimo ouvinte, e as samambaias adoram a companhia dele.',
    }[sobra];
    await S.say(falaSobra, I);
    await S.say(
      [
        'Agora, presentes! Isto aqui é o Bestiário. Ele anota cada fera que vocês virem e capturarem.',
        'Existem mais de cem feras por aí. Encontrar todas é o sonho de qualquer pesquisador. E o pesadelo de qualquer mochila.',
      ],
      I,
    );
    S.set('bestiario');
    await S.jingle('item');
    await S.say('{nome} recebeu o Bestiário!');
    S.quest('q_bestiario', 'ativa');
    await S.say('Um pra mim também! Plano 48: completar o Bestiário antes de você! Já tenho duas feras vistas. A sua e a minha.', L);
    await S.say(
      [
        'E um favorzinho: leve esta carta para o meu velho amigo, o Curandeiro Tomé, do Posto de Cura de Cidade Ventania.',
        'É só seguir a Rota 1 para o norte. Não tem erro. Bom, eu me perdi uma vez. Mas eu me perco no corredor.',
      ],
      I,
    );
    await S.give('carta');
    S.quest('q_carta', 'ativa');
    await S.say('É importante. Eu acho. Escrevi ontem à noite e não lembro bem o que escrevi. Mas tinha um desenho muito bonito.', I);
    await S.say('Ei, {nome}! Quando você for sair, me espera na porta, tá? Tenho um plano. O Plano 1-A. O clássico.', L);
  },

  lia_batalha1: async (S) => {
    await liaBatalha1(S, false);
  },

  // ---------------------------------------------------------------- Rota 1
  rota1_amostra: async (S) => {
    const W = 'Moça do Posto';
    if (once(S, 'amostra_pocao')) {
      await S.say(
        [
          'Oi, oi! Eu trabalho no Posto de Cura de Cidade Ventania, aqui pertinho, no fim da rota.',
          'Estou distribuindo amostras grátis! Toma, prova uma!',
        ],
        W,
      );
      await S.give('pocao', 2);
      await S.say(
        [
          'Use quando sua fera estiver cansada. Mas, se puder, passe no Posto: lá a gente cura de graça, com chá e cafuné.',
          'O Posto também tem um Guarda-Cristal pra guardar as feras que não cabem no time. Só seis viajam com você!',
        ],
        W,
      );
      return;
    }
    const f = fase(S);
    if (f <= 1) {
      await S.say(
        pick([
          [
            'A grama alta é cheia de feras selvagens. Enfraquece um pouquinho, joga uma Orbe e torce! Funciona quase sempre.',
            'Às vezes a fera escapa e faz careta. Faz parte.',
          ],
          [
            'Se o time cansar, o Posto de Ventania é logo ali ao norte. O Curandeiro Tomé é um amor.',
            'Só fala um pouquinho demais do bigode dele. Um pouquinho muito.',
          ],
          'Dica de profissional: feras dormindo, paralisadas ou com pouca vida são mais fáceis de capturar. Mas sem maldade, hein?',
        ]),
        W,
      );
    } else if (f < 6) {
      await S.say(
        pick([
          'Ainda distribuindo amostras! Já dei 342 poções hoje. Acho que viciei a Rota 1 inteira em poção.',
          'Ouvi dizer que você já tem Selo! O pessoal do Posto comenta tudo. A gente fofoca enquanto as feras descansam.',
          'Um Pipilo levou uma poção minha agora há pouco. Não sei se ele estava ferido ou só achou a garrafinha bonita.',
        ]),
        W,
      );
    } else {
      await S.say('O Tomé contou que você venceu a Torre dos Mestres! Posso dizer por aí que fui eu que te dei a primeira poção? Vou dizer mesmo assim.', W);
    }
  },

  // ---------------------------------------------------------------- Cidade Ventania
  carta_tome: async (S) => {
    const T = 'Curandeiro Tomé';
    if (!S.has('carta') || S.flag('carta_entregue')) return;
    await S.say(
      [
        'Boas-vindas ao Posto de Cura de Ventania! Eu sou o Curandeiro Tomé, e este é o meu bigode. Ele também cura. De tristeza.',
        '…Hum? Uma carta? Da Íris?! Deixa eu ver!',
      ],
      T,
    );
    S.take('carta');
    await S.say('Você entregou a Carta da Anciã ao Curandeiro Tomé.');
    await S.say(
      [
        '“Querido Tomé: quem entrega esta carta é {nome}, que acabou de ganhar a primeira fera. Ensine como funciona o Posto…”',
        '“…e dê umas Orbes pra essa jornada começar bem. P.S.: devolve a minha chaleira.”',
        '“P.P.S.: já te mandei esta carta antes? Se sim, ignore. Beijos, Íris.” …E tem um desenho de um Brotim de chapéu.',
        'Ha! A Íris não muda! Essa chaleira eu devolvi faz dez anos. Ela guardou dentro do armário de chá e esqueceu.',
      ],
      T,
    );
    S.set('carta_entregue');
    S.quest('q_carta', 'feita');
    await S.say('Aqui no Posto a gente cura as suas feras de graça, quantas vezes precisar. E a Íris pediu pra te dar isto:', T);
    await S.give('orbe', 5);
    await S.say(
      [
        'Use as Orbes nas feras selvagens: enfraquece um pouco, joga a Orbe e torce. Torcer é muito importante.',
        'Ah, e cuidado pela cidade: uns sujeitos de uniforme escuro chegaram há uns dias. Chamam a si mesmos de Ordem do Eclipse.',
        'Eles se trancaram no moinho do Seu Zé, e desde então o vento parou. Ventania sem vento é como bigode sem pente: triste.',
      ],
      T,
    );
    if (!S.flag('moinho_livre')) S.quest('q_moinho', 'ativa');
    if (await S.ask('Agora, quer que eu cuide das suas feras?', T)) {
      await S.say('Com todo o prazer! Me empresta elas um pouquinho…', T);
      await S.healCenter();
      await S.say('Prontinho! Todas novinhas. E penteadas. Força do hábito.', T);
    } else {
      await S.say('Tudo bem! Estou sempre aqui. Eu e o bigode.', T);
    }
  },

  guarda_ventania: async (S) => {
    const G = 'Guarda Bento';
    S.facePlayer('guarda');
    const f = fase(S);
    if (!S.flag('selo_vento')) {
      await S.say(
        [
          'Olá! Guarda Bento, às ordens. A saída leste vai pra Praia Coral e pra Porto Maré.',
          'Mas só deixo passar quem tem o Selo do Vento, da Guardiã Brisa. Regra da cidade.',
          'Eu não fiz a regra. Eu só fico em pé do lado dela.',
        ],
        G,
      );
      if (!S.flag('moinho_livre'))
        await S.say(
          [
            'E sem vento a Brisa nem luta. Dizem que o pessoal do Eclipse travou o moinho do Seu Zé, no nordeste da cidade.',
            'Alguém devia dar um jeito nisso. Alguém que não seja eu. Estou de plantão.',
          ],
          G,
        );
      else await S.say('O vento voltou! Agora a Brisa deve estar lutando. O Templo do Vento fica no noroeste da cidade.', G);
      return;
    }
    if (once(S, 'bento_libera')) {
      await S.say(
        [
          'Ora, ora! Esse brilho aí é o Selo do Vento? Pode passar, de cabeça erguida!',
          'E se alguém na praia quiser te enterrar na areia, corre. Eu sei do que estou falando.',
        ],
        G,
      );
      return;
    }
    if (f === 2) await S.say('A Praia Coral é linda. Da última vez, me enterraram na areia até o pescoço. Agora tem até placa.', G);
    else if (f <= 4) await S.say('Dizem que o farol de Porto Maré voltou a brilhar. Daqui dá pra ver a luzinha de noite. É romântico. Sozinho, mas romântico.', G);
    else if (f === 5) await S.say('Sem a Ordem do Eclipse, o plantão ficou calmo. A maior ocorrência de ontem foi um Pipilo roubando um pastel.', G);
    else await S.say('Você venceu a Torre dos Mestres?! E eu achando que ser guarda era uma carreira de sucesso.', G);
  },

  ventania_portao: async (S) => {
    const G = 'Guarda Bento';
    await S.emote('guarda', '!');
    await S.say('Opa, opa, opa! Alto lá!', G);
    await S.pushBack();
    S.facePlayer('guarda');
    if (once(S, 'bento_parou')) {
      await S.say(
        [
          'Sem o Selo do Vento, ninguém passa pra Praia Coral. Ordens da cidade!',
          'Vá ao Templo do Vento, no noroeste da cidade, e mostre o seu valor pra Guardiã Brisa.',
        ],
        G,
      );
      if (!S.flag('moinho_livre'))
        await S.say('Só que… a Brisa não está lutando. Dizem que o vento parou depois que o Eclipse travou o moinho do Seu Zé.', G);
    } else {
      await S.say(
        pick([
          'Já falei: sem Selo do Vento, não passa! Eu sou um muro. Um muro simpático, mas um muro.',
          'Nem vem, nem vem! Sem Selo, sem praia. Eu também queria ir à praia, sabia?',
          'Volta, volta! Eu tenho ordens. E um apito. Não me faça usar o apito.',
        ]),
        G,
      );
    }
  },

  ventania_ari: async (S) => {
    const W = 'Seu Ari';
    const f = fase(S);
    if (!S.flag('moinho_livre')) {
      await S.say(
        [
          'Ventania sem vento… parece piada. Meu chapéu está estranhando: faz três dias que ele não voa.',
          'Uns tais de Ordem do Eclipse invadiram o moinho do Seu Zé, no nordeste da cidade. Sem o moinho girando, o vento não vem.',
          'Coisa antiga, aquele moinho. Dizem que ele conversa com o Templo do Vento. Alguém precisa expulsar esses moleques.',
          'Eu iria, mas a minha coluna estala mais que fogueira.',
        ],
        W,
      );
      S.quest('q_moinho', 'ativa');
      return;
    }
    if (f <= 1) {
      await S.say(
        [
          'VENTOU! Meu chapéu foi embora agora há pouco. Que saudade eu estava de correr atrás dele!',
          'A Guardiã Brisa já deve ter acordado. Vai lá no templo, no noroeste da cidade!',
        ],
        W,
      );
    } else if (f === 2) {
      await S.say('Dizem que quem escuta o vento nunca se perde. Eu escuto, mas ele só fala do meu chapéu.', W);
    } else if (f < 6) {
      await S.say('Meu neto escreveu de Porto Maré: o farol voltou! O vento daqui leva as notícias rapidinho.', W);
    } else {
      await S.say(
        [
          'Agora o vento sopra o seu nome por aí. Sério! Ontem ouvi “{nome}” no meio de uma ventania.',
          'Ou era “pé de feijão”. É bem parecido quando venta.',
        ],
        W,
      );
    }
  },

  nina: async (S) => {
    const N = 'Nina';
    S.facePlayer('nina');
    if (S.flag('flor_entregue')) {
      const f = fase(S);
      if (f <= 2)
        await S.say(
          [
            'A vovó chorou de alegria quando viu a Flor-da-Lua! Depois espirrou. Ela tem alergia a flor.',
            'Mas disse que valeu cada espirro. Cuida bem do Lumim, tá?',
          ],
          N,
        );
      else if (f < 6) await S.say('O Lumim já viu o mar? Já viu a neve? Me conta tudo! Eu desenho as aventuras dele e coloco na parede.', N);
      else await S.say('Fiquei sabendo que você venceu a Torre dos Mestres. O Lumim estava junto? Então ele também é campeão!', N);
      return;
    }
    if (S.has('flordalua')) {
      if (!S.flag('nina_pediu')) {
        await S.emote('nina', '!');
        await S.say(
          [
            'Isso aí na sua bolsa… é uma FLOR-DA-LUA?!',
            'A minha vó fala dessa flor desde que eu era bebê! Amanhã é o aniversário dela, e era o presente dos meus sonhos!',
          ],
          N,
        );
      } else {
        await S.emote('nina', '!');
        await S.say('Você achou! Você achou a Flor-da-Lua! E nem foi engolido pelo bosque!', N);
      }
      if (await S.ask('Dar a Flor-da-Lua para a Nina?', N)) {
        S.quest('q_flor', 'ativa');
        await ninaRecompensa(S);
      } else {
        await S.say('Ah… tudo bem. Eu entendo. Ela é linda mesmo. Mas se mudar de ideia, eu estou aqui. Olhando pro bosque. Suspirando.', N);
      }
      return;
    }
    if (S.flag('nina_pediu')) {
      await S.say(
        [
          'A Flor-da-Lua cresce no Bosque Sussurrante, a oeste da cidade. Dizem que fica num canteiro de flores escondido no canto sudoeste.',
          'A Dona Corvina mora lá dentro. Ela conta histórias de arrepiar. Eu tapo os ouvidos e escuto mesmo assim.',
        ],
        N,
      );
      return;
    }
    await S.say(
      [
        'Oi! Você tem uma fera! Isso quer dizer que você tem coragem, né? Né?!',
        'Amanhã é aniversário da minha vó. Ela sempre fala da Flor-da-Lua: uma flor prateada que só cresce no Bosque Sussurrante.',
        'Mas a Dona Corvina disse que o bosque sussurra… e eu tenho medo de coisas que sussurram. E das que não sussurram também.',
      ],
      N,
    );
    if (await S.ask('Você pega a Flor-da-Lua pra mim? Eu te dou uma coisa muito especial!', N)) {
      S.set('nina_pediu');
      S.quest('q_flor', 'ativa');
      await S.say(
        [
          'EBA! Obrigada! O bosque fica a oeste da cidade. A flor fica num canteiro escondido, lá no canto sudoeste.',
          'Se o bosque sussurrar alguma coisa, não responde! Ou responde com educação. Sei lá. Boa sorte!',
        ],
        N,
      );
    } else {
      await S.say('Tudo bem… Vou continuar aqui, olhando pro bosque com cara de pidona. Se mudar de ideia, já sabe.', N);
    }
  },

  moinho_porta: async (S) => {
    const R = 'Recruta do Eclipse';
    S.facePlayer('recruta_porta');
    if (once(S, 'mo_porta_conversa')) {
      await S.say(
        [
          'Alto lá! Este moinho agora é propriedade da Ordem do Eclipse! Temporariamente. Depois a gente devolve.',
          'O que tem lá dentro? NADA. Só um velhinho amarrado e um Sargento com medo de ven… quer dizer, NADA!',
          'Ai, esse uniforme pinica. E o salário é pago em lanche. Hoje foi meio pão. Sem manteiga.',
        ],
        R,
      );
    } else {
      await S.say(
        pick([
          'Você de novo? Já disse que não tem nada aí dentro! Principalmente nenhum velhinho chamado Zé!',
          'Circulando, circulando! Isso aqui é área restrita! Restrita a gente de uniforme pinicante!',
        ]),
        R,
      );
    }
    if (!(await S.ask('Vai encarar a Ordem do Eclipse?', R))) {
      await S.say('Isso, vai embora! …Ufa. Eu nem sei lutar direito. Quer dizer: SEI SIM! Sou perigosíssimo!', R);
      return;
    }
    await S.say('Ah, vai encarar? Então tá! Mas depois não reclama! Eu reclamo, mas você não!', R);
    const r = await S.battle('mo_porta');
    if (r !== 'win') return;
    await S.say(
      [
        'Perdi! O Sargento vai me mandar lavar as panelas de novo…',
        'Tá bom, pode entrar! Mas eu não te vi, hein? Eu estava… no banheiro. Isso. Bem longe.',
      ],
      R,
    );
    const p = S.player;
    await S.walk('recruta_porta', p && p.x > 22 ? 'LLL' : 'RRR', 0.15);
    S.sfx('run');
    S.set('moinho_porta');
  },

  ventania_benta: async (S) => {
    const W = 'Dona Benta';
    const f = fase(S);
    if (!S.flag('moinho_livre')) {
      await S.say(
        [
          'Sem vento, meu bolo não esfria! Tá tudo derretendo: a cobertura, o recheio e a minha paciência.',
          'E a Nina, minha neta, anda com uma ideia na cabeça. Toda hora olha pro bosque e suspira.',
        ],
        W,
      );
    } else if (!S.flag('flor_entregue') && f <= 2) {
      await S.say(
        [
          'O vento voltou! Coloquei o bolo de fubá na janela pra esfriar… e ele saiu voando.',
          'Se você vir um bolo de fubá passando pela rota, me avisa. Ele atende pelo nome de “Bolinho”.',
        ],
        W,
      );
    } else if (S.flag('flor_entregue') && once(S, 'benta_flor')) {
      await S.say(
        [
          'A Nina me deu uma Flor-da-Lua de aniversário! Chorei, espirrei, chorei de novo.',
          'E soube que foi você que buscou no bosque. Obrigada, meu bem. Volta aqui quando quiser, que sempre tem bolo. Preso com prendedor.',
        ],
        W,
      );
    } else if (f < 6) {
      await S.say(
        pick([
          'Inventei um bolo que não voa: bolo de chumbo. Ninguém consegue comer, mas também não voa.',
          'Aqui em Ventania a gente não diz “vai chover”. A gente diz “segura o bolo”.',
        ]),
        W,
      );
    } else {
      await S.say('Fiz um bolo em sua homenagem! Ele saiu voando também. Mas foi um voo muito bonito, digno de campeonato.', W);
    }
  },

  ventania_juju: async (S) => {
    const W = 'Juju';
    const f = fase(S);
    if (!S.flag('moinho_livre')) {
      await S.say(
        [
          'Meu catavento parou! O vento tá de castigo? O que ele fez?',
          'A Nina, minha irmã, diz que foi o pessoal de roupa preta. Eu acho que o vento só cansou.',
        ],
        W,
      );
    } else if (f <= 2) {
      await S.say('Gira, gira, giraaa! Meu catavento voltou a girar! Eu também giro! …Fiquei tonta.', W);
    } else if (f < 6) {
      await S.say('Quando eu crescer, quero ter uma fera de vento pra girar o meu catavento sem parar. Pra sempre. Até de noite.', W);
    } else {
      await S.say('Você é a pessoa mais forte do mundo? Então consegue girar o meu catavento sem vento? …Não vale soprar!', W);
    }
  },

  seu_ze: async (S) => {
    const Z = 'Seu Zé';
    S.facePlayer('ze');
    const f = fase(S);
    if (!S.flag('moinho_livre')) {
      await S.say(
        [
          'Psiu! Aqui! Ai, que bom que alguém veio!',
          'Esses sujeitos do Eclipse travaram o meu moinho com um cabo de vassoura e uma meia. UMA MEIA! De quem é essa meia?!',
          'O chefe deles, o tal Sargento Fumaça, está bem ali. Ele parece bravo, mas morre de medo de vento.',
          'Dá uma lição nele por mim? Eu daria, mas estou meio… amarrado. Literalmente.',
        ],
        Z,
      );
      S.quest('q_moinho', 'ativa');
      return;
    }
    if (f <= 2) {
      await S.say(
        [
          'Escuta só: nhec, nhec, vuuush. Música pros meus ouvidos!',
          'Meu moinho mói milho, sopra o vento da cidade e, nas horas vagas, seca as minhas meias. As minhas, não aquela do Eclipse.',
        ],
        Z,
      );
    } else if (f < 5) {
      await S.say('O vento daqui vai longe, sabia? Dizem que chega até o mar e empurra as velas dos barcos de Porto Maré.', Z);
    } else if (f === 5) {
      await S.say(
        [
          'O Sargento Fumaça veio aqui pedir desculpas! Trouxe até pão de milho.',
          'Ainda tinha medo do vento, então falou comigo pela fresta da porta. Foi fofo. Estranho, mas fofo.',
        ],
        Z,
      );
    } else {
      await S.say('Vou batizar a próxima fornada de pão de milho com o seu nome: o Pão de {nome}! Vai vender que nem água.', Z);
    }
  },

  moinho_sargento: async (S) => {
    const F = 'Sargento Fumaça';
    S.facePlayer('sargento');
    await S.say('Quem ousa invadir o quartel-general temporário do Sargento Fumaça, o mais durão da Ordem do Eclipse?!', F);
    await S.say('Uma corrente de ar faz a janela ranger…');
    await S.emote('sargento', '!');
    await S.say(['AAAH! VENTO?!', '…Digo… ahem. Foi um espirro. Eu espirrei. Durões espirram.'], F);
    await S.say(
      [
        'A Mestra Nyx me deu uma missão simples: travar o moinho, parar o vento e deixar o Cristal do Templo do Vento cochilando.',
        'Com o Cristal fraquinho, fica fácil puxar a energia dele. E eu amei essa missão! Sabe por quê?',
        'Porque eu ODEIO vento! Ele bagunça o meu topete, entra no meu nariz e leva o meu chapéu!',
        'E agora vem você querer destravar tudo? Nunca! Prepare-se!',
      ],
      F,
    );
    const r = await S.battle('mo_sargento');
    if (r !== 'win') return;
    await S.say(
      [
        'Impossível! Perder pra alguém com o cabelo todo despenteado!',
        'Tudo bem, fique com o moinho! Mas escute: a Mestra Nyx vai juntar a energia dos seis Cristais Elementais!',
        'Com ela, as quatro feras lendárias vão despertar, e todas as feras serão libertadas dos domadores!',
        'E aí… e aí… bom, eu não sei o que acontece depois. Ninguém me conta o final do plano.',
      ],
      F,
    );
    await S.say('O Seu Zé se solta, arranca o cabo de vassoura e a meia da engrenagem… O moinho range… e começa a girar!');
    S.sfx('stat');
    await S.say('VUUUSH! Um vento fresco invade o moinho pelas janelas!');
    await S.emote('sargento', '!');
    await S.say('AAAAAH! VENTO! VENTO DE VERDADE! RETIRADAAAA!', F);
    const sg = pos(S.npc('sargento'), null);
    if (sg) {
      const blocked = [S.player, pos(S.npc('ze'), { x: 6, y: 1 }), pos(S.npc('recruta1'), null)];
      const route = bfsPath(MOINHO, sg, { x: 3, y: 5 }, blocked);
      if (route) await S.walk('sargento', route, 0.13);
    }
    S.sfx('door');
    S.set('moinho_livre');
    S.quest('q_moinho', 'feita');
    S.facePlayer('ze');
    await S.say(
      [
        'Ufa! Obrigado, obrigado, obrigado! Meu moinho está girando de novo!',
        'Esses moleques me amarraram com a minha própria rede de dormir e ainda comeram o meu pão de milho.',
        'O pão eu perdoo. A rede, não. Ficou toda esticada.',
        'Fica com isso. É pouco, mas é de coração.',
      ],
      'Seu Zé',
    );
    await S.give('superpocao', 2);
    await S.say(
      [
        'Agora que o vento voltou, a Guardiã Brisa deve acordar do cochilo. Ela fica toda molenga sem vento.',
        'Vai lá no Templo do Vento, no noroeste da cidade! E segura o chapéu.',
      ],
      'Seu Zé',
    );
  },

  guardia_brisa: async (S) => {
    const B = 'Guardiã Brisa';
    S.facePlayer('brisa');
    const f = fase(S);
    if (!S.flag('moinho_livre')) {
      if (once(S, 'brisa_ola')) {
        await S.say(
          [
            'Ei… de boa? Eu sou a Brisa, Guardiã do Vento. Senta aí. Ou fica em pé. Tanto faz. Suave.',
            'Seguinte: o vento parou. E sem vento eu fico tipo… uma pipa no chão, sabe? Sem graça e meio amassada.',
            'Uns caras de roupa escura entraram no moinho do Seu Zé e travaram tudo. Sem o moinho girando, o Cristal do Vento cochila.',
            'Se você destravar aquele moinho, a gente luta. Combinado? Sem pressa. Mas com um pouquinho de pressa.',
          ],
          B,
        );
      } else {
        await S.say(
          pick([
            'Ainda sem vento… Tô aqui, respirando fundo pra ver se ajuda. Não ajuda. Mas relaxa.',
            'O moinho do Seu Zé fica no nordeste da cidade. Destrava ele e a gente conversa. De boa.',
            'Zzz… Hã? Ah, oi. Sem vento eu durmo em pé. É um talento.',
          ]),
          B,
        );
      }
      S.quest('q_moinho', 'ativa');
      return;
    }
    if (!S.flag('selo_vento')) {
      if (once(S, 'brisa_agradece')) {
        await S.say(
          [
            'Sentiu? O vento voltou… O Cristal acordou, as janelas cantam, meu cabelo bagunçou. Tudo certo de novo.',
            'Isso foi você, né? Valeu demais. Sério. De coração. Do fundo do pulmão.',
          ],
          B,
        );
      }
      if (await S.ask('Bora uma batalha? Sem estresse, só intensidade.', B)) {
        await S.say('Suave. Respira fundo, solta o ar… e segura firme, que lá vem ventania!', B);
        const r = await S.battle('g_brisa');
        if (r !== 'win') return;
        await S.say(
          [
            'Uau. Que leveza. Você não lutou contra o vento: lutou junto com ele. Isso é raro.',
            'Toma o Selo do Vento. Ele é levinho, igual uma pluma. E você mereceu cada grama.',
          ],
          B,
        );
        await S.selo('vento');
        await S.say(
          [
            'Com ele, o Guarda Bento te deixa passar pra leste: Praia Coral e Porto Maré.',
            'A Guardiã Marina mora lá. É tipo uma mãe pra todo mundo. Vai por mim: aceita o lanche que ela oferecer.',
            'E essa tal de Nyx querendo a energia dos seis Cristais… fica de olho, tá? Mas sem perder a calma. Nunca perde a calma.',
          ],
          B,
        );
      } else {
        await S.say('De boa. O vento espera. Eu também. Sou ótima em esperar. É quase a minha especialidade.', B);
      }
      return;
    }
    const falas = {
      2: [
        'E aí, tudo suave? A Praia Coral fica a leste. A brisa de lá é salgadinha. Uma delícia.',
        'Se cansar, para, respira e escuta o vento. Ele sempre tem uma dica. Às vezes a dica é “vai pra casa dormir”.',
      ],
      3: ['Ouvi o mar daqui. O farol de Porto Maré voltou, né? A Marina deve estar dando sopa pra cidade inteira.'],
      4: ['Três selos… Você tá subindo igual pipa em dia de vento bom. Só não esquece de olhar pra baixo de vez em quando.'],
      5: [
        'O Cristal do Vento tá tranquilo. Nem lembra mais daquele Sargento. O Sargento, sim, ainda lembra do vento.',
        'Veio aqui pedir desculpas e saiu voando. Literalmente. Ventou forte.',
      ],
      6: ['Você venceu a Torre dos Mestres… e continua de boa. Isso que é equilíbrio. Tô orgulhosa. Suavemente orgulhosa.'],
    };
    await S.say(falas[f] || falas[2], B);
  },

  guia_templo: async (S) => {
    const G = 'Guia do Templo';
    const dicas = {
      templo_vento: {
        nome: 'Guardiã Brisa',
        flag: 'selo_vento',
        dica: 'A Guardiã Brisa usa feras de vento. Elas sofrem com golpes elétricos, de rocha e de gelo. E não gostam de mau humor.',
      },
      templo_agua: {
        nome: 'Guardiã Marina',
        flag: 'selo_mare',
        dica: 'A Guardiã Marina usa feras de água. Golpes de planta e elétricos fazem elas perderem o rumo.',
      },
      templo_gelo: {
        nome: 'Guardião Hélio',
        flag: 'selo_geada',
        dica: 'O Guardião Hélio usa feras de gelo. Fogo, rocha e metal derretem a pose dele. A rima, infelizmente, continua.',
      },
      templo_rocha: {
        nome: 'Guardiã Duna',
        flag: 'selo_duna',
        dica: 'A Guardiã Duna usa feras de rocha. Água, planta e metal são as melhores ferramentas pra essa escavação.',
      },
      templo_sombra: {
        nome: 'Guardião Morvan',
        flag: 'selo_nevoa',
        dica: 'O Guardião Morvan usa feras de sombra e de veneno. Golpes de luz brilham muito contra elas. Evite sombra e veneno.',
      },
      templo_fogo: {
        nome: 'Guardiã Ígnea',
        flag: 'selo_brasa',
        dica: 'A Guardiã Ígnea usa feras de fogo. Água e rocha apagam o fogaréu. Já os gritos dela, nada apaga.',
      },
    };
    const d = dicas[S.mapId];
    if (!d) {
      await S.say(
        'Boas-vindas! Cada templo guarda um Cristal Elemental e um Guardião. Estude o elemento do Guardião antes de lutar!',
        G,
      );
      return;
    }
    if (S.flag(d.flag)) {
      await S.say(
        pick([
          `Você venceu a ${d.nome}! Desde aquele dia os aprendizes treinam o dobro. E reclamam o triplo.`,
          'O Cristal deste templo nunca brilhou tão bonito. Acho que ele gostou de você.',
          'Ainda por aqui? Pode ficar! Templo é lugar de paz. E de batalha. Mas de paz entre as batalhas.',
        ]),
        G,
      );
      return;
    }
    await S.say(['Boas-vindas ao templo! Eu sou o guia. Guio. É o que eu faço. Muito bem, inclusive.', d.dica], G);
    if (S.mapId === 'templo_vento' && !S.flag('moinho_livre'))
      await S.say('Só que, sem vento, a Guardiã está meio… desligada. Dizem que o problema está no moinho do Seu Zé.', G);
    else
      await S.say(
        'Os aprendizes vão querer testar você antes. Vença eles, cuide do time e, se precisar, volte ao Posto pra descansar.',
        G,
      );
  },

  posto_viajante1: async (S) => {
    const V = 'Viajante';
    const f = fase(S);
    if (S.has('carta') && !S.flag('carta_entregue')) {
      await S.say(
        [
          'É uma carta pro Tomé? Entrega logo, ele fica ansioso.',
          'Ontem ficou ansioso porque um Pipilo olhou pra ele por muito tempo.',
        ],
        V,
      );
      return;
    }
    if (f <= 1) {
      await S.say(
        pick([
          [
            'Viajo por Elemara há anos. Dica de quem já se perdeu muito: o Guarda-Cristal ali no canto guarda as feras que não cabem no time.',
            'E o Bosque Sussurrante, a oeste daqui, tem umas feras raras. Uma delas brilha no escuro. Quase desmaiei de susto.',
          ],
          [
            'Lembre: fogo vence planta, planta vence água, água vence fogo. E rocha vence vento! Aprendi isso perdendo. Muito.',
            'E vento vence planta. Tem tanta regra que eu anoto na mão. Por isso minha mão é toda azul.',
          ],
        ]),
        V,
      );
    } else if (f === 2) {
      await S.say(
        [
          'Selo do Vento, hein? Bonito! Agora a Praia Coral te espera. Leva protetor solar.',
          'Pra você e pras feras. As de gelo ficam vermelhinhas.',
        ],
        V,
      );
    } else if (f === 3) {
      await S.say('Dizem que agora dá pra pescar em Porto Maré! Eu pesquei uma vez. A fera me pescou de volta.', V);
    } else if (f < 6) {
      await S.say('Ouvi falar de um deserto depois de Vila Geada. Frio de um lado, calor do outro. Elemara não sabe se veste casaco ou bermuda.', V);
    } else {
      await S.say('Dizem que, depois da Torre, feras lendárias começaram a aparecer pelo mundo. Eu, que já vi de tudo, fiquei arrepiado.', V);
    }
  },

  otavio: async (S) => {
    const O = 'Colecionador Otávio';
    S.facePlayer('colecionador');
    if (once(S, 'otavio_ola')) {
      await S.say(
        [
          'Ah, uma visita! Boas-vindas à humilde casa do Colecionador Otávio. Humilde, mas com 4.000 selos de carta.',
          'Eu coleciono tudo: tampinhas, penas, pedrinhas que piscam… sim, elas piscam. E, é claro, feras!',
        ],
        O,
      );
    }
    if (!S.flag('otavio_cogumim')) {
      const caught = (S.state && S.state.caught) || {};
      if (caught.cogumim) {
        await S.emote('colecionador', '!');
        await S.say(
          [
            'Isso… isso é um Cogumim! Que chapéu! Que pintinhas! Que espirro elegante!',
            'Posso desenhar ele? Pronto, desenhei. Ficou parecendo uma batata. A arte é assim.',
            'Como prometido, uma recompensa à altura!',
          ],
          O,
        );
        await S.give('orbegrande', 2);
        S.set('otavio_cogumim');
        return;
      }
      await S.say(
        [
          'Estou à procura de um Cogumim, aquele cogumelo saltitante do Bosque Sussurrante. Ele espirra esporos! Que charme!',
          'Se você capturar um, venha me mostrar. Eu recompenso bem. Não com selos de carta. Os selos são meus.',
        ],
        O,
      );
      return;
    }
    const n = S.caughtCount || 0;
    const selos = S.selos || 0;
    await S.say(
      pick([
        `Você já tem ${n} ${n === 1 ? 'fera' : 'feras'} no Bestiário? Esplêndido! Eu tenho 312 tampinhas. Mas as suas são mais fofas.`,
        selos
          ? `Vejo que tem ${selos} ${selos === 1 ? 'Selo' : 'Selos'} de Guardião. Eu tenho 4.000 selos de carta. Empatamos? Não? Tudo bem.`
          : 'Ainda sem Selos de Guardião? Quando tiver um, deixa eu ver de pertinho. Só de pertinho. Prometo não lamber.',
        'Meu sonho é colecionar uma fera lendária. Ou pelo menos um pelo de uma. Ou uma foto. Uma foto borrada serve.',
        'Uma das minhas pedrinhas parou de piscar. Acho que está brava comigo. Vou pedir desculpas.',
      ]),
      O,
    );
  },

  // ---------------------------------------------------------------- Bosque Sussurrante
  corvina: async (S) => {
    const C = 'Dona Corvina';
    S.facePlayer('corvina');
    const f = fase(S);
    if (f === 6) {
      await S.say(
        [
          'Shhh… O bosque está sussurrando nomes antigos de novo: Terravox… Voltempest… Solarion… Abismara…',
          'As quatro acordaram, {nome}. Terravox ronca na Caverna Eco. Voltempest brinca com os raios no alto do Pico Granito.',
          'Solarion brilha nas Ruínas de Âmbar, e Abismara mergulha nas águas do Pântano Névoa. E todos perguntam por você.',
        ],
        C,
      );
      return;
    }
    if (once(S, 'corvina_lenda')) {
      await S.say(
        [
          'Shhh… escuta. O bosque está sussurrando.',
          'Ele disse: “tem uma pessoa nova aqui”. E também: “alguém deixou a toalha molhada em cima da cama”. Foi você?',
        ],
        C,
      );
      await S.say(
        [
          'Vou te contar a lenda mais antiga de Elemara. Senta. Não aí, aí tem formiga.',
          'No começo de tudo, o mundo era silêncio. Aí vieram quatro feras gigantes.',
          'Solarion acendeu o sol. Abismara cavou os mares. Terravox ergueu as montanhas. E Voltempest soprou as tempestades.',
          'Quando terminaram, ficaram tão cansadas que foram dormir em lugares escondidos. E dormem até hoje.',
          'Dizem que só acordam pra conhecer quem tiver o coração mais forte de Elemara. Ou quando alguém faz barulho demais.',
        ],
        C,
      );
    } else {
      const falas = [
        'O bosque gosta de você. Ele disse que você pisa com educação. Os Larvins agradecem.',
        'Quer saber o futuro? Hum… vejo… vejo… uma batalha. E um lanche depois. Sempre vejo um lanche. Talvez seja fome.',
        'Ouviu esse sussurro? Era uma fera dizendo que o seu sapato está desamarrado. Mentira, era eu.',
      ];
      if (f >= 2) falas.push('Gente de roupa escura anda falando das lendárias por aí. Acordar quem dorme à força nunca acaba bem. Nunca.');
      await S.say(pick(falas), C);
    }
    if (S.flag('nina_pediu') && !S.flag('flor_entregue') && !S.has('flordalua')) {
      await S.say(
        [
          'Procurando a Flor-da-Lua, é? O bosque contou. Ele é fofoqueiro.',
          'Ela cresce a oeste daqui, num canteiro de flores escondido entre as árvores, no canto sudoeste. Siga o brilho prateado.',
        ],
        C,
      );
    }
  },
};
