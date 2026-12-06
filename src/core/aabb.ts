import type { Vec3 } from './math';

/** Caixa alinhada aos eixos. Toda a colisão do jogo é feita com AABBs. */
export interface AABB {
  min: Vec3;
  max: Vec3;
}

/** Tolerância para que superfícies apenas encostadas não contem como sobreposição. */
export const EPSILON = 1e-4;

export const aabb = (min: Vec3, max: Vec3): AABB => ({ min: { ...min }, max: { ...max } });

export const aabbOverlaps = (a: AABB, b: AABB): boolean =>
  a.min.x < b.max.x - EPSILON &&
  a.max.x > b.min.x + EPSILON &&
  a.min.y < b.max.y - EPSILON &&
  a.max.y > b.min.y + EPSILON &&
  a.min.z < b.max.z - EPSILON &&
  a.max.z > b.min.z + EPSILON;

export const aabbUnion = (boxes: readonly AABB[]): AABB => {
  const first = boxes[0];
  if (!first) throw new Error('aabbUnion: lista vazia');
  const out = aabb(first.min, first.max);
  for (const b of boxes) {
    out.min.x = Math.min(out.min.x, b.min.x);
    out.min.y = Math.min(out.min.y, b.min.y);
    out.min.z = Math.min(out.min.z, b.min.z);
    out.max.x = Math.max(out.max.x, b.max.x);
    out.max.y = Math.max(out.max.y, b.max.y);
    out.max.z = Math.max(out.max.z, b.max.z);
  }
  return out;
};

export const aabbContainsPoint = (b: AABB, p: Vec3): boolean =>
  p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z;

/**
 * Interseção raio × AABB (método dos slabs).
 * Retorna a distância `t` (em unidades de `dir`, que deve ser normalizado) até a
 * entrada na caixa, 0 se a origem já está dentro, ou `null` se não acerta.
 */
export const rayAabb = (origin: Vec3, dir: Vec3, box: AABB, maxDist = Infinity): number | null => {
  let tMin = 0;
  let tMax = maxDist;
  for (const axis of ['x', 'y', 'z'] as const) {
    const o = origin[axis];
    const d = dir[axis];
    const lo = box.min[axis];
    const hi = box.max[axis];
    if (Math.abs(d) < 1e-12) {
      if (o < lo || o > hi) return null;
      continue;
    }
    let t1 = (lo - o) / d;
    let t2 = (hi - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin;
};
