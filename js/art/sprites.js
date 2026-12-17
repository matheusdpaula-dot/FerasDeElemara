// Personagens em pixel art 16×16: quatro direções, parado e dois passos. As cores vêm de uma paleta por pessoa.
import { TS } from './tiles.js';

// Metade esquerda (8 colunas) das vistas de frente e de costas; a direita é espelhada.
const FRONT_HALF = [
  '.....ooo',
  '....ohhh',
  '...ohhhh',
  '..ohhhhh',
  '..ohhhhh',
  '..ohhhhs',
  '..ohsess',
  '..ossess',
  '..osssss',
  '...ooooo',
  '..occccc',
  '.osccccc',
  '.osocccc',
];
const BACK_HALF = [
  '.....ooo',
  '....ohhh',
  '...ohhhh',
  '..ohhhhh',
  '..ohhhhh',
  '..ohhhhh',
  '..ohhhhh',
  '..ohhhhh',
  '...ohhhh',
  '...ooooo',
  '..occccc',
  '.osccccc',
  '.osocccc',
];
const LEGS = {
  stand: ['...oppppppppo...', '...oppo..oppo...', '...obbo..obbo...'],
  stepA: ['...oppppppppo...', '...oppo..oppo...', '...obbo...oo....'],
  stepB: ['...oppppppppo...', '...oppo..oppo...', '....oo...obbo...'],
};
// Vista de lado (olhando para a esquerda); a direita é espelhada.
const SIDE = [
  '.....ooooo......',
  '....ohhhhho.....',
  '...ohhhhhhho....',
  '..ohhhhhhhhho...',
  '..ohhhhhhhhho...',
  '..oshhhhhhhho...',
  '..osshhhhhhho...',
  '..oessshhhhho...',
  '..ossssshhho....',
  '...oooooooo.....',
  '....occccco.....',
  '....ocsccco.....',
  '....ocsccco.....',
];
const SIDE_LEGS = {
  stand: ['....oppppo......', '....oppppo......', '....obbbbo......'],
  stepA: ['...opppppo......', '..oppo.oppo.....', '..obbo..obo.....'],
  stepB: ['....oppppo......', '....opppo.......', '....obbbo.......'],
};

function mirrorHalf(rows) {
  return rows.map((r) => r + r.split('').reverse().join(''));
}
function frame(dir, step) {
  if (dir === 'down' || dir === 'up') {
    const top = mirrorHalf(dir === 'down' ? FRONT_HALF : BACK_HALF);
    return [...top, ...LEGS[step]];
  }
  const rows = [...SIDE, ...SIDE_LEGS[step]];
  return dir === 'left' ? rows : rows.map((r) => r.split('').reverse().join(''));
}

export const DIRS = ['down', 'up', 'left', 'right'];
const STEPS = ['stand', 'stepA', 'stand', 'stepB'];

/** Paletas: h cabelo, s pele, c roupa, p calça, b sapato. long: cabelo comprido. */
export const LOOKS = {
  player: { h: '#5a3a24', s: '#f2c49b', c: '#16a3a3', p: '#334155', b: '#7f1d1d' },
  lia: { h: '#1f1a2e', s: '#e8b48a', c: '#f5b301', p: '#3b3355', b: '#1f2937', long: true },
  elder: { h: '#d9d9e3', s: '#e8c09a', c: '#7c3aed', p: '#5b21b6', b: '#3f2a14', long: true },
  healer: { h: '#f472b6', s: '#f6cfae', c: '#ffffff', p: '#fda4af', b: '#be185d', long: true },
  clerk: { h: '#3f2a14', s: '#e8b48a', c: '#16a34a', p: '#14532d', b: '#1f2937' },
  guard: { h: '#1f2937', s: '#d9a27a', c: '#1d4ed8', p: '#1e3a8a', b: '#111827' },
  boy: { h: '#a16207', s: '#f2c49b', c: '#ef4444', p: '#1e40af', b: '#1f2937' },
  girl: { h: '#ea580c', s: '#f6cfae', c: '#ec4899', p: '#7e22ce', b: '#7f1d1d', long: true },
  man: { h: '#57534e', s: '#d9a27a', c: '#0f766e', p: '#44403c', b: '#1f2937' },
  woman: { h: '#7c2d12', s: '#e8b48a', c: '#a855f7', p: '#4c1d95', b: '#3f2a14', long: true },
  oldman: { h: '#e5e7eb', s: '#e8c09a', c: '#92400e', p: '#57534e', b: '#3f2a14' },
  hiker: { h: '#713f12', s: '#c98a5f', c: '#b45309', p: '#3f6212', b: '#422006' },
  fisher: { h: '#1e3a8a', s: '#d9a27a', c: '#0ea5e9', p: '#facc15', b: '#1f2937' },
  scientist: { h: '#9ca3af', s: '#f2c49b', c: '#f1f5f9', p: '#475569', b: '#1f2937' },
  ranger: { h: '#365314', s: '#e8b48a', c: '#65a30d', p: '#3f6212', b: '#422006' },
  sailor: { h: '#f8fafc', s: '#d9a27a', c: '#1e40af', p: '#f8fafc', b: '#1f2937' },
  mystic: { h: '#4c1d95', s: '#e9d5ff', c: '#1e1b4b', p: '#312e81', b: '#0f172a', long: true },
  miner: { h: '#facc15', s: '#c98a5f', c: '#78716c', p: '#44403c', b: '#1c1917' },
  kid: { h: '#fbbf24', s: '#f6cfae', c: '#22c55e', p: '#2563eb', b: '#dc2626' },
  noble: { h: '#fde047', s: '#f6cfae', c: '#be123c', p: '#f8fafc', b: '#78350f', long: true },
  // guardiões
  brisa: { h: '#67e8f9', s: '#f6cfae', c: '#e0f2fe', p: '#0e7490', b: '#164e63', long: true },
  marina: { h: '#1d4ed8', s: '#d9a27a', c: '#38bdf8', p: '#075985', b: '#0c4a6e', long: true },
  helio: { h: '#f8fafc', s: '#f2c49b', c: '#7dd3fc', p: '#1e3a8a', b: '#0f172a' },
  duna: { h: '#92400e', s: '#b97a50', c: '#fbbf24', p: '#78350f', b: '#451a03', long: true },
  morvan: { h: '#581c87', s: '#d8c4e8', c: '#3b0764', p: '#1e1b4b', b: '#0f172a' },
  ignea: { h: '#dc2626', s: '#e8b48a', c: '#f97316', p: '#7f1d1d', b: '#1c1917', long: true },
  grao: { h: '#e5e7eb', s: '#d9a27a', c: '#facc15', p: '#1f2937', b: '#111827' },
  // Ordem do Eclipse e Mestres da Torre
  grunt: { h: '#111827', s: '#e8b48a', c: '#2e1065', p: '#111827', b: '#7c3aed' },
  rasgo: { h: '#7f1d1d', s: '#c98a5f', c: '#3b0764', p: '#1c1917', b: '#7c3aed' },
  cinza: { h: '#6b7280', s: '#f2c49b', c: '#4c1d95', p: '#374151', b: '#a78bfa' },
  nyx: { h: '#e9d5ff', s: '#f1e4f8', c: '#0f0a1e', p: '#2e1065', b: '#c084fc', long: true },
  celeste: { h: '#bae6fd', s: '#f6cfae', c: '#fef9c3', p: '#0ea5e9', b: '#0369a1', long: true },
  ferro: { h: '#374151', s: '#c98a5f', c: '#94a3b8', p: '#334155', b: '#0f172a' },
  umbra: { h: '#1e1b4b', s: '#e9d5ff', c: '#581c87', p: '#3b0764', b: '#0f172a', long: true },
  // Caçadores de Estrelas (Vale Celeste)
  cacador: { h: '#1e1b4b', s: '#e8b48a', c: '#312e81', p: '#0f172a', b: '#facc15', hat: '#facc15', outfit: { hat: 'visor', a: '#facc15' } },
  polux: { h: '#7c2d12', s: '#c98a5f', c: '#1e1b4b', p: '#0f172a', b: '#facc15', hat: '#fbbf24', outfit: { hat: 'helmet', a: '#fbbf24', cape: '#312e81' } },
  vega: { h: '#c4b5fd', s: '#f2c49b', c: '#0f172a', p: '#1e1b4b', b: '#facc15', long: true, hat: '#fde047', outfit: { hat: 'star', a: '#fde047', cape: '#4c1d95', glow: '#c4b5fd' } },
  // Liga Celeste (Vale Celeste)
  as_verdana: { h: '#166534', s: '#e8b48a', c: '#16a34a', p: '#14532d', b: '#422006', long: true, hat: '#facc15', outfit: { hat: 'circlet', a: '#facc15', cape: '#15803d', robe: true } },
  as_boreas: { h: '#e2e8f0', s: '#f2c49b', c: '#bae6fd', p: '#1e3a8a', b: '#0f172a', hat: '#e0f2fe', outfit: { hat: 'helmet', a: '#e0f2fe', cape: '#60a5fa' } },
  as_maris: { h: '#0e7490', s: '#c98a5f', c: '#06b6d4', p: '#f8fafc', b: '#0c4a6e', long: true, hat: '#f8fafc', outfit: { hat: 'band', a: '#f8fafc', cape: '#0891b2' } },
  as_astra: { h: '#fde68a', s: '#f6cfae', c: '#1e1b4b', p: '#f8fafc', b: '#facc15', long: true, hat: '#facc15', outfit: { hat: 'crown', a: '#facc15', cape: '#facc15', glow: '#fde68a', robe: true } },
};

const cache = new Map();

/** Folha de um personagem: 4 direções × 4 quadros de passo (16×16 cada). */
export function characterSheet(lookId, doc = document) {
  if (cache.has(lookId)) return cache.get(lookId);
  const look = LOOKS[lookId] || LOOKS.man;
  const pal = { o: '#2a2238', h: look.h, s: look.s, c: look.c, p: look.p, b: look.b, e: '#1d1b2e', w: '#ffffff', a: look.hat || look.h };
  const cv = doc.createElement('canvas');
  cv.width = TS * 4;
  cv.height = TS * 4;
  const ctx = cv.getContext('2d');
  DIRS.forEach((dir, di) => {
    STEPS.forEach((step, si) => {
      let rows = frame(dir, step);
      if (look.long && dir !== 'left' && dir !== 'right') {
        rows = rows.map((r, y) => (y >= 5 && y <= 10 ? 'o' + 'h' + r.slice(2, 14) + 'h' + 'o' : r));
        if (dir === 'up') rows = rows.map((r, y) => (y === 9 || y === 10 ? r.slice(0, 2) + 'hh' + r.slice(4, 12) + 'hh' + r.slice(14) : r));
      } else if (look.long) {
        rows = rows.map((r, y) => (y >= 8 && y <= 10 ? (dir === 'left' ? r.slice(0, 9) + 'hho' + r.slice(12) : r.slice(0, 4) + 'ohh' + r.slice(7)) : r));
      }
      // chapéu/acessório da roupa: o topo da cabeça muda de cor
      if (look.hat) rows = rows.map((r, y) => (y <= 2 ? r.replace(/h/g, 'a') : r));
      const bob = step === 'stand' ? 0 : 1;
      for (let y = 0; y < 16; y++) {
        const row = rows[y];
        for (let x = 0; x < 16; x++) {
          const ch = row[x];
          if (ch === '.' || !pal[ch]) continue;
          ctx.fillStyle = pal[ch];
          const yy = y < 13 ? y + bob : y;
          ctx.fillRect(di * 0 + si * TS + x, DIRS.indexOf(dir) * TS + yy, 1, 1);
        }
      }
    });
  });
  cache.set(lookId, cv);
  return cv;
}

/** Recorte (sx, sy) de um quadro. stepIndex 0..3 */
export function frameRect(dir, stepIndex) {
  return [stepIndex * TS, DIRS.indexOf(dir) * TS];
}

/** Uma orbe caída no chão (item para pegar). */
export function drawItemBall(ctx, x, y, t) {
  const by = y + 8 + Math.round(Math.sin(t / 300) * 0.5);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(x + 4, y + 13, 8, 2);
  ctx.fillStyle = '#2a2238';
  ctx.fillRect(x + 4, by - 5, 8, 9);
  ctx.fillRect(x + 3, by - 4, 10, 7);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(x + 4, by - 4, 8, 7);
  ctx.fillStyle = '#e0f7ff';
  ctx.fillRect(x + 5, by - 3, 2, 2);
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(x + 3, by, 10, 1);
}
