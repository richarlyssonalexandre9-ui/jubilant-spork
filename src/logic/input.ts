/**
 * Intenção do jogador para UM passo da simulação. É dado puro: a lógica não sabe
 * se veio de teclado, controle, toque ou de um teste automatizado.
 * Quem produz isto é a camada `platform` (ex.: `KeyboardMouseInput`).
 */
export interface InputFrame {
  /** -1 (esquerda) … 1 (direita) */
  moveX: number;
  /** -1 (trás) … 1 (frente) */
  moveZ: number;
  sprint: boolean;
  /** Os campos abaixo são "bordas": verdadeiros só no passo em que a tecla foi apertada. */
  jump: boolean;
  interact: boolean;
  cancel: boolean;
  toggleFlashlight: boolean;
}

export const emptyInput = (): InputFrame => ({
  moveX: 0,
  moveZ: 0,
  sprint: false,
  jump: false,
  interact: false,
  cancel: false,
  toggleFlashlight: false,
});
