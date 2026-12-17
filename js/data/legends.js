// Lendas esquecidas: seis feras lendárias que despertam pelo mundo (três com os selos dos templos, três depois da
// Torre) e a lenda criadora, que só aparece para quem encontrou todas as outras dez.
// Cada uma vira uma "pessoa" no mapa (look mon:…) com a fala lenda_<id> (js/world/story/legends.js).

export const OLD_LEGENDS = ['terravox', 'voltempest', 'solarion', 'abismara'];

export const NEW_LEGENDS = [
  {
    id: 'glaciara', name: 'Glaciara', map: 'geada', x: 20, y: 16, dir: 'left', level: 42, bg: 'snow', req: 'selo_geada',
    where: 'Vila Geada', hint: 'Glaciara pousou no canto sudeste de Vila Geada.',
    intro: ['(A neve para de cair no ar, congelada no meio do caminho. Cada floco brilha como uma estrela.)', '(Uma ave feita de cristal de gelo abre as asas devagar. O frio é tão bonito que dói.)'],
    cry: 'KIIII-AAAAHHH!',
    look: '(Glaciara inclina a cabeça e encara {inicial}. Seus olhos refletem a aurora.)',
    wait: '(Glaciara volta a dobrar as asas. Ela pode esperar até a próxima era do gelo.)',
    caught: ['(O vento gelado vira uma brisa fresca e gostosa.)', '(Glaciara aceita viajar com você. A sua respiração sai em forma de estrelinhas.)'],
    won: '(Glaciara se desfaz numa nevasca de brilhos e some no céu. A vila inteira ganha um arco-íris de gelo.)',
    ran: '(Você recua. Glaciara continua ali, imóvel como uma estátua de cristal.)',
  },
  {
    id: 'sylvaria', name: 'Sylvaria', map: 'bosque', x: 16, y: 12, dir: 'down', level: 40, bg: 'forest', req: 'selo_duna',
    where: 'Bosque Sussurrante', hint: 'Sylvaria passeia no meio do Bosque Sussurrante.',
    intro: ['(As árvores do bosque se curvam, todas ao mesmo tempo, como se fizessem uma reverência.)', '(Uma fera de chifres floridos sai de trás dos troncos. Por onde ela passa, nascem flores.)'],
    cry: 'HUUUUUMMMMM…',
    look: '(Sylvaria cheira o ar em volta de {inicial}… e uma florzinha nasce bem na sua frente.)',
    wait: '(Sylvaria volta para entre as árvores. O bosque sussurra: “volte quando estiver pronto”.)',
    caught: ['(O bosque inteiro floresce de uma vez. Pássaros cantam uma música que você nunca ouviu.)', '(Sylvaria encosta o focinho na sua mão. Cheira a primavera.)'],
    won: '(Sylvaria balança a cabeça, satisfeita, e se transforma numa chuva de pétalas.)',
    ran: '(Você recua. Sylvaria continua pastando tranquila, como se nada tivesse acontecido.)',
  },
  {
    id: 'ignivorax', name: 'Ignivorax', map: 'brasa', x: 12, y: 19, dir: 'up', level: 48, bg: 'volcano', req: 'selo_brasa',
    where: 'Cidade Brasa', hint: 'Ignivorax dorme do outro lado da ponte sobre a lava, ao sul de Cidade Brasa.',
    intro: ['(A lava começa a borbulhar mais forte. O chão fica tão quente que suas botas fazem “tsss”.)', '(Um dragão de magma levanta a cabeça do rio de fogo. Fumaça sai do nariz em dois rolinhos.)'],
    cry: 'GRRRRRROOOOOAAAARRR!',
    look: '(Ignivorax boceja. A lava inteira acende. Depois encara {inicial}, curioso.)',
    wait: '(Ignivorax afunda de volta na lava, deixando só os olhos de fora. Ele vai continuar vigiando.)',
    caught: ['(A lava fica calma e morna, quase como uma banheira.)', '(Ignivorax agora viaja com você. Nunca mais vai faltar fogo para cozinhar.)'],
    won: '(Ignivorax solta um rugido que faz o vulcão tossir… e mergulha na lava, em paz.)',
    ran: '(Você recua da ponte. Os olhos de fogo continuam brilhando no meio da lava.)',
  },
  {
    id: 'tsunareth', name: 'Tsunareth', map: 'praia', x: 29, y: 11, dir: 'up', level: 55, bg: 'beach', req: 'campeao', on: '~',
    where: 'Praia Coral', hint: 'Tsunareth salta nas ondas da Praia Coral, a leste.',
    intro: ['(O mar recua de repente, deixando conchas à mostra. Depois volta, alto como uma parede.)', '(Uma fera brilhante salta da onda. Um trovão estoura bem em cima dela.)'],
    cry: 'FSSSHHHH-KRAKOOOM!',
    look: '(Tsunareth gira no ar e cai na água bem na frente de {inicial}, espirrando água em todo mundo.)',
    wait: '(Tsunareth mergulha e some. O mar fica liso como um espelho… por enquanto.)',
    caught: ['(As ondas se acalmam e viram espuma de brincadeira.)', '(Tsunareth agora nada ao seu lado. O mar inteiro parece mais azul.)'],
    won: '(Tsunareth dá um último salto, solta um relâmpago no horizonte e desaparece nas ondas.)',
    ran: '(Você recua para a areia. Lá longe, uma barbatana brilhante continua rodando, esperando.)',
  },
  {
    id: 'umbralis', name: 'Umbralis', map: 'estrada', x: 25, y: 2, dir: 'down', level: 56, bg: 'cave', req: 'campeao',
    where: 'Estrada Real', hint: 'Umbralis vigia um canto escuro no nordeste da Estrada Real.',
    intro: ['(As tochas da sua lanterna tremem. O túnel fica silencioso demais.)', '(Uma armadura vazia flutua na escuridão, segurando uma lâmina de sombra. Atrás da máscara, só fumaça.)'],
    cry: '…………SHHIIIING.',
    look: '(Umbralis aponta a lâmina para {inicial}. É um desafio, não uma ameaça. Você acha.)',
    wait: '(Umbralis abaixa a lâmina e some nas sombras. Os túneis voltam a respirar.)',
    caught: ['(A escuridão do túnel fica mais leve, como se alguém tivesse aberto uma janela.)', '(Umbralis faz uma reverência e se junta a você. Silencioso, mas leal.)'],
    won: '(Umbralis bate a lâmina no chão em sinal de respeito e se dissolve na sombra.)',
    ran: '(Você recua. A máscara continua virada na sua direção, sem piscar.)',
  },
  {
    id: 'aurorael', name: 'Aurorael', map: 'planalto', x: 10, y: 10, dir: 'down', level: 58, bg: 'mountain', req: 'campeao',
    where: 'Planalto dos Mestres', hint: 'Aurorael flutua no oeste do Planalto dos Mestres.',
    intro: ['(O céu do Planalto fica rosa, laranja e dourado de uma vez só, mesmo sendo meio-dia.)', '(Um espírito de luz com asas de aurora desce flutuando. O ar tem cheiro de manhã.)'],
    cry: 'LAAAAAA-AAAAHHHH!',
    look: '(Aurorael rodeia {inicial} três vezes, deixando um rastro de luz colorida.)',
    wait: '(Aurorael sobe de volta para o céu. Amanhã de manhã, ela pinta o céu de novo.)',
    caught: ['(O céu ganha um amanhecer que dura o dia inteiro.)', '(Aurorael pousa no seu ombro. Ela é quentinha como o primeiro sol do dia.)'],
    won: '(Aurorael se abre num leque de cores e vira o nascer do sol mais bonito que você já viu.)',
    ran: '(Você recua. Lá no alto, um brilho rosado continua esperando.)',
  },
];

export const CREATOR = {
  id: 'elemarion', name: 'Elemarion', map: 'aurora', x: 4, y: 9, dir: 'right', level: 65, bg: 'grass',
  where: 'Vila Aurora', hint: 'Elemarion, a lenda criadora, espera por você em Vila Aurora, onde tudo começou.',
  intro: [
    '(O vento para. Os pássaros param. Até a água do lago para de se mexer.)',
    '(Uma luz branca desce do céu bem no meio de Vila Aurora, onde a sua jornada começou.)',
    '(Uma fera majestosa, com juba de estrelas e asas de cristal, olha para você como quem reencontra um velho amigo.)',
  ],
  cry: 'AAAAAAOOOOOOOOOHHHHH…',
  look: '(Elemarion olha para as dez lendas que você encontrou pelo caminho… e depois para {inicial}. Ela sorri. Feras sorriem?)',
  wait: '(Elemarion fecha os olhos. Ela esperou o mundo inteiro nascer. Pode esperar mais um pouquinho.)',
  caught: ['(Uma luz quente se espalha por toda Elemara. Em cada vila, as feras olham para o céu ao mesmo tempo.)', '(A lenda criadora escolheu viajar com você. Não existe domador mais lendário que isso.)'],
  won: '(Elemarion se ergue, abre as asas e vira uma chuva de estrelas que cai sobre o mundo inteiro.)',
  ran: '(Você recua. Elemarion continua ali, paciente como o próprio tempo.)',
};

export const ALL_NEW = [...NEW_LEGENDS, CREATOR];
export const ALL_LEGENDS = [...OLD_LEGENDS, ...NEW_LEGENDS.map((l) => l.id), CREATOR.id];
const flag = (st, k) => !!(st && st.flags && st.flags[k]);
export const creatorReady = (st) => [...OLD_LEGENDS, ...NEW_LEGENDS.map((l) => l.id)].every((k) => flag(st, k));
export const legendAwake = (st, l) => (l.id === CREATOR.id ? creatorReady(st) : flag(st, l.req)) && !flag(st, l.id);
/** Flag ligada quando as dez lendas foram encontradas: faz Elemarion aparecer em Vila Aurora. */
export const CREATOR_FLAG = 'criador_desperto';
