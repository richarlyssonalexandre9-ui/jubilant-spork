import { fromTuple, vec3, type Vec3 } from '../core/math';
import type { InspectableId } from '../data/inspectables';
import type { LevelDef } from '../data/level';
import { PLAYER } from './config';

/**
 * Estado completo da simulação. Só a camada `logic` escreve aqui.
 * Render e UI recebem uma visão `DeepReadonly` deste objeto.
 * Mantenha-o serializável (dados simples, sem referências a objetos do three/DOM).
 */

export type GameMode = 'explore' | 'inspecting';

export interface PlayerState {
  /** Posição dos PÉS (centro da base da caixa de colisão). */
  position: Vec3;
  /** Posição no passo anterior — a renderização interpola entre as duas. */
  prevPosition: Vec3;
  velocity: Vec3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  flashlightOn: boolean;
  /** Distância percorrida no chão (usada para passos e balanço de câmera). */
  walkDistance: number;
}

export interface GameState {
  tick: number;
  time: number;
  levelId: string;
  mode: GameMode;
  player: PlayerState;
  interaction: {
    /** Inspecionável sob a mira, ao alcance. */
    focusedId: InspectableId | null;
    /** Inspecionável aberto no painel (modo 'inspecting'). */
    inspectingId: InspectableId | null;
  };
  progress: {
    /** IDs já examinados ao menos uma vez — base para flags de narrativa e save. */
    inspected: Set<InspectableId>;
  };
}

export const createInitialState = (level: LevelDef): GameState => {
  const position = fromTuple(level.spawn.position);
  return {
    tick: 0,
    time: 0,
    levelId: level.id,
    mode: 'explore',
    player: {
      position,
      prevPosition: { ...position },
      velocity: vec3(),
      yaw: level.spawn.yaw,
      pitch: level.spawn.pitch ?? 0,
      grounded: false,
      flashlightOn: false,
      walkDistance: 0,
    },
    interaction: { focusedId: null, inspectingId: null },
    progress: { inspected: new Set() },
  };
};

export const eyePosition = (p: { position: Vec3 }): Vec3 => ({
  x: p.position.x,
  y: p.position.y + PLAYER.eyeHeight,
  z: p.position.z,
});
