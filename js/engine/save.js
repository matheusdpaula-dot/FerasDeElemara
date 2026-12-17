// Salvamento no próprio aparelho (localStorage).
const KEY = 'feras-de-elemara-save-v1';

export function newState(name = 'Kai') {
  return {
    v: 1,
    name,
    map: 'quarto',
    x: 3,
    y: 3,
    dir: 'down',
    money: 3000,
    party: [],
    box: [],
    bag: { pocao: 1 },
    flags: {},
    vars: {},
    seen: {},
    caught: {},
    selos: [],
    defeated: {},
    taken: {},
    quests: {},
    heal: { map: 'aurora_casa', x: 3, y: 5 },
    repel: 0,
    time: 0,
    steps: 0,
    created: Date.now(),
    outfit: 'classico',
    outfits: ['classico'],
    options: { textSpeed: 2, music: true, sfx: true, guide: true },
  };
}

export function hasSave() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 1) return null;
    return { ...newState(s.name), ...s, options: { ...newState().options, ...(s.options || {}) } };
  } catch {
    return null;
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------------------ cópia do save (código para copiar e colar)
// Serve para levar o jogo para outro aparelho ou reinstalar o app sem perder nada.
const CODE_PREFIX = 'ELEMARA1-';

/** Transforma o jogo salvo num código de texto. */
export function exportSave(state) {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return CODE_PREFIX + btoa(bin);
}

/** Lê um código de save. Devolve o estado (sem gravar) ou null se o código não for válido. */
export function parseSaveCode(code) {
  try {
    const clean = String(code || '').replace(/\s+/g, '');
    const i = clean.indexOf(CODE_PREFIX);
    if (i < 0) return null;
    const bin = atob(clean.slice(i + CODE_PREFIX.length));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const s = JSON.parse(new TextDecoder().decode(bytes));
    if (!s || s.v !== 1 || !Array.isArray(s.party) || typeof s.map !== 'string') return null;
    return { ...newState(s.name), ...s, options: { ...newState().options, ...(s.options || {}) } };
  } catch {
    return null;
  }
}
