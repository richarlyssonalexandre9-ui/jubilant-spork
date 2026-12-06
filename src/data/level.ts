import type { Vec3Tuple } from '../core/math';
import type { InspectableId } from './inspectables';
import type { MaterialKey } from './materials';

/**
 * Formato de um cenário. É DADO PURO: a lógica lê daqui os colisores e a
 * renderização lê daqui o que desenhar. Uma única fonte de verdade para os dois lados.
 */

/** Caixa alinhada aos eixos (paredes, pisos, degraus, móveis...). */
export interface BoxDef {
  readonly min: Vec3Tuple;
  readonly max: Vec3Tuple;
  readonly material: MaterialKey;
  /** Material só da face de cima (+Y). Ex.: laje com forro embaixo e assoalho em cima. */
  readonly top?: MaterialKey;
  /** Participa da colisão. Padrão: `true`. */
  readonly solid?: boolean;
  /** É desenhada. Padrão: `true`. `solid: true` + `visible: false` = colisor invisível. */
  readonly visible?: boolean;
  /** Projeta sombra. Padrão: `true`. */
  readonly castShadow?: boolean;
}

/** Um objeto inspecionável colocado no cenário. `id` liga posição ↔ conteúdo. */
export interface InspectablePlacement {
  readonly id: InspectableId;
  /** Caixas que formam o objeto. A área de interação é a união delas. */
  readonly parts: readonly BoxDef[];
}

/** Luzes são "dicas" para a renderização; a lógica as ignora. */
export type LightDef =
  | { readonly kind: 'hemisphere'; readonly sky: number; readonly ground: number; readonly intensity: number }
  | {
      readonly kind: 'directional';
      readonly color: number;
      readonly intensity: number;
      readonly position: Vec3Tuple;
      readonly target: Vec3Tuple;
      readonly castShadow?: boolean;
    }
  | {
      readonly kind: 'point';
      readonly color: number;
      readonly intensity: number;
      readonly distance: number;
      readonly position: Vec3Tuple;
      /** Oscila a intensidade (vela, lampião). Puramente visual. */
      readonly flicker?: boolean;
      readonly castShadow?: boolean;
    };

export interface LevelDef {
  readonly id: string;
  readonly name: string;
  /** Posição dos PÉS do jogador e para onde ele olha ao começar. */
  readonly spawn: { readonly position: Vec3Tuple; readonly yaw: number; readonly pitch?: number };
  readonly boxes: readonly BoxDef[];
  readonly inspectables: readonly InspectablePlacement[];
  readonly lights: readonly LightDef[];
  readonly atmosphere: {
    readonly background: number;
    readonly fogColor: number;
    readonly fogDensity: number;
    /** Região com poeira em suspensão (visual). */
    readonly dust?: { readonly min: Vec3Tuple; readonly max: Vec3Tuple; readonly count: number };
  };
}
