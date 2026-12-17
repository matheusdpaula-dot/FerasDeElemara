// Modo gráfico: '3d' (modelos 3D) ou '2d' (visual clássico). Fica guardado no aparelho e vale desde a abertura.
import { creatureSVG } from './creatures.js';

const KEY = 'elemara-gfx';
let gl = null;
export function webglAvailable() {
  if (gl !== null) return gl;
  try {
    const c = document.createElement('canvas');
    gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    gl = false;
  }
  return gl;
}

export function gfxMode() {
  let v = null;
  try {
    v = localStorage.getItem(KEY);
  } catch {}
  if (v === '2d') return '2d';
  return webglAvailable() ? '3d' : '2d';
}

export function setGfxMode(mode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {}
  for (const f of listeners) f(mode);
}
const listeners = [];
export function onGfxChange(f) {
  listeners.push(f);
}

// módulo do estúdio de retratos (carregado só no modo 3D)
let P = null;
let loading = null;
export function loadPortraits() {
  if (P) return Promise.resolve(P);
  if (!loading)
    loading = import('../three/portrait.js')
      .then((m) => (P = m))
      .catch((e) => {
        console.warn('3D indisponível', e);
        loading = null;
        return null;
      });
  return loading;
}

/** Imagem de uma fera para a batalha e os menus: retrato 3D, ou o desenho clássico. */
export function creatureArt(speciesId, opts = {}) {
  if (P && gfxMode() === '3d') {
    try {
      const size = opts.size || (opts.back ? 320 : 256);
      const kind = opts.anim ? P.flaps(speciesId) : null;
      if (kind) {
        // fera que voa: tira de quadros com as asas batendo
        const strip = P.creatureFlapStrip(speciesId, { back: !!opts.back, shiny: !!opts.shiny, size });
        return `<span class="crt crt3d crt-flap ${kind === 'bug' ? 'flap-bug' : kind === 'snake' ? 'flap-snake' : ''}${opts.back ? ' crt-back' : ''}" style="--n:${P.FLAP_FRAMES};background-image:url('${strip}')"></span>`;
      }
      const url = P.creaturePortrait(speciesId, { back: !!opts.back, shiny: !!opts.shiny, size });
      return `<img class="crt crt3d${opts.back ? ' crt-back' : ''}" alt="" draggable="false" src="${url}">`;
    } catch (e) {
      console.warn(e);
    }
  }
  return creatureSVG(speciesId, opts);
}

/** Retrato 3D de uma pessoa (ou null no modo clássico). */
export function humanArt(look, back) {
  if (P && gfxMode() === '3d') {
    try {
      return P.humanPortrait(look, { back });
    } catch (e) {
      console.warn(e);
    }
  }
  return null;
}

// fila de retratos para preparar aos poucos (um a cada pausa), antes de serem pedidos: a batalha abre sem travar
const queue = [];
let busy = false;
export function prewarm(list) {
  if (gfxMode() !== '3d') return;
  for (const it of list) queue.push(it);
  if (!busy) pump();
}
function pump() {
  busy = true;
  loadPortraits().then((m) => {
    if (!m) return (busy = false);
    const step = () => {
      const it = queue.shift();
      if (!it || gfxMode() !== '3d') return (busy = false);
      try {
        m.creaturePortrait(it.id, { back: !!it.back, size: it.back ? 320 : 256 });
      } catch {}
      setTimeout(step, 60);
    };
    setTimeout(step, 400);
  });
}
