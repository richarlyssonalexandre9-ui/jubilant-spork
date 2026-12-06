import * as THREE from 'three';
import type { InspectableId } from '../data/inspectables';
import type { BoxDef, LevelDef, LightDef } from '../data/level';
import type { MaterialLibrary } from './materials';

/** Ordem das faces do BoxGeometry: +X, -X, +Y, -Y, +Z, -Z. */
const FACE_TOP = 2;

/**
 * Cria uma caixa com UVs em METROS (para a textura não esticar em caixas de tamanhos diferentes).
 */
function boxGeometry(def: BoxDef): THREE.BoxGeometry {
  const [x0, y0, z0] = def.min;
  const [x1, y1, z1] = def.max;
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  // Tamanho (u, v) e deslocamento de cada face, em metros
  const faces: [number, number, number, number][] = [
    [d, h, z0, y0], // +X
    [d, h, z0, y0], // -X
    [w, d, x0, z0], // +Y
    [w, d, x0, z0], // -Y
    [w, h, x0, y0], // +Z
    [w, h, x0, y0], // -Z
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv, ou, ov] = faces[f]!;
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov);
    }
  }
  uv.needsUpdate = true;
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return geo;
}

/**
 * Constrói a cena 3D de um `LevelDef`. Não contém regra de jogo: só desenha.
 * Mantém um mapa ID → objeto 3D para os inspecionáveis (destaque, efeitos).
 */
export class LevelView {
  readonly root = new THREE.Group();
  readonly inspectableObjects = new Map<InspectableId, THREE.Group>();
  private readonly flickering: { light: THREE.PointLight; base: number; phase: number }[] = [];

  constructor(
    level: LevelDef,
    private readonly materials: MaterialLibrary,
  ) {
    this.root.name = `level:${level.id}`;

    const statics = new THREE.Group();
    statics.name = 'static';
    for (const def of level.boxes) {
      const mesh = this.createMesh(def, false);
      if (mesh) statics.add(mesh);
    }
    this.root.add(statics);

    for (const placement of level.inspectables) {
      const group = new THREE.Group();
      group.name = `inspectable:${placement.id}`;
      group.userData.inspectableId = placement.id;
      for (const part of placement.parts) {
        const mesh = this.createMesh(part, true);
        if (mesh) group.add(mesh);
      }
      this.inspectableObjects.set(placement.id, group);
      this.root.add(group);
    }

    for (const def of level.lights) this.root.add(...this.createLight(def));
  }

  /** Animações puramente visuais (oscilação de chamas). */
  update(time: number): void {
    for (const f of this.flickering) {
      const t = time * 9 + f.phase;
      const n = Math.sin(t) * 0.5 + Math.sin(t * 2.3 + 1.7) * 0.3 + Math.sin(t * 5.1) * 0.2;
      f.light.intensity = f.base * (0.85 + n * 0.12);
    }
  }

  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        // Materiais únicos (inspecionáveis) são descartados aqui; os compartilhados, pela MaterialLibrary
        if (o.userData.uniqueMaterials) for (const m of mats) m.dispose();
      }
    });
  }

  private createMesh(def: BoxDef, unique: boolean): THREE.Mesh | null {
    if (def.visible === false) return null;
    const get = (k: BoxDef['material']) => (unique ? this.materials.getUnique(k) : this.materials.get(k));
    const base = get(def.material);
    let material: THREE.Material | THREE.Material[] = base;
    if (def.top && def.top !== def.material) {
      const mats: THREE.Material[] = Array.from({ length: 6 }, () => base);
      mats[FACE_TOP] = get(def.top);
      material = mats;
    }
    const mesh = new THREE.Mesh(boxGeometry(def), material);
    mesh.castShadow = def.castShadow !== false;
    mesh.receiveShadow = true;
    mesh.userData.uniqueMaterials = unique;
    return mesh;
  }

  private createLight(def: LightDef): THREE.Object3D[] {
    switch (def.kind) {
      case 'hemisphere':
        return [new THREE.HemisphereLight(def.sky, def.ground, def.intensity)];
      case 'directional': {
        const light = new THREE.DirectionalLight(def.color, def.intensity);
        light.position.set(...def.position);
        light.target.position.set(...def.target);
        if (def.castShadow) {
          light.castShadow = true;
          light.shadow.mapSize.set(2048, 2048);
          const cam = light.shadow.camera;
          cam.left = -14;
          cam.right = 14;
          cam.top = 14;
          cam.bottom = -14;
          cam.near = 1;
          cam.far = 60;
          light.shadow.bias = -0.0004;
          light.shadow.normalBias = 0.02;
        }
        return [light, light.target];
      }
      case 'point': {
        const light = new THREE.PointLight(def.color, def.intensity, def.distance, 2);
        light.position.set(...def.position);
        light.castShadow = def.castShadow ?? false;
        if (def.flicker) this.flickering.push({ light, base: def.intensity, phase: Math.random() * 100 });
        return [light];
      }
    }
  }
}
