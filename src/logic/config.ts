/** Parâmetros de simulação. Tudo em metros, segundos e radianos. */

export const SIM = {
  /** Passo fixo da lógica (60 Hz). A renderização interpola entre passos. */
  dt: 1 / 60,
  /** Tempo máximo de um frame antes de descartarmos o excesso (evita "espiral da morte"). */
  maxFrameTime: 0.25,
} as const;

export const PLAYER = {
  radius: 0.25, // meia-largura da caixa de colisão
  height: 1.75,
  eyeHeight: 1.62,
  walkSpeed: 2.4,
  sprintSpeed: 4.0,
  /** Quão rápido a velocidade alcança a desejada (1/s). Maior = mais "seco". */
  acceleration: 14,
  airControl: 0.25,
  gravity: 22,
  jumpSpeed: 5.2,
  maxFallSpeed: 12,
  /** Degrau máximo que o jogador sobe andando (os degraus da escada têm 0.2). */
  stepHeight: 0.35,
  lookSensitivity: 0.0022, // rad por pixel de mouse
  maxPitch: 1.48,
  footstepInterval: 0.8, // metros entre passos
} as const;

export const INTERACTION = {
  /** Distância máxima (a partir dos olhos) para focar um inspecionável. */
  maxDistance: 2.2,
} as const;
