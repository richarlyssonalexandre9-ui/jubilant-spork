import { clamp, copyVec3 } from '../core/math';
import { PLAYER } from './config';
import type { GameEventBus } from './events';
import type { InputFrame } from './input';
import { moveCharacter, type CharacterShape } from './physics/character';
import type { CollisionWorld } from './physics/CollisionWorld';
import type { PlayerState } from './state';

export const PLAYER_SHAPE: CharacterShape = {
  radius: PLAYER.radius,
  height: PLAYER.height,
  stepHeight: PLAYER.stepHeight,
};

/** Gira a visão. Chamado por frame (não por passo) para a mira ficar responsiva. */
export function applyLook(player: PlayerState, dx: number, dy: number): void {
  player.yaw -= dx * PLAYER.lookSensitivity;
  player.pitch = clamp(player.pitch - dy * PLAYER.lookSensitivity, -PLAYER.maxPitch, PLAYER.maxPitch);
  // Mantém o yaw em (-π, π] para não crescer indefinidamente
  if (player.yaw > Math.PI) player.yaw -= Math.PI * 2;
  else if (player.yaw <= -Math.PI) player.yaw += Math.PI * 2;
}

/** Um passo de movimento do jogador (andar, pular, gravidade, colisão). */
export function updatePlayer(
  player: PlayerState,
  input: InputFrame,
  world: CollisionWorld,
  events: GameEventBus,
  dt: number,
): void {
  copyVec3(player.prevPosition, player.position);

  // Direção desejada no plano, relativa ao yaw
  let mx = input.moveX;
  let mz = input.moveZ;
  const len = Math.hypot(mx, mz);
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const sprinting = input.sprint && mz > 0;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  // frente = (-sin, -cos), direita = (cos, -sin)
  const targetX = (cos * mx - sin * mz) * speed;
  const targetZ = (-sin * mx - cos * mz) * speed;

  const control = player.grounded ? 1 : PLAYER.airControl;
  const k = 1 - Math.exp(-PLAYER.acceleration * control * dt);
  player.velocity.x += (targetX - player.velocity.x) * k;
  player.velocity.z += (targetZ - player.velocity.z) * k;

  if (input.jump && player.grounded) player.velocity.y = PLAYER.jumpSpeed;
  player.velocity.y = Math.max(player.velocity.y - PLAYER.gravity * dt, -PLAYER.maxFallSpeed);

  const fallSpeed = -player.velocity.y;
  const wasGrounded = player.grounded;
  const result = moveCharacter(
    world,
    player.position,
    { x: player.velocity.x * dt, y: player.velocity.y * dt, z: player.velocity.z * dt },
    PLAYER_SHAPE,
    wasGrounded && player.velocity.y <= 0,
  );

  if (result.blockedX) player.velocity.x = 0;
  if (result.blockedZ) player.velocity.z = 0;
  if (result.hitCeiling && player.velocity.y > 0) player.velocity.y = 0;
  if (result.grounded) {
    if (!wasGrounded && fallSpeed > 3) events.emit('player:land', { fallSpeed });
    player.velocity.y = 0;
  }
  player.grounded = result.grounded;

  // Passos (para áudio/balanço de câmera)
  if (player.grounded) {
    const moved = Math.hypot(player.position.x - player.prevPosition.x, player.position.z - player.prevPosition.z);
    const before = Math.floor(player.walkDistance / PLAYER.footstepInterval);
    player.walkDistance += moved;
    if (Math.floor(player.walkDistance / PLAYER.footstepInterval) > before) {
      events.emit('player:footstep', { position: { ...player.position }, sprint: sprinting });
    }
  }
}
