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
