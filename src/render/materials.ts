import * as THREE from 'three';
import { MATERIAL_KEYS, type MaterialKey } from '../data/materials';
import { getPatternTexture, type TexturePattern } from './textures';

/** Aparência de cada `MaterialKey` (definido em `src/data/materials.ts`). */
interface MaterialSpec {
  color: number;
  roughness: number;
  metalness?: number;
  pattern?: TexturePattern;
  /** Metros cobertos por uma repetição da textura. */
  scale?: number;
  emissive?: number;
  emissiveIntensity?: number;
}

const SPECS: Record<MaterialKey, MaterialSpec> = {
  plaster: { color: 0x9c9384, roughness: 0.95, pattern: 'grime', scale: 2.5 },
  plaster_stained: { color: 0x8d8473, roughness: 0.95, pattern: 'grime', scale: 2 },
  ceiling: { color: 0x8a8478, roughness: 0.95, pattern: 'grime', scale: 3 },
  wood_floor: { color: 0x6b4a30, roughness: 0.8, pattern: 'planks', scale: 1.6 },
  tile: { color: 0x8f8c82, roughness: 0.55, pattern: 'tiles', scale: 1.2 },
  concrete: { color: 0x6e6b66, roughness: 0.95, pattern: 'grime', scale: 2 },
  wood_dark: { color: 0x4a3322, roughness: 0.75, pattern: 'planks', scale: 1.2 },
  wood_light: { color: 0x8a6a48, roughness: 0.75, pattern: 'planks', scale: 1.2 },
  wood_plank: { color: 0x6e5236, roughness: 0.9, pattern: 'planks', scale: 2.5 },
  fabric: { color: 0x4d5a4a, roughness: 1, pattern: 'fabric', scale: 0.8 },
  fabric_light: { color: 0x9e978a, roughness: 1, pattern: 'fabric', scale: 0.8 },
  fabric_brown: { color: 0x7a5534, roughness: 1, pattern: 'fabric', scale: 0.3 },
  cardboard: { color: 0x8a6c45, roughness: 0.95, pattern: 'grime', scale: 0.8 },
  metal: { color: 0x7d8287, roughness: 0.45, metalness: 0.7, pattern: 'grime', scale: 1 },
  rubber: { color: 0x22252a, roughness: 0.8, pattern: 'smooth', scale: 0.5 },
  plastic_dark: { color: 0x1f1f22, roughness: 0.5, pattern: 'smooth', scale: 0.5 },
  ceramic: { color: 0xc9c6bd, roughness: 0.35, pattern: 'grime', scale: 1.5 },
  mirror: { color: 0xaab2b8, roughness: 0.08, metalness: 0.9, pattern: 'grime', scale: 0.8 },
  paper: { color: 0xc8b991, roughness: 0.95, pattern: 'grime', scale: 0.6 },
  leather: { color: 0x4a2a1a, roughness: 0.7, pattern: 'smooth', scale: 0.3 },
  wax: { color: 0xe8dcc0, roughness: 0.6, emissive: 0x3a2008, emissiveIntensity: 1 },
  flame: { color: 0xffc070, roughness: 1, emissive: 0xffa040, emissiveIntensity: 3 },
  roof: { color: 0x3b3530, roughness: 1, pattern: 'grime', scale: 3 },
  ground: { color: 0x2c2a24, roughness: 1, pattern: 'grime', scale: 4 },
};

export class MaterialLibrary {
  private readonly materials = new Map<MaterialKey, THREE.MeshStandardMaterial>();

  constructor() {
    for (const key of MATERIAL_KEYS) this.materials.set(key, this.create(SPECS[key]));
  }

  /** Material compartilhado (NÃO altere suas propriedades por objeto). */
  get(key: MaterialKey): THREE.MeshStandardMaterial {
    const m = this.materials.get(key);
    if (!m) throw new Error(`Material desconhecido: ${key}`);
    return m;
  }

  /** Cópia própria, para objetos que mudam de aparência (ex.: destaque de inspecionável). */
  getUnique(key: MaterialKey): THREE.MeshStandardMaterial {
    return this.get(key).clone();
  }

  dispose(): void {
    for (const m of this.materials.values()) m.dispose();
  }

  private create(spec: MaterialSpec): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: spec.roughness,
      metalness: spec.metalness ?? 0,
      emissive: spec.emissive ?? 0x000000,
      emissiveIntensity: spec.emissiveIntensity ?? 1,
    });
    if (spec.pattern) {
      // As UVs das caixas estão em METROS (ver LevelView); a repetição converte para a escala da textura.
      const tex = getPatternTexture(spec.pattern).clone();
      const s = 1 / (spec.scale ?? 1);
      tex.repeat.set(s, s);
      tex.needsUpdate = true;
      material.map = tex;
    }
    return material;
  }
}
