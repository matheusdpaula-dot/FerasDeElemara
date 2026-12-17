// Roupas do jogador. Cada uma é conquistada jogando: vencendo templos, treinando feras (nível da fera mais forte)
// ou cumprindo conquistas. A roupa vale no mapa (2D e 3D), na batalha e no cartão de domador.
// Cores: c roupa, p calça, b sapato, a chapéu/acessório (2D: topo da cabeça). hat: estilo do chapéu em 3D.
import { LOOKS } from '../art/sprites.js';
import { SPECIES } from './species.js';

const sel = (s) => (st) => !!(st.flags && st.flags[`selo_${s}`]) || (st.selos || []).includes(s);
const topLevel = (st) => Math.max(0, ...[...(st.party || []), ...(st.box || [])].map((m) => m.level || 0));
const nCaught = (st) => Object.keys(st.caught || {}).length;
const nQuests = (st) => Object.values(st.quests || {}).filter((v) => v === 'feita').length;
const nWins = (st) => Object.keys(st.defeated || {}).length;

const LEGENDS = Object.keys(SPECIES).filter((id) => SPECIES[id].legendary);
const nLegends = (st) => LEGENDS.filter((id) => (st.caught || {})[id]).length;

// grupo: 'inicio' | 'templo' | 'treino' | 'conquista'
// need(st) → [atual, meta]; ok quando atual >= meta
export const OUTFITS = [
  { id: 'classico', name: 'Roupa de Viagem', group: 'inicio', desc: 'A roupa com que você saiu de casa. Confortável e cheia de bolsos.', how: 'Sua desde o começo.', need: () => [1, 1], c: '#16a3a3', p: '#334155', b: '#7f1d1d', a: '#16a3a3', hat: 'cap' },

  // ---------------- templos
  { id: 'vento', name: 'Manto do Vento', group: 'templo', desc: 'Leve como uma brisa. A capa estala quando você corre.', how: 'Vença o Templo do Vento.', need: (st) => [sel('vento')(st) ? 1 : 0, 1], c: '#e0f2fe', p: '#0e7490', b: '#164e63', a: '#67e8f9', hat: 'band', cape: '#22d3ee' },
  { id: 'mare', name: 'Traje da Maré', group: 'templo', desc: 'Uniforme de marujo dos guardiões do mar. Cheira a sal.', how: 'Vença o Templo da Maré.', need: (st) => [sel('mare')(st) ? 1 : 0, 1], c: '#1e40af', p: '#f8fafc', b: '#0c4a6e', a: '#f8fafc', hat: 'sailor' },
  { id: 'geada', name: 'Casaco da Geada', group: 'templo', desc: 'Casaco forrado e gorro de lã. Nem a nevasca passa.', how: 'Vença o Templo da Geada.', need: (st) => [sel('geada')(st) ? 1 : 0, 1], c: '#7dd3fc', p: '#1e3a8a', b: '#0f172a', a: '#f8fafc', hat: 'beanie' },
  { id: 'duna', name: 'Veste das Dunas', group: 'templo', desc: 'Tecido claro que protege do sol do deserto, com turbante de viajante.', how: 'Vença o Templo da Rocha.', need: (st) => [sel('duna')(st) ? 1 : 0, 1], c: '#fbbf24', p: '#78350f', b: '#451a03', a: '#fef3c7', hat: 'turban' },
  { id: 'nevoa', name: 'Capa da Névoa', group: 'templo', desc: 'Capuz e capa que parecem se desfazer no ar. Misteriosa.', how: 'Vença o Templo da Névoa.', need: (st) => [sel('nevoa')(st) ? 1 : 0, 1], c: '#3b0764', p: '#1e1b4b', b: '#0f172a', a: '#581c87', hat: 'hood', cape: '#4c1d95' },
  { id: 'brasa', name: 'Armadura de Brasa', group: 'templo', desc: 'Placas forjadas no Templo do Fogo, ainda mornas ao toque.', how: 'Vença o Templo do Fogo.', need: (st) => [sel('brasa')(st) ? 1 : 0, 1], c: '#dc2626', p: '#7f1d1d', b: '#1c1917', a: '#f97316', hat: 'helmet', glow: '#fb923c' },

  // ---------------- treino (nível da fera mais forte)
  { id: 'treino', name: 'Uniforme de Treino', group: 'treino', desc: 'Faixa na testa e roupa esportiva: hora de suar junto com as feras.', how: 'Tenha uma fera no nível 15.', need: (st) => [topLevel(st), 15], c: '#f97316', p: '#1f2937', b: '#f8fafc', a: '#ef4444', hat: 'band' },
  { id: 'domador', name: 'Jaqueta de Domador', group: 'treino', desc: 'A jaqueta clássica de quem leva as batalhas a sério.', how: 'Tenha uma fera no nível 30.', need: (st) => [topLevel(st), 30], c: '#b91c1c', p: '#1e293b', b: '#111827', a: '#111827', hat: 'cap' },
  { id: 'elite', name: 'Traje de Elite', group: 'treino', desc: 'Preto e dourado, usado só pelos domadores mais fortes.', how: 'Tenha uma fera no nível 45.', need: (st) => [topLevel(st), 45], c: '#111827', p: '#1f2937', b: '#facc15', a: '#facc15', hat: 'cap', cape: '#facc15' },
  { id: 'mestre', name: 'Manto do Mestre', group: 'treino', desc: 'Um manto real. Dizem que só se veste depois de mil batalhas.', how: 'Tenha uma fera no nível 60.', need: (st) => [topLevel(st), 60], c: '#4c1d95', p: '#312e81', b: '#facc15', a: '#facc15', hat: 'circlet', cape: '#7c3aed', robe: true },

  // ---------------- conquistas
  { id: 'explorador', name: 'Colete de Explorador', group: 'conquista', desc: 'Chapéu de aba larga e colete cheio de bolsos para anotações.', how: 'Capture 15 espécies diferentes.', need: (st) => [nCaught(st), 15], c: '#65a30d', p: '#3f6212', b: '#422006', a: '#a16207', hat: 'wide' },
  { id: 'colecionador', name: 'Fraque do Colecionador', group: 'conquista', desc: 'Elegante e com uma lupa no bolso. Para quem quer conhecer todas as feras.', how: 'Capture 40 espécies diferentes.', need: (st) => [nCaught(st), 40], c: '#0f766e', p: '#f8fafc', b: '#1f2937', a: '#111827', hat: 'top' },
  { id: 'ajudante', name: 'Macacão do Ajudante', group: 'conquista', desc: 'Quem vive ajudando os outros precisa de uma roupa resistente.', how: 'Conclua 10 missões.', need: (st) => [nQuests(st), 10], c: '#2563eb', p: '#2563eb', b: '#7c2d12', a: '#facc15', hat: 'cap' },
  { id: 'heroi', name: 'Traje de Herói', group: 'conquista', desc: 'Todo mundo em Elemara conhece você. A capa vermelha é presente das vilas.', how: 'Conclua 30 missões.', need: (st) => [nQuests(st), 30], c: '#f8fafc', p: '#1d4ed8', b: '#b91c1c', a: '#b91c1c', hat: 'band', cape: '#dc2626' },
  { id: 'pescador', name: 'Colete de Pescador', group: 'conquista', desc: 'Chapéu amarelo de aba larga e colete impermeável. A água nem assusta mais.', how: 'Pesque 20 feras.', need: (st) => [(st.vars && st.vars.fished) || 0, 20], c: '#0ea5e9', p: '#facc15', b: '#1f2937', a: '#facc15', hat: 'wide' },
  { id: 'duelista', name: 'Jaqueta do Duelista', group: 'conquista', desc: 'Cada costura lembra uma vitória. Chamativa de propósito.', how: 'Vença 30 domadores.', need: (st) => [nWins(st), 30], c: '#db2777', p: '#111827', b: '#f8fafc', a: '#f8fafc', hat: 'visor' },
  { id: 'astral', name: 'Capa Astral', group: 'conquista', desc: 'Brilha como o céu noturno. Presente das feras lendárias.', how: 'Capture uma fera lendária.', need: (st) => [nLegends(st), 1], c: '#1e1b4b', p: '#0f172a', b: '#a5b4fc', a: '#fde047', hat: 'star', cape: '#6366f1', glow: '#a5b4fc' },
  { id: 'celeste', name: 'Uniforme Celeste', group: 'conquista', desc: 'Azul-noite com estrelas douradas bordadas. O uniforme de quem venceu a Liga Celeste.', how: 'Vença a Soberana Astra, na Arena Celeste.', need: (st) => [(st.defeated || {}).as_astra ? 1 : 0, 1], c: '#1e3a8a', p: '#0f172a', b: '#facc15', a: '#fde047', hat: 'star', cape: '#1d4ed8', glow: '#fde047' },
  { id: 'primordial', name: 'Manto Primordial', group: 'conquista', desc: 'Tecido com fios de luz das onze lendas. Quem veste sente o mundo respirar.', how: 'Capture Elemarion, a lenda criadora.', need: (st) => [(st.caught || {}).elemarion ? 1 : 0, 1], c: '#fef3c7', p: '#e0e7ff', b: '#a78bfa', a: '#fde047', hat: 'circlet', cape: '#c4b5fd', glow: '#fde68a', robe: true },
  { id: 'lenda', name: 'Traje da Lenda', group: 'conquista', desc: 'Branco e dourado, com coroa. Reservado a quem chegou ao topo da Torre.', how: 'Torne-se a Lenda de Elemara.', need: (st) => [st.flags && st.flags.campeao ? 1 : 0, 1], c: '#f8fafc', p: '#facc15', b: '#78350f', a: '#facc15', hat: 'crown', cape: '#facc15' },
];

export const OUTFIT_BY_ID = Object.fromEntries(OUTFITS.map((o) => [o.id, o]));
export const GROUPS = [
  { id: 'templo', name: 'Templos' },
  { id: 'treino', name: 'Treino' },
  { id: 'conquista', name: 'Conquistas' },
];

// cada roupa vira uma "aparência" (cabelo e pele do jogador + as cores da roupa)
for (const o of OUTFITS) {
  const base = LOOKS.player;
  LOOKS[`roupa_${o.id}`] = { h: base.h, s: base.s, c: o.c, p: o.p, b: o.b, hat: o.id === 'classico' ? null : o.a, outfit: o };
}

export function outfitProgress(st, o) {
  const [cur, max] = o.need(st);
  return { cur: Math.min(cur, max), max, ok: cur >= max };
}

/** Aparência atual do jogador (id em LOOKS). */
export function playerLook(st) {
  const id = st && st.outfit;
  if (!id || id === 'classico' || !OUTFIT_BY_ID[id]) return 'player';
  return `roupa_${id}`;
}

/** Marca como ganhas as roupas cujas metas já foram cumpridas. Devolve as novas. */
export function unlockOutfits(st) {
  st.outfits = st.outfits || ['classico'];
  const fresh = [];
  for (const o of OUTFITS) {
    if (st.outfits.includes(o.id)) continue;
    if (outfitProgress(st, o).ok) {
      st.outfits.push(o.id);
      fresh.push(o);
    }
  }
  return fresh;
}
