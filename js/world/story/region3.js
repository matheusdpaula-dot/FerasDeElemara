// Região 3 e o final: Deserto Âmbar, Oásis, Ruínas de Âmbar, Pântano Névoa, Vila Névoa, Cidade Brasa,
// a Forja do Eclipse, a Estrada Real, o Planalto, a Torre dos Mestres, o final e as lendárias Solarion e Abismara.
// Cada script recebe (S, ctx) — ver docs/API.md. Páginas curtas (≈110 caracteres cada).
// O jogador pode ser menino ou menina: as falas evitam adjetivos com gênero para ele.

/** Nome de quem fala: o `name` da pessoa no mapa (se houver) ou o nome padrão. */
const who = (ctx, fallback) => (ctx && ctx.npc && ctx.npc.name) || fallback;
const npcId = (ctx, fallback) => (ctx && ctx.npc && ctx.npc.id) || fallback;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Personagens que falam fora do próprio mapa (gatilhos e cenas) — iguais aos nomes usados nos mapas.
const IRIS = 'Anciã Íris';
const MAE = 'Mãe';
const TEO = 'Téo';
const LIA = 'Lia';
const NYX = 'Mestra Nyx';
const DUNA = 'Guardiã Duna';
const AURELIO = 'Grão-Mestre Aurélio';
const OASIS_GUARDA = 'Guarda Rufino';
const NEVOA_GUARDA = 'Guarda Lúcio';
const BRASA_GUARDA = 'Guarda Brasílio';

/** Some com a pessoa (ou faz aparecer outra) com uma piscada de tela, para não “sumir no ar”. */
async function blink(S, fn) {
  await S.fade(true, 250);
  fn();
  await S.fade(false, 250);
}

// ------------------------------------------------------------------------------------------------ portões

async function oasisGuarda(S, gate) {
  const w = OASIS_GUARDA;
  if (S.flag('selo_duna')) {
    if (gate) return;
    await S.say(pick([
      ['Selo da Duna! Pode passar, pode passar. O Pântano Névoa fica logo ao sul.', 'Leve Antídoto. Lá tem fera venenosa, mosquito venenoso e, dizem, até sapo filosófico.'],
      ['Que selo bonito! Eu também queria um. A Duna disse que eu ganho quando parar de cochilar em serviço.', 'Acho que vou ficar sem.'],
    ]), w);
    return;
  }
  if (gate && S.flag('oasis_portao_visto')) {
    await S.say('Alto lá! Sem o Selo da Duna, nada de Pântano. Ordens da Guardiã. Desculpa, viu?', w);
    await S.pushBack();
    return;
  }
  await S.say(['Alto lá! Ao sul fica o Pântano Névoa. Neblina, lama e feras de sombra. Não é passeio de domingo.', 'A Guardiã Duna me pediu: só passa quem tiver o Selo da Duna.'], w);
  if (!S.flag('ruinas_ok')) {
    await S.say([
      'O problema é que a Guardiã sumiu! Foi às Ruínas de Âmbar atrás de uns encrenqueiros de roupa roxa.',
      'As Ruínas ficam num paredão no meio do Deserto, a oeste daqui. Leve água. Muita água.',
      'E se vir um sorveteiro no deserto… é miragem. Eu já gastei uma fortuna em sorvete imaginário.',
    ], w);
  } else if (!S.flag('duna_volta')) {
    await S.say(['Ouvi um barulhão vindo das Ruínas! Dizem que o Eclipse saiu correndo de lá.', 'E a Guardiã Duna? Será que ela está bem? Se encontrar com ela, manda voltar. O templo está cheio de areia.'], w);
  } else {
    await S.say(['A Guardiã Duna voltou para o templo! Disse que está te esperando.', 'Bom, ela disse “talvez”. Mas vindo dela, “talvez” é praticamente um abraço.'], w);
  }
  if (gate) {
    S.set('oasis_portao_visto');
    await S.pushBack();
  }
}

async function nevoaGuarda(S, gate) {
  const w = NEVOA_GUARDA;
  if (S.flag('selo_nevoa')) {
    if (gate) return;
    if (S.flag('eclipse_derrotado')) {
      await S.say(['Você expulsou o Eclipse da Forja? E eu aqui, vigiando um portão. Bom… alguém tem que vigiar.', 'Vou contar para os meus netos. Vou dizer que eu ajudei. Abrindo o portão. Com bravura.'], w);
    } else {
      await S.say(['Selo da Névoa! O Morvan não dá esse selo para qualquer um. Pode passar.', 'Cidade Brasa fica ao sul. Lá até o vento é quente. Tira o casaco antes, senão vira frango assado.'], w);
    }
    return;
  }
  if (gate && S.flag('nevoa_portao_visto')) {
    await S.say('Sem o Selo da Névoa, a estrada para Cidade Brasa continua fechada. O Templo é logo ali.', w);
    await S.pushBack();
    return;
  }
  await S.say([
    'Alto! A estrada para Cidade Brasa está fechada. Ordens do Guardião Morvan.',
    'Dizem que a Ordem do Eclipse tomou a Forja. Só passa quem tem o Selo da Névoa e aguenta o tranco.',
    'O Templo da Névoa é aqui na vila. É o prédio com cara de quem não dorme direito.',
  ], w);
  if (gate) {
    S.set('nevoa_portao_visto');
    await S.pushBack();
  }
}

async function brasaGuarda(S, gate) {
  const w = BRASA_GUARDA;
  if (S.flag('torre_liberada')) {
    if (gate) return;
    if (S.flag('campeao')) await S.say(['Olha quem voltou! A pessoa que manda na Torre dos Mestres passou pelo MEU portão!', 'Vou pendurar uma plaquinha aqui: “Fui eu que liberei”.'], w);
    else await S.say(['A Estrada Real está aberta para você. Depois dela fica o Planalto dos Mestres.', 'Boa sorte na Torre! E não esquece de piscar de vez em quando. Lá dentro é escuro.'], w);
    return;
  }
  if (S.selos >= 6) {
    S.sfx('alert');
    await S.say([
      'Espera… um, dois, três, quatro, cinco… SEIS SELOS! Você tem todos!',
      'Faz anos que ninguém aparece aqui com os seis. Quer dizer, hoje cedo passou uma menina correndo…',
      'Gritava alguma coisa sobre um “Plano 99”. Nem parou para mostrar os selos. Eu vi de relance. Acho.',
      'Mas você mostrou direitinho. Por ordem dos Guardiões, a Estrada Real está liberada!',
      'Leve este passe. Mostre na Torre dos Mestres. Ou não mostre, ninguém confere. Mas é bonito.',
    ], w);
    S.set('torre_liberada');
    S.quest('q_torre', 'ativa');
    await S.give('passe');
    if (!S.has('lanterna')) await S.say(['Ah! A estrada é escura como breu. A Mineira Dalva, aqui da cidade, tem uma lanterna.', 'Fala com ela antes de ir, senão você vai dar de cara em cada pedra…'], w);
    await S.say('Depois da estrada fica o Planalto dos Mestres. E lá em cima, a Torre. Vai lá e faz bonito!', w);
    return;
  }
  if (gate && S.flag('brasa_estrada_visto')) {
    await S.say(`Só com os seis Selos dos Guardiões. Você tem ${S.selos}. Volte quando tiver todos!`, w);
    await S.pushBack();
    return;
  }
  const falta = 6 - S.selos;
  await S.say([
    'Alto! Esta é a Estrada Real, o caminho até a Torre dos Mestres.',
    `Só passa quem tem os seis Selos dos Guardiões. Você tem ${S.selos}. ${falta === 1 ? 'Falta um!' : `Faltam ${falta}.`}`,
    'Não é implicância minha. Lá dentro é escuro, as feras são fortes e os Mestres são mais fortes ainda.',
  ], w);
  if (!S.flag('eclipse_derrotado')) await S.say('E com o Eclipse tomando a Forja, a Guardiã Ígnea não está dando selo para ninguém.', w);
  if (gate) {
    S.set('brasa_estrada_visto');
    await S.pushBack();
  }
}

// ------------------------------------------------------------------------------------------------ Torre

/** Mestre da Torre (convenção: `mestre` bloqueia a escada com !torreN_ok; `mestre_lado` aparece com torreN_ok). */
async function mestreTorre(S, ctx, m) {
  const w = who(ctx, m.name);
  const ok = `torre${m.n}_ok`;
  const falou = `torre${m.n}_falou`;
  if (S.flag(ok)) {
    if (S.flag('campeao')) return S.say(m.champ, w);
    await S.say(m.after, w);
    if (m.afterExtra) await m.afterExtra(S, w);
    return;
  }
  if (!S.flag(falou)) {
    await S.say(m.intro, w);
    S.set(falou);
  } else {
    await S.say(m.again, w);
  }
  if (!(await S.ask(m.ready, w))) return S.say(m.notReady, w);
  const r = await S.battle(m.trainer);
  if (r !== 'win') return;
  await S.say(m.win, w);
  if (m.onWin) await m.onWin(S, w);
  S.set(ok);
}

// ------------------------------------------------------------------------------------------------ lendárias

async function lenda(S, cfg) {
  if (S.flag(cfg.id) || !S.flag('campeao')) return;
  S.sfx('alert');
  await S.say(cfg.intro);
  await S.say(cfg.cry, cfg.name);
  await S.say(cfg.look);
  if (!(await S.ask(`Enfrentar ${cfg.name}?`))) {
    await S.say(cfg.wait);
    return;
  }
  const r = await S.wild(cfg.id, 55, { bg: cfg.bg });
  // perder já leva ao Posto (o script para ali). Fugir: a lenda continua esperando.
  if (r === 'caught') {
    S.set(cfg.id);
    await S.say(cfg.caught);
  } else if (r === 'win') {
    S.set(cfg.id);
    await S.say(cfg.won);
  } else {
    await S.say(cfg.ran);
  }
  if (S.flag(cfg.id)) {
    const todas = ['terravox', 'voltempest', 'solarion', 'abismara'].every((f) => S.flag(f));
    S.quest('q_lendas', todas ? 'feita' : 'ativa');
  }
}

// ================================================================================================ SCRIPTS

export const SCRIPTS = {
  // ---------------------------------------------------------------------------------- Deserto Âmbar

  deserto_miragem: async (S, ctx) => {
    const w = who(ctx, 'Miragem');
    if (S.flag('campeao') && !S.flag('solarion')) {
      await S.say(['Psiu! Tem um brilho dourado lá nas Ruínas de Âmbar. E não sou eu, juro.', 'Miragem reconhece miragem. Aquilo lá é de verdade. E é BEM quente.'], w);
      return;
    }
    if (!S.flag('miragem_vista')) {
      await S.say(['Uuuuuh… viajante… eu sou… uma MIRAGEM!', 'Isso mesmo. Eu não existo. Sou fruto do calor e da sua imaginação. Uuuuuh.'], w);
      const c = await S.choose('…Por que você está me olhando assim?', ['Mas eu tô te vendo.', 'Que demais!', 'Cadê o sorvete?'], w);
      if (c === 0) await S.say(['Claro que tá! Esse é o meu trabalho. Se ninguém me visse, eu seria só… calor.', 'E calor ninguém respeita. Todo mundo só reclama.'], w);
      else if (c === 1) await S.say(['Né?! Finalmente alguém que valoriza a arte da miragem!', 'Faço oásis, castelos, piscinas… Semana passada fiz uma pizzaria inteira. Com garçom.'], w);
      else await S.say(['Ah, o sorvete. Clássico. Todo mundo vê sorvete no deserto.', 'Era de flocos. Derreteu. Miragem de sorvete derrete também, sabia? É muito triste.'], w);
      await S.say([
        'Ser miragem é difícil. Ninguém acredita em você. Literalmente.',
        'Mas vou te contar um segredo: aquele paredão do deserto tem uma entrada. As Ruínas de Âmbar.',
        'As Ruínas são de verdade. E os tipos de roupa roxa que entraram lá também. Infelizmente.',
        'Toma, para a viagem. Uma Superpoção. Essa eu garanto que é de verdade. Acho. Uns 80%.',
      ], w);
      await S.give('superpocao');
      S.set('miragem_vista');
      await S.say('Agora pisque bem forte…', w);
      await blink(S, () => S.hideNpc(npcId(ctx, 'miragem')));
      await S.say('(A miragem sumiu! Ficou só uma pegada na areia… e um cheirinho de baunilha no ar.)');
      return;
    }
    await S.say(pick([
      'Voltei! Quer dizer… eu nunca estive aqui. Uuuuuh. Funciona melhor quando tem eco.',
      'Dica de miragem: se o oásis tiver placa de “sorvete grátis”, desconfie. Fui eu que pintei.',
      'Estou ensaiando uma miragem nova: um guarda dizendo “pode passar”. Ainda não convenceu ninguém.',
      'Você de novo? Já sei: VOCÊ é a miragem e EU sou de verdade! Que reviravolta! …Não? Tá.',
      'Uma vez fiz a miragem de uma nuvem de chuva. O deserto inteiro dançou. Depois ficou bravo comigo.',
    ]), w);
  },

  // ---------------------------------------------------------------------------------- Oásis Âmbar

  oasis_portao: async (S) => oasisGuarda(S, true),
  oasis_guarda: async (S) => oasisGuarda(S, false),

  oasis_mercador: async (S, ctx) => {
    const w = who(ctx, 'Mercador Abílio');
    if (!S.flag('mercador_brinde')) {
      await S.say(['Areia! Areia fresquinha! Direto da duna para a sua casa!', 'Areia premium, peneirada à mão, com certificado de origem. Do deserto. Que é logo ali.'], w);
      if (await S.ask('Um saquinho por ◎50. Vai querer?', w)) {
        S.sfx('alert');
        await S.say([
          'VOCÊ QUER?! Sério?! Em vinte anos, ninguém nunca quis!',
          'Não posso cobrar de alguém tão corajoso. A areia é sua, de graça! E leva um brinde!',
        ], w);
        await S.give('orbegrande', 2);
        await S.say('(Você também ganhou um saquinho de areia. Ele vazou na bolsa inteira. Não conta como item.)');
        S.set('mercador_brinde');
      } else {
        await S.say(['Ninguém compra. Minha esposa diz que eu devia vender água no deserto.', 'Que ideia absurda. Quem compraria água num lugar quente desses?'], w);
      }
      return;
    }
    if (S.flag('campeao')) {
      await S.say('Novidade: “Areia da Torre dos Mestres”! É a mesma areia, mas com um adesivo seu. Vende que é uma beleza!', w);
      return;
    }
    await S.say(pick([
      'Lançamento: areia em pó. É igual à normal, mas com mais pó.',
      'Estou pensando em mudar de ramo. Gelo no deserto? Não sei… parece arriscado.',
      'Meu melhor cliente! Quer dizer, meu único cliente. Volte sempre, por favor. Eu imploro.',
    ]), w);
  },

  oasis_crianca: async (S, ctx) => {
    const w = who(ctx, 'Menina Iasmin');
    if (S.flag('campeao')) {
      await S.say(['Você é quem manda na Torre dos Mestres agora?! Assina minha pá de escavar?', 'Vou mostrar pra Duna. Ela vai fingir que não liga, mas vai ficar com inveja.'], w);
    } else if (S.flag('selo_duna')) {
      await S.say(['Você ganhou da Duna?! Depois ela me deu a aula de escavar que tinha prometido!', 'Já achei três pedrinhas e uma colher. Acho que a colher é do Mercador. Não conta pra ele.'], w);
    } else if (S.flag('duna_volta')) {
      await S.say('A Duna voltou! Disse que me ensina a cavar depois de lutar com você. Vai logo, vai logo!', w);
    } else {
      await S.say([
        'A Guardiã Duna prometeu me ensinar a cavar e sumiu! Adulto é assim, né? Promete e some.',
        'Enquanto isso eu pesco no lago. Hoje já pesquei uma bota, outra bota e um Barbatim dentro de uma bota.',
      ], w);
    }
  },

  posto_oasis_visitante: async (S, ctx) => {
    const w = who(ctx, 'Turista Clóvis');
    if (S.flag('q_amuleto_aviso') || S.flag('amuleto_entregue')) {
      await S.say(pick([
        'Vim de férias para o Oásis. Queria praia. Me deram areia sem mar. Metade de uma praia, basicamente.',
        'Passei protetor solar até na orelha. Esqueci do nariz. Agora pareço um Fagulim envergonhado.',
        'Comprei um sorvete da miragem do deserto. Paguei com dinheiro imaginário. Ficamos quites.',
      ]), w);
      return;
    }
    S.set('q_amuleto_aviso');
    await S.say([
      'Vim de férias para o Oásis. Queria praia. Me deram areia sem mar.',
      'Mas a cidade é boa! Só a Dra. Sálvia, da casa da frente, anda aflita. Perdeu um amuleto nas Ruínas.',
      'Se você for para aqueles lados, dá uma olhada no chão. Coisas de âmbar brilham no escuro.',
    ], w);
  },

  guardia_duna: async (S, ctx) => {
    const w = who(ctx, DUNA);
    if (S.flag('selo_duna')) {
      if (S.flag('campeao')) {
        await S.say(['Soube da Torre. Parabéns. Vou registrar no meu diário: “Dia 1.400. Conheço gente importante.”', 'Agora tem um brilho dourado nas Ruínas. Não toque em nada antigo sem luvas. Nem no Solarion.'], w);
        return;
      }
      await S.say(pick([
        ['Areia de novo. Varri o templo inteiro hoje cedo. Voltou toda. A areia sempre volta.', 'É a única coisa neste deserto mais teimosa do que eu.'],
        ['Ao sul fica o Pântano Névoa e, depois dele, Vila Névoa. Lá mora o Guardião Morvan.', 'Ele é… dramático. Leve paciência. E um guarda-chuva: ele cospe quando diz “trevas”.'],
        ['Já caí em onze alçapões na vida. Doze, contando o de hoje. Esse era da minha cozinha.'],
      ]), w);
      return;
    }
    if (!S.flag('duna_volta')) {
      await S.say(['(A Guardiã Duna está debruçada sobre um mapa antigo, cheio de rabiscos.)', 'Agora não. Tem gente de roupa roxa mexendo nas Ruínas de Âmbar. Arqueóloga nenhuma deixa isso barato.', 'Me encontre lá. Ou melhor: chegue lá antes de mim. Eu sempre caio em algum alçapão no caminho.'], w);
      return;
    }
    if (!S.flag('duna_falou')) {
      await S.say([
        'Chegou. Ótimo. Passei quarenta minutos varrendo areia do templo. Ainda tem areia. Sempre tem areia.',
        'Você me ajudou nas Ruínas. Obrigada. Mas aqui é diferente: aqui eu luto a sério.',
        'Minhas feras são de rocha. Pacientes, teimosas, duras. Tipo eu antes do café.',
      ], w);
      S.set('duna_falou');
    } else {
      await S.say('De volta? Bom. Persistência é a virtude número um de quem cava buracos. E de quem luta comigo.', w);
    }
    if (!(await S.ask('Vamos escavar uma vitória? Quer lutar agora?', w))) {
      await S.say('Tudo bem. As ruínas esperam há três mil anos e não reclamam. Eu reclamo um pouco, mas espero.', w);
      return;
    }
    const r = await S.battle('g_duna');
    if (r !== 'win') return;
    await S.say([
      'Hm. Perdi. Vou anotar no diário: “Dia 1.312. Fui escavada.”',
      'Você merece isto. É de verdade, não é miragem. Já confirmei com a própria miragem.',
    ], w);
    await S.selo('duna');
    await S.say([
      'O Selo da Duna. Brilha como âmbar no sol. Não perca. Eu perdi o meu duas vezes.',
      'Agora o guarda deixa você ir ao Pântano Névoa, ao sul. Leve Antídoto. E paciência.',
    ], w);
  },

  salvia: async (S, ctx) => {
    const w = who(ctx, 'Dra. Sálvia');
    if (S.flag('amuleto_entregue')) {
      if (S.flag('campeao') && !S.flag('solarion')) {
        await S.say(['Andam dizendo que um brilho dourado acordou nas Ruínas de Âmbar.', 'Minha avó dizia que o amuleto guardava um raio do Solarion. Será que ele veio buscar de volta?'], w);
        return;
      }
      await S.say(pick([
        ['Coloquei o amuleto na janela. De tarde, ele joga um raio dourado na parede.', 'Minha avó tinha razão: ele guarda um pedacinho de sol.'],
        ['Usando a Pena Partilha? Ela funciona só de estar na bolsa.', 'Igual a chocolate no bolso: não precisa fazer nada, e o dia melhora.'],
        ['Estou escrevendo um livro: “Feras Antigas do Deserto”. Capítulo 1: “Tudo tem areia”. Capítulo 2: “Mais areia”.'],
      ]), w);
      return;
    }
    if (S.has('amuleto')) {
      if (!S.flag('salvia_falou')) await S.say('Hã? Quem é você? Espera… isso na sua mão… é âmbar?', w);
      S.sfx('alert');
      await S.say([
        'O AMULETO DE ÂMBAR! O amuleto da minha avó! Você achou!',
        'Eu procurei tanto… Pensei que tinha perdido para sempre. Nem sei como agradecer!',
        'Na verdade, sei sim. Minha avó dizia: “quem divide o que aprende, aprende em dobro”.',
        'Por isso ela fez isto aqui. É a coisa mais preciosa que eu tenho depois do amuleto. Agora é sua.',
      ], w);
      S.take('amuleto');
      S.set('salvia_falou');
      await S.give('pena');
      await S.say([
        'É a Pena Partilha! Feita com uma pena de Plumim que dormia no colo da minha avó.',
        'Com ela na bolsa, a experiência das batalhas passa a ser dividida com o time todo.',
        'Até as feras que não lutaram ganham metade da experiência. Ninguém fica para trás!',
        'Minha avó ia gostar de saber que a pena voltou a viajar. Cuide bem dela. E das suas feras.',
      ], w);
      S.set('amuleto_entregue');
      S.quest('q_amuleto', 'feita');
      return;
    }
    if (!S.flag('salvia_falou')) {
      await S.say([
        'Ai, ai, ai… Ah! Desculpe! Sou a Dra. Sálvia, estudiosa de feras antigas.',
        'Eu estava catalogando as Ruínas de Âmbar quando uns sujeitos de roxo apareceram fazendo contas em voz alta.',
        'Saí correndo tão rápido que deixei cair o Amuleto de Âmbar. Era da minha avó.',
        'Ela foi a primeira domadora do Oásis. Dizia que o amuleto guardava um raio de sol.',
        'Se você passar pelas Ruínas e achar o amuleto, traz para mim? Eu tenho uma recompensa. Prometo!',
      ], w);
      S.set('salvia_falou');
      S.quest('q_amuleto', 'ativa');
      return;
    }
    if (S.flag('ruinas_ok')) await S.say(['Soube que o Eclipse fugiu das Ruínas! Agora dá para procurar o amuleto com calma.', 'Ele deve estar em algum canto lá dentro. Âmbar brilha um pouquinho no escuro.'], w);
    else await S.say(['O amuleto deve estar nas Ruínas de Âmbar, no paredão do Deserto.', 'Cuidado com os sujeitos de roxo. Um deles calculou a minha altura sem pedir licença.'], w);
  },

  oasis_contador: async (S, ctx) => {
    const w = who(ctx, 'Vô Anselmo');
    if (S.flag('solarion')) {
      await S.say(['Você encontrou o Solarion?! Então eu também virei lenda: “o velho que contou a história certa”.', 'Vou cobrar ingresso das próximas vezes. Brincadeira. Talvez.'], w);
      return;
    }
    if (S.flag('campeao')) {
      await S.say(['Sente esse calorzinho diferente no ar? O Solarion acordou.', 'Está nas Ruínas de Âmbar, esperando alguém que mereça olhar nos olhos dele. Acho que é você.'], w);
      return;
    }
    if (!(await S.ask('Ah, uma visita! Quer ouvir a lenda do Solarion, a fera do sol?', w))) {
      await S.say('Tudo bem. Lendas sabem esperar. Elas têm muito tempo livre.', w);
      return;
    }
    await S.say([
      'Há muito, muito tempo, o Sol ficou cansado de atravessar o céu todos os dias.',
      'Então desceu para descansar no deserto. E onde ele deitou, a areia virou âmbar.',
      'Do calor que sobrou nasceu uma fera de juba dourada: o Solarion.',
      'Dizem que ele dorme numa câmara selada nas Ruínas de Âmbar, guardando o calor do mundo.',
      'Quando ele acorda, a noite do deserto fica morna e as flores de cacto abrem todas de uma vez.',
      'E quem olha nos olhos dele sem medo… bem, aí a história fica boa. Mas essa parte é para outro dia.',
    ], w);
    if (S.flag('ruinas_ok')) await S.say('Ouvi dizer que o Eclipse tentou abrir a câmara dele! Que falta de respeito com um sol cochilando.', w);
  },

  // ---------------------------------------------------------------------------------- Ruínas de Âmbar

  cinza_ruinas: async (S, ctx) => {
    const w = who(ctx, 'Tenente Cinza');
    if (S.flag('ruinas_ok')) return;
    if (!S.flag('cinza_falou')) {
      await S.say([
        'Pare! Segundo meus cálculos, havia só 3,7% de chance de você chegar até aqui.',
        'Sou o Tenente Cinza, o cérebro da Ordem do Eclipse. Os outros são os músculos. E a fome.',
        'Atrás de mim está a câmara do Solarion. A porta tem 1.024 combinações. Já testei 1.023.',
        'A última é a certa! Probabilidade: 100%! Desde que ninguém atrapalhe. Que é o que você vai fazer, né?',
        'A Mestra Nyx precisa do calor do Solarion. Com os Cristais, as lendárias acordam e as feras ficam livres.',
        'Simulei esta batalha 500 vezes. Venci 412. Isso dá 82,4%. Gostou da precisão? Eu gosto.',
      ], w);
      S.set('cinza_falou');
    } else {
      await S.say(['Você voltou. Interessante. Recalculei tudo: agora minhas chances são de 86,1%.', 'Arredondei para cima. Arredondar para cima dá sorte. Isso não é ciência, mas eu gosto.'], w);
    }
    const r = await S.battle('cinza');
    if (r !== 'win') return;
    await S.say([
      'Impossível! Recalculando… recalculando… ERRO DE ARREDONDAMENTO!',
      'Esqueci de pôr na planilha o fator “{inicial} gosta de verdade de quem treina com ele”. Não tinha coluna para isso.',
      'Muito bem. Retirada estratégica! Probabilidade de eu sair correndo agora: 100%.',
      'A Mestra Nyx vai ficar 0% feliz. E quando ela fica 0% feliz, a temperatura sobe 200%. Adeus!',
    ], w);
    await blink(S, () => S.set('ruinas_ok'));
    await S.say('(O Tenente Cinza fugiu, tropeçando na própria calculadora.)');
    await S.emote('duna_ruinas', '!');
    await S.say('Ei! Você aí! Não saia correndo também. Preciso falar com você.', DUNA);
  },

  duna_ruinas: async (S, ctx) => {
    const w = who(ctx, DUNA);
    if (S.flag('duna_volta')) return;
    await S.say([
      'Então foi você que espantou o Tenente Cinza. Bom trabalho. Eu ia fazer isso.',
      'Mas caí num alçapão. De novo. É o terceiro da semana. Os alçapões me adoram.',
      'Sou a Duna, Guardiã do Oásis. Arqueóloga nas horas vagas. E nas horas ocupadas também.',
      'Essas ruínas têm três mil anos. Aquele sujeito queria abrir a câmara com uma calculadora. Uma calculadora!',
      'A câmara do Solarion continua selada. Ótimo. Sol cochilando não se acorda.',
      'Obrigada, {nome}. De verdade. Eu não costumo dizer isso. Então aproveita.',
      'Volto para o templo, no Oásis. Se quiser o Selo da Duna, me encontre lá. Traga água. Eu sempre esqueço.',
    ], w);
    await blink(S, () => S.set('duna_volta'));
    await S.say('(A Guardiã Duna foi embora a passos largos… e caiu num buraco logo na saída. “Tô bem!”, gritou lá de baixo.)');
  },

  lenda_solarion: async (S) =>
    lenda(S, {
      id: 'solarion',
      name: 'Solarion',
      bg: 'ruins',
      intro: ['(O ar fica quente de repente. As paredes de âmbar brilham como se o sol nascesse lá dentro.)', '(Uma fera de juba dourada abre os olhos. Cada respiração dela parece um amanhecer.)'],
      cry: 'GRRRAAAOOOOHHH!',
      look: '(O Solarion olha fundo nos seus olhos… e depois para {inicial}. Parece estar testando o laço de vocês.)',
      wait: '(O Solarion volta a fechar os olhos. Lendas sabem esperar. Elas têm todo o tempo do mundo.)',
      caught: ['(O calor das Ruínas fica mais suave, como um fim de tarde.)', '(Parece que o próprio sol resolveu viajar com você.)'],
      won: '(O Solarion se ergue, sacode a juba e some num clarão dourado. O deserto inteiro fica morninho.)',
      ran: '(Você recua. O Solarion continua ali, brilhando, esperando você voltar.)',
    }),

  // ---------------------------------------------------------------------------------- Pântano Névoa

  pantano_sapo: async (S, ctx) => {
    const w = who(ctx, 'Seu Josué');
    if (S.flag('campeao') && !S.flag('abismara')) {
      await S.say(['Croac… Sabe o que assusta até um sapo? Tem algo ENORME nadando no fundo do pântano.', 'Olhos azuis, brilhando feito lanterna. Eu coaxei de medo. Duas vezes. Uma foi espirro.'], w);
      return;
    }
    if (S.flag('sapo_presente')) {
      await S.say(pick([
        'Croac! Hoje pulei três poças seguidas. Recorde pessoal! Minha esposa disse que eu molhei a sala.',
        'Tentei pegar uma mosca com a língua. Peguei um chapéu. Ainda estou treinando.',
        'Um Pantanito me chamou de “primo”. Foi o dia mais feliz da minha vida. Croac!',
        'Aquela menina, a Lia, passou aqui perguntando como virar sapo. Disse que era o “Plano 74-D”. Croac?',
      ]), w);
      return;
    }
    await S.say([
      'CROAC! Ops, desculpa. “Croac” quer dizer “olá” na minha língua.',
      'Eu sou um sapo. Um sapo grande, sem verrugas, que usa chapéu. Um sapo moderno.',
      'Minha esposa diz que eu sou o Josué, contador. Mas contador não pega mosca com a língua.',
      'Bom… eu também não pego. Mas tento! Isso é muito mais sapo do que contador.',
    ], w);
    if (await S.ask('Quer coaxar comigo? Faz bem para a alma. E para a garganta.', w)) {
      await S.say(['Então, comigo! Um, dois, três…', 'CROAC! CROAAAC! CROAC-CROAC!', '(Lá longe, um bando de Pantanitos responde. Seu Josué enxuga uma lágrima.)'], w);
    } else {
      await S.say('Tudo bem. Nem todo mundo nasceu com um sapo dentro do coração. O meu é bem grande.', w);
    }
    await S.say('Toma uns Antídotos. Sapo aguenta veneno. Domador, nem tanto. Croac!', w);
    await S.give('antidoto', 3);
    S.set('sapo_presente');
  },

  lenda_abismara: async (S) =>
    lenda(S, {
      id: 'abismara',
      name: 'Abismara',
      bg: 'swamp',
      intro: ['(A neblina para de se mexer. A água escura do pântano começa a girar, devagar…)', '(Dois olhos azuis se acendem lá no fundo. Uma serpente imensa sobe, coberta de névoa.)'],
      cry: 'SSSHHHAAAAAAAH!',
      look: '(A Abismara encara {inicial} em silêncio, como se lesse cada memória da sua jornada.)',
      wait: '(A Abismara afunda de novo na água escura. A neblina guarda o segredo dela mais um pouco.)',
      caught: ['(A névoa do pântano se abre, e pela primeira vez em muito tempo o sol aparece por ali.)', '(As águas ficam calmas, como se agradecessem.)'],
      won: '(A Abismara mergulha num redemoinho e desaparece. O pântano fica quieto… e um pouco menos sombrio.)',
      ran: '(Você recua. Os olhos azuis continuam brilhando no fundo da água, esperando.)',
    }),

  // ---------------------------------------------------------------------------------- Vila Névoa

  lia_batalha4: async (S) => {
    if (S.flag('lia4')) return;
    S.sfx('alert');
    await S.emote('player', '!');
    await S.say([
      '{nome}! Espera! Espera aí! Ufa… Cheguei antes de você! PELA PRIMEIRA VEZ NA VIDA!',
      'Plano 74-C: “chegar antes em Vila Névoa”. Funcionou! Vou emoldurar esse plano.',
      'Mas tenho uma notícia ruim. Das ruins mesmo. O Eclipse tomou a Forja de Brasa, lá no sul!',
      'Expulsaram a Guardiã Ígnea da própria forja! Dizem que até a líder deles está lá: a Mestra Nyx.',
      'Eu ia lá resolver tudo sozinha, claro. Mas aí pensei: “antes, preciso ganhar de {nome}”.',
      '{lia_inicial} treinou no Pântano a semana inteira. Tá com cheiro de lama, mas tá FORTE! Bora!',
    ], LIA);
    const r = await S.battle('lia4');
    if (r !== 'win') return;
    await S.say([
      'Não acredito! Perdi de novo… Mas perdi com estilo, né? Diz que foi com estilo.',
      'Plano 74-D: treinar até meus pés virarem de sapo. Tem um moço no Pântano que diz que conseguiu.',
      'Escuta: o Guardião Morvan fica aqui na vila. Pega o selo dele, e depois a gente salva a Forja!',
      'Quer dizer, VOCÊ salva. Eu vou… é… cuidar da retaguarda! Isso! Plano 74-E!',
      'Ah, e cuidado com a Mestra Nyx. Dizem que ela nunca perdeu uma batalha. Nunquinha.',
    ], LIA);
    S.set('lia4');
    S.quest('q_eclipse', 'ativa');
    await S.say('(Lia saiu correndo… e voltou dois segundos depois.) “Esqueci de dizer: tchau!” (E saiu de novo.)');
  },

  nevoa_portao: async (S) => nevoaGuarda(S, true),
  nevoa_guarda: async (S) => nevoaGuarda(S, false),

  nevoa_coveiro: async (S, ctx) => {
    const w = who(ctx, 'Coveiro Benedito');
    if (!S.flag('coveiro_falou')) {
      await S.say([
        'Bom diaaa! Que dia lindo, né? Neblina, friozinho, corvos cantando… Perfeito!',
        'Eu cuido deste cemitério de feras. Aqui descansam feras muito amadas. Toda semana chega flor nova.',
        'Triste? Nada! Cada túmulo tem uma história bonita. Aquele ali era de um Roedim que roubou mil meias.',
        'E de noite os Sombrins vêm brincar de esconde-esconde entre as lápides. Eles sempre ganham.',
      ], w);
      S.set('coveiro_falou');
      return;
    }
    if (S.flag('campeao') && !S.flag('abismara')) {
      await S.say(['Ouvi barulho de água grande no Pântano, à noite. Coisa enorme!', 'Mas eu não me preocupo. Se for assombração, pelo menos é assombração animada. Lalalá!'], w);
      return;
    }
    await S.say(pick([
      'Sabe por que eu assobio trabalhando? Porque o pessoal daqui nunca reclama do barulho! Hahaha!',
      'Uma vez o Guardião Morvan veio ensaiar uma peça aqui. Duas horas de monólogo. Até os Sombrins dormiram.',
      'Dica de amigo: Antídoto no bolso, sempre. O Pântano é cheio de feras venenosas. E de sapos que falam.',
      'Plantei margaridas no canteiro novo. Ficaram tão bonitas que um corvo veio só para olhar.',
    ]), w);
  },

  nevoa_menina: async (S, ctx) => {
    const w = who(ctx, 'Menina Lívia');
    if (S.flag('campeao') && !S.flag('abismara')) {
      await S.say([
        'Essa história é DE VERDADE, tá? No fundo do Pântano Névoa dorme uma serpente gigante.',
        'Os olhos dela brilham azul, igual lanterna. O nome dela é Abismara.',
        'Minha vó viu as águas girando ontem à noite. Ela acordou! Você tem coragem de ir lá?',
      ], w);
      return;
    }
    if (!(await S.ask('Quer ouvir uma história de fantasma? Uuuuuh! É de dar medo!', w))) {
      await S.say('Tudo bem. Tem gente que tem medo. Eu não tenho medo de nada. Só de barata. E de escuro. E de pepino.', w);
      return;
    }
    const n = (S.vars.nevoa_historia || 0) % 3;
    S.vars.nevoa_historia = n + 1;
    if (n === 0) {
      await S.say([
        'A Lenda do Lençol que Andava! Era uma vez um lençol que andava sozinho pela vila, à meia-noite…',
        'Todo mundo correu! Gritaram! O padeiro jogou um pão nele!',
        'Aí descobriram: era um Sombrim que ficou preso no varal. Ele só queria descer.',
        'Desde então, ninguém em Vila Névoa pendura lençol de noite. Por respeito ao Sombrim. FIM!',
      ], w);
    } else if (n === 1) {
      await S.say([
        'O Sussurro do Poço! Dizem que no poço velho uma voz sussurra: “me tiiiira daquiiii…”',
        'Um dia, um menino muito corajoso desceu com uma corda para ver o que era!',
        'Era o Seu Olavo. Ele deixou a dentadura cair lá dentro, foi buscar e ficou preso três horas.',
        'Agora o poço tem uma escadinha. E o Seu Olavo tem uma dentadura com cordinha. FIM!',
      ], w);
    } else {
      await S.say([
        'A Risada do Templo! Toda noite, uma risada sinistra ecoa no Templo da Névoa: MUAHAHAHA!',
        'Ninguém tem coragem de ir ver… Mas eu fui. Na ponta dos pés. Com uma vela.',
        'Era o Guardião Morvan, de pijama, ensaiando a risada na frente do espelho. Ele ainda não acertou o tom.',
        'Ele me pediu para não contar para ninguém. Então, shhh. Só para você. E para todo mundo. FIM!',
      ], w);
    }
  },

  nevoa_zuleica: async (S, ctx) => {
    const w = who(ctx, 'Madame Zuleica');
    if (!S.flag('zuleica_falou')) {
      await S.say([
        'Ahhh… eu senti a sua chegada. Bom, também ouvi a porta. Mas antes eu senti!',
        'Sou Madame Zuleica, vidente oficial de Vila Névoa. Acerto 100% das minhas previsões… às vezes.',
      ], w);
      S.set('zuleica_falou');
    }
    if (!(await S.ask('Quer uma previsão? A primeira é grátis. As outras também. Eu sou péssima de negócios.', w))) {
      await S.say('Eu sabia que você ia dizer não! Quer dizer… eu tinha 50% de certeza. Volte quando quiser.', w);
      return;
    }
    await S.say('Hmmm… a bola de cristal está ficando nublada… as brumas se abrem… eu vejo…', w);
    // previsões que acertam (dependem de onde o jogador está na história)
    const certas = [];
    if (!S.flag('selo_nevoa')) certas.push('…uma capa preta… trocadilhos terríveis… Cuidado: você vai rir na hora errada.');
    if (!S.flag('rasgo2')) certas.push('…um homem enorme, com uma lancheira… Ele vai gritar seu nome. E chorar um pouquinho.');
    if (!S.flag('eclipse_derrotado')) certas.push('…fogo… uma forja… e uma mulher de olhar frio que, lá no fundo, sente saudade de alguém.');
    if (S.flag('eclipse_derrotado') && !S.flag('campeao')) certas.push('…uma torre altíssima… e alguém que vai chegar lá em cima cinco minutos antes de você!');
    if (S.flag('campeao')) certas.push('…quatro feras gigantes… e você com muitas Orbes na bolsa. MUITAS. Compre mais.');
    const bobas = [
      '…uma meia perdida no seu futuro! Ela está embaixo da cama. Sempre está.',
      '…amanhã vai chover. Ou não. Tenho 50% de certeza. Ou 100% de dúvida.',
      '…um número… sete… ou quatro… Ah, não. É o meu relógio. Estou atrasada para o chá.',
      '…que você está conversando com uma vidente! Acertei? ACERTEI! Eu sou incrível!',
      '…que você vai sair por aquela porta daqui a pouco. Uuuuh. Espere e verá.',
    ];
    const certeira = certas.length && Math.random() < 0.6;
    await S.say(certeira ? pick(certas) : pick(bobas), w);
    await S.say(certeira ? 'Essa eu senti forte. Arrepiou até meu turbante.' : 'Hmm. Essa saiu meio nublada. A bola de cristal precisa de óculos.', w);
    await S.say('Volte sempre! Eu já sei que você vai voltar. Mas finja surpresa, por favor.', w);
  },

  nevoa_irmaos: async (S, ctx) => {
    const um = 'Irmão Caco';
    const dois = 'Irmã Cuca';
    const eu = npcId(ctx, 'irmao1') === 'irmao2' ? 'irmao2' : 'irmao1';
    const w = who(ctx, eu === 'irmao1' ? um : dois);
    const outro = eu === 'irmao1' ? dois : um;
    if (S.flag('campeao')) {
      await S.say('A gente brinca de “Torre dos Mestres” todo dia! Eu sou você, e minha irmã é a Lia!', eu === 'irmao1' ? w : um);
      await S.say('Mentira! Ontem EU fui você! Hoje é minha vez! MÃÃÃE!', eu === 'irmao1' ? dois : w);
      return;
    }
    if (S.flag('eclipse_derrotado')) {
      await S.say('Você derrotou a Ordem do Eclipse? A gente brincou de “Eclipse contra {nome}” o dia inteiro!', w);
      await S.say('E ninguém queria ser o Eclipse. Aí a gente chamou o gato. Ele perdeu.', outro);
      return;
    }
    if (eu === 'irmao1') {
      await S.say('Minha irmã tem medo do Templo da Névoa. Ela dorme de luz acesa!', w);
      await S.say('Mentira! Quem dorme de luz acesa é ELE! Eu durmo de lanterna, que é bem diferente!', outro);
      await S.say('…Lanterna é luz.', w);
      await S.say('Mas é luz portátil! É de gente corajosa!', outro);
    } else {
      await S.say('Quando eu crescer, vou ter uma fera de sombra bem assustadora. Tipo um Sombrim gigante!', w);
      await S.say('E eu vou ter uma fera de luz, só para acender a dela quando ela ficar com medo!', outro);
      await S.say('EU NÃO VOU FICAR COM MEDO DA MINHA PRÓPRIA FERA!', w);
    }
  },

  posto_nevoa_visitante: async (S, ctx) => {
    const w = who(ctx, 'Viajante Otília');
    if (S.flag('selo_nevoa')) {
      await S.say(['Você enfrentou o Morvan? Ele fez a risada? MUAHAHA?', 'Eu treinei a minha também: muahaha. Ficou meio fraquinha. Faltou fôlego. E capa.'], w);
      return;
    }
    await S.say([
      'Vim de longe ver o espetáculo do Guardião Morvan: “Trevas, uma comédia em sete atos”.',
      'Duas horas de monólogo. Chorei muito. De sono. Mas a capa dele é linda, isso eu admito.',
    ], w);
  },

  guardiao_morvan: async (S, ctx) => {
    const w = who(ctx, 'Guardião Morvan');
    if (S.flag('selo_nevoa')) {
      if (S.flag('campeao')) {
        await S.say(['A pessoa que manda na Torre veio visitar este humilde guardião das trevas! Que honra!', 'Vou escrever uma ópera sobre você. Doze atos. Com intervalo. E pipoca de alcaçuz.'], w);
        return;
      }
      await S.say(pick([
        ['Por que o Sombrim nunca vai a festas? Porque não tem corpo para isso!', '…Essa foi boa. Admita. Admita!'],
        ['Ser gótico é difícil. Tudo preto, e eu me sujo de farinha toda vez que faço bolo.'],
        ['A Mestra Umbra, da Torre dos Mestres, foi minha professora.', 'Ela nunca riu de nenhuma piada minha. Nenhuma. Um dia eu chego lá.'],
        ['A vida é curta. A minha capa é longa. Coincidência? Eu acho que não. MUAHAHA!'],
      ]), w);
      return;
    }
    if (!S.flag('morvan_falou')) {
      await S.say([
        'Ahhh… uma visita! Boas-vindas às TREVAS! Cuidado com o degrau: as trevas são escorregadias.',
        'Eu sou Morvan, Guardião da Névoa! Mestre das sombras, do veneno e dos trocadilhos de gosto duvidoso!',
        'Sabe por que fantasmas são péssimos mentirosos? Porque dá para ver através deles! MUAHAHAHA!',
        '…Ninguém riu. Como sempre. O público de hoje está mais parado que estátua de cemitério.',
        'Esta batalha será de arrepiar! De gelar o sangue! De tirar o fôlego! De… acabaram os sinônimos.',
      ], w);
      S.set('morvan_falou');
    } else {
      await S.say('Você retorna das sombras! Que entrada! Que drama! Eu não faria melhor. Quer dizer, faria. Mas foi bom.', w);
    }
    if (!(await S.ask('Aceita dançar a valsa das sombras comigo? Quer dizer… lutar?', w))) {
      await S.say('Ah, a dúvida! O suspense! Vá, e volte quando a coragem bater. Eu espero. Adoro esperar no escuro.', w);
      return;
    }
    const r = await S.battle('g_morvan');
    if (r !== 'win') return;
    await S.say([
      'Nããão! Derrotado! (Morvan cai de joelhos, com a mão na testa.) Que cena… Alguém filmou?',
      'Que fim trágico para o pobre Morvan… mas que começo glorioso para você!',
      'Tome o Selo da Névoa. Ele brilha no escuro. Literalmente: eu mesmo pintei.',
    ], w);
    await S.selo('nevoa');
    await S.say([
      'Agora, a Forja de Brasa! Dizem que a Mestra Nyx está lá. Ela não gosta de piadas. Que pessoa triste.',
      'Vá, {nome}! E lembre: o veneno é ruim, mas o drama é pior… para o adversário! MUAHAHA!',
      '…Essa risada saiu boa, né? Treinei a semana toda.',
    ], w);
  },

  // ---------------------------------------------------------------------------------- Cidade Brasa

  brasa_ferreiro: async (S, ctx) => {
    const w = who(ctx, 'Ferreiro Tião');
    if (S.flag('campeao')) {
      await S.say(['Estou forjando uma estátua sua para a praça!', 'Por enquanto parece um Pedrisco de chapéu. Mas a intenção é o que conta, né?'], w);
    } else if (S.flag('eclipse_derrotado')) {
      await S.say([
        'A Forja voltou a funcionar! Escuta só: PLIM! PLIM! PLIM! É música para os meus ouvidos.',
        'Eu ia fazer uma espada para te agradecer, mas ainda sou aprendiz. Saiu uma colher. Quer? …Não? Justo.',
      ], w);
    } else {
      await S.say([
        'Sou aprendiz da Guardiã Ígnea. Ou era, até o Eclipse tomar a nossa Forja.',
        'Botaram um recruta na porta. Ele reclama do calor o dia inteiro. NUMA FORJA. Esperava o quê?',
        'A Ígnea está no templo, gritando. Bem, ela sempre grita. Mas agora é um grito triste.',
      ], w);
    }
  },

  brasa_crianca: async (S, ctx) => {
    const w = who(ctx, 'Menino Tito');
    if (S.flag('campeao')) {
      await S.say('Quando eu crescer, vou para a Torre dos Mestres igual a você! Já treino gritando igual a Ígnea: AAAAH!', w);
    } else if (S.flag('selo_brasa')) {
      await S.say(['A Ígnea chorou depois da sua batalha! Ela disse que era fuligem.', 'Eu acho que era choro. Choro de fuligem. Choro fuliginoso. Sei lá.'], w);
    } else if (S.flag('eclipse_derrotado')) {
      await S.say('Você expulsou o Eclipse! A Ígnea deu um grito tão alto que meu cachorro latiu de volta!', w);
    } else {
      await S.say([
        'Os roxos ocuparam a Forja e agora a cidade tá sem panela nova! A minha mãe tá furiosa!',
        'Eu gosto quando a Ígnea grita. Parece trovão! Quando eu crescer, quero gritar igual.',
      ], w);
    }
  },

  brasa_estrada: async (S) => brasaGuarda(S, true),
  brasa_guarda: async (S) => brasaGuarda(S, false),

  forja_porta: async (S, ctx) => {
    const w = who(ctx, 'Recruta do Eclipse');
    if (S.flag('forja_porta')) return;
    await S.say([
      'Ei, ei, ei! Ninguém entra na Forja! Ordens da Mestra Nyx!',
      'Sabe há quanto tempo eu tô aqui fora, nesse calor, com esse uniforme de lã? LÃ! Numa cidade vulcânica!',
      'E o salário? Um lanche por dia. Hoje foi pão com… mais pão.',
      'Mas eu tenho uma missão e vou cumprir! Pelo menos até a hora do intervalo.',
    ], w);
    const r = await S.battle('forja_porta');
    if (r !== 'win') return;
    await S.say([
      'Perdi… Pronto. Vou tirar esse uniforme e tomar um banho de mangueira. Pode entrar. Eu não vi nada.',
      'Ah, cuidado: lá dentro estão o Comandante Rasgo e a Mestra Nyx. Ela é a única que não sua aqui.',
    ], w);
    await blink(S, () => S.set('forja_porta'));
  },

  guardia_ignea: async (S, ctx) => {
    const w = who(ctx, 'Guardiã Ígnea');
    if (S.flag('selo_brasa')) {
      if (S.flag('campeao')) {
        await S.say(['VOCÊ VENCEU A TORRE?! EU SABIA! EU DISSE PARA TODO MUNDO! GRITANDO!', 'Fiz uma medalha para você. Ainda está quente. Não pega agora. SÉRIO, NÃO PEGA!'], w);
        return;
      }
      await S.say(pick([
        ['QUE BATALHA! MEU CORAÇÃO ESTÁ PEGANDO FOGO!', '…No bom sentido. Calma. Não precisa chamar ninguém.'],
        ['A FORJA VOLTOU A CANTAR! PLIM! PLIM! Ouviu? Eu choro toda vez. É FULIGEM, TÁ?'],
        ['COM OS SEIS SELOS, O GUARDA DA ESTRADA REAL VAI TE DEIXAR PASSAR!', 'E se ele não deixar, ME AVISA. Eu vou lá. Gritando.'],
      ]), w);
      return;
    }
    if (!S.flag('eclipse_derrotado')) {
      await S.say([
        'QUEM ESTÁ AÍ?! Ah! Uma visita! DESCULPA! EU SÓ SEI FALAR ASSIM!',
        'Sou a ÍGNEA, Guardiã da Brasa! E AQUELES ROXOS TOMARAM A MINHA FORJA! A MINHA! FORJA!',
        'Trinta anos martelando ali dentro! E eles chegaram com cara de sono e me puseram para fora!',
        'NÃO VOU LUTAR POR SELO NENHUM ENQUANTO A MINHA FORJA ESTIVER NA MÃO DELES!',
        '(…E eu tô com um pouquinho de medo da tal Mestra Nyx. Mas essa parte eu falei baixinho.)',
      ], w);
      return;
    }
    if (!S.flag('ignea_falou')) {
      S.sfx('alert');
      await S.say([
        'VOCÊ EXPULSOU O ECLIPSE?! VOCÊ?! DA MINHA FORJA?!',
        'VEM CÁ, ME DÁ UM ABRAÇO! …Cuidado, eu tô quente. Muito quente. Isso, de lado. Assim.',
        'Não tô chorando! É FULIGEM! Tem MUITA fuligem aqui! O templo inteiro! No meu olho!',
        'AGORA, A BATALHA! Prometi para mim mesma que ia dar tudo de mim para quem salvasse a Forja!',
      ], w);
      S.set('ignea_falou');
    } else {
      await S.say('VOLTOU! ÓTIMO! O fogo da Forja está aceso e o meu também! VAMOS COM TUDO!', w);
    }
    if (!(await S.ask('PRONTO PARA SENTIR O CALOR? QUER DIZER… VAMOS LUTAR?!', w))) {
      await S.say('TUDO BEM! EU ESPERO! …Eu odeio esperar. MAS ESPERO!', w);
      return;
    }
    const r = await S.battle('g_ignea');
    if (r !== 'win') return;
    await S.say([
      'AAAAH! QUE BATALHA! Fazia anos que ninguém me deixava suando assim! E olha que eu moro num vulcão!',
      'Você e suas feras lutam como uma forja só: tudo junto, tudo quente, tudo no ritmo!',
      'TOMA! O SELO DA BRASA! Eu mesma forjei! Ainda está morninho!',
    ], w);
    await S.selo('brasa');
    if (S.selos >= 6) {
      await S.say([
        'SEIS SELOS! VOCÊ TEM OS SEIS!',
        'O guarda da Estrada Real vai te deixar passar! Lá no fim tem a Torre dos Mestres! VAI LÁ E ARRASA!',
      ], w);
    }
    await S.say('…E obrigada. De coração. Do meu coração mole, que é a única parte de mim que não grita.', w);
  },

  dalva: async (S, ctx) => {
    const w = who(ctx, 'Mineira Dalva');
    if (S.flag('dalva_lanterna')) {
      if (S.flag('campeao')) {
        await S.say('Ouvi a notícia lá do Planalto! Quem diria: minha lanterna iluminou o caminho de quem manda na Torre!', w);
        return;
      }
      await S.say(pick([
        'A Estrada Real leva ao Planalto dos Mestres. O guarda só deixa passar quem tem os seis selos.',
        'Lá dentro da estrada tem domador que treina no escuro há anos. Eles enxergam melhor que morcego!',
        'Se a lanterna apagar, dá uma sacudidinha. É coisa de Brasa: ela pega no tranco.',
      ]), w);
      return;
    }
    if (!S.flag('eclipse_derrotado')) {
      await S.say([
        'Oi, oi. Sou a Dalva, mineira. Trinta anos cavando a Estrada Real até o Planalto dos Mestres.',
        'A estrada é escura que só. Sem lanterna, não se vê nem o próprio nariz.',
        'Eu tenho uma lanterna reserva, mas ela está no galpão do lado da Forja. E a Forja está cheia de roxos.',
        'Enquanto o Eclipse estiver lá, eu não saio de casa. Nem para comprar pão. Estou comendo biscoito velho.',
      ], w);
      return;
    }
    await S.say([
      'Você expulsou o Eclipse! Corri no galpão na mesma hora. Olha o que eu trouxe!',
      'Minha lanterna reserva. Funciona com uma pedrinha de brasa que nunca apaga. Coisa daqui de Brasa.',
    ], w);
    await S.give('lanterna');
    S.set('dalva_lanterna');
    await S.say([
      'Com ela na bolsa, a Estrada Real fica iluminadinha. É só entrar.',
      'Era do meu primeiro chefe, um mineiro que tinha medo do escuro. Numa mina. Pois é.',
    ], w);
  },

  // ---------------------------------------------------------------------------------- Forja do Eclipse

  rasgo_forja: async (S, ctx) => {
    const w = who(ctx, 'Comandante Rasgo');
    if (S.flag('rasgo2')) return;
    if (!S.flag('rasgo2_falou')) {
      await S.say([
        'VOCÊÊÊ! DE NOVO! Eu sabia! Meu biscoito de hoje tinha o seu formato! Era um sinal!',
        'Desde o Armazém 3, eu treinei. Eu me dediquei. Eu… aumentei minha coleção de lanches para 347!',
        'Biscoito de nata, bolacha recheada, pão de queijo e um sanduíche que já tem nome e personalidade.',
        'E o mais importante: minha pequenininha também treinou! Agora ela pula DOIS centímetros! DOIS!',
        'NINGUÉM passa por mim até a Mestra Nyx! Nem você, nem sua fera, nem o carteiro!',
      ], w);
      S.set('rasgo2_falou');
    } else {
      await S.say('VOLTOU?! Ótimo! Eu comi três sanduíches enquanto esperava. Estou no AUGE da minha forma!', w);
    }
    const r = await S.battle('rasgo2');
    if (r !== 'win') return;
    await S.say([
      'NÃÃÃO! Perdi DE NOVO! (O Comandante Rasgo abraça a fera pequenininha e funga bem alto.)',
      'Tá tudo bem, pequenininha. Você foi incrível. Toma um biscoito. Toma dois. Toma o pacote.',
      'Sabe… a Mestra diz que a gente vai libertar as feras dos domadores. Mas a minha não quer ser libertada.',
      'Ela quer biscoito. E colo. E dormir em cima da minha barriga. Isso é prisão? Não parece prisão.',
      'Esquece o que eu falei. A Mestra está lá no fundo. Ela é séria, mas não é má. Só está triste faz tempo.',
      'Toma, um lanche para a viagem. É uma Superpoção, mas eu guardo na lancheira, então conta como lanche.',
    ], w);
    await S.give('superpocao');
    await blink(S, () => S.set('rasgo2'));
    await S.say('(O Comandante Rasgo saiu marchando, com a lancheira debaixo do braço e um biscoito na boca.)');
  },

  nyx_forja: async (S, ctx) => {
    const w = who(ctx, NYX);
    if (S.flag('eclipse_derrotado')) return;
    S.music('boss');
    if (!S.flag('nyx_falou')) {
      await S.say([
        'Então você é {nome}. A criança que desmontou meu plano, peça por peça.',
        'Ventania. Porto Maré. As Ruínas. Sempre você. E sempre ao lado de {inicial}.',
        'Sente o calor desta forja? Ela já moldou espadas, sinos e panelas. Hoje, ela molda um mundo novo.',
        'Com a energia dos Cristais, as quatro lendárias vão despertar. E toda fera de Elemara será livre.',
        'Livre das orbes. Livre das ordens. Livre de domadores que só querem selos e medalhas.',
        'Eu já vi feras largadas na chuva por perderem uma batalha. Já vi orbes esquecidas no fundo de gavetas.',
        'Por isso eu criei a Ordem do Eclipse. Não por maldade. Por elas.',
      ], w);
      const c = await S.choose('Me diga, {nome}: o que {inicial} é para você?', ['Meu amigo.', 'Minha família.', 'Parceria de aventura.'], w);
      const resp = ['Amigo. Bonito.', 'Família. Bonito.', 'Parceria. Bonito.'][c] || 'Silêncio. Pelo menos é honesto.';
      await S.say([
        `${resp} Mas palavras são fáceis. Todo domador diz isso no começo.`,
        'Então me mostre. Se esse laço for real, ele vai aguentar o fogo desta forja.',
      ], w);
      S.set('nyx_falou');
    } else {
      await S.say(['Você voltou. Teimosia… ou laço? São parecidos de longe.', 'Vamos descobrir de perto.'], w);
    }
    const r = await S.battle('nyx');
    if (r !== 'win') return;
    S.music('temple');
    await S.emote(npcId(ctx, 'nyx'), '…');
    await S.say([
      '…',
      'Eu vi. No meio da batalha, {inicial} olhou para você.',
      'Não com medo. Não por obrigação. Olhou como quem confia. Como quem escolheu estar ali.',
      'Passei anos procurando a prova de que domadores e feras nunca poderiam ser iguais.',
      'E a resposta veio de Vila Aurora, andando ao lado de {inicial}.',
      'O laço não é uma corrente. É uma ponte. E ela só existe quando os dois lados escolhem atravessar.',
      'Alguém me ensinou isso, há muito tempo. Eu… preferi esquecer.',
      'A Ordem do Eclipse termina hoje. Vou devolver a energia dos Cristais aos templos, um por um.',
      'As lendárias vão acordar quando quiserem. Não quando eu mandar. Acho que sempre foi assim.',
    ], w);
    S.sfx('door');
    await S.wait(400);
    await S.say('Nyx…?', IRIS);
    await S.emote('player', '!');
    await S.say('…Mestra Íris.', w);
    await S.say('Você cresceu, menina. Mas continua franzindo a testa do mesmo jeitinho.', IRIS);
    await S.say([
      'Não diga nada. Ainda não. Eu não mereço o seu chá… nem o seu perdão.',
      'Primeiro, vou consertar o que quebrei. Depois… talvez eu bata na sua porta.',
      '{nome}. Cuide bem de {inicial}. E deixe {inicial} cuidar de você também.',
    ], w);
    await blink(S, () => {
      S.set('eclipse_derrotado');
      S.quest('q_eclipse', 'feita');
    });
    await S.say('(A Mestra Nyx saiu pela porta dos fundos. A Forja ficou em silêncio… e, pela primeira vez, morna.)');
  },

  iris_forja: async (S, ctx) => {
    const w = who(ctx, IRIS);
    if (S.flag('iris_forja_visto')) return;
    await S.say([
      'Ah, {nome}! Ou Nomélio? Nomélia? Desculpe, a emoção embaralha os nomes. A idade também.',
      'Você deve estar se perguntando… Sim. A Nyx foi minha aprendiz.',
      'A melhor que eu tive. Ela conversava com as feras como ninguém. Até as minhas plantas gostavam dela.',
      'Um dia, ela viu um domador maltratar uma fera. Ficou furiosa. E eu disse: “calma, toma um chá”.',
      'Chá resolve muita coisa. Mas não aquilo. Eu devia ter escutado mais e servido menos chá.',
      'Ela foi embora naquela mesma noite. Por anos, eu me perguntei onde tinha errado.',
      'Hoje, você mostrou a ela o que eu nunca consegui explicar com palavras.',
      'A raiva dela nasceu de um carinho enorme pelas feras. Agora ela pode transformar isso em cuidado.',
      'E quando ela bater na minha porta, vai ter chá. Do bom. E bolo. E nenhuma bronca. Bom… quase nenhuma.',
      'Chega de choro de velha! Deixa eu dar um trato nessas feras. Elas lutaram tão bonito.',
    ], w);
    await S.heal();
    await S.jingle('heal');
    await S.say([
      'Prontinho. A Guardiã Ígnea vai querer a batalha dela agora. Prepare os ouvidos: ela grita.',
      'E a Mineira Dalva, aqui da cidade, tem uma lanterna. A Estrada Real é escura como bolso de Sombrim.',
      'Eu vou indo. Minhas samambaias ficam carentes quando eu sumo. Até mais, Nomélio!',
      '…{nome}. Eu sei. Brincadeirinha!',
    ], w);
    await blink(S, () => S.set('iris_forja_visto'));
  },

  // ---------------------------------------------------------------------------------- Planalto e Torre

  planalto_veterano: async (S, ctx) => {
    const w = who(ctx, 'Veterano Osvaldo');
    if (S.flag('campeao')) {
      await S.say(['Eu sabia! Eu disse para todo mundo aqui no Planalto: “essa criança vai longe”.', 'Bom, eu disse para as pedras. Mas conta. As pedras concordaram.'], w);
      return;
    }
    if (S.flag('torre4_ok')) {
      await S.say('Você passou do Grão-Mestre?! Minha nossa! Lá no topo só falta… bem, você vai ver. Dizem que é alguém atrasado.', w);
      return;
    }
    if (!S.flag('veterano_falou')) {
      await S.say([
        'Então você chegou ao Planalto dos Mestres. Eu cheguei aqui também, há quarenta anos.',
        'Subi a Torre, perdi para a Mestra Celeste no primeiro andar e nunca mais fui embora. Gostei da vista.',
        'Conselho de veterano: a Torre tem quatro Mestres, um por andar. E lá dentro não tem Posto de Cura.',
        'Encha a bolsa de poções no Posto aqui do lado. E converse com suas feras antes de subir. Elas gostam.',
      ], w);
      S.set('veterano_falou');
      return;
    }
    await S.say(pick([
      'Perdeu lá dentro? Sem vergonha. Cada derrota é um degrau. Eu tenho uma escada inteira!',
      'Hoje cedo passou uma menina por aqui que nem um foguete. Gritava “PLANO 112!”. Nem disse bom dia.',
      'Ventou forte agora há pouco? É a Mestra Celeste treinando. Segura o chapéu.',
      'Eu ainda volto para a Torre um dia. Só falta coragem. E joelho. E feras. Mas falta pouco!',
    ]), w);
  },

  mestra_celeste: async (S, ctx) =>
    mestreTorre(S, ctx, {
      n: 1,
      trainer: 'm_celeste',
      name: 'Mestra Celeste',
      intro: [
        'Boas-vindas à Torre dos Mestres. Sinta o vento que entra pelas janelas… Ele conta histórias.',
        'Sou Celeste, Mestra do primeiro andar. Meu céu é feito de vento e de luz.',
        'Hoje cedo, uma menina passou aqui como um furacão, gritando “Plano 112!”. Venceu. E pediu desculpas pelo atraso.',
        'Até agora não sei atrasada para quê. Ela era a única pessoa na Torre.',
        'Mostre-me, {nome}: suas feras voam alto, ou só pulam bonito?',
      ],
      again: 'O céu sempre dá uma segunda chance. Às vezes uma terceira. Raramente uma quarta. Brincadeira: o céu é generoso.',
      ready: 'Vamos subir juntos às nuvens?',
      notReady: 'Volte quando o seu coração estiver leve como uma pluma. Ou quando tiver mais poções. As duas coisas ajudam.',
      win: ['Ah… que vento bonito o seu. Fazia tempo que ninguém me tirava do chão assim.', 'Suba, {nome}. O Mestre Ferro espera no segundo andar. Ele é duro… por fora.'],
      after: 'O vento lá fora mudou de direção quando você venceu. Até o céu estava torcendo.',
      champ: 'Quem venceu a Torre ainda vem visitar a primeira Mestra? Que gentileza. Hoje o céu está sorrindo.',
    }),

  mestre_ferro: async (S, ctx) =>
    mestreTorre(S, ctx, {
      n: 2,
      trainer: 'm_ferro',
      name: 'Mestre Ferro',
      intro: [
        'ALTO! Postura! Queixo erguido! Ombros para trás! Isso. Agora pode falar comigo.',
        'Sou o Mestre Ferro. Metal é disciplina. Disciplina é metal. Eu sou… muito metal.',
        'Acordo às quatro. Cem flexões. Cem abdominais. Cem carinhos no meu Parafim. Nessa ordem.',
        'Uma menina passou aqui mais cedo. Sem postura nenhuma! Correndo! Despenteada! E venceu. Fiquei arrasado.',
        'Agora quero ver você. Sem moleza!',
      ],
      again: 'Voltou! Bom. Quem cai e levanta tem coração de aço. Quem não levanta tem… cochilo.',
      ready: 'Em posição de batalha? Responda com firmeza!',
      notReady: 'Indisciplina! …Mas tudo bem. Descansar também é treino. Volte em forma.',
      win: ['Hmph. Belo combate. Você tem uma vontade… de ferro.', '…Não estou emocionado. É ferrugem nos olhos. Siga! A Mestra Umbra espera no terceiro andar.'],
      after: 'Continue com a postura reta. E dê carinho para as suas feras todo dia. É uma ordem!',
      champ: '{nome}! Sentido! …Desculpe, força do hábito. Parabéns. Meu Parafim fez um desenho seu. Acho que é você.',
    }),

  mestra_umbra: async (S, ctx) =>
    mestreTorre(S, ctx, {
      n: 3,
      trainer: 'm_umbra',
      name: 'Mestra Umbra',
      intro: [
        '…Atrás de você.',
        'Brincadeira. Estou na sua frente. Mas foi engraçado, não foi? Eu achei.',
        'Sou Umbra, Mestra do terceiro andar. Sombras e venenos. E chá de camomila, mas isso é segredo.',
        'Você passou por Vila Névoa? Então conheceu o Morvan. Fui professora dele.',
        'Ele ainda faz aqueles trocadilhos? …Que pena. Eu tentei de tudo.',
        'Mais cedo passou uma menina dizendo que não tinha medo do escuro. Tremia feito gelatina. Venceu mesmo assim.',
        'Coragem não é não ter medo. É tremer e seguir em frente. Vamos ver a sua.',
      ],
      again: 'De volta… Eu sabia. Estive aqui o tempo todo. Literalmente. Eu não saio daqui.',
      ready: 'Entra na sombra comigo?',
      notReady: 'Tudo bem. As sombras esperam. Elas são ótimas nisso. Quase tão boas quanto eu.',
      win: ['Hm. Você brilhou até no escuro. Isso é raro.', 'O Grão-Mestre Aurélio espera no quarto andar. Ele vai oferecer um biscoito. Aceite. É tradição.'],
      after: '…Atrás de você. Ah, agora você nem pulou. Está ficando bom nisso. Isso me deixa um pouco triste.',
      champ: 'Cuidado. Agora que você manda na Torre, o Morvan vai escrever uma peça sobre você. Eu sinto muito.',
    }),

  grao_mestre: async (S, ctx) =>
    mestreTorre(S, ctx, {
      n: 4,
      trainer: 'm_aurelio',
      name: AURELIO,
      intro: [
        'Ah, finalmente. Sente-se… ah, não tem cadeira. Fique em pé, então. Mas em pé com calma.',
        'Sou Aurélio, o Grão-Mestre. Guardo este andar há tanto tempo que minha almofada já tem o meu formato.',
        'Biscoito? É de nata. Tradição da Torre: quem chega aqui ganha um biscoito antes de perder. Ou de vencer.',
        'Hoje é um dia curioso. Você é a segunda pessoa a chegar aqui. A primeira veio correndo e atrasada.',
        'Ela me venceu. Faz… deixe-me ver… uns cinco minutos. Subiu para o topo dando pulinhos.',
        'Se você me vencer, vai encontrá-la lá em cima. Se não, ganha outro biscoito. Ninguém sai perdendo.',
        'Agora chega de conversa. Mostre-me tudo o que você e suas feras aprenderam pelo caminho.',
      ],
      again: 'De volta! Isso é bom. Desistir é fácil. Voltar é coisa de Mestre. Biscoito?',
      ready: 'Começamos?',
      notReady: 'Sem pressa. A montanha não fica mais baixa porque a gente corre. Volte quando quiser.',
      win: [
        'Ha ha! Magnífico! Fazia anos que eu não perdia duas vezes no mesmo dia!',
        'Você não luta contra as suas feras, nem por cima delas. Luta junto. É isso que a Torre procura.',
        'Deixe-me cuidar do seu time. Ninguém sobe para enfrentar a Campeã com feras cansadas.',
      ],
      onWin: async (S2, w) => {
        await S2.heal();
        await S2.jingle('heal');
        await S2.say('Suba, {nome}. Ela está esperando. Ensaiou um discurso. Duas vezes. Em voz alta. Dava para ouvir daqui.', w);
      },
      after: 'Lá em cima te espera a Campeã. Daqui eu ouço os passos dela: está andando em círculos de tão nervosa.',
      afterExtra: async (S2, w) => {
        if (await S2.ask('Quer que eu cuide das suas feras antes de subir?', w)) {
          await S2.heal();
          await S2.jingle('heal');
          await S2.say('Prontinho. Novinhas em folha. E leve este conselho: respire fundo. Ela também vai respirar.', w);
        } else {
          await S2.say('Confiança! Gosto disso. Boa sorte lá em cima.', w);
        }
      },
      champ: 'Ora, quem manda na Torre veio visitar o velho Aurélio! Biscoito? Agora você ganha dois.',
    }),

  // ---------------------------------------------------------------------------------- O topo e o final

  lia_final: async (S, ctx) => {
    const w = who(ctx, LIA);
    if (S.flag('campeao')) {
      await S.say(pick([
        ['Ex-Campeã Lia, ao seu dispor! Cinco minutos de reinado. Ninguém tira isso de mim!', 'Plano 1-D: revanche. Um dia. Quando você menos esperar. Tipo agora. …Brincadeira. Ainda não.'],
        ['Já completou o Bestiário? Eu tô com MUITAS feras. Não vou dizer quantas. São muitas.', 'Tá bom: não são tantas. Mas o Plano 200 vai resolver isso!'],
        ['Ouvi que as lendárias acordaram. Se você pegar todas antes de mim, eu… eu… fico feliz por você. Argh!'],
      ]), w);
      return;
    }
    if (!S.flag('lia_topo_falou')) {
      await S.say([
        '{nome}!!! Até que enfim! Sabe há quanto tempo eu tô aqui te esperando? CINCO MINUTOS!',
        'Pela primeira vez na vida, eu não me atrasei! Cheguei antes! Pode anotar a data!',
        'E olha bem para mim: Lia, Campeã de Elemara! Faz… (olha o relógio) cinco minutos.',
        'Os cinco minutos mais incríveis da minha vida! Até fiz um discurso. Ensaiei duas vezes. Em voz alta.',
        'Plano 1-A: virar Campeã. Feito! Plano 1-B: você me ver como Campeã. Feito!',
        'E o Plano 1-C… é ganhar de você COMO Campeã. Esse eu planejo desde Vila Aurora.',
        'Lembra? Você com {inicial}, eu com {lia_inicial}, na casa da Íris. Parece que foi ontem.',
        'Eu sempre corri atrás de você. Na saída da vila, na Praia, em Geada, em Névoa…',
        'Hoje é diferente. Hoje é você que vai correr atrás de mim!',
      ], w);
      S.set('lia_topo_falou');
    } else {
      await S.say('Voltou! Eu sabia! Continuo Campeã, viu? Já são… muitos minutos. Tô até me acostumando.', w);
    }
    if (!(await S.ask('Valendo tudo, {nome}! A última batalha! Bora?', w))) {
      await S.say('Tá bom, tá bom. Vai lá se preparar. Eu fico aqui… sendo Campeã. É bem tranquilo, na verdade.', w);
      return;
    }
    const r = await S.battle('lia_final');
    if (r !== 'win') return;

    // ----- depois da batalha
    S.music('temple');
    await S.emote(npcId(ctx, 'lia_topo'), '…');
    await S.say([
      'Eu… perdi.',
      'Perdi a final. Como Campeã. Depois de cinco minutos inteiros de reinado.',
      'Deve ser o reinado mais curto da história de Elemara! Vai sair nos livros! Na parte das curiosidades!',
      '…Sabe o que é engraçado? Eu não tô triste. Tá, um pouquinho. Uns 12%. O Tenente Cinza ia amar essa conta.',
      'Foi a melhor batalha da minha vida. E foi com você. Faz todo o sentido.',
      'Desde pequena eu queria ser a melhor. Mas o legal mesmo foi ter alguém correndo do meu lado.',
      'Obrigada, {nome}. Sério. Agora para de me olhar, senão eu choro. E choro estraga a pose de ex-Campeã.',
    ], w);
    S.sfx('door');
    await S.wait(500);
    await S.say('Ufa… ufa… Cheguei a tempo? Quatro andares! Meus joelhos estão rangendo mais que um Parafim!', IRIS);
    await S.say('Cadê? Cadê? Ai, olha lá! Meu bebê no topo da Torre dos Mestres! Sem casaco! Com esse vento!', MAE);
    await S.say(['Eu anotei tudo! A chance de duas pessoas da mesma vila chegarem ao topo no mesmo dia era de 0,03%!', 'Isso merece um gráfico. Três gráficos! Um deles de pizza!'], TEO);
    await S.say('Tia?! A senhora subiu isso tudo?!', LIA);
    await S.say('Subi, meu amor! Parei só três vezes. Duas para respirar e uma para comprar pastel.', MAE);
    await S.say([
      'Com licença, com licença. Um Grão-Mestre precisa estar presente nessas horas.',
      'Pela tradição da Torre dos Mestres, eu anuncio: o título de Campeão de Elemara agora pertence a {nome}!',
    ], AURELIO);
    await S.jingle('victory');
    S.set('campeao');
    S.quest('q_torre', 'feita');
    S.quest('q_lendas', 'ativa');
    await S.say('E eu fui Campeã por cinco minutos inteiros! Isso também conta! Né? NÉ?', LIA);
    await S.say('Conta, sim. Vou mandar gravar o seu nome numa placa. Pequena. Bem pequena. Mas dourada.', AURELIO);
    await S.say([
      'Ah, {nome}… Nome… Nomélio… Não! Hoje eu acerto: {nome}. Tenho tanto orgulho de você.',
      'Lembro do dia em que você entrou na minha casa, ainda com cara de sono, e conheceu {inicial}.',
      'Vocês cresceram juntos. É isso que a Torre reconhece: não as vitórias, mas o caminho.',
    ], IRIS);
    await S.say('Agora chega de discurso, que eu vou chorar e o rímel é emprestado. Vem cá: abraço coletivo!', MAE);
    await S.say('Espera! Deixa eu arrumar todo mundo para a foto! Lia, mais para a esquerda! {inicial}, olha para cá!', TEO);
    await S.say('Plano 1-D: sair bonita na foto. Esse eu não perco de jeito nenhum!', LIA);
    await S.say('Todo mundo junto! Um, dois, três… XIIIIS!', TEO);
    S.sfx('select');
    await S.fade(true, 600);
    await S.credits();

    // ----- de volta para casa
    await S.warp('aurora_casa', 5, 4, 'up');
    await S.heal();
    S.face('mae', 'down');
    await S.say([
      'Acordou? Você dormiu desde que a gente voltou da Torre! Quase um dia inteiro!',
      'Olha só: a pessoa mais famosa de Elemara, na minha sala, de pijama e com o quarto bagunçado.',
      'Fiz um bolo. E dessa vez o bilhete diz: “É PARA VOCÊ”. Pode comer sem culpa.',
      'Ah! A Íris ligou toda agitada hoje cedo. Disse que quatro feras lendárias acordaram!',
      'Uma na Caverna Eco, uma no Pico Granito, uma nas Ruínas de Âmbar e outra no Pântano Névoa.',
      'São fortes: nível 55, ela disse. Leve muitas Orbes. E um casaco. O casaco fui eu que disse.',
      'Estou muito orgulhosa de você, meu bem. Do primeiro passo até o último andar.',
      'Agora vai. Elemara inteira está te esperando. E o seu quarto também. Arruma ele, por favor?',
    ], MAE);
  },
};
