// Joga a história inteira em ordem, só pelos scripts (sem tela): cada passo precisa ligar a flag esperada.
// Pega falhas de encaixe como “o guardião só luta depois de X, mas X nunca acontece”.
// Uso: node tests/story.test.mjs
import { SCRIPTS } from '../js/world/story/index.js';
import { TRAINERS } from '../js/world/trainers.js';
import { ITEMS } from '../js/data/items.js';
import { SPECIES } from '../js/data/species.js';
import { QUESTS } from '../js/data/quests.js';

let ok = 0;
const fails = [];
const check = (c, msg) => (c ? ok++ : fails.push(msg));

const state = { flags: {}, vars: {}, bag: { pocao: 1 }, quests: {}, party: [], caught: {}, seen: {}, money: 3000, name: 'Ari', selos: [] };
const log = [];
function makeS(mapId, ctx) {
  const S = {
    get name() {
      return state.name;
    },
    mapId,
    get selos() {
      return state.selos.length;
    },
    get caughtCount() {
      return Object.keys(state.caught).length;
    },
    get seenCount() {
      return Object.keys(state.seen).length;
    },
    vars: state.vars,
    state,
    player: { x: 5, y: 6, dir: 'up' },
    hooks: { carta_tome: SCRIPTS.carta_tome },
    ctx,
    say: async (t, who) => log.push(['say', who, t]),
    ask: async () => true,
    choose: async () => 0,
    flag: (f) => !!state.flags[f],
    set: (f, v = true) => (v === false ? delete state.flags[f] : (state.flags[f] = v)),
    unset: (f) => delete state.flags[f],
    has: (it, n = 1) => (state.bag[it] || 0) >= n,
    give: async (it, n = 1) => {
      if (!ITEMS[it]) throw new Error(`item ${it}`);
      state.bag[it] = (state.bag[it] || 0) + n;
    },
    take: (it, n = 1) => {
      if ((state.bag[it] || 0) < n) return false;
      state.bag[it] -= n;
      return true;
    },
    giveMon: async (sp, lv) => {
      if (!SPECIES[sp]) throw new Error(`espécie ${sp}`);
      const m = { species: sp, level: lv };
      state.party.push(m);
      state.caught[sp] = state.seen[sp] = true;
      return m;
    },
    money: async (n) => (state.money += n),
    heal: async () => {},
    healCenter: async () => {},
    battle: async (id) => {
      if (!TRAINERS[id]) throw new Error(`domador ${id}`);
      log.push(['battle', id]);
      return 'win';
    },
    wild: async (sp) => {
      if (!SPECIES[sp]) throw new Error(`espécie ${sp}`);
      log.push(['wild', sp]);
      state.caught[sp] = true;
      return 'caught';
    },
    npc: (id) => ({ id, x: 5, y: 4, dir: 'down' }),
    facePlayer() {},
    face() {},
    walk: async () => {},
    emote: async () => {},
    hideNpc() {},
    showNpc() {},
    pushBack: async () => log.push(['pushBack']),
    warp: async (m) => log.push(['warp', m]),
    fade: async () => {},
    wait: async () => {},
    music() {},
    sfx() {},
    jingle: async () => {},
    shop: async () => {},
    storage: async () => {},
    selo: async (id) => {
      if (!state.selos.includes(id)) state.selos.push(id);
      state.flags[`selo_${id}`] = true;
    },
    quest: (id, st) => {
      if (!QUESTS[id]) throw new Error(`missão ${id}`);
      state.quests[id] = st;
    },
    showMon: async () => {},
    hideMon() {},
    credits: async () => log.push(['credits']),
    askName: async () => state.name,
    run: async (id, arg) => SCRIPTS[id] && SCRIPTS[id](S, { ...ctx, arg }),
    esc: (s) => s,
  };
  return S;
}

/** Fala com alguém (até 4 vezes) até a condição valer. */
async function step(label, script, mapId, until, { arg, npc } = {}) {
  if (!SCRIPTS[script]) {
    fails.push(`${label}: script ${script} não existe`);
    return;
  }
  for (let i = 0; i < 4; i++) {
    const ctx = { npc: { id: npc || script, name: 'Fulano', x: 5, y: 4, dir: 'down', shop: 'basico' }, arg, mapId };
    try {
      await SCRIPTS[script](makeS(mapId, ctx), ctx);
    } catch (e) {
      fails.push(`${label}: erro em ${script}: ${e.message}`);
      return;
    }
    if (until()) {
      ok++;
      return;
    }
  }
  fails.push(`${label}: depois de ${script}, a história não andou (${until.toString().replace(/\s+/g, ' ')})`);
}
const F = (f) => () => !!state.flags[f];
const has = (it) => () => (state.bag[it] || 0) > 0;
const Q = (q) => () => state.quests[q] === 'feita';

// ---------------------------------------------------------------- Região 1
await step('intro', 'intro', null, () => state.name === 'Ari');
await step('acordar', 'quarto_inicio', 'quarto', F('acordou'));
await step('escolher a fera', 'inicial_mesa', 'aurora_lab', F('inicial'), { arg: 0 });
check(state.vars.inicial === 'fagulim' && state.vars.lia_inicial === 'gotinho', 'Lia não escolheu a fera de vantagem');
check(state.party.length === 1, 'fera inicial não entrou no time');
check(has('carta')(), 'não recebeu a Carta');
await step('Lia 1', 'lia_batalha1', 'aurora_lab', F('lia1'));
await step('Carta para o Tomé', 'posto_cura', 'posto_ventania', F('carta_entregue'), { npc: 'curandeira' });
check(state.quests.q_carta === 'feita', 'missão da carta não concluída');
await step('recruta do moinho', 'moinho_porta', 'ventania', F('moinho_porta'), { npc: 'recruta_porta' });
await step('Sargento Fumaça', 'moinho_sargento', 'moinho', F('moinho_livre'));
await step('Guardiã Brisa', 'guardia_brisa', 'templo_vento', F('selo_vento'), { npc: 'brisa' });
state.bag.flordalua = 1;
await step('Flor-da-Lua da Nina', 'nina', 'ventania', Q('q_flor'), { npc: 'nina' });

// ---------------------------------------------------------------- Região 2
await step('Lia 2', 'lia_batalha2', 'praia', F('lia2'));
await step('recruta do armazém', 'armazem_porta', 'porto', F('armazem_porta'), { npc: 'recruta_arm' });
await step('Rasgo no armazém', 'rasgo_armazem', 'armazem', F('engrenagem_ok'), { npc: 'rasgo' });
check(has('engrenagem')() || state.flags.farol_ok, 'não recebeu a Engrenagem');
await step('Pistão e o farol', 'pistao', 'farol', F('farol_ok'), { npc: 'pistao' });
check(has('vara')(), 'não recebeu a Vara de Pesca');
await step('Guardiã Marina', 'guardia_marina', 'templo_agua', F('selo_mare'), { npc: 'marina' });
await step('Lia 3', 'lia_batalha3', 'geada', F('lia3'));
state.bag.cachecol = 1;
await step('cachecol do Bóris', 'boris', 'casa_boris', Q('q_cachecol'), { npc: 'boris' });
await step('Guardião Hélio', 'guardiao_helio', 'templo_gelo', F('selo_geada'), { npc: 'helio' });

// ---------------------------------------------------------------- Região 3
await step('Tenente Cinza', 'cinza_ruinas', 'ruinas', F('ruinas_ok'), { npc: 'cinza' });
await step('Duna nas ruínas', 'duna_ruinas', 'ruinas', F('duna_volta'), { npc: 'duna_ruinas' });
await step('Guardiã Duna', 'guardia_duna', 'templo_rocha', F('selo_duna'), { npc: 'duna' });
state.bag.amuleto = 1;
await step('Amuleto da Sálvia', 'salvia', 'casa_salvia', has('pena'), { npc: 'salvia' });
await step('Lia 4', 'lia_batalha4', 'nevoa', F('lia4'));
await step('Guardião Morvan', 'guardiao_morvan', 'templo_sombra', F('selo_nevoa'), { npc: 'morvan' });
await step('recruta da forja', 'forja_porta', 'brasa', F('forja_porta'), { npc: 'recruta_forja' });
await step('Rasgo na forja', 'rasgo_forja', 'forja', F('rasgo2'), { npc: 'rasgo_forja' });
await step('Mestra Nyx', 'nyx_forja', 'forja', F('eclipse_derrotado'), { npc: 'nyx' });
await step('Íris na forja', 'iris_forja', 'forja', F('iris_forja_visto'), { npc: 'iris_forja' });
await step('Guardiã Ígnea', 'guardia_ignea', 'templo_fogo', F('selo_brasa'), { npc: 'ignea' });
await step('Lanterna da Dalva', 'dalva', 'casa_dalva', has('lanterna'), { npc: 'dalva' });
check(state.selos.length === 6, `selos no fim: ${state.selos.length}`);
await step('Estrada liberada', 'brasa_guarda', 'brasa', F('torre_liberada'), { npc: 'brasa_guarda' });
await step('Mestra Celeste', 'mestra_celeste', 'torre1', F('torre1_ok'), { npc: 'mestre' });
await step('Mestre Ferro', 'mestre_ferro', 'torre2', F('torre2_ok'), { npc: 'mestre' });
await step('Mestra Umbra', 'mestra_umbra', 'torre3', F('torre3_ok'), { npc: 'mestre' });
await step('Grão-Mestre', 'grao_mestre', 'torre4', F('torre4_ok'), { npc: 'mestre' });
await step('Lia no topo', 'lia_final', 'torre5', F('campeao'), { npc: 'lia_topo' });
check(!log.some((l) => l[0] === 'credits'), 'créditos ainda aparecem');
check(state.quests.q_eclipse === 'feita', 'missão do Eclipse não concluída');
check(state.quests.q_torre === 'feita', 'missão da Torre não concluída');

// ---------------------------------------------------------------- depois do fim
for (const [id, s, m] of [
  ['terravox', 'lenda_terravox', 'caverna'],
  ['voltempest', 'lenda_voltempest', 'pico'],
  ['solarion', 'lenda_solarion', 'ruinas'],
  ['abismara', 'lenda_abismara', 'pantano'],
]) await step(`lendária ${id}`, s, m, F(id), { npc: id });
check(state.quests.q_lendas === 'feita', 'missão das lendárias não concluída');

// prêmios do Bestiário
for (const sp of Object.keys(SPECIES).slice(0, 85)) state.caught[sp] = true;
await step('prêmios do Téo', 'teo', 'aurora_lab', () => state.flags.bestiario_80 && (state.bag.orbemestre || 0) === 1, { npc: 'teo' });

console.log(`${ok} ok, ${fails.length} falhas`);
for (const f of fails) console.log('  FALHA:', f);
process.exit(fails.length ? 1 : 0);
