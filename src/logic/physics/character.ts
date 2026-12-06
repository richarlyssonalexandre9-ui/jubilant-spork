import { EPSILON, type AABB } from '../../core/aabb';
import type { Vec3 } from '../../core/math';
import type { Collider, CollisionWorld } from './CollisionWorld';

/**
 * Controlador de personagem "move and slide" com AABB:
 *  - resolve um eixo por vez (X, Z, depois Y), empurrando para fora do que colidiu;
 *  - sobe degraus de até `stepHeight` automaticamente (escadas sem rampa);
 *  - "gruda" no chão ao descer degraus, se estava no chão no passo anterior;
 *  - divide movimentos grandes em sub-passos para não atravessar paredes finas.
 */

export interface CharacterShape {
  readonly radius: number;
  readonly height: number;
  readonly stepHeight: number;
}

export interface MoveResult {
  grounded: boolean;
  hitCeiling: boolean;
  blockedX: boolean;
  blockedZ: boolean;
}

const MAX_SUBSTEP = 0.1;
const scratch: Collider[] = [];

export const characterBox = (pos: Vec3, shape: CharacterShape): AABB => ({
  min: { x: pos.x - shape.radius, y: pos.y, z: pos.z - shape.radius },
  max: { x: pos.x + shape.radius, y: pos.y + shape.height, z: pos.z + shape.radius },
});

/**
 * Move o personagem (pés em `pos`, que é MODIFICADO) pelo deslocamento `delta`.
 * `wasGrounded`: se estava no chão no passo anterior (habilita subir/grudar em degraus).
 */
export function moveCharacter(
  world: CollisionWorld,
  pos: Vec3,
  delta: Vec3,
  shape: CharacterShape,
  wasGrounded: boolean,
): MoveResult {
  const result: MoveResult = { grounded: false, hitCeiling: false, blockedX: false, blockedZ: false };
  const largest = Math.max(Math.abs(delta.x), Math.abs(delta.y), Math.abs(delta.z));
  const steps = Math.max(1, Math.ceil(largest / MAX_SUBSTEP));

  for (let i = 0; i < steps; i++) {
    const canStep = wasGrounded || result.grounded;
    if (moveHorizontal(world, pos, 'x', delta.x / steps, shape, canStep)) result.blockedX = true;
    if (moveHorizontal(world, pos, 'z', delta.z / steps, shape, canStep)) result.blockedZ = true;
    const v = moveVertical(world, pos, delta.y / steps, shape);
    // "No chão" vale para a posição FINAL: o último sub-passo decide
    result.grounded = v === 'floor';
    if (v === 'ceiling') result.hitCeiling = true;
  }

  if (!result.grounded && wasGrounded && delta.y <= 0) {
    result.grounded = snapToGround(world, pos, shape);
  }
  return result;
}

/** Retorna true se foi bloqueado (não conseguiu andar nem subir). */
function moveHorizontal(
  world: CollisionWorld,
  pos: Vec3,
  axis: 'x' | 'z',
  d: number,
  shape: CharacterShape,
  canStep: boolean,
): boolean {
  if (d === 0) return false;
  pos[axis] += d;
  const hits = world.overlapping(characterBox(pos, shape), scratch);
  if (hits.length === 0) return false;

  // Tenta subir (degrau / obstáculo baixo)
  if (canStep) {
    let top = -Infinity;
    for (const c of hits) top = Math.max(top, c.box.max.y);
    const rise = top - pos.y;
    if (rise > 0 && rise <= shape.stepHeight) {
      const raised = { ...pos, y: top };
      if (world.isFree(characterBox(raised, shape))) {
        pos.y = top;
        return false;
      }
    }
  }

  // Empurra de volta para encostar na face do obstáculo
  if (d > 0) {
    let limit = Infinity;
    for (const c of hits) limit = Math.min(limit, c.box.min[axis]);
    pos[axis] = limit - shape.radius;
  } else {
    let limit = -Infinity;
    for (const c of hits) limit = Math.max(limit, c.box.max[axis]);
    pos[axis] = limit + shape.radius;
  }
  return true;
}

function moveVertical(
  world: CollisionWorld,
  pos: Vec3,
  d: number,
  shape: CharacterShape,
): 'floor' | 'ceiling' | null {
  if (d === 0) return null;
  pos.y += d;
  const hits = world.overlapping(characterBox(pos, shape), scratch);
  if (hits.length === 0) return null;
  if (d < 0) {
    let top = -Infinity;
    for (const c of hits) top = Math.max(top, c.box.max.y);
    pos.y = top;
    return 'floor';
  }
  let bottom = Infinity;
  for (const c of hits) bottom = Math.min(bottom, c.box.min.y);
  pos.y = bottom - shape.height;
  return 'ceiling';
}

/** Procura chão até `stepHeight` abaixo dos pés; se achar, encosta nele. */
function snapToGround(world: CollisionWorld, pos: Vec3, shape: CharacterShape): boolean {
  const probe = characterBox(pos, shape);
  probe.min.y = pos.y - shape.stepHeight;
  probe.max.y = pos.y + EPSILON * 2;
  const hits = world.overlapping(probe, scratch);
  let top = -Infinity;
  for (const c of hits) if (c.box.max.y <= pos.y + EPSILON) top = Math.max(top, c.box.max.y);
  if (top === -Infinity) return false;
  pos.y = top;
  return true;
}
