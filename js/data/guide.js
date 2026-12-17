// Guia das missões: passo a passo de cada missão, o objetivo atual da jornada e a rota até ele
// (qual porta ou saída tomar quando o objetivo fica em outro mapa). Usado pela seta do mapa e pelo menu Missões.
import { MAPS } from '../world/maps.js';
import { LEGEND } from '../art/tiles.js';
import { QUESTS } from './quests.js';
import { TRAINERS } from '../world/trainers.js';
import { SPECIES } from './species.js';
import { ELEMENTS, ELEMENT_IDS, effectiveness } from './elements.js';
import { SIDEQUESTS } from './sidequests.js';
import { ITEMS } from './items.js';
import { ALL_NEW, NEW_LEGENDS, CREATOR, legendAwake } from './legends.js';

const has = (st, item) => (st.bag && st.bag[item] > 0) || false;
const f = (st, id) => !!(st.flags && st.flags[id]);
const nSelos = (st) => ['vento', 'mare', 'geada', 'duna', 'nevoa', 'brasa'].filter((s) => f(st, `selo_${s}`) || (st.selos || []).includes(s)).length;
const caught = (st) => Object.keys(st.caught || {}).length;
const tk = (st, id) => !!(st.taken && st.taken[id]);
const fire = (st) => (st.party || []).some((m) => ((SPECIES[m.species] || {}).types || []).includes('fogo'));

/**
 * Passos. done(st) diz se já foi feito; where = nome do lugar (para o texto); target = { map, npc | x,y }.
 * O texto é o que aparece no menu e no aviso de objetivo.
 */
const S = {
  lab: { text: 'Vá ao laboratório da Anciã Íris, em Vila Aurora, e fale com ela.', where: 'Vila Aurora', done: (st) => f(st, 'iris_explicou') || f(st, 'inicial'), target: { map: 'aurora_lab', npc: 'iris' } },
  inicial: { text: 'Chegue perto da mesa e escolha a sua primeira fera.', where: 'Laboratório da Íris', done: (st) => f(st, 'inicial'), target: { map: 'aurora_lab', x: 2, y: 4 } },
  lia1: { text: 'Saia do laboratório. A Lia quer a primeira batalha!', where: 'Laboratório da Íris', done: (st) => f(st, 'lia1'), target: { map: 'aurora_lab', x: 4, y: 7 } },
  carta: { text: 'Leve a carta ao Curandeiro Tomé, no Posto de Cura de Cidade Ventania (siga para o norte).', where: 'Cidade Ventania', done: (st) => f(st, 'carta_entregue'), target: { map: 'posto_ventania', npc: 'curandeira' } },
  moinho_porta: { text: 'Converse com o recruta do Eclipse na porta do moinho.', where: 'Cidade Ventania', done: (st) => f(st, 'moinho_porta') || f(st, 'moinho_livre'), target: { map: 'ventania', npc: 'recruta_porta' } },
  moinho_livre: { text: 'Entre no moinho e vença o Sargento do Eclipse.', where: 'Moinho', done: (st) => f(st, 'moinho_livre'), target: { map: 'moinho', npc: 'sargento' } },
  selo_vento: { text: 'Desafie a Guardiã Brisa no Templo do Vento (noroeste de Ventania).', where: 'Templo do Vento', done: (st) => f(st, 'selo_vento'), target: { map: 'templo_vento', npc: 'brisa' } },
  lia2: { text: 'Siga pela Praia Coral até Porto Maré. A Lia está esperando no caminho!', where: 'Praia Coral', done: (st) => f(st, 'lia2'), target: { map: 'praia', x: 24, y: 7 } },
  armazem_porta: { text: 'Em Porto Maré, fale com o recruta na porta do Armazém 3.', where: 'Porto Maré', done: (st) => f(st, 'armazem_porta') || f(st, 'engrenagem_ok'), target: { map: 'porto', npc: 'recruta_arm' } },
  engrenagem: { text: 'Dentro do Armazém 3, vença o Comandante Rasgo e pegue a Engrenagem Antiga.', where: 'Armazém 3', done: (st) => f(st, 'engrenagem_ok'), target: { map: 'armazem', npc: 'rasgo' } },
  farol: { text: 'Leve a Engrenagem ao Inventor Pistão, no farol.', where: 'Farol', done: (st) => f(st, 'farol_ok'), target: { map: 'farol', npc: 'pistao' } },
  selo_mare: { text: 'Desafie a Guardiã Marina no Templo da Maré.', where: 'Templo da Maré', done: (st) => f(st, 'selo_mare'), target: { map: 'templo_agua', npc: 'marina' } },
  lia3: { text: 'Atravesse a Caverna Eco e o Pico Granito até Vila Geada. A Lia vai aparecer!', where: 'Vila Geada', done: (st) => f(st, 'lia3'), target: { map: 'geada', x: 11, y: 16 } },
  selo_geada: { text: 'Desafie o Guardião Hélio no Templo da Geada (noroeste da vila).', where: 'Templo da Geada', done: (st) => f(st, 'selo_geada'), target: { map: 'templo_gelo', npc: 'helio' } },
  ruinas: { text: 'Atravesse o Deserto Âmbar até as Ruínas e enfrente a Ordem do Eclipse.', where: 'Ruínas de Âmbar', done: (st) => f(st, 'ruinas_ok'), target: { map: 'ruinas', npc: 'cinza' } },
  duna_volta: { text: 'Fale com a Guardiã Duna, que estava presa nas Ruínas.', where: 'Ruínas de Âmbar', done: (st) => f(st, 'duna_volta'), target: { map: 'ruinas', npc: 'duna_ruinas' } },
  selo_duna: { text: 'Volte ao Oásis e desafie a Guardiã Duna no Templo da Rocha.', where: 'Templo da Rocha', done: (st) => f(st, 'selo_duna'), target: { map: 'templo_rocha', npc: 'duna' } },
  lia4: { text: 'Siga ao sul do Oásis, pelo Pântano Névoa, até Vila Névoa. A Lia tem novidades.', where: 'Vila Névoa', done: (st) => f(st, 'lia4'), target: { map: 'nevoa', x: 11, y: 1 } },
  selo_nevoa: { text: 'Desafie o Guardião Morvan no Templo da Névoa.', where: 'Templo da Névoa', done: (st) => f(st, 'selo_nevoa'), target: { map: 'templo_sombra', npc: 'morvan' } },
  forja_porta: { text: 'Em Cidade Brasa, passe pelo recruta na porta da Forja.', where: 'Cidade Brasa', done: (st) => f(st, 'forja_porta') || f(st, 'rasgo2'), target: { map: 'brasa', npc: 'recruta_forja' } },
  rasgo2: { text: 'Dentro da Forja, vença o Comandante Rasgo de novo.', where: 'Forja', done: (st) => f(st, 'rasgo2'), target: { map: 'forja', npc: 'rasgo_forja' } },
  nyx: { text: 'Enfrente a Mestra Nyx, chefe da Ordem do Eclipse, no fundo da Forja.', where: 'Forja', done: (st) => f(st, 'eclipse_derrotado'), target: { map: 'forja', npc: 'nyx' } },
  selo_brasa: { text: 'Desafie a Guardiã Ígnea no Templo do Fogo.', where: 'Templo do Fogo', done: (st) => f(st, 'selo_brasa'), target: { map: 'templo_fogo', npc: 'ignea' } },
  passe: { text: 'Com os seis Selos, fale com o guarda da Estrada Real, no oeste de Cidade Brasa.', where: 'Cidade Brasa', done: (st) => f(st, 'torre_liberada'), target: { map: 'brasa', npc: 'guarda_b' } },
  lanterna: { text: 'Peça a lanterna para a Mineira Dalva, na casa dela em Cidade Brasa. A estrada é escura!', where: 'Cidade Brasa', done: (st) => has(st, 'lanterna') || f(st, 'dalva_lanterna'), target: { map: 'casa_dalva', npc: 'dalva' } },
  torre1: { text: 'Suba a Torre dos Mestres e vença a Mestra Celeste (1º andar).', where: 'Torre dos Mestres', done: (st) => f(st, 'torre1_ok'), target: { map: 'torre1', npc: 'mestre' } },
  torre2: { text: 'Vença o Mestre Ferro (2º andar).', where: 'Torre dos Mestres', done: (st) => f(st, 'torre2_ok'), target: { map: 'torre2', npc: 'mestre' } },
  torre3: { text: 'Vença a Mestra Umbra (3º andar).', where: 'Torre dos Mestres', done: (st) => f(st, 'torre3_ok'), target: { map: 'torre3', npc: 'mestre' } },
  torre4: { text: 'Vença o Grão-Mestre Aurélio (4º andar).', where: 'Torre dos Mestres', done: (st) => f(st, 'torre4_ok'), target: { map: 'torre4', npc: 'mestre' } },
  topo: { text: 'Chegue ao topo da Torre. Quem será que está lá?', where: 'Topo da Torre', done: (st) => f(st, 'campeao'), target: { map: 'torre5', npc: 'lia_topo' } },
  // missões paralelas
  flor_pegar: { text: 'Ache a Flor-da-Lua no canto sudoeste do Bosque Sussurrante.', where: 'Bosque Sussurrante', done: (st) => has(st, 'flordalua') || f(st, 'flor_entregue'), target: { map: 'bosque', x: 4, y: 18 } },
  flor_dar: { text: 'Leve a Flor-da-Lua para a Nina, em Cidade Ventania.', where: 'Cidade Ventania', done: (st) => f(st, 'flor_entregue'), target: { map: 'ventania', npc: 'nina' } },
  cachecol_pegar: { text: 'Ache o cachecol do Vô Bóris no Pico Granito (lado oeste).', where: 'Pico Granito', done: (st) => has(st, 'cachecol') || f(st, 'cachecol_entregue'), target: { map: 'pico', x: 5, y: 7 } },
  cachecol_dar: { text: 'Devolva o cachecol ao Vô Bóris, na casa dele em Vila Geada.', where: 'Vila Geada', done: (st) => f(st, 'cachecol_entregue'), target: { map: 'casa_boris', npc: 'boris' } },
  amuleto_pegar: { text: 'Ache o Amuleto de Âmbar no lado oeste das Ruínas de Âmbar.', where: 'Ruínas de Âmbar', done: (st) => has(st, 'amuleto') || f(st, 'amuleto_entregue'), target: { map: 'ruinas', x: 2, y: 10 } },
  amuleto_dar: { text: 'Leve o amuleto para a Dra. Sálvia, na casa dela no Oásis Âmbar.', where: 'Oásis Âmbar', done: (st) => f(st, 'amuleto_entregue'), target: { map: 'casa_salvia', npc: 'salvia' } },
  cartas_falar: { text: 'Fale com o Carteiro Ivo, no Posto de Cura de Cidade Ventania.', where: 'Cidade Ventania', done: (st) => f(st, 'cartas_pedidas'), target: { map: 'posto_ventania', npc: 'carteiro' } },
  carta1: { text: 'Ache a carta perdida na Rota 1 (perto da saída sul, à direita).', where: 'Rota 1', done: (st) => tk(st, 'carta_p1') || f(st, 'cartas_entregues'), target: { map: 'rota1', x: 17, y: 26 } },
  carta2: { text: 'Ache a carta perdida no canto sudeste do Bosque Sussurrante.', where: 'Bosque Sussurrante', done: (st) => tk(st, 'carta_p2') || f(st, 'cartas_entregues'), target: { map: 'bosque', x: 23, y: 20 } },
  carta3: { text: 'Ache a carta perdida na areia da Praia Coral, do lado leste.', where: 'Praia Coral', done: (st) => tk(st, 'carta_p3') || f(st, 'cartas_entregues'), target: { map: 'praia', x: 35, y: 12 } },
  cartas_dar: { text: 'Leve as três cartas de volta ao Carteiro Ivo, em Ventania.', where: 'Cidade Ventania', done: (st) => f(st, 'cartas_entregues'), target: { map: 'posto_ventania', npc: 'carteiro' } },
  pesca_pegar: { text: 'Pesque e capture uma Serpemar. Ela aparece na água funda da Praia Coral e do Porto Maré.', where: 'Praia Coral', done: (st) => !!(st.caught && st.caught.serpemar) || f(st, 'rita_desafio_ok'), target: { map: 'praia', x: 33, y: 12 } },
  pesca_dar: { text: 'Mostre a sua Serpemar para a Pescadora Rita, no cais de Porto Maré.', where: 'Porto Maré', done: (st) => f(st, 'rita_desafio_ok'), target: { map: 'porto', npc: 'pescadora' } },
  tico_fogo: { text: 'Tenha uma fera do tipo Fogo no seu time.', where: 'seu time', done: (st) => fire(st) || f(st, 'tico_aquecido'), target: { map: 'geada', npc: 'crianca_g' } },
  tico_dar: { text: 'Leve a fera de Fogo até o Tico, em Vila Geada, para ele se esquentar.', where: 'Vila Geada', done: (st) => f(st, 'tico_aquecido'), target: { map: 'geada', npc: 'crianca_g' } },
  ovo_pegar: { text: 'Fale com a Capitã Iara, na casa dela em Porto Maré.', where: 'Porto Maré', done: (st) => f(st, 'ovo_pedido'), target: { map: 'casa_marinheiro', npc: 'capitao' } },
  ovo_dar: { text: 'Leve o Ovo Misterioso à Dra. Sálvia, na casa dela no Oásis Âmbar.', where: 'Oásis Âmbar', done: (st) => f(st, 'ovo_chocado'), target: { map: 'casa_salvia', npc: 'salvia' } },
  cogumelo_pegar: { text: 'Ache o Cogumelo Lunar no Pântano Névoa, perto da saída sul.', where: 'Pântano Névoa', done: (st) => has(st, 'cogumelo') || f(st, 'zuleica_cogumelo_ok'), target: { map: 'pantano', x: 8, y: 31 } },
  cogumelo_dar: { text: 'Leve o Cogumelo Lunar à Madame Zuleica, em Vila Névoa.', where: 'Vila Névoa', done: (st) => f(st, 'zuleica_cogumelo_ok'), target: { map: 'casa_n1', npc: 'zuleica' } },
  veterano: { text: 'Vença o Veterano Osvaldo, no Planalto dos Mestres.', where: 'Planalto dos Mestres', done: (st) => f(st, 'osvaldo_vencido'), target: { map: 'planalto', npc: 'veterano' } },
  terravox: { text: 'Terravox dorme no fundo da Caverna Eco (canto leste).', where: 'Caverna Eco', done: (st) => f(st, 'terravox'), target: { map: 'caverna', npc: 'terravox' } },
  voltempest: { text: 'Voltempest ronda o leste do Pico Granito.', where: 'Pico Granito', done: (st) => f(st, 'voltempest'), target: { map: 'pico', npc: 'voltempest' } },
  solarion: { text: 'Solarion brilha no alto das Ruínas de Âmbar.', where: 'Ruínas de Âmbar', done: (st) => f(st, 'solarion'), target: { map: 'ruinas', npc: 'solarion' } },
  abismara: { text: 'Abismara se esconde no sul do Pântano Névoa.', where: 'Pântano Névoa', done: (st) => f(st, 'abismara'), target: { map: 'pantano', npc: 'abismara' } },
};
const beat = (st, id) => f(st, `${id}_ok`) || !!(st.defeated && st.defeated[id]);
Object.assign(S, {
  vale: { text: 'Vá até o Vale Celeste: a trilha fica a leste do Planalto dos Mestres.', where: 'Trilha das Nuvens', done: (st) => f(st, 'vale_visto'), target: { map: 'trilha_celeste', x: 3, y: 6 } },
  as_verdana: { text: 'Desafie a Ás Verdana, na clareira oeste da Floresta Anciã (norte da Vila Celeste).', where: 'Floresta Anciã', done: (st) => beat(st, 'as_verdana'), target: { map: 'floresta_ancia', npc: 'verdana' } },
  as_boreas: { text: 'Atravesse a Gruta de Cristal e desafie o Ás Bóreas no topo do Cume da Aurora.', where: 'Cume da Aurora', done: (st) => beat(st, 'as_boreas'), target: { map: 'cume_aurora', npc: 'boreas' } },
  as_maris: { text: 'Desafie a Ás Maris na ponta do píer da Costa Estelar (leste da Vila Celeste).', where: 'Costa Estelar', done: (st) => beat(st, 'as_maris'), target: { map: 'costa_estelar', npc: 'maris' } },
  as_astra: { text: 'Enfrente a Soberana Astra na Arena Celeste, na Cidade Áurea.', where: 'Arena Celeste', done: (st) => beat(st, 'as_astra'), target: { map: 'arena_celeste', npc: 'astra' } },
});
Object.assign(S, {
  cometa_lia: { text: 'A Lia chegou ao Vale! Fale com ela na praça da Vila Celeste.', where: 'Vila Celeste', done: (st) => f(st, 'cometa_lia'), target: { map: 'vila_celeste', npc: 'lia_vale' } },
  cometa_gruta: { text: 'Expulse os Caçadores de Estrelas da Gruta de Cristal (fundo da Floresta Anciã) e vença o Capitão Pólux.', where: 'Gruta de Cristal', done: (st) => f(st, 'cometa_gruta'), target: { map: 'gruta_cristal', npc: 'polux' } },
  cometa_vega: { text: 'Impeça a Comandante Vega no topo do Cume da Aurora, antes que o cometa chegue!', where: 'Cume da Aurora', done: (st) => f(st, 'cometa_vega'), target: { map: 'cume_aurora', npc: 'vega' } },
  caudastra: { text: 'Caudastra, a fera-cometa, pousou no lago de gelo do Cume da Aurora. Vá até ela.', where: 'Cume da Aurora', done: (st) => f(st, 'caudastra'), target: { map: 'cume_aurora', npc: 'caudastra' } },
  lia_aurea: { text: 'A Lia espera você na praça da Cidade Áurea para a revanche.', where: 'Cidade Áurea', done: (st) => f(st, 'cometa_fim'), target: { map: 'cidade_aurea', npc: 'lia_aurea' } },
});
const LIGA = ['vale', 'as_verdana', 'as_boreas', 'as_maris', 'as_astra'];
const COMETA = ['cometa_lia', 'cometa_gruta', 'cometa_vega', 'caudastra', 'lia_aurea'];
// ordem da seta no Vale: história e Liga entrelaçadas, como o caminho pelo mapa
const VALE = ['vale', 'cometa_lia', 'as_verdana', 'cometa_gruta', 'as_boreas', 'cometa_vega', 'caudastra', 'as_maris', 'as_astra', 'lia_aurea'];
for (const l of ALL_NEW) S[l.id] = { text: l.hint, where: l.where, done: (st) => f(st, l.id), target: { map: l.map, npc: l.id } };

// ------------------------------------------------------------------ passos das missões dos lugares
/** “no canto nordeste”, “no lado sul”, “no meio”… de um ponto do mapa. */
function spot(mapId, x, y) {
  const m = MAPS[mapId];
  const v = y < m.h / 3 ? 'norte' : y >= (m.h * 2) / 3 ? 'sul' : '';
  const h = x < m.w / 3 ? 'oeste' : x >= (m.w * 2) / 3 ? 'leste' : '';
  if (v && h) return `no canto ${v === 'norte' ? 'nor' : 'sud'}${h}`;
  if (v || h) return `no lado ${v || h}`;
  return 'no meio';
}
const SQ_STEPS = {};
for (const q of SIDEQUESTS) {
  const place = MAPS[q.map].name;
  const on = (st) => f(st, `${q.id}_on`);
  const ok = (st) => f(st, `${q.id}_ok`);
  const giver = { map: q.map, npc: q.id };
  const list = [];
  const add = (key, text, where, done, target) => {
    S[key] = { text, where, done, target };
    list.push(key);
  };
  add(`${q.id}_falar`, `Fale com ${q.npc.name}, ${spot(q.map, q.npc.x, q.npc.y)} de ${place}.`, place, (st) => on(st) || ok(st), giver);
  const item = q.item && ITEMS[q.item] ? ITEMS[q.item].name : '';
  const sp = q.species && SPECIES[q.species] ? SPECIES[q.species].name : '';
  if (q.kind === 'fetch') {
    const im = q.atMap || q.map;
    add(`${q.id}_achar`, `Ache: ${item}, ${spot(im, q.at[0], q.at[1])} de ${MAPS[im].name}.`, MAPS[im].name, (st) => has(st, q.item) || tk(st, q.item) || ok(st), { map: im, x: q.at[0], y: q.at[1] });
  } else if (q.kind === 'catch') {
    add(`${q.id}_pegar`, `Capture um ${sp}. ${q.wait[0]}`, place, (st) => !!(st.caught && st.caught[q.species]) || ok(st), giver);
  } else if (q.kind === 'show') {
    add(`${q.id}_tipo`, `Tenha uma fera do tipo ${ELEMENTS[q.el].name} no seu time.`, 'seu time', (st) => ok(st) || (st.party || []).some((m) => ((SPECIES[m.species] || {}).types || []).includes(q.el)), giver);
  } else if (q.kind === 'level') {
    add(`${q.id}_nivel`, `Treine uma fera do time até o nível ${q.level}.`, 'seu time', (st) => ok(st) || (st.party || []).some((m) => m.level >= q.level), giver);
  } else if (q.kind === 'count') {
    add(`${q.id}_feras`, `Capture ${q.count} feras diferentes (você tem ${'{n}'}).`, 'Bestiário', (st) => ok(st) || caught(st) >= q.count, giver);
  } else if (q.kind === 'deliver') {
    add(`${q.id}_levar`, `Leve: ${item} para ${q.to.name}, ${q.to.where}.`, MAPS[q.to.map].name, ok, { map: q.to.map, npc: q.to.npc });
  }
  if (q.kind === 'battle') add(`${q.id}_lutar`, `Vença ${q.npc.name} numa batalha.`, place, ok, giver);
  else if (q.kind !== 'deliver') add(`${q.id}_voltar`, `Volte e fale com ${q.npc.name}, em ${place}.`, place, ok, giver);
  SQ_STEPS[q.id] = list;
}

export const GUIDE_STEPS = S;

/** Chefe que espera em cada passo (para a dica de elemento no menu). */
const BOSS_OF = { moinho_livre: 'mo_sargento', selo_vento: 'g_brisa', lia2: 'lia2', engrenagem: 'rasgo1', selo_mare: 'g_marina', lia3: 'lia3', selo_geada: 'g_helio', ruinas: 'cinza', selo_duna: 'g_duna', lia4: 'lia4', selo_nevoa: 'g_morvan', rasgo2: 'rasgo2', nyx: 'nyx', selo_brasa: 'g_ignea', torre1: 'm_celeste', torre2: 'm_ferro', torre3: 'm_umbra', torre4: 'm_aurelio', topo: 'lia_final' };
for (const [k, t] of Object.entries(BOSS_OF)) if (S[k]) S[k].boss = t;

const elName = (e) => (ELEMENTS[e] ? ELEMENTS[e].name : e);
const list = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}`);

/** Dica de batalha calculada do time do chefe: elementos dele, o que funciona e o nível mais alto. */
export function bossTip(trainerId, liaStarter) {
  const t = TRAINERS[trainerId];
  if (!t) return '';
  const types = t.team.map(([sp]) => {
    const id = sp === '@lia' ? liaStarter || 'gotinho' : sp;
    return (SPECIES[id] && SPECIES[id].types) || [];
  });
  const count = {};
  for (const ts of types) for (const e of ts) count[e] = (count[e] || 0) + 1;
  const main = Object.entries(count).sort((a, b) => b[1] - a[1]).filter(([, n], i) => i === 0 || n >= 2).map(([e]) => elName(e)).slice(0, 3);
  // elementos que acertam bem a maior parte do time (média do multiplicador)
  const good = ELEMENT_IDS.map((e) => [e, types.reduce((a, ts) => a + effectiveness(e, ts), 0) / types.length]).filter(([, v]) => v >= 1.3).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e]) => elName(e));
  const top = Math.max(...t.team.map(([, l]) => l));
  let tip = `Feras de ${list(main)}, até o nível ${top}.`;
  if (good.length) tip += ` Golpes do tipo ${list(good)} funcionam bem.`;
  return tip;
}

const WAKE = { selo_geada: 'do Selo da Geada', selo_duna: 'do Selo da Duna', selo_brasa: 'do Selo da Brasa', campeao: 'de vencer a Torre' };

/** Lendas esquecidas: as despertas primeiro (com seta); as que ainda dormem dizem quando acordam (sem seta). */
function legendSteps(st) {
  const awake = (l) => f(st, l.req) || f(st, l.id);
  const step = (l) =>
    awake(l)
      ? { key: l.id, ...S[l.id] }
      : { key: l.id, text: `💤 ${l.name} ainda dorme. Desperta depois ${WAKE[l.req] || 'de avançar na jornada'}.`, where: l.where, done: (s) => f(s, l.id), target: null };
  return [...NEW_LEGENDS.filter(awake), ...NEW_LEGENDS.filter((l) => !awake(l))].map(step);
}

/** A jornada principal, em ordem. */
const MAIN = ['lab', 'inicial', 'lia1', 'carta', 'moinho_porta', 'moinho_livre', 'selo_vento', 'lia2', 'armazem_porta', 'engrenagem', 'farol', 'selo_mare', 'lia3', 'selo_geada', 'ruinas', 'duna_volta', 'selo_duna', 'lia4', 'selo_nevoa', 'forja_porta', 'rasgo2', 'nyx', 'selo_brasa', 'passe', 'lanterna', 'torre1', 'torre2', 'torre3', 'torre4', 'topo'];

const BEST = [10, 25, 50, 80];

/** Passos de cada missão: lista de { text, done, target? }. */
export function questSteps(id, st) {
  const pick = (...keys) => keys.map((k) => ({ key: k, ...S[k] }));
  switch (id) {
    case 'q_carta': return pick('carta');
    case 'q_moinho': return pick('moinho_porta', 'moinho_livre');
    case 'q_flor': return pick('flor_pegar', 'flor_dar');
    case 'q_farol': return pick('armazem_porta', 'engrenagem', 'farol');
    case 'q_cachecol': return pick('cachecol_pegar', 'cachecol_dar');
    case 'q_amuleto': return pick('amuleto_pegar', 'amuleto_dar');
    case 'q_eclipse': return pick('selo_nevoa', 'forja_porta', 'rasgo2', 'nyx');
    case 'q_selos': return pick('selo_vento', 'selo_mare', 'selo_geada', 'selo_duna', 'selo_nevoa', 'selo_brasa');
    case 'q_torre': return pick('lanterna', 'torre1', 'torre2', 'torre3', 'torre4', 'topo');
    case 'q_lendas': return pick('terravox', 'voltempest', 'solarion', 'abismara');
    case 'q_lendas2': return legendSteps(st);
    case 'q_criador': return pick(CREATOR.id);
    case 'q_celeste': return pick(...LIGA);
    case 'q_cometa': return pick(...COMETA);
    case 'q_cartas': return pick('cartas_falar', 'carta1', 'carta2', 'carta3', 'cartas_dar');
    case 'q_pesca': return pick('pesca_pegar', 'pesca_dar');
    case 'q_tico': return pick('tico_fogo', 'tico_dar');
    case 'q_ovo': return pick('ovo_pegar', 'ovo_dar');
    case 'q_cogumelo': return pick('cogumelo_pegar', 'cogumelo_dar');
    case 'q_veterano': return pick('veterano');
    case 'q_bestiario':
      return BEST.map((n) => {
        const ready = caught(st) >= n;
        return {
          key: `best${n}`,
          text: ready ? `Você já tem ${n} feras! Volte ao laboratório e fale com o Téo para ganhar o prêmio.` : `Capture ${n} feras diferentes (você tem ${caught(st)}). Use Orbes na grama alta, na água e nas cavernas.`,
          where: 'Laboratório da Íris',
          done: (s) => f(s, `bestiario_${n}`),
          target: ready ? { map: 'aurora_lab', npc: 'teo' } : null,
        };
      });
    default:
      if (SQ_STEPS[id]) {
        return SQ_STEPS[id].map((k) => ({ key: k, ...S[k], text: S[k].text.replace('{n}', caught(st)) }));
      }
      return [];
  }
}

/** Próximo passo da jornada principal (ou null se a história acabou). */
export function mainObjective(st) {
  if (!st) return null;
  for (const k of MAIN) if (!S[k].done(st)) return { key: k, quest: 'principal', ...S[k] };
  // depois da Torre: lendas que faltam
  for (const k of ['terravox', 'voltempest', 'solarion', 'abismara']) if (!S[k].done(st)) return { key: k, quest: 'q_lendas', ...S[k] };
  // o Vale Celeste e a Liga Celeste
  for (const k of VALE) if (!S[k].done(st)) return { key: k, quest: LIGA.includes(k) ? 'q_celeste' : 'q_cometa', ...S[k] };
  // lendas esquecidas que já despertaram e, por fim, a lenda criadora
  for (const l of ALL_NEW) if (legendAwake(st, l)) return { key: l.id, quest: l.id === CREATOR.id ? 'q_criador' : 'q_lendas2', ...S[l.id] };
  return null;
}

/** Passos da jornada principal para o menu (feitos + o atual + o próximo). */
export function mainSteps(st) {
  const out = [];
  let i = MAIN.findIndex((k) => !S[k].done(st));
  if (i < 0) i = MAIN.length;
  const from = Math.max(0, i);
  for (let j = from; j < Math.min(MAIN.length, i + 2); j++) out.push({ key: MAIN[j], ...S[MAIN[j]] });
  return { steps: out, index: i, total: MAIN.length };
}

/** Objetivo que a seta segue: a missão escolhida no menu (se ainda tiver passo com alvo) ou a jornada. */
export function currentObjective(st) {
  if (!st) return null;
  const tr = st.track;
  if (tr && tr !== 'principal' && st.quests && st.quests[tr] === 'ativa') {
    const step = questSteps(tr, st).find((s) => !s.done(st));
    if (step && step.target) return { quest: tr, ...step };
  }
  return mainObjective(st);
}

export const questTitle = (id) => (id === 'principal' ? 'Jornada principal' : (QUESTS[id] && QUESTS[id].title) || id);

// ------------------------------------------------------------------------------------------------ rota

const SIDES = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };

function openings(m, side) {
  const out = [];
  const ok = (x, y) => {
    const ch = m.rows[y] && m.rows[y][x];
    return ch && LEGEND[ch] && LEGEND[ch].walk;
  };
  if (side === 'n' || side === 's') {
    const y = side === 'n' ? 0 : m.h - 1;
    for (let x = 0; x < m.w; x++) if (ok(x, y)) out.push({ x, y });
  } else {
    const x = side === 'w' ? 0 : m.w - 1;
    for (let y = 0; y < m.h; y++) if (ok(x, y)) out.push({ x, y });
  }
  return out;
}

/** Saídas de um mapa: [{ to, x, y, side? }] (portas e bordas). */
function exits(m) {
  const out = (m.warps || []).map((w) => ({ to: w.to, x: w.x, y: w.y }));
  for (const [side, link] of Object.entries(m.edgeLinks || {})) {
    for (const o of openings(m, side)) out.push({ to: link.to, x: o.x, y: o.y, side });
  }
  return out;
}

/** Primeiro mapa no caminho mais curto (em mapas) de `from` até `to`. */
export function nextMapToward(from, to) {
  if (from === to) return to;
  const prev = { [from]: null };
  const q = [from];
  while (q.length) {
    const id = q.shift();
    const m = MAPS[id];
    if (!m) continue;
    const seen = new Set();
    for (const e of exits(m)) {
      if (seen.has(e.to) || e.to in prev) continue;
      seen.add(e.to);
      prev[e.to] = id;
      if (e.to === to) {
        let cur = to;
        while (prev[cur] !== from) cur = prev[cur];
        return cur;
      }
      q.push(e.to);
    }
  }
  return null;
}

/**
 * Para onde a seta aponta agora, estando em `mapId` na posição (px,py).
 * Devolve { x, y, kind: 'goal' | 'exit', side? } ou null.
 * `npcPos(id)` dá a posição atual de uma pessoa no mapa atual (ela pode ter andado).
 */
export function arrowTarget(obj, mapId, px, py, npcPos) {
  if (!obj || !obj.target) return null;
  const t = obj.target;
  const map = MAPS[mapId];
  if (!map) return null;
  if (t.map === mapId) {
    if (t.npc) {
      const p = (npcPos && npcPos(t.npc)) || (map.npcs || []).find((n) => n.id === t.npc);
      return p ? { x: p.x, y: p.y, kind: 'goal' } : null;
    }
    return { x: t.x, y: t.y, kind: 'goal' };
  }
  const next = nextMapToward(mapId, t.map);
  if (!next) return null;
  let best = null;
  for (const e of exits(map)) {
    if (e.to !== next) continue;
    const d = Math.abs(e.x - px) + Math.abs(e.y - py);
    if (!best || d < best.d) best = { ...e, d };
  }
  return best ? { x: best.x, y: best.y, kind: 'exit', side: best.side, to: next } : null;
}
