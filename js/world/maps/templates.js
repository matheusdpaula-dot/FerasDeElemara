// Modelos de interiores reaproveitados: casas, Postos de cura (com loja) e templos dos Guardiões.
const MARKS = '0123456789djnqryz';

function withPeople(rows, people) {
  const g = rows.map((r) => r.split(''));
  const npcs = {};
  people.forEach((p, i) => {
    const m = MARKS[i];
    const { x, y, ...d } = p;
    if (!g[y] || g[y][x] == null) throw new Error(`pessoa fora do mapa em ${x},${y}`);
    d.on = d.on || g[y][x];
    g[y][x] = m;
    npcs[m] = d;
  });
  return { rows: g.map((r) => r.join('')), npcs };
}

export function house(id, back, people = [], o = {}) {
  const rows = o.rows || ['XXXXXXXX', 'QQ__p_Q_', '________', '__LL____', '________', '___e____'];
  const { rows: r, npcs } = withPeople(rows, people);
  return { id, name: o.name || 'Casa', type: 'inside', music: o.music ?? null, bg: 'inside', rows: r, links: o.links || [back], npcs, items: o.items, inspect: o.inspect, ground: '_', onEnter: o.onEnter };
}

export function posto(id, back, tier, extra = [], o = {}) {
  const rows = ['XXXXXXXXXX', 'M_h_____QQ', '__KKKKKK__', '__________', '_@@@@@@@@_', '__________', '____e_____'];
  const people = [
    { x: 3, y: 1, id: 'curandeira', name: o.healerName || 'Curandeira', look: 'healer', talk: 'posto_cura' },
    { x: 6, y: 1, id: 'lojista', name: 'Lojista', look: 'clerk', talk: 'posto_loja', shop: tier },
    ...extra,
  ];
  const { rows: r, npcs } = withPeople(rows, people);
  return {
    id,
    name: o.name || 'Posto de Cura',
    type: 'inside',
    music: 'town',
    bg: 'inside',
    rows: r,
    links: [back],
    npcs,
    healPoint: true,
    inspect: [
      { x: 0, y: 1, script: 'guarda_cristal' },
      { x: 2, y: 1, text: 'O Altar de Cura brilha com uma luz morna. Dá vontade de tirar um cochilo.' },
      { x: 8, y: 1, text: 'Revistas: “Dez dicas para sua fera não roer o tapete” e “Orbes: tamanho é documento?”.' },
      { x: 9, y: 1, text: 'Um panfleto: “Feras felizes dormem bem. Domadores felizes também. Visite o Posto!”' },
    ],
    ground: '_',
  };
}

export function temple(id, back, o) {
  const rows = ['XXXXXXXXXXX', 'u---------u', '-----------', 'u---------u', '-----------', '--u-----u--', '-----------', 'u---------u', '-----------', '--u-----u--', '-----------', '-----e-----'];
  const people = [{ x: 5, y: 2, ...o.guardian }, ...(o.people || [])];
  const { rows: r, npcs } = withPeople(rows, people);
  return {
    id,
    name: o.name,
    type: 'inside',
    music: 'temple',
    bg: 'temple',
    rows: r,
    links: [back],
    npcs,
    tint: o.tint,
    ground: '-',
    inspect: [
      { x: 0, y: 1, text: o.statue },
      { x: 10, y: 1, text: o.statue },
    ],
  };
}
