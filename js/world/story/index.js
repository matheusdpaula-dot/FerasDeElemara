// Junta os scripts de todas as partes da história num só lugar.
import { SCRIPTS as COMMON } from './common.js';
import { SCRIPTS as R1 } from './region1.js';
import { SCRIPTS as R2 } from './region2.js';
import { SCRIPTS as R3 } from './region3.js';
import { SCRIPTS as SIDE_NEW, SIDE } from './side.js';
import { sideScripts } from './sidegen.js';
import { SCRIPTS as LEGENDS } from './legends.js';
import { SCRIPTS as R4 } from './region4.js';
import { ITEMS } from '../../data/items.js';

const GEN = sideScripts(ITEMS);

export const SCRIPTS = { ...COMMON, ...R1, ...R2, ...R3, ...SIDE_NEW, ...GEN.scripts, ...LEGENDS, ...R4 };

// missões extras: rodam antes da fala de sempre do NPC; se cuidarem da conversa, a antiga não roda
for (const [id, extra] of Object.entries(SIDE)) {
  const base = SCRIPTS[id];
  SCRIPTS[id] = async (S, ctx) => {
    if (await extra(S, ctx)) return;
    if (base) await base(S, ctx);
  };
}
// entregas das missões dos lugares: quem recebe fala da entrega antes da conversa de sempre
for (const [id, parts] of Object.entries(GEN.before)) {
  const base = SCRIPTS[id];
  SCRIPTS[id] = async (S, ctx) => {
    for (const p of parts) if (await p(S, ctx)) return;
    if (base) await base(S, ctx);
  };
}

// Ganchos especiais: scripts que o núcleo chama em situações próprias (ex.: entregar a Carta antes de curar).
export const HOOKS = {
  carta_tome: SCRIPTS.carta_tome || null,
};
