// Falas que se repetem em todo lugar: a Curandeira e o Lojista dos Postos e a máquina do Guarda-Cristal.
export const SCRIPTS = {
  posto_cura: async (S, ctx) => {
    const who = (ctx.npc && ctx.npc.name) || 'Curandeira';
    // a Carta da Anciã Íris para o Curandeiro Tomé (Cidade Ventania)
    if (S.mapId === 'posto_ventania' && S.has('carta') && !S.flag('carta_entregue') && S.hooks.carta_tome) {
      await S.hooks.carta_tome(S, ctx);
      return;
    }
    const greet = [
      'Bem-vindo ao Posto de Cura! Aqui suas feras descansam, tomam um chazinho e voltam novinhas.',
      'Olá, olá! Posto de Cura, às suas ordens. Prometo que a injeção não dói. Nem existe injeção.',
      'Boas-vindas! Feras cansadas entram, feras saltitantes saem. É a nossa especialidade.',
    ];
    const pick = greet[Math.floor(Math.random() * greet.length)];
    const yes = await S.ask(`${pick} Quer que eu cuide das suas feras?`, who);
    if (!yes) {
      await S.say('Tudo bem! Volte quando precisar. A gente deixa a chaleira no fogo.', who);
      return;
    }
    await S.say('Certo! Me empresta suas feras um pouquinho…', who);
    await S.healCenter();
    const bye = [
      'Prontinho! Suas feras estão cheias de energia. Uma até me deu uma lambida de agradecimento.',
      'Pronto! Todas curadas e de barriga cheia. Boa viagem!',
      'Feito! Estão tão bem que uma delas pediu para ficar trabalhando aqui. Eu disse que não.',
    ];
    await S.say(bye[Math.floor(Math.random() * bye.length)], who);
  },

  posto_loja: async (S, ctx) => {
    const who = (ctx.npc && ctx.npc.name) || 'Lojista';
    await S.say('Olá! Bem-vindo à lojinha do Posto. Orbes fresquinhas, poções geladas. Dá uma olhada!', who);
    await S.shop((ctx.npc && ctx.npc.shop) || 'basico');
    await S.say('Volte sempre! Hoje não tem promoção, mas o sorriso é de graça.', who);
  },

  guarda_cristal: async (S) => {
    S.sfx('select');
    await S.say(`${S.name} ligou o Guarda-Cristal. Um cristal azul se acende, zumbindo baixinho.`);
    await S.storage();
  },
};
