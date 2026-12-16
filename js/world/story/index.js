// Junta os scripts de todas as partes da história num só lugar.
import { SCRIPTS as COMMON } from './common.js';
import { SCRIPTS as R1 } from './region1.js';
import { SCRIPTS as R2 } from './region2.js';
import { SCRIPTS as R3 } from './region3.js';

export const SCRIPTS = { ...COMMON, ...R1, ...R2, ...R3 };

// Ganchos especiais: scripts que o núcleo chama em situações próprias (ex.: entregar a Carta antes de curar).
export const HOOKS = {
  carta_tome: SCRIPTS.carta_tome || null,
};
