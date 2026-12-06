import { aabb, aabbOverlaps, rayAabb, type AABB } from '../../core/aabb';
import { fromTuple, type Vec3 } from '../../core/math';
import type { InspectableId } from '../../data/inspectables';
import type { BoxDef, LevelDef } from '../../data/level';

/** Um colisor estático. `ownerId` marca as partes sólidas de um inspecionável. */
export interface Collider {
  readonly box: AABB;
  readonly ownerId: InspectableId | null;
}

export interface RayHit {
  readonly distance: number;
  readonly collider: Collider;
}

const toAabb = (def: BoxDef): AABB => aabb(fromTuple(def.min), fromTuple(def.max));

/**
 * Mundo de colisão estático, feito só de AABBs.
 * Busca linear: com algumas centenas de caixas por cenário é suficiente.
 * Se um cenário ficar grande, troque por uma grade uniforme aqui dentro —
 * a interface pública (overlapping / isFree / raycast) não precisa mudar.
 */
export class CollisionWorld {
  private readonly colliders: Collider[] = [];

  static fromLevel(level: LevelDef): CollisionWorld {
    const world = new CollisionWorld();
    for (const def of level.boxes) {
      if (def.solid !== false) world.add(toAabb(def));
    }
    for (const placement of level.inspectables) {
      for (const part of placement.parts) {
        if (part.solid !== false) world.add(toAabb(part), placement.id);
      }
    }
    return world;
  }

  get size(): number {
    return this.colliders.length;
  }

  add(box: AABB, ownerId: InspectableId | null = null): void {
    this.colliders.push({ box, ownerId });
  }

  overlapping(box: AABB, out: Collider[] = []): Collider[] {
    out.length = 0;
    for (const c of this.colliders) if (aabbOverlaps(c.box, box)) out.push(c);
    return out;
  }

  isFree(box: AABB): boolean {
    for (const c of this.colliders) if (aabbOverlaps(c.box, box)) return false;
    return true;
  }

  /** Colisor mais próximo atingido pelo raio (`dir` normalizado). */
  raycast(origin: Vec3, dir: Vec3, maxDist: number, filter?: (c: Collider) => boolean): RayHit | null {
    let best: RayHit | null = null;
    for (const c of this.colliders) {
      if (filter && !filter(c)) continue;
      const t = rayAabb(origin, dir, c.box, best ? best.distance : maxDist);
      if (t !== null && (!best || t < best.distance)) best = { distance: t, collider: c };
    }
    return best;
  }
}
