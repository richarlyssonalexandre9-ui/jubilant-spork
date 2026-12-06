import type { EventBus } from '../core/events';
import type { Vec3 } from '../core/math';
import type { InspectableId } from '../data/inspectables';

/**
 * Eventos que a lógica emite. Render, UI e (no futuro) áudio e narrativa reagem a eles.
 * A lógica nunca chama a apresentação diretamente.
 */
export interface GameEvents {
  /** O objeto sob a mira mudou (`id` null = nada focado). */
  'interaction:focus': { id: InspectableId | null; previous: InspectableId | null };
  /** O jogador começou a examinar um objeto. `firstTime` = nunca tinha examinado antes. */
  'inspect:open': { id: InspectableId; firstTime: boolean };
  'inspect:close': { id: InspectableId };
  'player:footstep': { position: Vec3; sprint: boolean };
  'player:land': { fallSpeed: number };
  'player:flashlight': { on: boolean };
}

export type GameEventBus = EventBus<GameEvents>;
