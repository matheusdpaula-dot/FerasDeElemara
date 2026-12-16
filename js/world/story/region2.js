// Falas e eventos da Região 2: Praia Coral, Porto Maré, Caverna Eco, Pico Granito e Vila Geada.
// Cada script recebe (S, ctx). Ver docs/API.md e docs/ROTEIRO.md.
import { fase, once, pick, bfsPath } from './region1.js';

const L = 'Lia';

// Armazém 3 já montado (pessoas trocadas pelo chão) — para o Comandante Rasgo fugir até a porta.
const ARMAZEM = [
  'XXXXXXXXXXXXXX',
  'LL--LL--LL----',
  '--------------',
  '-LL---LL--LL--',
  '--------------',
  'LL-LL----LL-LL',
  '--------------',
  '----LL-LL-----',
  '--------------',
  '------e-------',
];
const RECRUTAS_ARMAZEM = [
  { x: 11, y: 7 },
  { x: 1, y: 7 },
  { x: 8, y: 5 },
  { x: 4, y: 3 },
];

const pos = (e, fallback) => (e && typeof e.x === 'number' ? { x: e.x, y: e.y } : fallback);

/** Depois de uma lendária: missão das lendas. */
function lendasCheck(S) {
  const todas = ['terravox', 'voltempest', 'solarion', 'abismara'].every((f) => S.flag(f));
  S.quest('q_lendas', todas ? 'feita' : 'ativa');
}

/** Foge andando para o lado oposto ao jogador. */
async function fugir(S, id, x, passos = 3) {
  const p = S.player;
  const lado = p && p.x > x ? 'L' : 'R';
  await S.walk(id, lado.repeat(passos), 0.15);
  S.sfx('run');
}

export const SCRIPTS = {
  // ---------------------------------------------------------------- Praia Coral
  lia_batalha2: async (S) => {
    if (S.flag('lia2_vista')) {
      await S.emote('player', '!');
      await S.say(
        [
          '{nome}! Revanche! Eu treinei, comi uma água de coco e passei mais protetor solar!',
          'Desta vez o Plano 12 vai funcionar. Eu revisei. Duas vezes. Com caneta colorida!',
        ],
        L,
      );
    } else {
      S.set('lia2_vista');
      await S.say('Alguém grita lá do fim da praia…');
      await S.emote('player', '!');
      await S.say('{nome}! ESPERA! NÃO SE MEXE!', L);
      await S.say('A Lia vem correndo pela areia, de chapéu de praia novo… tropeça num castelinho… e levanta como se nada tivesse acontecido.');
      await S.say(
        [
          'Finalmente! Eu estava te esperando fazia… três minutos. Quase um recorde pra mim!',
          'Vi que você ganhou o Selo do Vento. Eu também! Hoje de manhã! Foi antes de você? Não? Detalhe.',
          'Meu {lia_inicial} treinou correndo na areia. Sabe o que isso significa? Nem eu. Mas parece fortíssimo!',
          'Plano 12: te vencer com o pé na areia! Passa protetor, porque essa batalha vai FERVER!',
        ],
        L,
      );
    }
    const r = await S.battle('lia2');
    if (r !== 'win') return;
    await S.say(
      [
        'Tá bom, tá bom… conta. Mas eu protesto! A areia estava do seu lado!',
        'O Plano 12 tinha uma falha: eu esqueci que você também treina. Vou anotar: “Plano 13 — treinar mais que {nome}”.',
        'Uma dica, porque eu sou uma rival justa: o farol de Porto Maré apagou. Os navios não chegam e o porto está um caos.',
        'Vou na frente investigar! Quem chegar por último é ovo podre de Lodim!',
      ],
      L,
    );
    await S.say('A Lia sai correndo… para o lado errado. Volta, dá um tchauzinho envergonhado e corre para o lado certo.');
    S.set('lia2');
  },

  // ---------------------------------------------------------------- Porto Maré
  porto_quim: async (S) => {
    const W = 'Marujo Quim';
    const f = fase(S);
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'O farol apagou e os navios não acham o porto. Estou sem trabalho faz uma semana.',
          'Já contei todas as gaivotas do cais: 312. Uma delas roubou a minha batata três vezes.',
          'Eu sei qual é. Ela sabe que eu sei. A gente se encara todo dia.',
        ],
        W,
      );
    } else if (f <= 2) {
      await S.say('O farol voltou, os navios voltaram e o trabalho voltou! A gaivota ladra também voltou. Nada é perfeito.', W);
    } else if (f < 6) {
      await S.say(
        pick([
          'Dizem que você está juntando Selos. Eu junto tampinhas e resfriados. Cada um com a sua coleção.',
          'Hoje a gaivota ladra levou o meu sanduíche inteiro. Eu já nem fico bravo. Fico impressionado.',
          'Ô, você tem cara de quem enfrenta tempestade. Quer ser marujo? O salário é ruim, mas a vista é linda.',
        ]),
        W,
      );
    } else {
      await S.say('Os marujos fizeram uma música sobre você: “Lá vem {nome}, que nunca perde a maré…”. O resto ninguém lembra. Só o refrão.', W);
    }
  },

  porto_rita: async (S) => {
    const W = 'Pescadora Rita';
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'Pescar é a arte de esperar. Esperar o peixe, esperar o almoço, esperar a vida.',
          'Sem o farol, os barcos não saem, e eu fico pescando no cais. Hoje peguei uma bota e um Barbatim muito ofendido.',
          'O Inventor Pistão faz as melhores varas de pesca. Mas, desde que o farol apagou, ele só fala naquela engrenagem.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'rita_vara')) {
      await S.say(
        [
          'Essa vara aí é do Pistão! Que beleza! Fica de frente pra água, aperta A e espera a fera morder.',
          'Paciência é a isca mais importante. A segunda é a minhoca. A terceira é a sorte.',
          'Aqui na costa aparecem Barbatins, Medusins, Enguins e Coralins. Nos dias bons, até uma Serpemar!',
        ],
        W,
      );
      return;
    }
    await S.say(
      pick([
        'Cuidado com Medusim: ele parece geleia, mas não é sobremesa. Aprendi do jeito difícil.',
        'Pescar de manhãzinha dá mais Barbatim. Pescar de tarde dá mais sono. Pescar de noite dá medo.',
        'Uma vez fisguei uma Serpemar enorme. Ela me puxou até o meio do porto. Voltei nadando e sem a vara. Mas com uma história!',
        'Se a fera escapar, não fica triste. Ela volta. Ou manda um primo.',
      ]),
      W,
    );
  },

  porto_guarda: async (S) => {
    const G = 'Guarda Nogueira';
    S.facePlayer('guarda_p');
    const f = fase(S);
    if (!S.flag('selo_mare')) {
      await S.say(
        [
          'Sou o Guarda Nogueira. Atrás de mim fica a Caverna Eco, o caminho pro Pico Granito e pra Vila Geada.',
          'Por ordem da Guardiã Marina, só passa quem tem o Selo da Maré. Lá dentro anda perigoso.',
          'Ouvimos marteladas no fundo da caverna. Alguém está cavando. E não somos nós: a gente nem tem pá.',
        ],
        G,
      );
      if (!S.flag('farol_ok'))
        await S.say('E a Marina só volta a lutar quando o farol brilhar de novo. Fala com o Inventor Pistão, lá no farol, no sul do porto.', G);
      return;
    }
    if (once(S, 'nogueira_libera')) {
      await S.say(
        [
          'O Selo da Maré! Se a Marina confia em você, eu também. Pode passar!',
          'A caverna ecoa tanto que você vai ouvir os próprios pensamentos. Então pensa coisas bonitas.',
        ],
        G,
      );
      return;
    }
    if (f === 3) await S.say('Os mineradores dizem que, no fundo da caverna, a terra respira. Eu prefiro acreditar que é vento. Prefiro MUITO.', G);
    else if (f < 6) await S.say('O pessoal do Eclipse sumiu da caverna e as marteladas pararam. Mas às vezes eu ouço um ronco. Bem lá no fundo.', G);
    else await S.say('A caverna está tremendo como nunca! Dizem que algo enorme acordou lá dentro. Ainda bem que eu fico aqui fora.', G);
  },

  porto_caverna: async (S) => {
    const G = 'Guarda Nogueira';
    await S.emote('guarda_p', '!');
    await S.say('Ei! Alto lá, viajante!', G);
    await S.pushBack();
    S.facePlayer('guarda_p');
    if (once(S, 'nogueira_parou')) {
      await S.say(
        [
          'A Caverna Eco está fechada. Ordens da Guardiã Marina: só passa quem tem o Selo da Maré.',
          'Tem gente estranha cavando lá dentro, e eu não vou deixar ninguém se meter em encrenca. A não ser que seja muito forte.',
        ],
        G,
      );
    } else {
      await S.say(
        pick([
          'Sem o Selo da Maré, não tem caverna! Eu sou guarda, não sou porta giratória.',
          'Nada feito! Volta com o Selo da Maré e eu abro caminho até com tapete vermelho.',
          'Nem tenta passar de fininho. Eu tenho ouvido de morcego. Bom, de Morceguim.',
        ]),
        G,
      );
    }
  },

  armazem_porta: async (S) => {
    const R = 'Recruta do Eclipse';
    S.facePlayer('recruta_arm');
    if (once(S, 'arm_porta_conversa')) {
      await S.say(
        [
          'Circulando! Armazém 3: área restrita da Ordem do Eclipse! Aqui dentro só tem caixas. Caixas normais.',
          'Principalmente nenhuma Engrenagem Antiga do farol, guardada pelo Comandante Rasgo do lado dos salgadinhos. …Ops.',
          'Catorze horas de plantão sem café. Meu cérebro foi pra casa e me deixou aqui sozinho.',
        ],
        R,
      );
    } else {
      await S.say(
        pick([
          'Você de novo? Já falei que não tem engrenagem nenhuma aqui! Nem redonda! Nem brilhante!',
          'Área restrita! Restrita a gente de uniforme escuro e olheira profunda!',
        ]),
        R,
      );
    }
    if (!(await S.ask('Vai querer entrar à força?', R))) {
      await S.say('Ótimo! Vai embora e não volta! …E, se passar numa padaria, me traz um café? Pingado?', R);
      return;
    }
    await S.say('Então tá! Mas vou logo avisando: eu luto muito melhor acordado. E eu não estou acordado.', R);
    const r = await S.battle('ar_porta');
    if (r !== 'win') return;
    await S.say(
      [
        'Eu precisava de café, não de derrota…',
        'Tá, tá, entra. Eu vou tirar um cochilo de vigia: é tipo vigiar, só que de olho fechado.',
      ],
      R,
    );
    await fugir(S, 'recruta_arm', 17);
    S.set('armazem_porta');
  },

  rasgo_armazem: async (S) => {
    const R = 'Comandante Rasgo';
    S.facePlayer('rasgo');
    await S.emote('rasgo', '!');
    if (once(S, 'rasgo_ola')) {
      await S.say(
        [
          'QUEM OUSA INVADIR O MEU ARMAZÉM NA HORA DO LANCHE?!',
          'EU SOU O COMANDANTE RASGO! O MAIS FORTE! O MAIS ALTO! O DONO DA MAIOR COLEÇÃO DE EMBALAGENS DE SALGADINHO DA ORDEM!',
          'A engrenagem do farol? Está bem aqui. Brilhante, redondinha… ia virar enfeite pro meu quarto.',
          'Sem o farol, os navios não chegam, a Guardiã Marina não sai do templo e o Cristal da Maré fica sozinho. Pra gente!',
          'Plano perfeito! Não fui eu que fiz. Mas fui eu que guardei!',
        ],
        R,
      );
    } else {
      await S.say('VOCÊ DE NOVO?! Tudo bem! O Pitoco descansou, comeu três biscoitos e está PRONTO!', R);
    }
    await S.say(
      [
        'E nem pense em machucar o Pitoco, o meu Roedim! Ele é pequenininho, delicado e luta por último. É o meu BEBÊ!',
        'CHEGA DE CONVERSA! AO ATAQUE!',
      ],
      R,
    );
    const r = await S.battle('rasgo1');
    if (r !== 'win') return;
    await S.say(
      [
        'Pitoco, você está bem? Quer um biscoito? Quer dois? Quer o pacote inteiro?',
        'TÁ BOM! Leva essa engrenagem velha! Eu nem gostava dela! …Gostava, sim. Mas leva.',
      ],
      R,
    );
    await S.give('engrenagem');
    await S.say(
      [
        'Mas escuta aqui: a Mestra Nyx vai reunir a energia dos seis Cristais! Ela é calma, esperta e nunca grita. Bem diferente de mim!',
        'E os nossos lá na Caverna Eco estão quase achando o gigante que dorme debaixo da montanha!',
        'RECRUTAS, RETIRADA! E ALGUÉM PEGA OS MEUS SALGADINHOS!',
      ],
      R,
    );
    const rg = pos(S.npc('rasgo'), null);
    if (rg) {
      const route = bfsPath(ARMAZEM, rg, { x: 6, y: 9 }, [S.player, ...RECRUTAS_ARMAZEM], '-e');
      if (route) await S.walk('rasgo', route, 0.14);
    }
    S.sfx('door');
    S.set('engrenagem_ok');
    await S.say('Você recuperou a Engrenagem Antiga! Hora de levá-la ao Inventor Pistão, lá no farol.');
  },

  pistao: async (S) => {
    const P = 'Inventor Pistão';
    S.facePlayer('pistao');
    const f = fase(S);
    if (!S.flag('farol_ok') && S.has('engrenagem')) {
      if (!S.flag('pistao_pediu'))
        await S.say('Uma visita! Cuidado com o fio. E com aquele outro fio. Na verdade, não pisa em… ESSA É A MINHA ENGRENAGEM?!', P);
      else await S.say('Você voltou! E esse brilho de bronze… É ELA! A MINHA ENGRENAGEM!', P);
      S.take('engrenagem');
      await S.say('Você devolveu a Engrenagem Antiga ao Inventor Pistão.');
      await S.say('Ele encaixa a peça no mecanismo… CLANC! VRRRRRR! A luz do farol volta a girar sobre o mar!');
      S.sfx('stat');
      S.set('farol_ok');
      S.quest('q_farol', 'feita');
      await S.say(
        [
          'FUNCIONOU! Olha lá, os navios já estão virando pro porto! Eu poderia chorar. Estou chorando. É óleo. Não, são lágrimas.',
          'Pra agradecer, toma a minha maior invenção: a Vara de Pesca Automática! Bom… não é automática. Você que pesca. Mas é ótima!',
        ],
        P,
      );
      await S.give('vara');
      await S.say(
        [
          'É só ficar de frente pra água e apertar A. Os peixes de Porto Maré são enormes. Alguns mordem. Todos, na verdade.',
          'E corre contar pra Guardiã Marina! Com os navios de volta, ela vai reabrir o templo pra batalhas.',
        ],
        P,
      );
      return;
    }
    if (!S.flag('farol_ok')) {
      if (!S.flag('pistao_pediu')) {
        S.set('pistao_pediu');
        await S.say(
          [
            'Ah! Uma visita! Cuidado com o fio. E com aquele outro fio. Na verdade, não pisa em nada.',
            'Eu sou o Inventor Pistão, guardião deste farol e criador da torradeira que canta e da meia que nunca perde o par.',
            'O problema: a Engrenagem Antiga do farol sumiu! Sem ela, a luz não gira, e os navios não acham o porto.',
            'Eu vi uns sujeitos de roupa escura saindo daqui com uma coisa redonda. Disseram que era pizza. Pizza de bronze, sei!',
            'Foram pro Armazém 3, perto do Posto. Você pode recuperar? Eu iria, mas tenho medo de gente. E de altura. Moro num farol, eu sei.',
          ],
          P,
        );
        S.quest('q_farol', 'ativa');
      } else {
        await S.say(
          pick([
            'O Armazém 3 fica no meio do porto, do lado do Posto. Eles devem ter escondido a engrenagem lá. Ou comido. Não, não dá pra comer.',
            'Enquanto isso, estou inventando um farol de bolso. Por enquanto é só uma lanterna com chapéu.',
            'Sem a engrenagem, eu fico aqui girando a luz na mão. Já estou na volta trezentos. Meu braço desistiu na volta dez.',
          ]),
          P,
        );
      }
      return;
    }
    if (f <= 2) {
      await S.say(
        [
          'O farol nunca brilhou tão bonito! Coloquei até um modo festa. Ele pisca colorido nos aniversários.',
          'A Guardiã Marina já deve estar esperando por você no Templo da Maré, aqui no porto.',
        ],
        P,
      );
    } else if (f < 6) {
      await S.say(
        pick([
          'Nova invenção: o guarda-chuva para gaivotas. Elas não pediram. Mas vão agradecer.',
          'Tô inventando uma Orbe que volta sozinha quando erra. Por enquanto ela só volta na minha testa.',
          'Pescou alguma coisa boa com a vara? Se ela quebrar, eu conserto. Se pegar fogo, eu… invento outra.',
        ]),
        P,
      );
    } else {
      await S.say('Agora o farol pisca o seu nome em código pros navios toda noite. Os marinheiros acham que é um aviso. Mas é homenagem!', P);
    }
  },

  guardia_marina: async (S) => {
    const G = 'Guardiã Marina';
    S.facePlayer('marina');
    const f = fase(S);
    if (!S.flag('farol_ok')) {
      if (once(S, 'marina_ola')) {
        await S.say(
          [
            'Olá, meu bem. Sou a Marina, Guardiã da Maré. Desculpa a cara de cansada: não durmo desde que o farol apagou.',
            'Tem navios lá fora, perdidos na neblina. Gente que eu conheço. Gente pra quem eu já servi sopa.',
            'Enquanto o farol não voltar, não tenho cabeça pra batalha. Capitã boa não sai pra pescar com o barco furado, né?',
            'Fala com o Inventor Pistão, lá no farol, no sul do porto. Ele deve saber o que aconteceu.',
          ],
          G,
        );
      } else {
        await S.say(
          pick([
            'Ainda nada do farol… Meu coração está igual maré baixa. Fala com o Pistão, meu bem.',
            'Já comeu hoje? Senta, toma uma sopinha. Depois você vai lá no farol ver o que houve, tá?',
          ]),
          G,
        );
      }
      return;
    }
    if (!S.flag('selo_mare')) {
      if (once(S, 'marina_farol')) {
        await S.say(
          [
            'Você acendeu o farol! Os navios estão voltando pra casa, um por um. Que coisa linda, meu bem.',
            'Agora sim: o mar está calmo e o meu coração também.',
          ],
          G,
        );
      }
      if (await S.ask('Vamos ver se as suas velas aguentam as minhas ondas?', G)) {
        await S.say('Então levantar âncora! Segura firme no leme, que a maré hoje está brava!', G);
        const r = await S.battle('g_marina');
        if (r !== 'win') return;
        await S.say(
          [
            'Que navegação! Você leu o vento, a corrente e as minhas manhas. Estou orgulhosa como se fosse minha cria.',
            'Toma o Selo da Maré, com todo o carinho desta velha marinheira.',
          ],
          G,
        );
        await S.selo('mare');
        await S.say(
          [
            'Com ele, o Guarda Nogueira libera a Caverna Eco, no norte do porto. Do outro lado ficam o Pico Granito e a Vila Geada.',
            'E leva um casaco! Lá em cima é frio de congelar bigode. Mesmo de quem não tem bigode.',
            'Ah, e aquele Comandante falou de algo grande na caverna, não foi? Navegue com cuidado, meu bem. E coma direito.',
          ],
          G,
        );
      } else {
        await S.say('Tudo bem. O mar ensina: tem hora de remar e hora de esperar a maré. Volta quando quiser.', G);
      }
      return;
    }
    const falas = {
      3: [
        'Comeu direitinho? Domador de barriga vazia não acha nem a própria bolsa.',
        'A Vila Geada fica depois da Caverna Eco e do Pico Granito. Leva casaco. Já falei do casaco? Leva dois.',
      ],
      4: ['Soube que você passou pela Geada. O Hélio te recebeu com rima? Ele rima até no “bom dia”. Um amor de rapaz.'],
      5: ['O mar anda calmo desde que a Ordem do Eclipse se desfez. Até as gaivotas estão mais educadas. Um pouquinho.'],
      6: ['Você venceu a Torre dos Mestres! Vou dar uma festa no cais. Com sopa. Muita sopa. É o que eu sei fazer de melhor, além de ondas.'],
    };
    await S.say(falas[f] || falas[3], G);
  },

  posto_perola: async (S) => {
    const W = 'Dona Pérola';
    const f = fase(S);
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'Estou tricotando enquanto espero o meu filho. Ele é marinheiro, e o barco dele está lá fora, perdido sem o farol.',
          'Já tricotei três cachecóis, duas meias e um suéter pra um barco. Ansiedade, meu bem.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'perola_filho')) {
      await S.say(
        [
          'Meu filho chegou! O farol trouxe ele de volta! Ele me deu um peixe de presente. Vivo. Está na banheira.',
          'E soube que foi você que acendeu o farol. Tricotei um gorrinho pra sua fera. Não serviu em nenhuma? Usa de porta-orbe!',
        ],
        W,
      );
      return;
    }
    if (f <= 3 && !S.flag('cachecol_entregue')) {
      await S.say(
        [
          'Por falar em tricô: o Vô Bóris, lá da Vila Geada, tinha um cachecol lindo, feito à mão.',
          'Dizem que o vento levou lá no Pico Granito. Pobrezinho. Frio não perdoa ninguém.',
        ],
        W,
      );
    } else if (f < 6) {
      await S.say(
        pick([
          'O peixe da banheira ganhou nome: Almirante. Agora eu tomo banho na pia.',
          'Tricô é igual batalha de feras: um ponto de cada vez, e sem perder a paciência quando dá nó.',
        ]),
        W,
      );
    } else {
      await S.say('Vou tricotar uma faixa de campeão pra você. Em lã azul. Vai demorar só uns três anos.', W);
    }
  },

  porto_marisa: async (S) => {
    const W = 'Vó Marisa';
    const f = fase(S);
    if (S.flag('recado_entregue') && once(S, 'marisa_resposta')) {
      await S.say(
        [
          'O Bóris mandou um beijo de volta?! E disse que dança melhor agora? Ai, aquele velho mentiroso! …Que fofo.',
          'Acho que vou subir pra Geada no inverno. Ou no verão. Lá é tudo inverno, né? Vou de casaco, então.',
        ],
        W,
      );
      return;
    }
    if (f >= 3 && !S.flag('recado_marisa')) {
      await S.say(
        [
          'Vai subir pra Vila Geada? Então me faz um favor?',
          'Diz pro Vô Bóris que a Marisa mandou um beijo. Ele vai fingir que não lembra de mim.',
          'Lembra, sim. A gente dançou num baile há cinquenta anos. Ele pisou no meu pé a noite inteira. Foi a noite mais linda da minha vida.',
        ],
        W,
      );
      S.set('recado_marisa');
      return;
    }
    if (S.flag('recado_marisa') && !S.flag('recado_entregue')) {
      await S.say('Já deu o meu recado pro Bóris? Sem pressa. Eu esperei cinquenta anos, espero mais uns dias.', W);
      return;
    }
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'Oi, meu anjo… desculpa, sem os óculos eu só vejo borrões. Borrão simpático, você.',
          'O farol apagado deixou o Pipo com medo do escuro. Ele diz que não, mas dorme abraçado com a lanterna.',
        ],
        W,
      );
    } else if (f <= 2) {
      await S.say(
        [
          'Quando o farol acendeu, o Pipo pulou tanto na cama que quebrou o estrado. Valeu a pena!',
          'E eu achei os meus óculos! Estavam na minha cabeça. Faz três dias.',
        ],
        W,
      );
    } else if (f < 6) {
      await S.say('Sempre que o farol gira, eu dou tchau pra ele. Acho que ele me dá tchau de volta. O Pistão diz que não. O Pistão não entende nada.', W);
    } else {
      await S.say('Meu neto diz pra todo mundo que é seu amigo. Eu digo que sou a sua avó. Ninguém acredita, mas eu digo.', W);
    }
  },

  porto_pipo: async (S) => {
    const W = 'Menino Pipo';
    const f = fase(S);
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'Quando eu crescer, vou ser capitão de navio! Mas o farol apagou e nenhum navio chega…',
          'Não tô com medo do escuro, não. É que eu gosto de dormir com a lanterna ligada. Pra ler. …Eu ainda não sei ler.',
        ],
        W,
      );
    } else if (f <= 2) {
      await S.say('O farol voltou! Fiquei a noite toda contando as voltas da luz. Dormi na volta quatrocentos e doze.', W);
    } else if (f < 6) {
      await S.say(
        [
          'A Capitã Iara disse que eu posso ser grumete no navio dela quando fizer dez anos!',
          'Já tô treinando: “Terra à vista!” “TERRA À VISTA!” …A vovó pediu pra eu treinar mais baixo.',
        ],
        W,
      );
    } else {
      await S.say('Quando eu for capitão, meu navio vai se chamar “{nome} Valente”! Ou “{nome} Veloz”. Ainda tô pensando.', W);
    }
  },

  capita_iara: async (S) => {
    const W = 'Capitã Iara';
    S.facePlayer('capitao');
    const f = fase(S);
    if (!S.flag('farol_ok')) {
      await S.say(
        [
          'Ahoy! Sou a Capitã Iara, do navio Gaivota Valente.',
          'Minha tripulação está lá fora, na neblina, esperando a luz do farol pra conseguir entrar no porto.',
          'E eu aqui em terra, de tornozelo torcido. Torci tropeçando numa gaivota. Não conta pra ninguém.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'iara_premio')) {
      await S.say(
        [
          'O Gaivota Valente atracou! Tripulação inteira, sã e salva. Até o cozinheiro, que continua cozinhando mal.',
          'Soube que foi você que trouxe a engrenagem de volta. Capitã que se preze paga as suas dívidas!',
          'Toma: Cordas de Fuga. Dentro da Caverna Eco elas valem ouro. Ou, pelo menos, valem a volta pra casa.',
        ],
        W,
      );
      await S.give('cordafuga', 2);
      return;
    }
    if (f <= 3) await S.say('Do convés dá pra ver a Caverna Eco. Dizem que ecoa tanto que, se você gritar “oi”, ela responde “oi, tudo bem?”.', W);
    else if (f < 6) await S.say('Navegar é igual batalhar: ler o vento, respeitar o mar e nunca, NUNCA, tropeçar em gaivota.', W);
    else await S.say('Pendurei um quadro seu na cabine do Gaivota Valente. A tripulação bate continência pra ele todo dia.', W);
  },

  // ---------------------------------------------------------------- Caverna Eco e Pico Granito
  caverna_fred: async (S) => {
    const W = 'Geólogo Fred';
    S.facePlayer('geologo');
    const f = fase(S);
    if (f === 6) {
      await S.say(
        [
          'Os tremores mudaram! Antes eram ritmados, tipo respiração. Agora parecem… passos.',
          'Tem alguma coisa ENORME acordada no fundo da caverna, lá pro leste. Eu medi. Meu sismógrafo desmaiou.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'fred_ola')) {
      await S.say(
        [
          'Olha só essas rochas! Granito, basalto, quartzo e… um chiclete. Alguém passou por aqui.',
          'Tenho sentido uns tremores esquisitos. Ritmados. Tum… tum… Como se algo enorme estivesse respirando lá embaixo.',
          'E tem um pessoal de roupa escura cavando ali na frente. Disseram que é “pesquisa geológica”.',
          'Eu sou geólogo. Aquilo não é pesquisa: é buraco.',
        ],
        W,
      );
      return;
    }
    if (f <= 4) {
      await S.say(
        pick([
          'Dica de geólogo: feras de rocha não gostam de água nem de planta. E feras de planta não gostam de geólogos pisando nelas.',
          'Contam que Terravox, a fera que ergueu as montanhas, dorme debaixo desta caverna. Eu só acredito vendo. E fugindo.',
          'Achei um cristal que brilha quando alguém mente. Olha: “eu adoro acordar cedo”. Viu? Brilhou.',
        ]),
        W,
      );
    } else {
      await S.say('Sem o Eclipse cavando, os tremores voltaram a ser calminhos. Seja lá o que dorme aqui, voltou a sonhar.', W);
    }
  },

  lenda_terravox: async (S) => {
    if (S.flag('terravox')) return;
    S.facePlayer('terravox');
    await S.say('O chão começa a tremer. Pedrinhas flutuam no ar por um instante…');
    await S.say('GRRROOOOOMMMM…', 'Terravox');
    await S.say(
      [
        'Terravox, a fera que ergueu as montanhas de Elemara, abre os olhos devagar. Eles brilham como pedras preciosas.',
        'A fera olha para você e para as suas feras… e bate a pata no chão. Parece um convite.',
      ],
    );
    if (!(await S.ask('Enfrentar Terravox?'))) {
      await S.say('Terravox fecha os olhos e volta a cochilar. Mas uma orelha de pedra continua virada na sua direção.');
      return;
    }
    const r = await S.wild('terravox', 55, { bg: 'cave' });
    S.set('terravox');
    if (r === 'caught') await S.say('Terravox agora faz parte do seu time! A caverna inteira suspira de alívio. O eco repete “parabéns” sete vezes.');
    else if (r === 'win')
      await S.say('Terravox desaba… depois se levanta, faz uma reverência lenta e afunda na terra como se fosse água. O tremor desaparece.');
    else await S.say('Quando você olha para trás, Terravox já não está mais lá. Só ficou uma marca de pata enorme no chão da caverna.');
    lendasCheck(S);
  },

  lenda_voltempest: async (S) => {
    if (S.flag('voltempest')) return;
    S.facePlayer('voltempest');
    await S.say('O céu sobre o Pico escurece de repente. Raios dançam em volta do cume…');
    await S.say('KRRRZZZAAAAK!', 'Voltempest');
    await S.say(
      [
        'Voltempest, a fera que soprou as primeiras tempestades, pousa na sua frente. O ar estala e o seu cabelo fica em pé.',
        'Faíscas pulam das asas, impacientes. A fera quer saber se você aguenta uma tempestade de verdade.',
      ],
    );
    if (!(await S.ask('Enfrentar Voltempest?'))) {
      await S.say('Voltempest solta um trovão baixinho, quase um resmungo, e volta a observar as nuvens.');
      return;
    }
    const r = await S.wild('voltempest', 55, { bg: 'mountain' });
    S.set('voltempest');
    if (r === 'caught') await S.say('Voltempest agora viaja com você! O céu se abre num arco-íris tão grande que dá a volta no Pico.');
    else if (r === 'win') await S.say('Voltempest dá um rugido de trovão… e se desfaz numa rajada de vento, deixando o céu azul e limpinho.');
    else await S.say('Um último raio ilumina o Pico… e Voltempest desaparece entre as nuvens.');
    lendasCheck(S);
  },

  // ---------------------------------------------------------------- Vila Geada
  lia_batalha3: async (S) => {
    if (S.flag('lia3_vista')) {
      await S.emote('player', '!');
      await S.say(
        [
          '{nome}! Revanche gelada! Eu tomei três chocolates quentes e estou ELÉTRICA!',
          'Não, espera, quem é elétrico é o meu Faiscol. Eu só estou tremendo. De frio. E de vontade de ganhar!',
        ],
        L,
      );
    } else {
      S.set('lia3_vista');
      await S.emote('player', '!');
      await S.say('{nome}! Brrr… até que enfim! Eu te esperei tanto que virei picolé!', L);
      await S.say('A Lia sai de trás de um boneco de neve. Ela está de chinelo. Na neve.');
      await S.say(
        [
          'Eu subi o Pico Granito inteiro de chinelo só pra chegar antes de você!',
          'Não era o plano. O plano era o 31-F: chegar de casaco. Mas a mala ficou em casa.',
          'Você ganhou o Selo da Maré, né? Eu também! A Marina me deu sopa. Duas vezes. Eu pedi a terceira e ela me deu um abraço.',
          'Pelo menos as minhas feras estão quentinhas de tanto treinar. E o meu {lia_inicial} está com sangue nos olhos! Bora!',
        ],
        L,
      );
    }
    const r = await S.battle('lia3');
    if (r !== 'win') return;
    await S.say(
      [
        'De novo?! …Tá. Tudo bem. Respira, Lia. O ar daqui congela o pulmão, mas respira.',
        'Você ficou forte, sabia? Não conta pra ninguém que eu disse isso. Se contar, eu nego. Com testemunhas.',
        'Dizem que o Guardião daqui só fala rimando. Vou treinar umas rimas: “Lia” rima com… vitória? Quase!',
        'Ah, o Vô Bóris está procurando o cachecol dele. Eu ia ajudar, mas sou alérgica a lã. E a perder. Mas a lã é pior.',
        'Fui! Plano 32: comprar meias! Tchau, {nome}!',
      ],
      L,
    );
    await S.say('A Lia sai pulando pela neve, um chinelo de cada vez.');
    S.set('lia3');
  },

  geada_guarda: async (S) => {
    const G = 'Guarda Tobias';
    S.facePlayer('guarda_g');
    const f = fase(S);
    if (!S.flag('selo_geada')) {
      await S.say(
        [
          'Brrr. Sou o Guarda Tobias. Estou de guarda há seis horas e não sinto mais os dedos dos pés. Nem sei se ainda tenho dedos.',
          'A saída leste vai pro Deserto Âmbar. Só passa quem tem o Selo da Geada, do Guardião Hélio.',
          'Por favor, consiga logo esse Selo. Quero ver alguém ir pra lá e voltar pra me contar como é sentir calor.',
        ],
        G,
      );
      return;
    }
    if (once(S, 'tobias_libera')) {
      await S.say(
        [
          'O Selo da Geada! Pode passar pro Deserto Âmbar!',
          'E me traz um pouco do calor de lá? Num pote? Com tampa? Eu pago!',
        ],
        G,
      );
      return;
    }
    if (f === 4) await S.say('Dizem que no deserto tem ruínas antigas cheias de segredos. E de areia. Mais areia do que segredo, eu acho.', G);
    else if (f === 5) await S.say('Ganhei um cachecol da Dona Neve! Agora sinto os dedos dos pés. Todos os dez! Fiz uma festa.', G);
    else await S.say('Você venceu a Torre dos Mestres? Eu venci um resfriado. Cada um com a sua conquista.', G);
  },

  geada_portao: async (S) => {
    const G = 'Guarda Tobias';
    await S.emote('guarda_g', '!');
    await S.say('Alto! Quer dizer… brrr… ALTO!', G);
    await S.pushBack();
    S.facePlayer('guarda_g');
    if (once(S, 'tobias_parou')) {
      await S.say(
        [
          'O Deserto Âmbar é perigoso demais pra quem não tem o Selo da Geada. Ordens da vila!',
          'O Templo da Geada fica no noroeste da vila. O Guardião Hélio vai te receber… rimando. Sempre rimando.',
        ],
        G,
      );
    } else {
      await S.say(
        pick([
          'Sem Selo da Geada, sem deserto! Eu também queria ir. Pelo calor. Só pelo calor.',
          'Nada feito! E não adianta fazer carinha de frio. Eu também estou com frio.',
          'Volta, volta! Meus dedos congelados apontam pro templo: noroeste da vila!',
        ]),
        G,
      );
    }
  },

  geada_tico: async (S) => {
    const W = 'Tico';
    const f = fase(S);
    if (f <= 3) {
      await S.say(
        [
          'Quer guerra de bola de neve? Já começou! PLOFT! Ganhei!',
          'O Guardião Hélio é legal, mas pede tudo rimando. Ontem pediu pão e saiu um poema. O pão esfriou.',
        ],
        W,
      );
    } else if (f === 4) {
      await S.say('Você venceu o Hélio! Ele ficou sem rima? Não?! Ah, eu queria tanto ver…', W);
    } else if (f === 5) {
      await S.say(
        [
          'Quando eu crescer, quero ser Guardião do Gelo.',
          'Já estou treinando: fico parado na neve até ficar azul. Minha mãe não gosta desse treino.',
        ],
        W,
      );
    } else {
      await S.say('Você é a pessoa mais forte do mundo? Então aguenta essa! PLOFT! …Nem se mexeu. Uau.', W);
    }
  },

  geada_neve: async (S) => {
    const W = 'Dona Neve';
    const f = fase(S);
    if (once(S, 'neve_ola')) {
      await S.say(
        [
          'Boas-vindas a Vila Geada, onde o frio é tanto que até as feras de fogo pedem cobertor!',
          'Uma vez pedi açúcar emprestado pro Guardião Hélio. Saí de lá com um poema e sem açúcar.',
        ],
        W,
      );
    }
    if (!S.flag('cachecol_entregue')) {
      await S.say(
        [
          'O Vô Bóris anda resmungando pela casa. Perdeu o cachecol no Pico Granito.',
          'Está usando uma meia no pescoço, coitado. Uma meia! E nem é das limpas.',
        ],
        W,
      );
      return;
    }
    if (f < 6) {
      await S.say(
        pick([
          'Agora o Bóris anda pela vila de cachecol, todo prosa. Diz que está aliviado sem a Nevasma… mas toda noite deixa a janela aberta. Saudade.',
          'Tricotei um gorro pro Guarda Tobias. Ele chorou. As lágrimas congelaram. Mas foi bonito.',
          'O segredo pra aguentar o frio é chocolate quente. E meia de lã. E não ficar parado. E chocolate quente de novo.',
        ]),
        W,
      );
    } else {
      await S.say('Dizem que lá no alto do Pico os raios estão dançando. Coisa de lenda. Leva um guarda-chuva. E um casaco. Leva tudo.', W);
    }
  },

  boris: async (S) => {
    const B = 'Vô Bóris';
    S.facePlayer('boris');
    const f = fase(S);
    if (!S.flag('cachecol_entregue') && S.has('cachecol')) {
      await S.emote('boris', '!');
      await S.say('Esse tecido… essa lã… esse cheiro de montanha… É O MEU CACHECOL!', B);
      S.take('cachecol');
      await S.say('Você devolveu o Cachecol de Lã ao Vô Bóris.');
      await S.say(
        [
          'Ahhh… quentinho. A minha neta tricotou com lã de Floquim. Levou três invernos. Errou o tamanho: tem quatro metros.',
          'Escuta, eu tenho uma amiga que mora comigo faz anos. Uma Nevasma. Ela AMA o frio. Eu não.',
          'Ela abre a janela toda madrugada. Eu acordo com neve no bigode. Ela precisa de aventura, e eu de uma lareira em paz.',
        ],
        B,
      );
      await S.showMon('nevasma', 'Nevasma, a amiga do Vô Bóris');
      await S.say('Ela gosta de você, olha só: já está soprando vento gelado no seu pescoço. Leva ela com você?', B);
      S.hideMon();
      await S.giveMon('nevasma', 25);
      S.set('cachecol_entregue');
      S.quest('q_cachecol', 'feita');
      await S.say('Cuida bem dela. E se ela abrir a janela da sua casa de madrugada, a culpa não é minha.', B);
      return;
    }
    if (!S.flag('cachecol_entregue')) {
      if (once(S, 'boris_pediu')) {
        await S.say(
          [
            'Brrr… Quem é? Ah, uma visita. Entra, entra, e fecha a porta, que o frio é muito folgado.',
            'Perdi o meu cachecol de lã. Estava subindo o Pico Granito e uma ventania arrancou ele do meu pescoço!',
            'Sem ele eu não durmo. Estou usando uma meia no pescoço. Não recomendo.',
            'Se você passar pelo Pico, procura pra mim? Ele é comprido. Muito comprido. Não tem como não ver.',
          ],
          B,
        );
        S.quest('q_cachecol', 'ativa');
      } else {
        await S.say(
          pick([
            'O cachecol deve estar em algum canto do Pico Granito. A ventania carregou pra longe. Ventania mal-educada.',
            'Já tentei dois gorros no pescoço. Não funciona. Fica parecendo que eu tenho três cabeças.',
          ]),
          B,
        );
      }
    } else if (f <= 4) {
      await S.say(
        pick([
          'Durmo feito um bebê agora. Janela fechada, lareira acesa e cachecol no pescoço. A Nevasma está se comportando?',
          'Sinto falta da Nevasma, sabia? Só um pouquinho. Só de madrugada. Quando a janela não abre.',
        ]),
        B,
      );
    } else if (f === 5) {
      await S.say('Ouvi dizer que você desmanchou aquela Ordem do Eclipse. Que orgulho! Vou contar pra Nevasma… ah, ela está com você. Conta você.', B);
    } else {
      await S.say('Venceu a Torre, hein? Com a minha Nevasma no time? Eu sempre soube que ela era uma campeã. Gelada, mas campeã.', B);
    }
    if (S.flag('recado_marisa') && !S.flag('recado_entregue')) {
      await S.say('Ah, você tem um recado de Porto Maré? Da… Marisa?', B);
      await S.emote('boris', '♥');
      await S.say(
        [
          'Hã… não lembro dela, não. Nunca dancei com ninguém num baile há cinquenta anos, no dia doze de março, às nove da noite.',
          'Diz pra ela que eu mandei um beijo de volta. E que eu danço melhor agora. É mentira. Mas diz.',
        ],
        B,
      );
      S.set('recado_entregue');
    }
  },

  guardiao_helio: async (S) => {
    const H = 'Guardião Hélio';
    S.facePlayer('helio');
    const f = fase(S);
    if (!S.flag('selo_geada')) {
      if (once(S, 'helio_ola')) {
        await S.say(
          [
            'Olá, viajante que vem lá do mar! Sou Hélio, o Guardião, e só sei rimar!',
            'Meu gelo é bonito, meu verso é perfeito; quem me desafia sai frio e sem jeito!',
            'Já tentei falar sem rima uma vez, mas saiu um soneto inteiro em francês.',
          ],
          H,
        );
      } else {
        await S.say(
          pick([
            'De novo por aqui, com neve no sapato? Então vamos ao ponto, que eu sou muito exato!',
            'Voltou ao meu templo a valente figura? O frio aqui dentro é de pura bravura!',
          ]),
          H,
        );
      }
      if (await S.ask('Topa uma luta de gelo e de rima? Responda depressa, que o frio se aproxima!', H)) {
        await S.say('Então vamos lá, sem mais demora: a neve já cai, e a batalha é agora!', H);
        const r = await S.battle('g_helio');
        if (r !== 'win') return;
        await S.say(
          [
            'Perdi a batalha, mas não a elegância; sua força é quente e sem arrogância!',
            'Receba este Selo, brilhante e gelado, e guarde no peito, sempre ao seu lado.',
          ],
          H,
        );
        await S.selo('geada');
        await S.say(
          [
            'Com ele, o Tobias te deixa passar pro Deserto Âmbar, onde o sol vai te assar!',
            'E um conselho final, de quem sabe rimar: cuide das suas feras, que elas vão te cuidar.',
          ],
          H,
        );
      } else {
        await S.say('Não quer? Tudo bem, a porta é ali; eu fico rimando sozinho aqui.', H);
      }
      return;
    }
    if (f <= 4) {
      await S.say(
        pick([
          'Ainda por aqui? Que prazer, que alegria! Mas o deserto te espera, e o meu chá esfria.',
          'O Poeta Vicente não rima, coitado; mas tem coração, e isso é o mais rimado.',
          'Se a vida te esfria, não perca o compasso: um chá, uma rima e um forte abraço.',
        ]),
        H,
      );
    } else if (f === 5) {
      await S.say('Ouvi que o Eclipse virou só lembrança; você trouxe ao mundo um tanto de esperança.', H);
    } else {
      await S.say('Da Torre dos Mestres venceu o andar mais alto; até o meu gelo tremeu de sobressalto!', H);
    }
  },

  posto_rene: async (S) => {
    const W = 'Esquiador Renê';
    const f = fase(S);
    if (f <= 3) {
      await S.say(
        [
          'Fala, viajante! Desceu o Pico inteiro a pé? Eu desci de esqui. E metade do caminho de bunda.',
          'Dica: as feras de gelo do Templo da Geada derretem com fogo, rocha e metal. Ou com muita bravura. Mas fogo é mais garantido.',
          'O meu Floquim adora neve. Uma vez tentei usar ele de prancha. Ele não achou graça. Eu também não, depois do tombo.',
        ],
        W,
      );
    } else if (f < 6) {
      await S.say('Vai pro Deserto Âmbar? Conselho de amigo: tira o casaco antes. Eu fui de casaco uma vez. Virei sopa.', W);
    } else {
      await S.say(
        [
          'Dizem que lá no alto do Pico Granito os raios estão dançando, e que uma fera enorme pousou no meio da tempestade.',
          'Eu vou esquiar do outro lado da montanha, obrigado. Bem do outro lado.',
        ],
        W,
      );
    }
  },

  geada_vicente: async (S) => {
    const W = 'Poeta Vicente';
    const f = fase(S);
    if (!S.flag('selo_geada')) {
      await S.say(
        [
          'Sou o Poeta Vicente. Escuta esse poema: “O gelo é frio. A neve é branca. Eu gosto de… sopa.”',
          'Lindo, né? Sem rima nenhuma! O Hélio diz que poesia sem rima é sopa sem sal. Eu digo que é sopa mais saudável.',
          'Na verdade, eu não consigo rimar. Tentei a vida inteira. O que rima com “Vicente”? “Vicente”?',
          'Se você vencer o Hélio, me conta se ele gaguejou na rima. Por favor. É importante pra mim.',
        ],
        W,
      );
      return;
    }
    if (once(S, 'vicente_selo')) {
      await S.say(
        [
          'Você venceu o Hélio?! E ele ficou sem rima? Não? Nem uma gaguejadinha? Droga.',
          'Mas tudo bem: compus um poema em sua homenagem. “{nome}. Forte. Gelo. Ganhou. Fim.”',
          'Emocionante, eu sei. Pode chorar. As lágrimas congelam, mas pode.',
        ],
        W,
      );
      return;
    }
    if (f < 6) {
      await S.say(
        pick([
          'Poema novo: “Deserto. Areia. Calor. Ai.” Chama-se “Viagem”. É autobiográfico.',
          'Às vezes eu quase rimo sem querer. Aí eu paro e falo “banana”. Pra não estragar o estilo.',
          'O Hélio e eu tomamos chá toda quinta. Ele rima, eu não. É a amizade mais equilibrada de Vila Geada.',
        ]),
        W,
      );
    } else {
      await S.say('Escrevi a sua biografia em versos livres. É um livro de três palavras. Mas são três palavras muito poderosas.', W);
    }
  },
};
