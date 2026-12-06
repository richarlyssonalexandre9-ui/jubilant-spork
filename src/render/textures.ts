import * as THREE from 'three';

/**
 * Texturas procedurais (canvas) em tons de cinza; a cor vem do material.
 * Servem de "greybox com sujeira" até existirem texturas de verdade em `public/`.
 */

export type TexturePattern = 'grime' | 'planks' | 'tiles' | 'fabric' | 'smooth';

const SIZE = 256;

/** Gerador determinístico, para as texturas serem sempre iguais. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const shade = (v: number, a = 1) => {
  const c = Math.round(Math.min(255, Math.max(0, v)));
  return `rgba(${c},${c},${c},${a})`;
};

function speckle(ctx: CanvasRenderingContext2D, rand: () => number, count: number, min: number, max: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const r = min + rand() * (max - min);
    ctx.fillStyle = shade(rand() < 0.5 ? 60 + rand() * 60 : 255, alpha * rand());
    ctx.beginPath();
    ctx.arc(rand() * SIZE, rand() * SIZE, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

const painters: Record<TexturePattern, (ctx: CanvasRenderingContext2D, rand: () => number) => void> = {
  smooth(ctx, rand) {
    ctx.fillStyle = shade(235);
    ctx.fillRect(0, 0, SIZE, SIZE);
    speckle(ctx, rand, 120, 1, 3, 0.08);
  },
  grime(ctx, rand) {
    ctx.fillStyle = shade(230);
    ctx.fillRect(0, 0, SIZE, SIZE);
    speckle(ctx, rand, 40, 12, 40, 0.06); // manchas grandes
    speckle(ctx, rand, 900, 0.5, 2, 0.18); // poeira
    // escorridos de umidade
    for (let i = 0; i < 6; i++) {
      const x = rand() * SIZE;
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, shade(120, 0));
      g.addColorStop(0.6 + rand() * 0.3, shade(110, 0.12));
      g.addColorStop(1, shade(110, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 4 + rand() * 14, SIZE);
    }
  },
  planks(ctx, rand) {
    const rows = 8;
    const h = SIZE / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = shade(190 + rand() * 55);
      ctx.fillRect(0, r * h, SIZE, h);
      for (let k = 0; k < 14; k++) {
        ctx.strokeStyle = shade(120, 0.15 + rand() * 0.15);
        ctx.beginPath();
        const y = r * h + rand() * h;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(SIZE * 0.3, y + rand() * 4 - 2, SIZE * 0.6, y + rand() * 4 - 2, SIZE, y);
        ctx.stroke();
      }
      ctx.fillStyle = shade(40, 0.8);
      ctx.fillRect(0, r * h, SIZE, 1.5);
      const seam = rand() * SIZE;
      ctx.fillRect(seam, r * h, 1.5, h);
    }
    speckle(ctx, rand, 500, 0.5, 2, 0.2);
  },
  tiles(ctx, rand) {
    const n = 4;
    const s = SIZE / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = shade(215 + rand() * 35);
        ctx.fillRect(i * s, j * s, s, s);
      }
    }
    ctx.fillStyle = shade(90);
    for (let i = 0; i <= n; i++) {
      ctx.fillRect(i * s - 1.5, 0, 3, SIZE);
      ctx.fillRect(0, i * s - 1.5, SIZE, 3);
    }
    speckle(ctx, rand, 700, 0.5, 2.5, 0.22);
  },
  fabric(ctx, rand) {
    ctx.fillStyle = shade(225);
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 2) {
      ctx.fillStyle = shade(170, 0.12 + rand() * 0.1);
      ctx.fillRect(0, y, SIZE, 1);
    }
    speckle(ctx, rand, 60, 6, 20, 0.08);
  },
};

const cache = new Map<TexturePattern, THREE.CanvasTexture>();

export function getPatternTexture(pattern: TexturePattern, seed = 7): THREE.CanvasTexture {
  const cached = cache.get(pattern);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');
  painters[pattern](ctx, rng(seed + pattern.length * 101));
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(pattern, tex);
  return tex;
}
