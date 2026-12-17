// Confere o guia das missões: cada passo aponta para um lugar que existe, sempre há rota até ele
// e a jornada principal avança passo a passo do começo ao fim.
// Uso: node tests/guide.test.mjs
import { MAPS } from '../js/world/maps.js';
import { QUESTS } from '../js/data/quests.js';
import { GUIDE_STEPS, questSteps, mainObjective, currentObjective, arrowTarget, nextMapToward } from '../js/data/guide.js';

let ok = 0;
const fails = [];
const check = (c, msg) => (c ? ok++ : fails.push(msg));

// 1) todo alvo existe
for (const [k, s] of Object.entries(GUIDE_STEPS)) {
  const t = s.target;
  check(t && MAPS[t.map], `${k}: mapa ${t && t.map} não existe`);
  if (!t || !MAPS[t.map]) continue;
  const m = MAPS[t.map];
  if (t.npc) check(m.npcs.some((n) => n.id === t.npc), `${k}: pessoa ${t.npc} não está em ${t.map}`);
  else check(t.x >= 0 && t.y >= 0 && t.x < m.w && t.y < m.h, `${k}: (${t.x},${t.y}) fora de ${t.map}`);
  check(typeof s.text === 'string' && s.text.length > 10, `${k}: sem texto`);
}

// 2) rota de qualquer mapa até qualquer alvo
const targets = [...new Set(Object.values(GUIDE_STEPS).map((s) => s.target.map))];
for (const from of Object.keys(MAPS)) {
  for (const to of targets) {
    const nx = nextMapToward(from, to);
    check(nx, `sem rota de ${from} até ${to}`);
    if (from !== to && nx) {
      const a = arrowTarget({ target: { map: to, x: 0, y: 0 } }, from, 0, 0);
      check(a && a.kind === 'exit' && a.to === nx, `${from}→${to}: seta não achou a saída para ${nx}`);
    }
  }
}

// 3) todas as missões têm guia
for (const id of Object.keys(QUESTS)) check(questSteps(id, { flags: {}, bag: {}, caught: {} }).length > 0, `missão ${id} sem passos`);

// 4) a jornada avança: marcando cada passo como feito, o próximo objetivo muda até acabar
const st = { flags: {}, bag: {}, caught: {}, quests: {}, selos: [] };
const DONE = {
  lab: ['iris_explicou'], inicial: ['inicial'], lia1: ['lia1'], carta: ['carta_entregue'], moinho_porta: ['moinho_porta'], moinho_livre: ['moinho_livre'],
  selo_vento: ['selo_vento'], lia2: ['lia2'], armazem_porta: ['armazem_porta'], engrenagem: ['engrenagem_ok'], farol: ['farol_ok'], selo_mare: ['selo_mare'],
  lia3: ['lia3'], selo_geada: ['selo_geada'], ruinas: ['ruinas_ok'], duna_volta: ['duna_volta'], selo_duna: ['selo_duna'], lia4: ['lia4'], selo_nevoa: ['selo_nevoa'],
  forja_porta: ['forja_porta'], rasgo2: ['rasgo2'], nyx: ['eclipse_derrotado'], selo_brasa: ['selo_brasa'], passe: ['torre_liberada'], lanterna: ['dalva_lanterna'],
  torre1: ['torre1_ok'], torre2: ['torre2_ok'], torre3: ['torre3_ok'], torre4: ['torre4_ok'], topo: ['campeao'],
  terravox: ['terravox'], voltempest: ['voltempest'], solarion: ['solarion'], abismara: ['abismara'],
  vale: ['vale_visto'], cometa_lia: ['cometa_lia'], cometa_gruta: ['cometa_gruta'], cometa_vega: ['cometa_vega'], caudastra: ['caudastra'], lia_aurea: ['cometa_fim'], as_verdana: ['as_verdana_ok'], as_boreas: ['as_boreas_ok'], as_maris: ['as_maris_ok'], as_astra: ['as_astra_ok'],
  glaciara: ['glaciara'], sylvaria: ['sylvaria'], ignivorax: ['ignivorax'], tsunareth: ['tsunareth'], umbralis: ['umbralis'], aurorael: ['aurorael'], elemarion: ['elemarion'],
};
const seen = [];
for (let i = 0; i < 100; i++) {
  const o = mainObjective(st);
  if (!o) break;
  seen.push(o.key);
  check(DONE[o.key], `passo ${o.key} sem flag no teste`);
  for (const fl of DONE[o.key] || []) st.flags[fl] = true;
}
check(!mainObjective(st), 'jornada não terminou');
check(seen.length === Object.keys(DONE).length, `jornada passou por ${seen.length} passos`);

// 5) seguir uma missão paralela muda a seta; feita, volta para a jornada
const s2 = { flags: { inicial: true, lia1: true, iris_explicou: true }, bag: {}, caught: {}, quests: { q_flor: 'ativa' }, track: 'q_flor' };
check(currentObjective(s2).key === 'flor_pegar', 'seguir q_flor → pegar a flor');
s2.bag.flordalua = 1;
check(currentObjective(s2).key === 'flor_dar', 'com a flor → levar à Nina');
s2.flags.flor_entregue = true;
s2.quests.q_flor = 'feita';
check(currentObjective(s2).key === 'carta', 'flor entregue → volta para a jornada');

console.log(`guia: ${ok} ok, ${fails.length} falhas`);
for (const f of fails.slice(0, 30)) console.log('  ✗', f);
process.exit(fails.length ? 1 : 0);
