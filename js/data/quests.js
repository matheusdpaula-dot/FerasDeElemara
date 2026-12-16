// Missões do diário. desc = o que fazer; done = texto quando concluída. O estado fica em game.state.quests
// (id → 'ativa' | 'feita'). A ordem deste objeto é a ordem em que aparecem no menu.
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
  q_lendas: {
    title: 'As quatro lendas',
    desc: 'Terravox, Voltempest, Solarion e Abismara despertaram em algum canto de Elemara. Encontre as quatro!',
    done: 'Você encontrou as quatro lendas. Elemara nunca mais será a mesma!',
  },
};
