// Golpes. cat: 'fis' (Ataque × Defesa), 'esp' (Especial × Especial), 'est' (efeito, sem dano).
// eff: { st: status, ch: chance% } · { stat, n, self } · { heal } · { drain } · { recoil } · prio · crit
// status: qmd (queimado), env (envenenado), par (paralisado), son (dormindo), cng (congelado)
const M = (id, name, el, cat, pow, acc, pp, eff = {}) => ({ id, name, el, cat, pow, acc, pp, ...eff });

const LIST = [
  // Comum
  M('investida', 'Investida', 'comum', 'fis', 40, 100, 35),
  M('arranhao', 'Arranhão', 'comum', 'fis', 40, 100, 35),
  M('corrida', 'Corrida Veloz', 'comum', 'fis', 40, 100, 30, { prio: 1 }),
  M('pancada', 'Pancada Dupla', 'comum', 'fis', 65, 95, 20),
  M('esmagar', 'Golpe Esmagador', 'comum', 'fis', 85, 90, 15),
  M('investidatotal', 'Investida Total', 'comum', 'fis', 120, 100, 10, { recoil: 0.33 }),
  M('rugido', 'Rugido', 'comum', 'est', 0, 100, 30, { stat: 'atk', n: -1 }),
  M('encarar', 'Encarar', 'comum', 'est', 0, 100, 30, { stat: 'def', n: -1 }),
  M('foco', 'Foco Total', 'comum', 'est', 0, 100, 20, { stat: 'atk', n: 2, self: true }),
  M('descanso', 'Descanso', 'comum', 'est', 0, 100, 10, { heal: 0.5 }),
  M('cantiga', 'Cantiga de Ninar', 'comum', 'est', 0, 60, 15, { st: 'son', ch: 100 }),
  // Fogo
  M('faisca', 'Faísca', 'fogo', 'esp', 40, 100, 25, { st: 'qmd', ch: 10 }),
  M('garraflama', 'Garra Flamejante', 'fogo', 'fis', 65, 95, 20, { st: 'qmd', ch: 10 }),
  M('boladefogo', 'Bola de Fogo', 'fogo', 'esp', 80, 100, 15, { st: 'qmd', ch: 10 }),
  M('investidaignea', 'Investida Ígnea', 'fogo', 'fis', 105, 95, 10, { recoil: 0.25, st: 'qmd', ch: 10 }),
  M('labareda', 'Labareda', 'fogo', 'esp', 110, 85, 5, { st: 'qmd', ch: 30 }),
  M('fogofatuo', 'Fogo-Fátuo', 'fogo', 'est', 0, 85, 15, { st: 'qmd', ch: 100 }),
  // Água
  M('borrifo', 'Borrifo', 'agua', 'esp', 40, 100, 25),
  M('bolhas', 'Bolhas', 'agua', 'esp', 45, 100, 30, { stat: 'vel', n: -1, ch: 20 }),
  M('jato', "Jato d'Água", 'agua', 'esp', 65, 100, 20),
  M('caudaaquatica', 'Cauda Aquática', 'agua', 'fis', 85, 95, 15),
  M('onda', 'Onda Gigante', 'agua', 'esp', 90, 100, 10),
  M('maremoto', 'Maremoto', 'agua', 'esp', 110, 80, 5),
  M('fonte', 'Fonte Restauradora', 'agua', 'est', 0, 100, 10, { heal: 0.5 }),
  // Planta
  M('folha', 'Folha Cortante', 'planta', 'fis', 45, 100, 25),
  M('vinha', 'Chicote de Vinha', 'planta', 'fis', 60, 100, 20),
  M('dreno', 'Dreno Verde', 'planta', 'esp', 55, 100, 15, { drain: 0.5 }),
  M('petalas', 'Rajada de Pétalas', 'planta', 'esp', 90, 100, 10),
  M('troncada', 'Troncada', 'planta', 'fis', 95, 90, 10),
  M('tempestadefloral', 'Tempestade Floral', 'planta', 'esp', 110, 85, 5),
  M('esporo', 'Esporo do Sono', 'planta', 'est', 0, 75, 15, { st: 'son', ch: 100 }),
  // Elétrico
  M('choque', 'Choque', 'eletrico', 'esp', 40, 100, 30, { st: 'par', ch: 10 }),
  M('centelha', 'Centelha', 'eletrico', 'fis', 65, 100, 20, { st: 'par', ch: 30 }),
  M('raio', 'Raio', 'eletrico', 'esp', 90, 100, 15, { st: 'par', ch: 10 }),
  M('investidavoltaica', 'Investida Voltaica', 'eletrico', 'fis', 105, 100, 10, { recoil: 0.33 }),
  M('trovao', 'Trovão', 'eletrico', 'esp', 110, 70, 5, { st: 'par', ch: 30 }),
  M('ondaeletrica', 'Onda Elétrica', 'eletrico', 'est', 0, 90, 20, { st: 'par', ch: 100 }),
  // Rocha
  M('pedras', 'Lançar Pedras', 'rocha', 'fis', 50, 90, 20),
  M('poeira', 'Nuvem de Poeira', 'rocha', 'esp', 55, 95, 20, { stat: 'atk', n: -1, ch: 30 }),
  M('avalanche', 'Avalanche', 'rocha', 'fis', 75, 100, 15),
  M('laminapedra', 'Lâmina de Pedra', 'rocha', 'fis', 90, 90, 10, { crit: true }),
  M('terremoto', 'Terremoto', 'rocha', 'fis', 100, 100, 10),
  M('joias', 'Chuva de Joias', 'rocha', 'esp', 85, 100, 10),
  M('muralha', 'Muralha', 'rocha', 'est', 0, 100, 20, { stat: 'def', n: 2, self: true }),
  // Vento
  M('rajada', 'Rajada', 'vento', 'esp', 40, 100, 35),
  M('asa', 'Asa Cortante', 'vento', 'fis', 60, 100, 25),
  M('cortedear', 'Corte de Ar', 'vento', 'esp', 75, 95, 15),
  M('mergulho', 'Mergulho Aéreo', 'vento', 'fis', 90, 95, 15),
  M('furacao', 'Furacão', 'vento', 'esp', 110, 70, 5),
  M('ventodecauda', 'Vento de Cauda', 'vento', 'est', 0, 100, 15, { stat: 'vel', n: 2, self: true }),
  // Gelo
  M('nevefina', 'Neve Fina', 'gelo', 'esp', 40, 100, 25, { st: 'cng', ch: 10 }),
  M('presagelida', 'Presa Gélida', 'gelo', 'fis', 65, 95, 15, { st: 'cng', ch: 10 }),
  M('raiogelido', 'Raio Gélido', 'gelo', 'esp', 90, 100, 10, { st: 'cng', ch: 10 }),
  M('martelogelo', 'Martelo de Gelo', 'gelo', 'fis', 95, 90, 10),
  M('nevasca', 'Nevasca', 'gelo', 'esp', 110, 70, 5, { st: 'cng', ch: 10 }),
  M('brumagelida', 'Bruma Gélida', 'gelo', 'est', 0, 100, 20, { stat: 'esp', n: 2, self: true }),
  // Veneno
  M('ferrao', 'Ferrão', 'veneno', 'fis', 40, 100, 30, { st: 'env', ch: 30 }),
  M('acido', 'Ácido', 'veneno', 'esp', 50, 100, 25, { stat: 'def', n: -1, ch: 20 }),
  M('presatoxica', 'Presa Tóxica', 'veneno', 'fis', 80, 100, 15, { st: 'env', ch: 30 }),
  M('bombalodo', 'Bomba de Lodo', 'veneno', 'esp', 90, 100, 10, { st: 'env', ch: 30 }),
  M('lamatoxica', 'Lama Tóxica', 'veneno', 'esp', 110, 80, 5, { st: 'env', ch: 40 }),
  M('povenenoso', 'Pó Venenoso', 'veneno', 'est', 0, 80, 20, { st: 'env', ch: 100 }),
  // Metal
  M('garrametal', 'Garra de Metal', 'metal', 'fis', 50, 95, 25, { stat: 'atk', n: 1, self: true, ch: 20 }),
  M('raiometalico', 'Raio Metálico', 'metal', 'esp', 70, 100, 15),
  M('cabecadaferro', 'Cabeçada de Ferro', 'metal', 'fis', 80, 100, 15),
  M('laminaaco', 'Lâmina de Aço', 'metal', 'fis', 100, 90, 10, { crit: true }),
  M('canhaoaco', 'Canhão de Aço', 'metal', 'esp', 105, 90, 5),
  M('escudoferro', 'Escudo de Ferro', 'metal', 'est', 0, 100, 15, { stat: 'def', n: 2, self: true }),
  // Sombra
  M('golpebaixo', 'Golpe Baixo', 'sombra', 'fis', 40, 100, 20, { prio: 1 }),
  M('mordida', 'Mordida', 'sombra', 'fis', 60, 100, 25),
  M('garranoturna', 'Garra Noturna', 'sombra', 'fis', 75, 100, 15, { crit: true }),
  M('bolasombria', 'Bola Sombria', 'sombra', 'esp', 80, 100, 15, { stat: 'esp', n: -1, ch: 20 }),
  M('abismo', 'Abismo', 'sombra', 'esp', 110, 85, 5),
  M('olharsombrio', 'Olhar Sombrio', 'sombra', 'est', 0, 100, 20, { stat: 'vel', n: -2 }),
  // Luz
  M('brilho', 'Brilho', 'luz', 'esp', 40, 100, 30),
  M('lancaluz', 'Lança de Luz', 'luz', 'fis', 75, 100, 15),
  M('raiodeluz', 'Raio de Luz', 'luz', 'esp', 80, 100, 15),
  M('explosaoestelar', 'Explosão Estelar', 'luz', 'esp', 110, 85, 5),
  M('clarao', 'Clarão', 'luz', 'est', 0, 100, 20, { stat: 'atk', n: -1 }),
  M('bencao', 'Bênção', 'luz', 'est', 0, 100, 10, { heal: 0.5 }),
];

export const MOVES = Object.fromEntries(LIST.map((m) => [m.id, m]));

// Golpes de cada elemento em ordem de força, para montar o que cada fera aprende ao subir de nível.
export const POOLS = {
  comum: { fis: ['investida', 'corrida', 'pancada', 'esmagar', 'investidatotal'], esp: ['investida', 'pancada', 'esmagar'], est: ['rugido', 'encarar', 'foco', 'descanso', 'cantiga'] },
  fogo: { fis: ['garraflama', 'investidaignea'], esp: ['faisca', 'boladefogo', 'labareda'], est: ['fogofatuo'] },
  agua: { fis: ['caudaaquatica'], esp: ['borrifo', 'bolhas', 'jato', 'onda', 'maremoto'], est: ['fonte'] },
  planta: { fis: ['folha', 'vinha', 'troncada'], esp: ['dreno', 'petalas', 'tempestadefloral'], est: ['esporo'] },
  eletrico: { fis: ['centelha', 'investidavoltaica'], esp: ['choque', 'raio', 'trovao'], est: ['ondaeletrica'] },
  rocha: { fis: ['pedras', 'avalanche', 'laminapedra', 'terremoto'], esp: ['poeira', 'joias'], est: ['muralha'] },
  vento: { fis: ['asa', 'mergulho'], esp: ['rajada', 'cortedear', 'furacao'], est: ['ventodecauda'] },
  gelo: { fis: ['presagelida', 'martelogelo'], esp: ['nevefina', 'raiogelido', 'nevasca'], est: ['brumagelida'] },
  veneno: { fis: ['ferrao', 'presatoxica'], esp: ['acido', 'bombalodo', 'lamatoxica'], est: ['povenenoso'] },
  metal: { fis: ['garrametal', 'cabecadaferro', 'laminaaco'], esp: ['raiometalico', 'canhaoaco'], est: ['escudoferro'] },
  sombra: { fis: ['golpebaixo', 'mordida', 'garranoturna'], esp: ['bolasombria', 'abismo'], est: ['olharsombrio'] },
  luz: { fis: ['lancaluz'], esp: ['brilho', 'raiodeluz', 'explosaoestelar'], est: ['clarao', 'bencao'] },
};

const ST_TXT = { qmd: 'queimar o alvo', env: 'envenenar o alvo', par: 'paralisar o alvo', son: 'fazer o alvo dormir', cng: 'congelar o alvo' };
const STAT_TXT = { atk: 'o Ataque', def: 'a Defesa', esp: 'o Especial', vel: 'a Velocidade' };
const frac = (x) => (x >= 0.49 && x <= 0.51 ? 'metade' : Math.abs(x - 1 / 3) < 0.02 ? 'um terço' : x === 0.25 ? 'um quarto' : `${Math.round(x * 100)}%`);

/** Descrição do golpe em português, montada a partir dos números (poder, precisão e efeitos). */
export function moveDesc(m) {
  if (!m) return '';
  const out = [];
  if (m.cat === 'est') out.push(m.acc >= 100 ? 'Golpe de efeito, sem dano.' : `Golpe de efeito, sem dano (${m.acc}% de precisão).`);
  else out.push(`Ataque ${m.cat === 'fis' ? 'físico' : 'especial'} com poder ${m.pow} e ${m.acc}% de precisão.`);
  if (m.prio) out.push('Sempre age primeiro.');
  if (m.crit) out.push('Acerta golpes críticos com mais facilidade.');
  if (m.drain) out.push(`Recupera vida igual a ${frac(m.drain)} do dano causado.`);
  if (m.recoil) out.push(`Quem usa sofre ${frac(m.recoil)} do dano de volta.`);
  if (m.heal) out.push(`Recupera ${frac(m.heal)} da vida de quem usa.`);
  if (m.st) {
    const v = ST_TXT[m.st] || 'atrapalhar o alvo';
    out.push(!m.ch || m.ch >= 100 ? `Tenta ${v}.` : `${m.ch}% de chance de ${v}.`);
  }
  if (m.stat) {
    const what = STAT_TXT[m.stat] || 'um atributo';
    const how = `${m.n > 0 ? 'Aumenta' : 'Diminui'}${Math.abs(m.n) >= 2 ? ' muito' : ''} ${what} ${m.self ? 'de quem usa' : 'do alvo'}`;
    out.push(m.ch && m.ch < 100 && m.cat !== 'est' ? `${m.ch}% de chance: ${how.charAt(0).toLowerCase() + how.slice(1)}.` : `${how}.`);
  }
  return out.join(' ');
}
