import type { Vec3Tuple } from '../core/math';
import type { InspectableId } from './inspectables';
import type { BoxDef, InspectablePlacement, LevelDef } from './level';
import type { MaterialKey } from './materials';

/**
 * Ajudantes para montar cenários com caixas. Todas as coordenadas são ABSOLUTAS,
 * em metros (X = leste, Y = cima, Z = sul; a frente da casa fica em Z = 0).
 */

export type Range = readonly [number, number];
export type BoxOptions = Omit<BoxDef, 'min' | 'max' | 'material'>;

/** Vão numa parede (porta/janela): `span` ao longo da parede, `y` na vertical. */
export interface Opening {
  readonly span: Range;
  readonly y: Range;
}

export const box = (min: Vec3Tuple, max: Vec3Tuple, material: MaterialKey, opts: BoxOptions = {}): BoxDef => {
  for (let i = 0; i < 3; i++) {
    if (!(min[i]! < max[i]!)) throw new Error(`Caixa inválida: min ${min.join(',')} max ${max.join(',')}`);
  }
  return { min, max, material, ...opts };
};

/** Mesa / banco genérico: tampo + 4 pés. */
export const tableParts = (
  min: Vec3Tuple,
  max: Vec3Tuple,
  material: MaterialKey,
  top = 0.05,
  leg = 0.06,
): BoxDef[] => {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const legTop = y1 - top;
  return [
    box([x0, legTop, z0], [x1, y1, z1], material),
    box([x0, y0, z0], [x0 + leg, legTop, z0 + leg], material),
    box([x1 - leg, y0, z0], [x1, legTop, z0 + leg], material),
    box([x0, y0, z1 - leg], [x0 + leg, legTop, z1], material),
    box([x1 - leg, y0, z1 - leg], [x1, legTop, z1], material),
  ];
};

/** Pseudo-aleatório determinístico (o cenário é sempre igual). */
const jitter = (seed: number): number => {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};

export class LevelBuilder {
  private readonly boxes: BoxDef[] = [];
  private readonly inspectables: InspectablePlacement[] = [];
  private seed = 1;

  add(...defs: BoxDef[]): this {
    this.boxes.push(...defs);
    return this;
  }

  box(min: Vec3Tuple, max: Vec3Tuple, material: MaterialKey, opts?: BoxOptions): this {
    return this.add(box(min, max, material, opts));
  }

  /**
   * Parede reta com vãos.
   * axis 'x': parede corre ao longo de X (`span` = X, `thick` = Z).
   * axis 'z': parede corre ao longo de Z (`span` = Z, `thick` = X).
   */
  wall(
    axis: 'x' | 'z',
    span: Range,
    thick: Range,
    y: Range,
    material: MaterialKey,
    openings: readonly Opening[] = [],
  ): this {
    const piece = (a: Range, h: Range): BoxDef =>
      axis === 'x'
        ? box([a[0], h[0], thick[0]], [a[1], h[1], thick[1]], material)
        : box([thick[0], h[0], a[0]], [thick[1], h[1], a[1]], material);

    const sorted = [...openings].sort((a, b) => a.span[0] - b.span[0]);
    let cursor = span[0];
    for (const o of sorted) {
      if (o.span[0] < cursor || o.span[1] > span[1] || o.y[0] < y[0] || o.y[1] > y[1]) {
        throw new Error(`Vão fora da parede ou sobreposto: ${JSON.stringify(o)}`);
      }
      if (o.span[0] > cursor) this.add(piece([cursor, o.span[0]], y));
      if (o.y[0] > y[0]) this.add(piece(o.span, [y[0], o.y[0]]));
      if (o.y[1] < y[1]) this.add(piece(o.span, [o.y[1], y[1]]));
      cursor = o.span[1];
    }
    if (cursor < span[1]) this.add(piece([cursor, span[1]], y));
    return this;
  }

  /**
   * Tábuas pregadas cobrindo um vão, com frestas por onde a luz passa.
   * `face` é o intervalo da espessura onde ficam as tábuas (ex.: logo na face interna da parede).
   * Um colisor invisível fecha o vão inteiro.
   */
  boardUp(axis: 'x' | 'z', opening: Opening, face: Range, wallThick: Range, planks = 4): this {
    const [y0, y1] = opening.y;
    const pitch = (y1 - y0) / planks;
    const plankH = pitch * 0.72;
    const overhang = 0.1;
    for (let i = 0; i < planks; i++) {
      const s = this.seed++;
      const py0 = y0 + i * pitch + (pitch - plankH) / 2 + jitter(s) * 0.04;
      const a: Range = [opening.span[0] - overhang + jitter(s + 7) * 0.08, opening.span[1] + overhang + jitter(s + 3) * 0.08];
      this.add(
        axis === 'x'
          ? box([a[0], py0, face[0]], [a[1], py0 + plankH, face[1]], 'wood_plank')
          : box([face[0], py0, a[0]], [face[1], py0 + plankH, a[1]], 'wood_plank'),
      );
    }
    const blocker = { visible: false, castShadow: false } as const;
    return this.add(
      axis === 'x'
        ? box([opening.span[0], y0, wallThick[0]], [opening.span[1], y1, wallThick[1]], 'plaster', blocker)
        : box([wallThick[0], y0, opening.span[0]], [wallThick[1], y1, opening.span[1]], 'plaster', blocker),
    );
  }

  /**
   * Escada reta com degraus maciços (do chão `baseY` até o topo de cada degrau).
   * Sobe ao longo de `axis`, começando em `start` e andando no sentido `dir`.
   */
  stairs(opts: {
    axis: 'x' | 'z';
    dir: 1 | -1;
    start: number;
    width: Range;
    baseY: number;
    steps: number;
    rise: number;
    run: number;
    material: MaterialKey;
  }): this {
    const { axis, dir, start, width, baseY, steps, rise, run, material } = opts;
    for (let i = 0; i < steps; i++) {
      const a = start + dir * run * i;
      const b = start + dir * run * (i + 1);
      const along: Range = [Math.min(a, b), Math.max(a, b)];
      const top = baseY + rise * (i + 1);
      this.add(
        axis === 'x'
          ? box([along[0], baseY, width[0]], [along[1], top, width[1]], material, { top: 'wood_floor' })
          : box([width[0], baseY, along[0]], [width[1], top, along[1]], material, { top: 'wood_floor' }),
      );
    }
    return this;
  }

  inspectable(id: InspectableId, ...parts: BoxDef[]): this {
    if (parts.length === 0) throw new Error(`Inspecionável ${id} sem partes`);
    this.inspectables.push({ id, parts });
    return this;
  }

  build(meta: Omit<LevelDef, 'boxes' | 'inspectables'>): LevelDef {
    return { ...meta, boxes: [...this.boxes], inspectables: [...this.inspectables] };
  }
}
