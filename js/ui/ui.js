// Caixa de diálogo, perguntas, listas e avisos (tudo em HTML por cima da tela do jogo).
import { Input } from '../engine/input.js';
import { Audio } from '../engine/audio.js';

const $ = (sel, el = document) => el.querySelector(sel);
let textSpeed = 2;
export function setTextSpeed(v) {
  textSpeed = v;
}
const charDelay = () => [0, 38, 18, 6][textSpeed] ?? 18;

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

/** Divide um texto longo em páginas de até ~3 linhas. */
export function paginate(text, max = 118) {
  const out = [];
  for (const block of String(text).split(/\n\n+/)) {
    if (block.length <= max) {
      out.push(block);
      continue;
    }
    const parts = block.match(/[^.!?…]+[.!?…]+["”»)]*\s*|[^.!?…]+$/g) || [block];
    let cur = '';
    for (const p of parts) {
      if ((cur + p).length > max && cur) {
        out.push(cur.trim());
        cur = '';
      }
      if (p.length > max) {
        // frase muito longa: quebra por vírgulas/espaços
        let rest = p;
        while (rest.length > max) {
          let cut = rest.lastIndexOf(', ', max);
          if (cut < max * 0.5) cut = rest.lastIndexOf(' ', max);
          out.push(rest.slice(0, cut + 1).trim());
          rest = rest.slice(cut + 1);
        }
        cur = rest;
      } else cur += p;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

/** Mostra uma ou mais páginas de fala. Resolve quando o jogador aperta A na última. */
export function say(text, who = null, opts = {}) {
  const pages = Array.isArray(text) ? text.flatMap((t) => paginate(t)) : paginate(text);
  const box = $('#dialog');
  const nameEl = $('.name', box);
  const textEl = $('.text', box);
  const arrow = $('.arrow', box);
  return new Promise((resolve) => {
    let page = 0;
    let typing = false;
    let timer = null;
    let full = '';
    box.hidden = false;
    box.classList.toggle('has-name', !!who);
    nameEl.textContent = who || '';
    const show = () => {
      full = pages[page];
      textEl.textContent = '';
      arrow.hidden = true;
      typing = true;
      let i = 0;
      const d = charDelay();
      if (!d) {
        textEl.textContent = full;
        done();
        return;
      }
      const step = () => {
        i += full[i] === ' ' ? 2 : 1;
        textEl.textContent = full.slice(0, i);
        if (i % 3 === 0 && full[i - 1] !== ' ') Audio.sfx(opts.voice === false ? '' : 'voice');
        if (i >= full.length) done();
        else timer = setTimeout(step, d);
      };
      timer = setTimeout(step, d);
    };
    const done = () => {
      typing = false;
      clearTimeout(timer);
      textEl.textContent = full;
      arrow.hidden = !!opts.keepOpen && page === pages.length - 1;
    };
    const advance = () => {
      if (typing) return done();
      Audio.sfx('blip');
      page++;
      if (page >= pages.length) {
        pop();
        box.removeEventListener('pointerup', onTap);
        if (!opts.keepOpen) box.hidden = true;
        resolve();
      } else show();
    };
    const onTap = (e) => {
      e.preventDefault();
      advance();
    };
    const pop = Input.push((btn) => {
      if (btn === 'a' || btn === 'b') advance();
    });
    box.addEventListener('pointerup', onTap);
    show();
    if (opts.auto) setTimeout(() => !typing && page === pages.length - 1 && advance(), opts.auto);
  });
}

export function closeDialog() {
  $('#dialog').hidden = true;
}

/**
 * Lista de opções. items: [{label, value, sub, disabled, right}] ou textos.
 * Resolve com o value escolhido, ou null se cancelar (B).
 */
export function choose(items, opts = {}) {
  const list = items.map((it, i) => (typeof it === 'string' ? { label: it, value: i } : { value: i, ...it }));
  const panel = document.createElement('div');
  panel.className = `panel list ${opts.cls || ''}`;
  if (opts.title) {
    const h = document.createElement('div');
    h.className = 'panel-title';
    h.innerHTML = opts.title;
    panel.appendChild(h);
  }
  const ul = document.createElement('div');
  ul.className = 'items';
  panel.appendChild(ul);
  list.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (it.disabled ? ' disabled' : '');
    b.innerHTML = `<span class="lbl">${it.label}</span>${it.right != null ? `<span class="right">${it.right}</span>` : ''}${it.sub ? `<span class="sub">${it.sub}</span>` : ''}`;
    b.dataset.i = i;
    ul.appendChild(b);
  });
  if (opts.footer) {
    const f = document.createElement('div');
    f.className = 'panel-footer';
    f.innerHTML = opts.footer;
    panel.appendChild(f);
  }
  (opts.parent || $('#overlay')).appendChild(panel);
  return new Promise((resolve) => {
    let sel = Math.max(0, Math.min(list.length - 1, opts.start || 0));
    const btns = [...ul.children];
    const paint = () => {
      btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      btns[sel]?.scrollIntoView({ block: 'nearest' });
      if (opts.onMove) opts.onMove(list[sel], sel);
    };
    const finish = (v) => {
      pop();
      panel.remove();
      resolve(v);
    };
    const pick = (i) => {
      const it = list[i];
      if (!it || it.disabled) {
        Audio.sfx('bump');
        return;
      }
      Audio.sfx('select');
      if (opts.keep) {
        opts.keep(it.value, i, { close: finish, panel, repaint: paint });
        return;
      }
      finish(it.value);
    };
    const cols = opts.columns || 1;
    const pop = Input.push((btn) => {
      if (btn === 'up') sel = (sel - cols + list.length) % list.length;
      else if (btn === 'down') sel = (sel + cols) % list.length;
      else if (btn === 'left' && cols > 1) sel = (sel - 1 + list.length) % list.length;
      else if (btn === 'right' && cols > 1) sel = (sel + 1) % list.length;
      else if (btn === 'a') return pick(sel);
      else if (btn === 'b' || (btn === 'start' && opts.startCloses)) {
        if (opts.cancel === false) return;
        Audio.sfx('back');
        return finish(null);
      } else return;
      Audio.sfx('blip');
      paint();
    });
    ul.addEventListener('click', (e) => {
      const b = e.target.closest('.item');
      if (!b) return;
      sel = +b.dataset.i;
      paint();
      pick(sel);
    });
    paint();
  });
}

/** Pergunta Sim/Não junto com uma fala. */
export async function ask(text, who = null) {
  await say(text, who, { keepOpen: true });
  const v = await choose(['Sim', 'Não'], { cls: 'yesno', cancel: true });
  closeDialog();
  return v === 0;
}

/** Pergunta com várias respostas. */
export async function askChoice(text, options, who = null, cancel = true) {
  await say(text, who, { keepOpen: true });
  const v = await choose(options, { cls: 'yesno wide', cancel });
  closeDialog();
  return v;
}

export function banner(text, ms = 2200) {
  const el = $('#banner');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), ms);
}

export function toast(text, ms = 1600) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('#screen').appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export function fade(out, ms = 260, color = '#000') {
  const el = $('#fade');
  el.style.background = color;
  el.style.transitionDuration = `${ms}ms`;
  el.classList.toggle('on', out);
  return new Promise((r) => setTimeout(r, ms + 20));
}

export function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Campo de texto (nome do jogador, apelido). */
export function promptText(title, value = '', max = 10) {
  const panel = document.createElement('div');
  panel.className = 'panel prompt';
  panel.innerHTML = `<div class="panel-title">${title}</div><input maxlength="${max}" autocomplete="off" autocapitalize="words" spellcheck="false"><div class="row"><button class="btn ok">OK</button></div>`;
  $('#overlay').appendChild(panel);
  const input = $('input', panel);
  input.value = value;
  setTimeout(() => input.focus(), 50);
  return new Promise((resolve) => {
    const finish = () => {
      const v = input.value.trim().replace(/\s+/g, ' ').slice(0, max);
      pop();
      panel.remove();
      resolve(v || value);
    };
    const pop = Input.push((btn) => {
      if (btn === 'a' && document.activeElement !== input) finish();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
        finish();
      }
    });
    $('.ok', panel).addEventListener('click', finish);
  });
}

/**
 * Painel do código do save.
 * mode 'export': mostra o código com o botão Copiar. mode 'import': campo para colar; devolve o texto ou null.
 */
export function saveCodePanel(mode, code = '') {
  const panel = document.createElement('div');
  panel.className = 'panel prompt savecode';
  const exp = mode === 'export';
  panel.innerHTML = `<div class="panel-title">${exp ? 'Cópia do save' : 'Colar save'}</div>
    <p class="sc-help">${
      exp
        ? 'Toque em <b>Copiar</b> e guarde o código num lugar seguro (Notas ou WhatsApp). Para recuperar, use <b>Colar save</b>.'
        : 'Cole aqui o código que você copiou. O jogo salvo neste aparelho será trocado por ele.'
    }</p>
    <textarea spellcheck="false" autocomplete="off" autocapitalize="off" ${exp ? 'readonly' : 'placeholder="ELEMARA1-…"'}></textarea>
    <div class="row">${exp ? '<button class="btn ok">Copiar</button>' : '<button class="btn paste">Colar</button><button class="btn ok">Carregar</button>'}<button class="btn no">${exp ? 'Fechar' : 'Cancelar'}</button></div>
    <p class="sc-msg"></p>`;
  $('#overlay').appendChild(panel);
  const ta = $('textarea', panel);
  const msg = $('.sc-msg', panel);
  ta.value = code;
  return new Promise((resolve) => {
    const finish = (v) => {
      pop();
      panel.remove();
      resolve(v);
    };
    const pop = Input.push((btn) => {
      if (document.activeElement === ta) return;
      if (btn === 'b') finish(null);
    });
    const copy = async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(code);
        ok = true;
      } catch {
        // sem acesso à área de transferência: seleciona o texto para copiar à mão
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, code.length);
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
      }
      msg.textContent = ok ? '✔ Código copiado! Cole em Notas ou mande para você no WhatsApp.' : 'Selecione o texto acima e toque em Copiar.';
    };
    $('.no', panel).addEventListener('click', () => finish(null));
    if (exp) $('.ok', panel).addEventListener('click', copy);
    else {
      $('.paste', panel).addEventListener('click', async () => {
        try {
          ta.value = await navigator.clipboard.readText();
        } catch {
          ta.focus();
          msg.textContent = 'Toque e segure no campo e escolha Colar.';
        }
      });
      $('.ok', panel).addEventListener('click', () => {
        const v = ta.value.trim();
        if (!v) {
          msg.textContent = 'O campo está vazio. Cole o código primeiro.';
          return;
        }
        finish(v);
      });
    }
  });
}
