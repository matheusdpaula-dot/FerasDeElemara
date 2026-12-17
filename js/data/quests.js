// Missões do diário. desc = o que fazer; done = texto quando concluída. O estado fica em game.state.quests
// (id → 'ativa' | 'feita'). A ordem deste objeto é a ordem em que aparecem no menu.
import { SIDEQUESTS } from './sidequests.js';

export const QUESTS = {
  q_carta: {
    title: 'A carta da Anciã',
    desc: 'Leve a carta da Anciã Íris ao Curandeiro Tomé, no Posto de Cura de Cidade Ventania.',
    done: 'Carta entregue! O Tomé ficou tão feliz que deu Orbes de presente.',
  },
  q_moinho: {
    title: 'O moinho parado',
    desc: 'A Ordem do Eclipse travou o moinho do Seu Zé, em Cidade Ventania. Expulse os invasores!',
    done: 'As pás voltaram a girar e o vento voltou para a cidade.',
  },
  q_flor: {
    title: 'A Flor-da-Lua',
    desc: 'A pequena Nina sonha com uma Flor-da-Lua. Dizem que ela cresce no Bosque Sussurrante.',
    done: 'A Nina ganhou sua flor. E você ganhou um Lumim e uma amiga para sempre!',
  },
  q_farol: {
    title: 'O farol apagado',
    desc: 'O Inventor Pistão perdeu a Engrenagem Antiga do farol. Procure no Armazém 3 de Porto Maré.',
    done: 'O farol brilha de novo e os navios voltaram ao porto. De quebra, você ganhou uma Vara de Pesca!',
  },
  q_cachecol: {
    title: 'O cachecol do Vô Bóris',
    desc: 'O Vô Bóris, de Vila Geada, perdeu seu cachecol de lã lá no Pico Granito.',
    done: 'Vô Bóris está quentinho de novo, e a Nevasma ganhou um novo lar com você.',
  },
  q_amuleto: {
    title: 'O Amuleto de Âmbar',
    desc: 'A Dra. Sálvia, do Oásis Âmbar, procura um amuleto antigo perdido nas Ruínas de Âmbar.',
    done: 'Amuleto devolvido! A Pena Partilha divide a experiência com o time inteiro.',
  },
  q_cartas: {
    title: 'As cartas perdidas',
    desc: 'O Carteiro Ivo perdeu 3 cartas na ventania. Elas caíram na Rota 1, no Bosque Sussurrante e na Praia Coral.',
    done: 'As três cartas chegaram! O Ivo pediu desculpas aos destinatários e deu Orbes Grandes para você.',
  },
  q_pesca: {
    title: 'O desafio da Rita',
    desc: 'A Pescadora Rita duvida que você consiga pescar uma Serpemar. Mostre que ela está errada!',
    done: 'A Rita viu a sua Serpemar e ficou de boca aberta. Pagou a aposta com Elixires!',
  },
  q_tico: {
    title: 'Um calorzinho pro Tico',
    desc: 'O Tico, de Vila Geada, treinou tanto na neve que congelou. Leve uma fera de Fogo no time para ele.',
    done: 'O Tico se esquentou com a sua fera de Fogo e te deu o tesouro dele: uma bolsa de Curas Totais.',
  },
  q_ovo: {
    title: 'O ovo da Capitã',
    desc: 'A Capitã Iara achou um ovo misterioso no navio. Leve-o à Dra. Sálvia, no Oásis Âmbar.',
    done: 'O ovo chocou nas mãos da Dra. Sálvia! Nasceu um Lagartim, e ele achou que você era a mãe.',
  },
  q_cogumelo: {
    title: 'A bola de cristal',
    desc: 'A bola de cristal da Madame Zuleica está nublada. Ela precisa de um Cogumelo Lunar do Pântano Névoa.',
    done: 'A bola de cristal brilhou de novo. A Zuleica fez uma previsão certeira e te deu Reviveres.',
  },
  q_eclipse: {
    title: 'A Ordem do Eclipse',
    desc: 'Descubra o que a Ordem do Eclipse quer com os Cristais Elementais e acabe com esse plano.',
    done: 'A Mestra Nyx desfez a Ordem do Eclipse. Os Cristais estão a salvo!',
  },
  q_selos: {
    title: 'Os seis Selos',
    desc: 'Vença os seis Guardiões de Elemara e junte todos os Selos no seu Cartão.',
    done: 'Seis Selos brilhando no Cartão! A Estrada Real está aberta.',
  },
  q_torre: {
    title: 'A Torre dos Mestres',
    desc: 'Atravesse a Estrada Real, suba a Torre dos Mestres no Planalto e vença quem estiver no topo.',
    done: 'Você chegou ao topo da Torre. Elemara inteira está falando de você!',
  },
  q_bestiario: {
    title: 'Bestiário do Téo',
    desc: 'O Téo dá prêmios a quem capturar 10, 25, 50 e 80 feras diferentes. Volte à Casa da Anciã para buscar.',
    done: 'Todos os prêmios do Téo são seus! Ele já está montando um cartaz com a sua foto.',
  },
  q_veterano: {
    title: 'A revanche do Veterano',
    desc: 'O Veterano Osvaldo, do Planalto, criou coragem e quer lutar contra a pessoa campeã de Elemara.',
    done: 'O Osvaldo perdeu sorrindo. Disse que agora pode se aposentar feliz… e voltar a treinar amanhã.',
  },
  q_lendas: {
    title: 'As quatro lendas',
    desc: 'Terravox, Voltempest, Solarion e Abismara despertaram em algum canto de Elemara. Encontre as quatro!',
    done: 'Você encontrou as quatro lendas. Elemara nunca mais será a mesma!',
  },
  q_lendas2: {
    title: 'Lendas esquecidas',
    desc: 'Seis feras lendárias que ninguém via há séculos estão despertando: Glaciara, Sylvaria, Ignivorax, Tsunareth, Umbralis e Aurorael. Algumas acordam com os selos dos templos, outras só depois da Torre.',
    done: 'Você encontrou as seis lendas esquecidas. Os livros de história vão ter que ser reescritos!',
  },
  q_celeste: {
    title: 'A Liga Celeste',
    desc: 'No Vale Celeste, a leste do Planalto dos Mestres, a Liga Celeste desafia quem já venceu a Torre: três Ases e a Soberana Astra.',
    done: 'Você venceu a Soberana Astra e se tornou a estrela da Liga Celeste!',
  },
  q_cometa: {
    title: 'O Cometa de Cem Anos',
    desc: 'O Cometa de Cem Anos vai passar pelo Vale Celeste, e os Caçadores de Estrelas querem prendê-lo para sempre. Ajude a Lia a impedir!',
    done: 'O cometa passou livre pelo céu do Vale, os Caçadores de Estrelas acabaram e a Lia ganhou a melhor revanche da vida dela. Perdendo.',
  },
  q_criador: {
    title: 'A lenda criadora',
    desc: 'Dizem que quem encontrar as dez lendas de Elemara vai conhecer Elemarion, a fera que criou o mundo. Ela espera onde tudo começou.',
    done: 'Você conheceu Elemarion, a lenda criadora. Não existe domador mais lendário em toda Elemara!',
  },
};

// missões dos lugares (js/data/sidequests.js)
for (const q of SIDEQUESTS) QUESTS[q.id] = { title: q.title, desc: q.desc, done: q.done };
