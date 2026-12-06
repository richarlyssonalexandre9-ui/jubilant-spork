/**
 * Matemática mínima e sem dependências, usada pelas camadas `core`, `data` e `logic`.
 * A camada lógica NUNCA usa `THREE.Vector3`: só estes tipos simples (dados puros).
 *
 * Convenções: unidades em metros, Y para cima, mão direita (igual ao three.js).
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Vec3Tuple = readonly [number, number, number];

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

export const fromTuple = (t: Vec3Tuple): Vec3 => ({ x: t[0], y: t[1], z: t[2] });

export const copyVec3 = (out: Vec3, v: Vec3): Vec3 => {
  out.x = v.x;
  out.y = v.y;
  out.z = v.z;
  return out;
};

export const addVec3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

export const scaleVec3 = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });

export const lengthVec3 = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const lerpVec3 = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  z: lerp(a.z, b.z, t),
});

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/**
 * Direção para onde o jogador olha. yaw = 0 olha para -Z (mesma convenção da
 * câmera do three.js com rotation.order = 'YXZ'); yaw positivo gira para a esquerda.
 */
export const lookDirection = (yaw: number, pitch: number): Vec3 => {
  const cp = Math.cos(pitch);
  return { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp };
};

/** Yaw necessário para olhar de `from` em direção a `to` (no plano XZ). */
export const yawTowards = (from: Vec3Tuple, to: Vec3Tuple): number =>
  Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));
