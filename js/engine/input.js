// Controles: teclado e botões na tela (direcional, A, B e Menu). Quem estiver no topo da pilha de telas
// (diálogo, menu, batalha) recebe os toques; se não houver ninguém, o mundo lê as direções seguradas.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyJ: 'a', Enter: 'a',
  KeyX: 'b', Escape: 'b', KeyK: 'b', Backspace: 'b',
  KeyM: 'start', Tab: 'start', KeyP: 'start',
};

const held = new Set();
const order = []; // direções na ordem em que foram apertadas (a última vale)
const stack = []; // telas que recebem os botões
let unlockAudio = null;

export const Input = {
  /** Direção segurada mais recente, ou null. */
  dir() {
    for (let i = order.length - 1; i >= 0; i--) if (held.has(order[i])) return order[i];
    return null;
  },
  isHeld(btn) {
    return held.has(btn);
  },
  push(handler) {
    stack.push(handler);
    return () => {
      const i = stack.lastIndexOf(handler);
      if (i >= 0) stack.splice(i, 1);
    };
  },
  get busy() {
    return stack.length > 0;
  },
  onWorldPress: null,
  onFirstGesture(fn) {
    unlockAudio = fn;
  },
  /** Para os testes: simula um botão. */
  tap(btn) {
    press(btn);
    release(btn);
  },
  press: (btn) => press(btn),
  release: (btn) => release(btn),
  clear() {
    held.clear();
    order.length = 0;
  },
};

function gesture() {
  if (unlockAudio) {
    const f = unlockAudio;
    f();
  }
}

function press(btn) {
  const wasHeld = held.has(btn);
  held.add(btn);
  if (['up', 'down', 'left', 'right'].includes(btn)) {
    const i = order.indexOf(btn);
    if (i >= 0) order.splice(i, 1);
    order.push(btn);
  }
  if (wasHeld && !['up', 'down', 'left', 'right'].includes(btn)) return;
  const top = stack[stack.length - 1];
  if (top) top(btn);
  else if (Input.onWorldPress) Input.onWorldPress(btn);
}
function release(btn) {
  held.delete(btn);
}

export function setupInput(root) {
  window.addEventListener('keydown', (e) => {
    const b = KEYS[e.code];
    gesture();
    if (!b) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    e.preventDefault();
    if (e.repeat && !['up', 'down', 'left', 'right'].includes(b)) return;
    press(b);
  });
  window.addEventListener('keyup', (e) => {
    const b = KEYS[e.code];
    if (b) release(b);
  });
  window.addEventListener('blur', () => Input.clear());

  // Botões na tela: cada elemento com data-btn
  const active = new Map(); // pointerId → btn
  const btnAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const b = el && el.closest('[data-btn]');
    return b ? b.dataset.btn : null;
  };
  const setActive = (id, btn) => {
    const prev = active.get(id);
    if (prev === btn) return;
    if (prev) {
      release(prev);
      root.querySelector(`[data-btn="${prev}"]`)?.classList.remove('on');
    }
    if (btn) {
      active.set(id, btn);
      root.querySelector(`[data-btn="${btn}"]`)?.classList.add('on');
      press(btn);
      if (navigator.vibrate) try { navigator.vibrate(6); } catch { /* ignore */ }
    } else active.delete(id);
  };
  const pad = root.querySelector('#controls');
  if (pad) {
    pad.addEventListener('pointerdown', (e) => {
      gesture();
      const b = btnAt(e.clientX, e.clientY);
      if (!b) return;
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      setActive(e.pointerId, b);
    });
    pad.addEventListener('pointermove', (e) => {
      if (!active.has(e.pointerId)) return;
      const b = btnAt(e.clientX, e.clientY);
      // deslizar o dedo no direcional troca a direção; nos botões A/B não
      const cur = active.get(e.pointerId);
      if (b && ['up', 'down', 'left', 'right'].includes(b) && ['up', 'down', 'left', 'right'].includes(cur)) setActive(e.pointerId, b);
    });
    const end = (e) => setActive(e.pointerId, null);
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // o iPhone só libera o som quando o dedo sai da tela (pointerup/touchend/click), não ao encostar
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) document.addEventListener(ev, gesture, { passive: true });
  // evita zoom com toque duplo no iPhone
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
