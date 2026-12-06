/**
 * Chaves de material. A camada de dados só conhece NOMES de materiais;
 * a aparência de cada um (cor, rugosidade, textura) é decidida em `src/render/materials.ts`.
 */
export const MATERIAL_KEYS = [
  'plaster', // reboco das paredes internas
  'plaster_stained', // reboco manchado de umidade (face interna das paredes externas)
  'ceiling', // forro
  'wood_floor', // assoalho
  'tile', // piso cerâmico (cozinha, banheiro)
  'concrete',
  'wood_dark', // móveis
  'wood_light',
  'wood_plank', // tábuas pregadas nas janelas/portas
  'fabric', // estofado
  'fabric_light', // lençóis
  'fabric_brown', // pelúcia
  'cardboard',
  'metal',
  'rubber',
  'plastic_dark',
  'ceramic',
  'mirror',
  'paper',
  'leather',
  'wax',
  'flame', // emissivo (chama de vela, vidro do lampião)
  'roof',
  'ground',
] as const;

export type MaterialKey = (typeof MATERIAL_KEYS)[number];
