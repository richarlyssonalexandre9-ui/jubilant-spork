import { rayAabb } from '../core/aabb';
import { lookDirection, type Vec3 } from '../core/math';
import type { InspectableId } from '../data/inspectables';
import { INTERACTION } from './config';
import type { GameEventBus } from './events';
import type { InputFrame } from './input';
import type { InspectableRegistry } from './inspectables';
import type { CollisionWorld } from './physics/CollisionWorld';
import { eyePosition, type GameState } from './state';

export interface FocusHit {
  readonly id: InspectableId;
  readonly distance: number;
}

/**
 * Raio da mira contra os inspecionáveis. Paredes e móveis comuns bloqueiam a visão;
 * as partes do próprio inspecionável não (elas SÃO o alvo).
 */
export function findFocus(
  world: CollisionWorld,
  registry: InspectableRegistry,
  origin: Vec3,
  dir: Vec3,
  maxDistance: number = INTERACTION.maxDistance,
): FocusHit | null {
  let best: FocusHit | null = null;
  for (const entity of registry.all()) {
    const t = rayAabb(origin, dir, entity.bounds, best ? best.distance : maxDistance);
    if (t !== null && (!best || t < best.distance)) best = { id: entity.id, distance: t };
  }
  if (!best) return null;
  const blocker = world.raycast(origin, dir, best.distance, (c) => c.ownerId === null);
  return blocker ? null : best;
}

export interface InteractionContext {
  readonly world: CollisionWorld;
  readonly registry: InspectableRegistry;
  readonly events: GameEventBus;
}

/** Atualiza o foco e abre/fecha a inspeção conforme a entrada. */
export function updateInteraction(state: GameState, input: InputFrame, ctx: InteractionContext): void {
  if (state.mode === 'inspecting') {
    if (input.interact || input.cancel) closeInspection(state, ctx.events);
    return;
  }

  const p = state.player;
  const hit = findFocus(ctx.world, ctx.registry, eyePosition(p), lookDirection(p.yaw, p.pitch));
  setFocus(state, hit?.id ?? null, ctx.events);

  if (input.interact && state.interaction.focusedId) {
    openInspection(state, state.interaction.focusedId, ctx.events);
  }
}

export function setFocus(state: GameState, id: InspectableId | null, events: GameEventBus): void {
  const previous = state.interaction.focusedId;
  if (previous === id) return;
  state.interaction.focusedId = id;
  events.emit('interaction:focus', { id, previous });
}

export function openInspection(state: GameState, id: InspectableId, events: GameEventBus): void {
  const firstTime = !state.progress.inspected.has(id);
  state.progress.inspected.add(id);
  state.mode = 'inspecting';
  state.interaction.inspectingId = id;
  state.player.velocity.x = 0;
  state.player.velocity.z = 0;
  events.emit('inspect:open', { id, firstTime });
}

export function closeInspection(state: GameState, events: GameEventBus): void {
  const id = state.interaction.inspectingId;
  state.mode = 'explore';
  state.interaction.inspectingId = null;
  if (id) events.emit('inspect:close', { id });
}
