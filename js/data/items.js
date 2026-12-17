import { SQ_ITEMS } from './sidequests.js';
// Itens da bolsa. kind: heal | revive | status | pp | orb | field | key
export const ITEMS = {
  pocao: { name: 'Poção', kind: 'heal', amount: 20, price: 200, desc: 'Recupera 20 de vida de uma fera.' },
  superpocao: { name: 'Superpoção', kind: 'heal', amount: 60, price: 600, desc: 'Recupera 60 de vida de uma fera.' },
  pocaomax: { name: 'Poção Máxima', kind: 'heal', amount: 9999, price: 2000, desc: 'Recupera toda a vida de uma fera.' },
  reviver: { name: 'Reviver', kind: 'revive', price: 1500, desc: 'Reanima uma fera desmaiada com metade da vida.' },
  antidoto: { name: 'Antídoto', kind: 'status', cures: ['env'], price: 100, desc: 'Cura o envenenamento.' },
  pomada: { name: 'Pomada Fria', kind: 'status', cures: ['qmd'], price: 150, desc: 'Cura queimaduras.' },
  despertador: { name: 'Sino Desperta', kind: 'status', cures: ['son', 'par', 'cng'], price: 200, desc: 'Acorda, descongela e tira a paralisia.' },
  curatotal: { name: 'Cura Total', kind: 'status', cures: ['qmd', 'env', 'par', 'son', 'cng'], price: 500, desc: 'Cura qualquer problema de estado.' },
  elixir: { name: 'Elixir', kind: 'pp', price: 1200, desc: 'Recarrega a energia de todos os golpes de uma fera.' },
  orbe: { name: 'Orbe', kind: 'orb', bonus: 1, price: 200, desc: 'Esfera de cristal para capturar feras selvagens.' },
  orbegrande: { name: 'Orbe Grande', kind: 'orb', bonus: 1.6, price: 600, desc: 'Orbe mais forte. Cada uma lançada na mesma batalha aumenta a chance: a 5ª sempre captura.' },
  orbemestre: { name: 'Orbe Mestre', kind: 'orb', bonus: 255, price: 0, desc: 'Captura qualquer fera, sem falhar. Só existe uma.' },
  repelente: { name: 'Repelente', kind: 'field', steps: 150, price: 350, desc: 'Afasta feras selvagens fracas por 150 passos.' },
  cordafuga: { name: 'Corda de Fuga', kind: 'field', price: 550, desc: 'Sai de cavernas e volta para o último santuário.' },
  // itens de missão
  carta: { name: 'Carta da Anciã', kind: 'key', desc: 'Uma carta lacrada para o curandeiro de Ventania.' },
  flordalua: { name: 'Flor-da-Lua', kind: 'key', desc: 'Uma flor prateada que só abre à noite. Alguém deve estar procurando por ela.' },
  engrenagem: { name: 'Engrenagem Antiga', kind: 'key', desc: 'Peça de bronze de uma máquina muito velha.' },
  cachecol: { name: 'Cachecol de Lã', kind: 'key', desc: 'Um cachecol quentinho, tricotado à mão.' },
  amuleto: { name: 'Amuleto de Âmbar', kind: 'key', desc: 'Um amuleto antigo achado no deserto.' },
  lanterna: { name: 'Lanterna', kind: 'key', desc: 'Ilumina cavernas escuras.' },
  passe: { name: 'Passe da Torre', kind: 'key', desc: 'Permite entrar na Torre dos Mestres.' },
  vara: { name: 'Vara de Pesca', kind: 'key', desc: 'Fique de frente para a água e aperte A para pescar feras aquáticas.' },
  carta_perdida: { name: 'Carta Perdida', kind: 'key', desc: 'Uma carta molhada de orvalho, com selo dos Correios de Ventania.' },
  ovo: { name: 'Ovo Misterioso', kind: 'key', desc: 'Um ovo quente, com pintas vermelhas. Às vezes ele se mexe sozinho.' },
  cogumelo: { name: 'Cogumelo Lunar', kind: 'key', desc: 'Um cogumelo azulado que brilha no escuro. Cheira a chuva.' },
  pena: { name: 'Pena Partilha', kind: 'key', desc: 'Com ela na bolsa, as feras que não lutaram também ganham metade da experiência.' },
};

Object.assign(ITEMS, SQ_ITEMS);

export const SHOP_STOCK = {
  basico: ['orbe', 'pocao', 'antidoto', 'pomada', 'despertador', 'repelente'],
  medio: ['orbe', 'orbegrande', 'pocao', 'superpocao', 'antidoto', 'pomada', 'despertador', 'repelente', 'cordafuga'],
  avancado: ['orbe', 'orbegrande', 'superpocao', 'pocaomax', 'reviver', 'curatotal', 'elixir', 'repelente', 'cordafuga'],
};
