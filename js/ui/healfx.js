// Animação do Posto de Cura: as orbes entram na máquina, ela brilha, as vidas enchem e as feras voltam.
import { Audio } from '../engine/audio.js';
import { creatureSVG } from '../art/creatures.js';
import { maxHp, monName } from '../battle/mon.js';
import { esc, wait } from './ui.js';

const pct = (m) => Math.max(0, Math.min(100, Math.round((100 * m.hp) / Math.max(1, maxHp(m)))));
const col = (p) => (p > 50 ? '#22c55e' : p > 20 ? '#f59e0b' : '#ef4444');

/** Mostra a animação; `doHeal` é chamado no meio, quando a máquina brilha. */
export async function healAnimation(party, doHeal) {
  const host = document.querySelector('#overlay');
  if (!host) { doHeal(); return; }
  const before = party.map((m) => ({ p: pct(m), faint: m.hp <= 0, status: !!m.status }));
  const el = document.createElement('div');
  el.className = 'healfx';
  el.innerHTML = `
    <div class="hf-machine">
      <div class="hf-top"><span class="hf-cross">✚</span> Altar de Cura</div>
      <div class="hf-tray">${party.map((_, i) => `<div class="hf-slot"><i class="hf-orb orb-s" style="--i:${i}"></i></div>`).join('')}</div>
      <div class="hf-beam"></div>
    </div>
    <div class="hf-cards">${party
      .map(
        (m, i) => `<div class="hf-card${before[i].faint ? ' faint' : ''}" style="--i:${i}">
          <div class="hf-art">${creatureSVG(m.species, { shiny: m.shiny })}</div>
          <div class="hf-name">${esc(monName(m))}</div>
          <div class="hf-bar"><i style="width:${before[i].p}%;background:${col(before[i].p)}"></i></div>
          ${before[i].status || before[i].faint ? '<b class="hf-tag">' + (before[i].faint ? 'KO' : '!') + '</b>' : ''}
        </div>`,
      )
      .join('')}</div>
    <div class="hf-sparks">${Array.from({ length: 18 }, (_, i) => `<span style="--x:${(i * 37) % 100}%;--d:${(i % 6) * 0.17}s;--s:${0.7 + (i % 3) * 0.3}">${i % 3 ? '✦' : '✚'}</span>`).join('')}</div>
    <div class="hf-done">Feras curadas!</div>`;
  host.appendChild(el);
  try {
    await wait(30);
    el.classList.add('in');
    await wait(350);
    // as orbes entram na bandeja, uma por vez
    for (let i = 0; i < party.length; i++) {
      el.querySelectorAll('.hf-orb')[i].classList.add('on');
      Audio.sfx('blip');
      await wait(220);
    }
    await wait(150);
    // a máquina brilha com a música de cura
    const ms = Audio.jingle('heal') || 1400;
    el.classList.add('glow');
    doHeal();
    await wait(450);
    el.classList.add('cards');
    el.querySelectorAll('.hf-card').forEach((c) => {
      c.classList.remove('faint');
      const t = c.querySelector('.hf-tag');
      if (t) t.remove();
      const bar = c.querySelector('.hf-bar i');
      bar.style.width = '100%';
      bar.style.background = col(100);
    });
    await wait(Math.max(900, ms - 600));
    el.classList.add('done');
    Audio.sfx('heal');
    await wait(900);
    el.classList.add('out');
    await wait(300);
  } finally {
    el.remove();
  }
}
