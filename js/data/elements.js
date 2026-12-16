// Os 12 elementos de Elemara e a tabela de vantagens (atacante → defensor).
export const ELEMENTS = {
  comum:    { name: 'Comum',    color: '#a8a29e', dark: '#57534e', icon: '✦' },
  fogo:     { name: 'Fogo',     color: '#f97316', dark: '#9a3412', icon: '🔥' },
  agua:     { name: 'Água',     color: '#38bdf8', dark: '#075985', icon: '💧' },
  planta:   { name: 'Planta',   color: '#4ade80', dark: '#166534', icon: '🌿' },
  eletrico: { name: 'Elétrico', color: '#facc15', dark: '#854d0e', icon: '⚡' },
  rocha:    { name: 'Rocha',    color: '#b08968', dark: '#5c4033', icon: '🪨' },
  vento:    { name: 'Vento',    color: '#a5f3fc', dark: '#0e7490', icon: '🌀' },
  gelo:     { name: 'Gelo',     color: '#bae6fd', dark: '#0369a1', icon: '❄️' },
  veneno:   { name: 'Veneno',   color: '#c084fc', dark: '#6b21a8', icon: '☠️' },
  metal:    { name: 'Metal',    color: '#cbd5e1', dark: '#475569', icon: '⚙️' },
  sombra:   { name: 'Sombra',   color: '#6d5a8c', dark: '#2e1f47', icon: '🌑' },
  luz:      { name: 'Luz',      color: '#fde68a', dark: '#a16207', icon: '✨' },
};

export const ELEMENT_IDS = Object.keys(ELEMENTS);

// [forte contra (x2)], [fraco contra (x0.5)]
const CHART = {
  comum:    [[], ['rocha', 'metal', 'sombra']],
  fogo:     [['planta', 'gelo', 'metal'], ['fogo', 'agua', 'rocha']],
  agua:     [['fogo', 'rocha'], ['agua', 'planta', 'gelo']],
  planta:   [['agua', 'rocha'], ['fogo', 'planta', 'vento', 'veneno', 'metal']],
  eletrico: [['agua', 'vento', 'metal'], ['eletrico', 'planta', 'rocha']],
  rocha:    [['fogo', 'gelo', 'vento', 'eletrico'], ['metal']],
  vento:    [['planta', 'veneno'], ['eletrico', 'rocha', 'metal']],
  gelo:     [['planta', 'vento'], ['fogo', 'gelo', 'metal']],
  veneno:   [['planta', 'luz'], ['veneno', 'rocha', 'sombra', 'metal']],
  metal:    [['rocha', 'gelo', 'luz'], ['fogo', 'agua', 'eletrico', 'metal']],
  sombra:   [['luz', 'comum'], ['sombra', 'metal']],
  luz:      [['sombra', 'veneno'], ['luz', 'metal', 'fogo']],
};

/** Multiplicador de um golpe do elemento `atk` contra uma fera com os elementos `defTypes`. */
export function effectiveness(atk, defTypes) {
  const row = CHART[atk];
  if (!row) return 1;
  let m = 1;
  for (const d of defTypes) {
    if (!d) continue;
    if (row[0].includes(d)) m *= 2;
    else if (row[1].includes(d)) m *= 0.5;
  }
  return m;
}

export function effectivenessText(m) {
  if (m >= 4) return 'Foi devastador!';
  if (m >= 2) return 'É super eficaz!';
  if (m <= 0.25) return 'Quase não fez efeito…';
  if (m < 1) return 'Não é muito eficaz…';
  return '';
}
