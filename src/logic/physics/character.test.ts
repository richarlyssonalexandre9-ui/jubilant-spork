import { describe, expect, it } from 'vitest';
import { aabb } from '../../core/aabb';
import { vec3 } from '../../core/math';
import { moveCharacter, type CharacterShape } from './character';
import { CollisionWorld } from './CollisionWorld';

const SHAPE: CharacterShape = { radius: 0.25, height: 1.75, stepHeight: 0.35 };

const worldWith = (...boxes: [number, number, number, number, number, number][]) => {
  const world = new CollisionWorld();
  for (const [x0, y0, z0, x1, y1, z1] of boxes) world.add(aabb(vec3(x0, y0, z0), vec3(x1, y1, z1)));
  return world;
};

const FLOOR = [-10, -1, -10, 10, 0, 10] as [number, number, number, number, number, number];

describe('moveCharacter', () => {
  it('cai com a gravidade e para no chão', () => {
    const world = worldWith(FLOOR);
    const pos = vec3(0, 1, 0);
    let grounded = false;
    for (let i = 0; i < 60 && !grounded; i++) {
      grounded = moveCharacter(world, pos, vec3(0, -0.1, 0), SHAPE, false).grounded;
    }
    expect(grounded).toBe(true);
    expect(pos.y).toBeCloseTo(0, 6);
  });

  it('não atravessa paredes, mesmo com deslocamento grande', () => {
    const world = worldWith(FLOOR, [1, 0, -5, 1.2, 3, 5]);
    const pos = vec3(0, 0, 0);
    const r = moveCharacter(world, pos, vec3(5, 0, 0), SHAPE, true);
    expect(r.blockedX).toBe(true);
    expect(pos.x).toBeCloseTo(1 - SHAPE.radius, 6);
  });

  it('desliza ao longo da parede (movimento diagonal)', () => {
    const world = worldWith(FLOOR, [1, 0, -5, 1.2, 3, 5]);
    const pos = vec3(0.7, 0, 0);
    moveCharacter(world, pos, vec3(0.3, 0, 0.3), SHAPE, true);
    expect(pos.x).toBeCloseTo(0.75, 6);
    expect(pos.z).toBeCloseTo(0.3, 6);
  });

  it('sobe degraus baixos, mas não obstáculos altos', () => {
    const step = worldWith(FLOOR, [1, 0, -5, 3, 0.2, 5]);
    const a = vec3(0.6, 0, 0);
    moveCharacter(step, a, vec3(0.3, 0, 0), SHAPE, true);
    expect(a.y).toBeCloseTo(0.2, 6);

    const wall = worldWith(FLOOR, [1, 0, -5, 3, 0.6, 5]);
    const b = vec3(0.6, 0, 0);
    moveCharacter(wall, b, vec3(0.3, 0, 0), SHAPE, true);
    expect(b.y).toBe(0);
    expect(b.x).toBeCloseTo(0.75, 6);
  });

  it('não sobe degrau se não houver espaço para a cabeça', () => {
    const world = worldWith(FLOOR, [1, 0, -5, 3, 0.2, 5], [1, 1.8, -5, 3, 3, 5]);
    const pos = vec3(0.6, 0, 0);
    moveCharacter(world, pos, vec3(0.3, 0, 0), SHAPE, true);
    expect(pos.y).toBe(0);
  });

  it('gruda no degrau de baixo ao descer (sem "voar")', () => {
    const world = worldWith(FLOOR, [-3, 0, -5, 1, 0.2, 5]);
    const pos = vec3(0.9, 0.2, 0);
    const r = moveCharacter(world, pos, vec3(0.5, -0.01, 0), SHAPE, true);
    expect(r.grounded).toBe(true);
    expect(pos.y).toBeCloseTo(0, 6);
  });
});
