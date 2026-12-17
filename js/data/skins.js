// Tipo de pele de cada fera (o 2D e o 3D desenham a mesma): pelo, escamas, penas, carapaça, pedra, metal, folha ou lisa.
/** Tipo de pele de uma espécie (pelo corpo e pelos elementos). */
export function skinOf(sp) {
  if (!sp) return 'smooth';
  const t = sp.types || [];
  switch (sp.plan) {
    case 'bird':
      return 'feather';
    case 'fish':
    case 'serpent':
      return 'scale';
    case 'bug':
      return 'chitin';
    case 'golem':
      return t.includes('metal') ? 'metal' : 'stone';
    case 'plant':
      return 'leaf';
    case 'blob':
    case 'wisp':
      return 'smooth';
    case 'biped':
      return t.includes('veneno') ? 'smooth' : 'scale';
    case 'quad':
      return t.includes('agua') || t.includes('rocha') ? 'scale' : 'fur';
    default:
      return 'smooth';
  }
}
