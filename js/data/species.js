// As feras de Elemara: 108 criaturas originais em linhas de evolução.
// Cada linha: n (nomes), d (descrições), t (elementos; um par para todas ou um por estágio), plan (forma do corpo),
// pal (cores: principal, sombra, detalhe), f (detalhes do desenho), evo (níveis de evolução), role (estilo de luta).
import { POOLS } from './moves.js';

const LINES = [
  { n: ['Fagulim', 'Fogaréu', 'Pirolobo'], t: ['fogo'], plan: 'quad', pal: ['#f97316', '#c2410c', '#fde68a'], f: ['ears', 'tail', 'flame'], evo: [16, 36], role: 'atk', starter: true, tier: 1.08,
    d: ['Filhote de lobo cuja cauda solta faíscas quando ele fica feliz.', 'Corre pelas rotas deixando um rastro morno de brasas.', 'Dizem que seu uivo acende fogueiras a quilômetros de distância.'] },
  { n: ['Gotinho', 'Marulho', 'Abissauro'], t: ['agua'], plan: 'biped', pal: ['#38bdf8', '#0369a1', '#e0f2fe'], f: ['fins', 'tail'], evo: [16, 36], role: 'esp', starter: true, tier: 1.08,
    d: ['Nasce nas fontes e adora espirrar água em quem passa.', 'Suas barbatanas cortam a correnteza como remos.', 'Senhor das profundezas, ergue ondas com um golpe da cauda.'] },
  { n: ['Brotim', 'Ramagem', 'Florestor'], t: ['planta'], plan: 'plant', pal: ['#4ade80', '#15803d', '#fef08a'], f: ['leaf', 'petals'], evo: [16, 36], role: 'tank', starter: true, tier: 1.08,
    d: ['Carrega um broto na cabeça que sempre vira para o sol.', 'As folhas de suas costas guardam orvalho para os dias secos.', 'Por onde passa, as árvores crescem um pouco mais.'] },
  { n: ['Pipilo', 'Ventarola', 'Tempestral'], t: ['comum', 'vento'], plan: 'bird', pal: ['#d6a26b', '#8b5e34', '#fff7ed'], f: ['crest'], evo: [14, 32], role: 'vel', tier: 0.92,
    d: ['Pássaro pequeno e curioso que canta ao amanhecer.', 'Voa em bandos e aproveita cada brisa para planar.', 'Bate as asas e levanta ventanias capazes de virar barcos.'] },
  { n: ['Roedim', 'Ratazar'], t: ['comum'], plan: 'quad', pal: ['#a78bfa', '#6d28d9', '#f5f3ff'], f: ['ears', 'tail', 'teeth'], evo: [18], role: 'vel', tier: 0.9,
    d: ['Roedor agitado que guarda sementes nas bochechas.', 'Seus dentes roem até pedra quando está com fome.'] },
  { n: ['Larvim', 'Casulão', 'Auróptera'], t: [['planta'], ['planta'], ['planta', 'vento']], plan: ['bug', 'blob', 'bug'], pal: ['#a3e635', '#4d7c0f', '#fef9c3'], f: ['antenna'], evo: [7, 12], role: 'esp', tier: 0.9,
    d: ['Lagartinha que come folhas o dia inteiro.', 'Fica parado dentro do casulo, crescendo em silêncio.', 'Suas asas espalham um pó brilhante que acalma quem vê.'] },
  { n: ['Faiscol', 'Voltúria'], t: ['eletrico'], plan: 'wisp', pal: ['#facc15', '#a16207', '#fefce8'], f: ['bolts', 'antenna'], evo: [26], role: 'esp',
    d: ['Pequena centelha viva que flutua perto de tempestades.', 'Uma nuvem de energia que estala quando alguém se aproxima.'] },
  { n: ['Pedrisco', 'Rochedo', 'Monólito'], t: ['rocha'], plan: 'golem', pal: ['#a8a29e', '#57534e', '#e7e5e4'], f: ['crystal'], evo: [20, 38], role: 'tank',
    d: ['Uma pedrinha que rola sozinha pelas trilhas.', 'Seu corpo pesado afunda o chão a cada passo.', 'Fica imóvel por anos e é confundido com uma montanha.'] },
  { n: ['Barbatim', 'Serpemar'], t: ['agua'], plan: ['fish', 'serpent'], pal: ['#60a5fa', '#1d4ed8', '#fde68a'], f: ['fins'], evo: [30], role: 'atk',
    d: ['Peixe que pula fora da água para pegar insetos.', 'Serpente marinha que protege os recifes com fúria.'] },
  { n: ['Lodim', 'Lodaçal'], t: ['veneno'], plan: 'blob', pal: ['#a855f7', '#6b21a8', '#e9d5ff'], f: ['drops', 'spots'], evo: [28], role: 'tank',
    d: ['Uma gota de lodo que borbulha quando está contente.', 'Mora nos pântanos e derrete o que tenta engoli-lo.'] },
  { n: ['Sombrim', 'Penumbra', 'Eclipsar'], t: ['sombra'], plan: 'wisp', pal: ['#6d5a8c', '#2e1f47', '#c4b5fd'], f: ['smoke', 'horns'], evo: [22, 40], role: 'esp',
    d: ['Aparece nos cantos escuros e some quando alguém acende a luz.', 'Se esconde na sombra das pessoas e imita seus passos.', 'Quando abre os braços, o dia escurece por alguns instantes.'] },
  { n: ['Lumim', 'Lumiel', 'Aurelux'], t: ['luz'], plan: 'wisp', pal: ['#fde68a', '#d97706', '#fffbeb'], f: ['halo', 'stars'], evo: [20, 38], role: 'esp',
    d: ['Uma faísca de luz que segue viajantes perdidos.', 'Seu brilho espanta os pesadelos de quem dorme por perto.', 'Brilha como um pequeno sol e cura feridas com seu calor.'] },
  { n: ['Floquim', 'Geadal', 'Glacior'], t: ['gelo'], plan: 'quad', pal: ['#e0f2fe', '#7dd3fc', '#ffffff'], f: ['ears', 'tail', 'frost'], evo: [22, 40], role: 'esp',
    d: ['Filhote peludo que adora rolar na neve.', 'Seu sopro congela poças em um piscar de olhos.', 'Guardião das geleiras; sua pelagem brilha como cristal.'] },
  { n: ['Parafim', 'Engrenor', 'Titanox'], t: ['metal'], plan: 'golem', pal: ['#cbd5e1', '#64748b', '#fbbf24'], f: ['gears', 'antenna'], evo: [24, 42], role: 'tank',
    d: ['Pequeno ser de metal que range quando anda.', 'As engrenagens do peito giram mais rápido quando ele luta.', 'Uma fortaleza ambulante de aço reluzente.'] },
  { n: ['Cogumim', 'Fungalor'], t: ['planta', 'veneno'], plan: 'plant', pal: ['#f87171', '#991b1b', '#fef3c7'], f: ['spots', 'cap'], evo: [24], role: 'tank',
    d: ['Cogumelo saltitante que solta esporos quando espirra.', 'Seu chapéu enorme espalha um pó que dá sono.'] },
  { n: ['Zefirim', 'Zefiron', 'Celestrix'], t: [['vento'], ['vento'], ['vento', 'luz']], plan: 'serpent', pal: ['#67e8f9', '#0e7490', '#f0fdfa'], f: ['wings', 'crest'], evo: [30, 50], role: 'atk', tier: 1.08,
    d: ['Serpente de nuvem raríssima, vista só em dias de vento.', 'Desliza pelo céu sem bater asas, levada pelas correntes.', 'Rainha dos céus; dizem que sua passagem traz o arco-íris.'] },
  { n: ['Centelhão', 'Trovejante'], t: ['eletrico'], plan: 'quad', pal: ['#fde047', '#1e293b', '#fef9c3'], f: ['mane', 'bolts', 'ears'], evo: [30], role: 'vel',
    d: ['Corre tão rápido que deixa faíscas no chão.', 'Sua juba estala com trovões quando ele ruge.'] },
  { n: ['Chamarim', 'Fornalha'], t: ['fogo'], plan: 'blob', pal: ['#fb923c', '#b91c1c', '#fde047'], f: ['flame', 'drops'], evo: [30], role: 'esp',
    d: ['Bolinha de lava que esquenta as mãos de quem a segura.', 'Seu corpo ferve como um caldeirão de magma.'] },
  { n: ['Coralim', 'Recifor'], t: ['agua', 'rocha'], plan: ['blob', 'golem'], pal: ['#fb7185', '#be123c', '#ffe4e6'], f: ['crystal', 'shell'], evo: [30], role: 'tank',
    d: ['Pedacinho de coral que ganhou vida nas marés.', 'Um recife ambulante onde peixinhos fazem morada.'] },
  { n: ['Cactim', 'Espinhal'], t: ['planta', 'rocha'], plan: 'plant', pal: ['#65a30d', '#365314', '#fda4af'], f: ['spikes', 'petals'], evo: [28], role: 'atk',
    d: ['Cacto pequeno que guarda água para os dias de seca.', 'Seus espinhos disparam como flechas quando é ameaçado.'] },
  { n: ['Escarabim', 'Escarabronze'], t: ['metal'], plan: 'bug', pal: ['#d4a373', '#7c4a1e', '#fde68a'], f: ['horns', 'shell'], evo: [25], role: 'atk',
    d: ['Besouro que empurra pedrinhas brilhantes pelo caminho.', 'Sua carapaça de bronze resiste a qualquer golpe.'] },
  { n: ['Nevim', 'Avalanchor'], t: ['gelo', 'rocha'], plan: 'golem', pal: ['#f1f5f9', '#94a3b8', '#7dd3fc'], f: ['frost', 'crystal'], evo: [32], role: 'tank',
    d: ['Bola de neve teimosa que nunca derrete.', 'Desce as montanhas rolando e arrasta tudo pela frente.'] },
  { n: ['Morceguim', 'Noctívago'], t: ['sombra', 'vento'], plan: 'bird', pal: ['#7c3aed', '#3b0764', '#f472b6'], f: ['ears', 'teeth'], evo: [22], role: 'vel',
    d: ['Dorme de cabeça para baixo e acorda faminto à noite.', 'Voa em silêncio absoluto pelas cavernas mais escuras.'] },
  { n: ['Cobrim', 'Viperal'], t: ['veneno'], plan: 'serpent', pal: ['#84cc16', '#3f6212', '#fde047'], f: ['spots', 'teeth'], evo: [22], role: 'atk',
    d: ['Cobrinha que se enrola nos galhos para tomar sol.', 'Seu olhar paralisa a presa antes da picada.'] },
  { n: ['Pantanito', 'Lodossapo'], t: ['agua', 'veneno'], plan: 'biped', pal: ['#22c55e', '#14532d', '#fef08a'], f: ['spots'], evo: [20], role: 'bal',
    d: ['Sapinho barulhento que coaxa nas noites de chuva.', 'Infla as bochechas e solta jatos de lama tóxica.'] },
  { n: ['Petalim', 'Florália'], t: ['planta', 'luz'], plan: 'wisp', pal: ['#f9a8d4', '#be185d', '#fef9c3'], f: ['petals', 'halo'], evo: [26], role: 'esp',
    d: ['Fadinha de pétala que dança entre as flores.', 'Por onde voa, os jardins florescem fora de época.'] },
  { n: ['Brumim', 'Raposombra'], t: ['sombra', 'fogo'], plan: 'quad', pal: ['#475569', '#1e293b', '#f97316'], f: ['ears', 'tail', 'smoke'], evo: [28], role: 'vel',
    d: ['Raposinha esperta que se esconde em nuvens de fumaça.', 'Sua cauda acende chamas roxas no escuro.'] },
  { n: ['Cascarim', 'Cascudão'], t: ['rocha', 'metal'], plan: 'quad', pal: ['#a16207', '#422006', '#fde68a'], f: ['shell', 'spikes'], evo: [26], role: 'tank',
    d: ['Se enrola como uma bola quando leva um susto.', 'Sua casca de pedra e metal amassa até espadas.'] },
  { n: ['Friozim', 'Pinguelor'], t: ['gelo', 'agua'], plan: 'bird', pal: ['#1e3a8a', '#0f172a', '#f8fafc'], f: ['crest'], evo: [24], role: 'bal',
    d: ['Ave que não voa, mas desliza no gelo de barriga.', 'Mergulha em águas geladas e nada como um torpedo.'] },
  { n: ['Enguim', 'Voltaguia'], t: ['eletrico', 'agua'], plan: 'serpent', pal: ['#0ea5e9', '#0c4a6e', '#facc15'], f: ['fins', 'bolts'], evo: [30], role: 'esp',
    d: ['Enguia que brilha no fundo dos rios à noite.', 'Descarrega raios que iluminam o mar inteiro.'] },
  { n: ['Cristalim', 'Prismor'], t: ['luz', 'rocha'], plan: 'golem', pal: ['#e9d5ff', '#9333ea', '#fef9c3'], f: ['crystal', 'stars'], evo: [34], role: 'esp',
    d: ['Pedra preciosa que guarda a luz do dia.', 'Seu corpo de cristal divide a luz em mil cores.'] },
  { n: ['Elmim', 'Paladúmbrio'], t: ['metal', 'sombra'], plan: 'golem', pal: ['#94a3b8', '#1e293b', '#a78bfa'], f: ['horns', 'mask'], evo: [36], role: 'atk',
    d: ['Elmo vazio que anda sozinho pelas ruínas.', 'Armadura assombrada que jura proteger seu domador.'] },
  { n: ['Plumim', 'Aquilardo'], t: ['vento', 'comum'], plan: 'bird', pal: ['#b45309', '#451a03', '#fef3c7'], f: ['crest'], evo: [26], role: 'atk',
    d: ['Filhote de ave de rapina com olhar afiado.', 'Mergulha do alto das nuvens mais rápido que uma flecha.'] },
  { n: ['Chifrim', 'Taurock'], t: ['comum', 'rocha'], plan: 'quad', pal: ['#78716c', '#292524', '#fef3c7'], f: ['horns', 'mane'], evo: [28], role: 'atk',
    d: ['Bezerrinho teimoso que dá cabeçadas em tudo.', 'Quando avança, nem muralhas o seguram.'] },
  { n: ['Vagalumim', 'Pirilume'], t: ['luz', 'fogo'], plan: 'bug', pal: ['#fde047', '#78350f', '#fb923c'], f: ['antenna', 'stars'], evo: [24], role: 'esp',
    d: ['Inseto de luz que pisca nas noites quentes.', 'Seu brilho dourado guia os viajantes pelo bosque.'] },
  { n: ['Nimbim', 'Nimbalo', 'Cumulor'], t: [['vento', 'agua'], ['vento', 'agua'], ['vento', 'eletrico']], plan: 'blob', pal: ['#f8fafc', '#94a3b8', '#38bdf8'], f: ['cloud', 'drops'], evo: [18, 36], role: 'esp',
    d: ['Nuvenzinha que chora garoa quando fica triste.', 'Paira sobre as plantações e rega tudo com carinho.', 'Uma tempestade inteira com olhos; ruge como trovão.'] },
  { n: ['Cavuquim', 'Cavucão', 'Terremor'], t: ['rocha'], plan: 'quad', pal: ['#92400e', '#451a03', '#fcd34d'], f: ['claws', 'ears'], evo: [20, 38], role: 'atk',
    d: ['Cava túneis tão rápido que some num instante.', 'Suas garras atravessam rochas como se fossem areia.', 'Quando bate as patas, a terra treme por quilômetros.'] },
  { n: ['Medusim', 'Medusalto'], t: ['agua', 'veneno'], plan: 'wisp', pal: ['#f0abfc', '#a21caf', '#e0f2fe'], f: ['drops', 'tentacles'], evo: [27], role: 'esp',
    d: ['Água-viva que flutua levada pelas marés.', 'Seus tentáculos brilham e queimam como urtiga.'] },
  { n: ['Cofrim', 'Cofrão'], t: ['metal', 'sombra'], plan: 'blob', pal: ['#ca8a04', '#713f12', '#fef08a'], f: ['teeth', 'gears'], evo: [30], role: 'tank',
    d: ['Parece um baú de tesouro, mas morde quem tenta abrir.', 'Guarda moedas na barriga e cospe-as nos inimigos.'] },
  { n: ['Lagartim', 'Salamandro', 'Dracoal'], t: [['fogo'], ['fogo'], ['fogo', 'vento']], plan: 'biped', pal: ['#ef4444', '#7f1d1d', '#fde68a'], f: ['tail', 'flame', 'wings3'], evo: [22, 42], role: 'atk', tier: 1.04,
    d: ['Lagartinho que dorme em pedras quentes.', 'Sopra chamas quando defende seu território.', 'Dragão de brasas que voa sobre os vulcões.'] },
  { n: ['Nevasma'], t: ['gelo', 'sombra'], plan: 'wisp', pal: ['#e0e7ff', '#6366f1', '#c7d2fe'], f: ['frost', 'smoke'], role: 'esp',
    d: ['Fantasma das nevascas que sussurra nomes no vento frio.'] },
  { n: ['Sementim', 'Arbustão', 'Carvalhor'], t: [['planta'], ['planta'], ['planta', 'rocha']], plan: 'plant', pal: ['#86efac', '#166534', '#a16207'], f: ['leaf'], evo: [18, 36], role: 'tank',
    d: ['Semente que se planta sozinha onde achar sol.', 'Um arbusto que caminha devagar em busca de água.', 'Árvore ancestral que viu o nascimento das florestas.'] },
  { n: ['Ionim', 'Ionix'], t: ['eletrico', 'luz'], plan: 'wisp', pal: ['#a5f3fc', '#0891b2', '#fef08a'], f: ['bolts', 'stars'], evo: [32], role: 'esp',
    d: ['Esfera de energia que zune como um mosquito.', 'Um núcleo de luz elétrica que nunca para de girar.'] },
  { n: ['Pólenim', 'Toxóptera'], t: ['veneno', 'vento'], plan: 'bug', pal: ['#d946ef', '#701a75', '#fef08a'], f: ['antenna', 'spots'], evo: [24], role: 'esp',
    d: ['Larva fofinha coberta de pólen que dá coceira.', 'Mariposa noturna que espalha um pó venenoso.'] },
  { n: ['Lâminim', 'Aceráguia'], t: ['metal', 'vento'], plan: 'bird', pal: ['#e2e8f0', '#475569', '#ef4444'], f: ['crest', 'blade'], evo: [30], role: 'atk',
    d: ['Filhote com penas que brilham como facas.', 'Suas asas de aço cortam o vento com um assobio.'] },
  { n: ['Solarion'], t: ['fogo', 'luz'], plan: 'quad', pal: ['#fbbf24', '#b45309', '#fff7ed'], f: ['mane', 'halo', 'flame', 'ears'], role: 'leg',
    d: ['Lenda do sol nascente; seu rugido aquece o mundo inteiro.'] },
  { n: ['Abismara'], t: ['agua', 'sombra'], plan: 'serpent', pal: ['#1e3a8a', '#020617', '#22d3ee'], f: ['fins', 'crest', 'horns'], role: 'leg',
    d: ['Dorme no fundo do mar mais escuro e governa as marés.'] },
  { n: ['Terravox'], t: ['rocha', 'planta'], plan: 'golem', pal: ['#65a30d', '#3f2a14', '#facc15'], f: ['crystal', 'leaf'], role: 'leg',
    d: ['O coração da terra; montanhas brotam onde ele pisa.'] },
  { n: ['Voltempest'], t: ['eletrico', 'vento'], plan: 'bird', pal: ['#facc15', '#1e3a8a', '#e0f2fe'], f: ['crest', 'bolts'], role: 'leg',
    d: ['Ave lendária que nasce dos relâmpagos das grandes tempestades.'] },
  // lendas esquecidas (despertam com os selos e depois da Torre) e a lenda criadora
  { n: ['Glaciara'], t: ['gelo', 'luz'], plan: 'bird', pal: ['#bae6fd', '#0369a1', '#f0f9ff'], f: ['crest', 'frost', 'stars'], role: 'leg',
    d: ['Ave de cristal de gelo; onde ela pousa, a neve brilha como estrelas.'] },
  { n: ['Sylvaria'], t: ['planta', 'luz'], plan: 'quad', pal: ['#86efac', '#166534', '#fde68a'], f: ['horns', 'leaf', 'petals', 'stars'], role: 'leg',
    d: ['Guardiã dos bosques antigos. Flores nascem nas pegadas que ela deixa.'] },
  { n: ['Ignivorax'], t: ['fogo', 'rocha'], plan: 'quad', pal: ['#ef4444', '#450a0a', '#fb923c'], f: ['horns', 'spikes', 'flame', 'teeth', 'claws'], role: 'leg',
    d: ['Dragão de magma que dorme sob os vulcões. Seu bocejo acende a lava.'] },
  { n: ['Tsunareth'], t: ['agua', 'eletrico'], plan: 'fish', pal: ['#22d3ee', '#164e63', '#fde047'], f: ['fins', 'crest', 'bolts'], role: 'leg',
    d: ['Rainha das ondas gigantes; cada salto dela solta um trovão no mar.'] },
  { n: ['Umbralis'], t: ['sombra', 'metal'], plan: 'wisp', pal: ['#334155', '#0f172a', '#a78bfa'], f: ['mask', 'blade', 'smoke'], role: 'leg',
    d: ['Cavaleiro de sombra que vigia os túneis esquecidos. Ninguém viu seu rosto.'] },
  { n: ['Aurorael'], t: ['luz', 'vento'], plan: 'wisp', pal: ['#fef3c7', '#d97706', '#f0abfc'], f: ['wings', 'halo', 'stars'], role: 'leg',
    d: ['Espírito do primeiro amanhecer. Pinta o céu de rosa toda manhã.'] },
  { n: ['Elemarion'], t: ['comum', 'luz'], plan: 'quad', pal: ['#f8fafc', '#6366f1', '#facc15'], f: ['mane', 'halo', 'crystal', 'wings', 'stars'], role: 'leg', tier: 1.1,
    d: ['A lenda criadora. Dizem que Elemara inteira nasceu de um sonho dela.'] },
  { n: ['Caudastra'], t: ['luz', 'gelo'], plan: 'wisp', pal: ['#e0f2fe', '#4f46e5', '#fde047'], f: ['tail', 'stars', 'frost', 'crest'], role: 'leg',
    d: ['A fera-cometa. Passa pelo céu do Vale Celeste a cada cem anos e deixa um rastro de gelo brilhante.'] },
];

const ROLE = {
  bal: [1, 1, 1, 1, 1],
  // Especial vale para atacar e para se defender de golpes especiais; por isso quem é 'esp' não ganha tanto nele
  atk: [1.05, 1.4, 1, 0.9, 1.05],
  esp: [1, 0.75, 1, 1.22, 1.03],
  tank: [1.2, 0.95, 1.35, 0.95, 0.6],
  vel: [0.85, 1.1, 0.8, 1.0, 1.45],
  leg: [1.05, 1.05, 1, 1.05, 1],
};
const BST = { 1: [470], 2: [320, 480], 3: [300, 410, 525] };

export function slug(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

function baseStats(name, role, total) {
  const w = ROLE[role] || ROLE.bal;
  const keys = ['hp', 'atk', 'def', 'esp', 'vel'];
  const raw = w.map((x, i) => x * (1 + (hash(name + keys[i]) - 0.5) * 0.12));
  const sum = raw.reduce((a, b) => a + b, 0);
  const out = {};
  keys.forEach((k, i) => (out[k] = Math.max(15, Math.round((raw[i] / sum) * total))));
  return out;
}

import { MOVES } from './moves.js';

const tierOf = (id) => {
  const pw = MOVES[id].pow;
  return pw <= 50 ? 0 : pw <= 75 ? 1 : pw <= 95 ? 2 : 3;
};

function learnset(line, types) {
  const prim = types[0];
  const sec = types[1] && types[1] !== prim ? types[1] : null;
  const pref = line.role === 'esp' ? 'esp' : line.role === 'atk' || line.role === 'tank' ? 'fis' : hash(line.n[0]) < 0.5 ? 'fis' : 'esp';
  const other = pref === 'fis' ? 'esp' : 'fis';
  const seen = new Set();
  // a move of element `el` in power tier `t` (0 fraco … 3 fortíssimo), preferring the line's category
  const pick = (el, cat, t) => {
    const p = POOLS[el];
    if (!p) return null;
    const alt = cat === 'fis' ? 'esp' : 'fis';
    for (let d = 0; d <= 3; d++) {
      for (const tt of d === 0 ? [t] : [t - d, t + d]) {
        if (tt < 0 || tt > 3) continue;
        for (const c of [cat, alt]) {
          const m = (p[c] || []).find((id) => tierOf(id) === tt && !seen.has(id));
          if (m) return m;
        }
      }
    }
    return null;
  };
  const est = (el) => ((POOLS[el] && POOLS[el].est) || []).find((id) => !seen.has(id)) || null;
  const claws = /quad|biped/.test(String(line.plan));
  const plan = [
    [1, () => (claws ? 'arranhao' : 'investida')],
    [1, () => (claws ? 'rugido' : 'encarar')],
    [5, () => pick(prim, pref, 0)],
    [9, () => est(prim) || 'encarar'],
    [13, () => (line.role === 'vel' ? 'corrida' : 'pancada')],
    [17, () => (sec ? pick(sec, pref, 0) || pick(sec, pref, 1) : pick(prim, other, 0) || pick(prim, other, 1))],
    [21, () => pick(prim, pref, 1)],
    [26, () => (line.role === 'atk' ? 'foco' : line.role === 'vel' ? 'ventodecauda' : 'descanso')],
    [30, () => (sec ? pick(sec, pref, 1) : pick(prim, other, 1) || pick(prim, other, 2))],
    [35, () => pick(prim, pref, 2)],
    [41, () => (sec ? pick(sec, pref, 2) : 'esmagar')],
    [47, () => pick(prim, pref, 3)],
    [53, () => (sec ? pick(sec, other, 3) || pick(sec, pref, 3) : 'investidatotal')],
  ];
  const out = [];
  for (const [lv, fn] of plan) {
    const m = fn();
    if (!m || seen.has(m)) continue;
    seen.add(m);
    out.push([lv, m]);
  }
  return out;
}

export const SPECIES = {};
export const SPECIES_LIST = [];

{
  let num = 0;
  LINES.forEach((line, li) => {
    const stages = line.n.length;
    const totals = line.role === 'leg' ? [600] : BST[stages];
    const ids = line.n.map(slug);
    const finalTypes = Array.isArray(line.t[0]) ? line.t[stages - 1] : line.t;
    const learn = learnset(line, Array.isArray(line.t[0]) ? [line.t[0][0], finalTypes[1] || line.t[0][1]].filter(Boolean) : line.t);
    line.n.forEach((name, i) => {
      num++;
      const types = Array.isArray(line.t[0]) ? line.t[i] : line.t;
      const plan = Array.isArray(line.plan) ? line.plan[i] : line.plan;
      const total = Math.round(totals[i] * (line.tier || 1));
      const sp = {
        id: ids[i],
        num,
        name,
        types: [...types],
        plan,
        pal: line.pal,
        feats: line.f.filter((f) => f !== 'wings3' || i === stages - 1).map((f) => (f === 'wings3' ? 'wings' : f)),
        // 0 = filhote … 1 = forma final (usado no tamanho e nos detalhes do desenho)
        growth: line.role === 'leg' ? 1 : stages === 1 ? 0.7 : stages === 2 ? [0.15, 0.85][i] : [0, 0.5, 1][i],
        stages,
        stageIndex: i,
        line: li,
        from: i > 0 ? ids[i - 1] : null,
        evo: i < stages - 1 ? { to: ids[i + 1], level: line.evo[i] } : null,
        base: baseStats(name, line.role, total),
        bst: total,
        catch: line.role === 'leg' ? 8 : stages === 1 ? 60 : [190, 100, 45][stages === 2 ? i * 2 : i],
        xp: Math.round(total * 0.21),
        desc: line.d[i],
        learn,
        starter: !!line.starter && i === 0,
        legendary: line.role === 'leg',
      };
      SPECIES[sp.id] = sp;
      SPECIES_LIST.push(sp);
    });
  });
}

export const STARTERS = SPECIES_LIST.filter((s) => s.starter).map((s) => s.id);
