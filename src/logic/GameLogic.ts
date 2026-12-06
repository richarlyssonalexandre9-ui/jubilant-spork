import { EventBus } from '../core/events';
import { copyVec3 } from '../core/math';
import type { DeepReadonly } from '../core/types';
import type { InspectableId } from '../data/inspectables';
import type { LevelDef } from '../data/level';
import { SIM } from './config';
import type { GameEvents } from './events';
import type { InputFrame } from './input';
import { InspectableRegistry } from './inspectables';
import { closeInspection, openInspection, updateInteraction } from './interaction';
import { CollisionWorld } from './physics/CollisionWorld';
import { applyLook, updatePlayer } from './player';
import { createInitialState, type GameState } from './state';

export type ReadonlyGameState = DeepReadonly<GameState>;

/**
 * Fachada da camada lógica. É a ÚNICA porta de entrada para mudar o estado do jogo.
 * Não conhece three.js nem o DOM: dá para rodar em Node (testes) ou num Web Worker.
 */
export class GameLogic {
  readonly level: LevelDef;
  readonly events = new EventBus<GameEvents>();
  readonly world: CollisionWorld;
  readonly inspectables: InspectableRegistry;
  private readonly _state: GameState;

  constructor(level: LevelDef) {
    this.level = level;
    this.world = CollisionWorld.fromLevel(level);
    this.inspectables = InspectableRegistry.fromLevel(level);
    this._state = createInitialState(level);
  }

  /** Visão somente-leitura do estado, para render/UI. */
  get state(): ReadonlyGameState {
    return this._state;
  }

  /** Gira a câmera (pixels de mouse). Aplicado por frame; ignorado durante inspeção. */
  look(dx: number, dy: number): void {
    if (this._state.mode !== 'explore') return;
    applyLook(this._state.player, dx, dy);
  }

  /** Avança a simulação em um passo fixo. */
  tick(input: InputFrame, dt: number = SIM.dt): void {
    const s = this._state;
    s.tick++;
    s.time += dt;

    if (input.toggleFlashlight) {
      s.player.flashlightOn = !s.player.flashlightOn;
      this.events.emit('player:flashlight', { on: s.player.flashlightOn });
    }

    if (s.mode === 'explore') {
      updatePlayer(s.player, input, this.world, this.events, dt);
    } else {
      // Jogador parado enquanto examina: sem interpolação "fantasma" na renderização
      copyVec3(s.player.prevPosition, s.player.position);
    }

    updateInteraction(s, input, { world: this.world, registry: this.inspectables, events: this.events });
  }

  /** Abre a inspeção de um objeto por ID (para scripts de narrativa, debug e testes). */
  inspect(id: InspectableId): void {
    this.inspectables.get(id); // valida que está no cenário
    openInspection(this._state, id, this.events);
  }

  closeInspection(): void {
    if (this._state.mode === 'inspecting') closeInspection(this._state, this.events);
  }

  /** Teleporta o jogador (pés). Útil para debug e testes. */
  teleport(x: number, y: number, z: number, yaw?: number, pitch?: number): void {
    const p = this._state.player;
    p.position.x = x;
    p.position.y = y;
    p.position.z = z;
    copyVec3(p.prevPosition, p.position);
    p.velocity.x = p.velocity.y = p.velocity.z = 0;
    if (yaw !== undefined) p.yaw = yaw;
    if (pitch !== undefined) p.pitch = pitch;
  }
}
