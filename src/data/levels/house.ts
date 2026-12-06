import { yawTowards } from '../../core/math';
import { box, LevelBuilder, tableParts, type Opening } from '../builder';
import type { LevelDef } from '../level';

/**
 * CENÁRIO 1 — A casa do protagonista (dois andares).
 *
 * Planta (vista de cima, norte para cima). Eixos do three.js: +X = leste, +Y = cima, +Z = sul.
 * A fachada (frente) fica em Z = 0, virada para o NORTE; os fundos em Z = 10.
 *
 *   TÉRREO (piso y = 0, forro y = 2.8)          SUPERIOR (piso y = 3.0, forro y = 5.8)
 *
 *   z=0  ┌──────[P]─────────┬──────────┐        z=0  ┌──────────────────┬──────────┐
 *        │                  │          │             │                  │          │
 *        │       SALA       ╎  COZINHA │             │      QUARTO      │ QUARTO 2 │
 *        │                  │          │             │                  │          │
 *   z=6  ├───────────╎──────┴───╎──────┤        z=6  ├───────────╎──────┴──╎──┬────┤
 *        │        CORREDOR             │             │      CORREDOR        ╎BAN.│
 *        │   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ (escada)[F]│             │ pat.  (vão escada)   │    │
 *   z=10 └─────────────────────────────┘        z=10 └──────────────────────┴────┘
 *        x=0        x=7               x=12           x=0       x=7     x=9      x=12
 *
 *   [P] porta da frente (barricada)   [F] porta dos fundos (bloqueada)   ╎ vão de porta
 *   Escada: sobe para OESTE, de x = 6.5 (térreo) até x = 2.0 (patamar do andar de cima).
 *
 * Paredes externas: 0.2 m. Interior útil: x ∈ [0.2, 11.8], z ∈ [0.2, 9.8].
 */

const T = 0.2; // espessura das paredes
const WALL_EXT = 'plaster_stained' as const;
const WALL_INT = 'plaster' as const;

// Alturas
const F1 = 0; // piso do térreo
const C1 = 2.8; // forro do térreo (base da laje)
const F2 = 3.0; // piso do andar de cima
const C2 = 5.8; // forro do andar de cima
const TOP = 6.0; // topo das paredes / base do telhado

// Faixas de espessura das paredes externas e da face interna onde ficam as tábuas
const FRONT = { wall: [0, T], planks: [T, T + 0.04] } as const; // fachada (norte)
const BACK = { wall: [10 - T, 10], planks: [10 - T - 0.04, 10 - T] } as const; // fundos (sul)
const WEST = { wall: [0, T], planks: [T, T + 0.04] } as const;
const EAST = { wall: [12 - T, 12], planks: [12 - T - 0.04, 12 - T] } as const;

// Vãos das paredes externas
const W = {
  frontDoor: { span: [3, 4], y: [F1, 2.1] },
  salaFront: { span: [5, 6.4], y: [0.9, 2.1] },
  salaWest: { span: [2.5, 4], y: [0.9, 2.1] },
  kitchenFront: { span: [8.6, 10.2], y: [1.0, 2.0] },
  kitchenEast: { span: [1.6, 3.0], y: [1.1, 2.0] },
  backDoor: { span: [10.2, 11.2], y: [F1, 2.1] },
  quartoFront: { span: [2.4, 3.8], y: [3.9, 5.1] },
  quarto2Front: { span: [9.0, 10.4], y: [3.9, 5.1] },
  quarto2East: { span: [2.5, 3.7], y: [3.9, 5.1] },
  hallBack: { span: [7.2, 8.2], y: [3.9, 5.1] },
  bathBack: { span: [10.2, 11.0], y: [4.5, 5.2] },
} as const satisfies Record<string, Opening>;

const SPAWN = [3.0, F2, 3.2] as const;

const b = new LevelBuilder();

// ─── Estrutura ───────────────────────────────────────────────────────────────

// Lajes do térreo (concreto com acabamento por cômodo)
b.box([T, -0.2, T], [7.0, F1, 6.0], 'concrete', { top: 'wood_floor' }) // sala
  .box([7.0, -0.2, T], [12 - T, F1, 6.0], 'concrete', { top: 'tile' }) // cozinha
  .box([T, -0.2, 6.0], [12 - T, F1, 10 - T], 'concrete', { top: 'wood_floor' }); // corredor

// Laje entre andares (forro embaixo, piso em cima), com o vão da escada em x[2.0, 6.5] z[8.8, 9.8]
b.box([T, C1, T], [12 - T, F2, 6.1], 'ceiling', { top: 'wood_floor' }) // quartos
  .box([T, C1, 6.1], [9.0, F2, 8.8], 'ceiling', { top: 'wood_floor' }) // corredor de cima
  .box([T, C1, 8.8], [2.0, F2, 10 - T], 'ceiling', { top: 'wood_floor' }) // patamar
  .box([6.5, C1, 8.8], [9.0, F2, 10 - T], 'ceiling', { top: 'wood_floor' })
  .box([9.0, C1, 6.1], [12 - T, F2, 10 - T], 'ceiling', { top: 'tile' }); // banheiro

// Forro superior, telhado e terreno lá fora (só visual)
b.box([T, C2, T], [12 - T, TOP, 10 - T], 'ceiling')
  .box([-0.3, TOP, -0.3], [12.3, TOP + 0.25, 10.3], 'roof')
  .box([-40, -0.6, -40], [52, -0.2, 50], 'ground', { solid: false, castShadow: false });

// Paredes externas — térreo
b.wall('x', [0, 12], FRONT.wall, [-0.2, F2], WALL_EXT, [W.frontDoor, W.salaFront, W.kitchenFront])
  .wall('x', [0, 12], BACK.wall, [-0.2, F2], WALL_EXT, [W.backDoor])
  .wall('z', [T, 10 - T], WEST.wall, [-0.2, F2], WALL_EXT, [W.salaWest])
  .wall('z', [T, 10 - T], EAST.wall, [-0.2, F2], WALL_EXT, [W.kitchenEast]);

// Paredes externas — andar de cima
b.wall('x', [0, 12], FRONT.wall, [F2, TOP], WALL_EXT, [W.quartoFront, W.quarto2Front])
  .wall('x', [0, 12], BACK.wall, [F2, TOP], WALL_EXT, [W.hallBack, W.bathBack])
  .wall('z', [T, 10 - T], WEST.wall, [F2, TOP], WALL_EXT)
  .wall('z', [T, 10 - T], EAST.wall, [F2, TOP], WALL_EXT, [W.quarto2East]);

// Janelas tapadas com tábuas
b.boardUp('x', W.salaFront, FRONT.planks, FRONT.wall)
  .boardUp('x', W.kitchenFront, FRONT.planks, FRONT.wall)
  .boardUp('z', W.salaWest, WEST.planks, WEST.wall)
  .boardUp('z', W.kitchenEast, EAST.planks, EAST.wall)
  .boardUp('x', W.quartoFront, FRONT.planks, FRONT.wall)
  .boardUp('x', W.quarto2Front, FRONT.planks, FRONT.wall)
  .boardUp('z', W.quarto2East, EAST.planks, EAST.wall)
  .boardUp('x', W.hallBack, BACK.planks, BACK.wall)
  .boardUp('x', W.bathBack, BACK.planks, BACK.wall, 3);

// Paredes internas — térreo
b.wall('x', [T, 12 - T], [5.9, 6.1], [F1, C1], WALL_INT, [
  { span: [4.4, 5.4], y: [F1, 2.1] }, // sala → corredor
  { span: [8.4, 9.4], y: [F1, 2.1] }, // cozinha → corredor
]).wall('z', [T, 5.9], [6.9, 7.1], [F1, C1], WALL_INT, [
  { span: [2.0, 3.2], y: [F1, 2.1] }, // sala → cozinha
]);

// Paredes internas — andar de cima
b.wall('x', [T, 12 - T], [5.9, 6.1], [F2, C2], WALL_INT, [
  { span: [4.4, 5.4], y: [F2, 5.1] }, // quarto → corredor
  { span: [7.6, 8.6], y: [F2, 5.1] }, // quarto 2 → corredor
])
  .wall('z', [T, 5.9], [6.9, 7.1], [F2, C2], WALL_INT)
  .wall('z', [6.1, 10 - T], [8.9, 9.1], [F2, C2], WALL_INT, [
    { span: [6.8, 7.8], y: [F2, 5.1] }, // corredor → banheiro
  ]);

// Escada: 15 degraus de 0.2 m, sobe para oeste até o patamar
b.stairs({ axis: 'x', dir: -1, start: 6.5, width: [8.8, 10 - T], baseY: F1, steps: 15, rise: 0.2, run: 0.3, material: 'wood_dark' });

// Mureta em volta do vão da escada (andar de cima)
b.box([2.0, F2, 8.7], [6.6, F2 + 1.0, 8.8], WALL_INT).box([6.5, F2, 8.8], [6.6, F2 + 1.0, 10 - T], WALL_INT);

// ─── Térreo · sala ───────────────────────────────────────────────────────────
b.box([1.0, 0, 4.95], [3.2, 0.45, 5.8], 'fabric') // sofá: assento
  .box([1.0, 0.45, 5.55], [3.2, 0.95, 5.85], 'fabric') // encosto
  .box([0.8, 0, 4.95], [1.0, 0.65, 5.85], 'fabric') // braços
  .box([3.2, 0, 4.95], [3.4, 0.65, 5.85], 'fabric')
  .add(...tableParts([1.5, 0, 3.7], [2.7, 0.43, 4.3], 'wood_dark', 0.05, 0.05)) // mesa de centro
  .box([1.1, 0, 3.2], [3.1, 0.012, 4.8], 'fabric', { solid: false, castShadow: false }) // tapete
  .box([1.3, 0, 0.3], [2.8, 0.5, 0.75], 'wood_dark') // rack da TV
  .box([0.35, 0, 0.35], [0.95, 0.45, 0.95], 'cardboard') // caixas
  .box([0.4, 0.45, 0.4], [0.88, 0.78, 0.88], 'cardboard')
  .box([6.5, 0, 3.6], [6.9, 1.9, 5.2], 'wood_dark'); // estante

b.inspectable(
  'casa.sala.foto_familia',
  box([1.95, 0.43, 4.02], [2.2, 0.62, 4.05], 'wood_dark'),
  box([1.97, 0.45, 4.05], [2.18, 0.6, 4.056], 'paper'),
);
b.inspectable('casa.sala.tv', box([1.6, 0.5, 0.35], [2.5, 1.1, 0.72], 'plastic_dark'));
b.inspectable(
  'casa.sala.porta_frente',
  box([3.0, F1, 0.06], [4.0, 2.1, 0.12], 'wood_dark'), // folha da porta
  box([2.8, 0.55, 0.2], [4.2, 0.7, 0.25], 'wood_plank'), // tábuas
  box([2.75, 1.1, 0.2], [4.25, 1.25, 0.25], 'wood_plank'),
  box([2.8, 1.65, 0.2], [4.2, 1.8, 0.25], 'wood_plank'),
);

// ─── Térreo · cozinha ────────────────────────────────────────────────────────
b.box([11.2, 0, T], [12 - T, 0.9, 4.0], 'wood_dark', { top: 'concrete' }) // bancada
  .box([11.45, 1.5, T], [12 - T, 2.3, 1.4], 'wood_dark') // armário aéreo
  .box([11.3, 0.9, 2.0], [11.75, 0.92, 2.6], 'metal', { solid: false, castShadow: false }) // cuba
  .add(...tableParts([8.2, 0, 3.2], [9.6, 0.77, 4.4], 'wood_dark')) // mesa
  .add(...tableParts([8.65, 0, 4.6], [9.1, 0.46, 5.05], 'wood_dark')) // cadeira
  .box([8.65, 0.46, 5.0], [9.1, 0.95, 5.05], 'wood_dark')
  .box([9.1, 0.77, 3.8], [9.3, 0.83, 4.0], 'metal') // lampião
  .box([9.12, 0.83, 3.82], [9.28, 1.0, 3.98], 'flame', { castShadow: false })
  .box([9.1, 1.0, 3.8], [9.3, 1.05, 4.0], 'metal', { castShadow: false });

b.inspectable(
  'casa.cozinha.radio',
  box([11.3, 0.9, 0.6], [11.65, 1.12, 0.95], 'plastic_dark'),
  box([11.58, 1.12, 0.62], [11.6, 1.42, 0.64], 'metal'),
);
b.inspectable('casa.cozinha.geladeira', box([11.1, 0, 4.3], [12 - T, 1.8, 5.1], 'metal'));
b.inspectable(
  'casa.cozinha.enlatados',
  box([8.6, 0.77, 3.6], [8.72, 0.9, 3.72], 'metal'),
  box([8.76, 0.77, 3.62], [8.88, 0.9, 3.74], 'metal'),
  box([8.68, 0.77, 3.78], [8.8, 0.9, 3.9], 'metal'),
);

// ─── Térreo · corredor ───────────────────────────────────────────────────────
b.box([2.6, 1.75, 6.1], [3.8, 1.85, 6.14], 'wood_dark'); // cabideiro

b.inspectable(
  'casa.corredor.mascara_gas',
  box([3.0, 1.38, 6.14], [3.3, 1.72, 6.24], 'rubber'),
  box([3.1, 1.3, 6.18], [3.2, 1.42, 6.3], 'metal'),
);
b.inspectable(
  'casa.corredor.porta_fundos',
  box([10.2, F1, 9.88], [11.2, 2.1, 9.94], 'wood_dark'), // folha da porta
  box([10.0, F1, 9.35], [11.4, 1.9, 10 - T], 'wood_dark'), // estante empurrada contra ela
);

// ─── Andar de cima · quarto ──────────────────────────────────────────────────
b.box([0.2, F2, 3.4], [0.85, 5.0, 5.2], 'wood_dark') // guarda-roupa
  .add(...tableParts([4.8, F2, 0.25], [6.7, 3.78, 1.0], 'wood_dark')) // escrivaninha
  .add(...tableParts([5.5, F2, 1.25], [5.95, 3.46, 1.7], 'wood_dark')) // cadeira
  .box([5.5, 3.46, 1.65], [5.95, 3.95, 1.7], 'wood_dark')
  .box([6.3, 3.78, 0.6], [6.36, 3.9, 0.66], 'wax', { castShadow: false }) // vela
  .box([6.32, 3.9, 0.62], [6.34, 3.95, 0.64], 'flame', { solid: false, castShadow: false });

b.inspectable(
  'casa.quarto.cama',
  box([0.4, F2, T], [2.0, 4.0, 0.32], 'wood_dark'), // cabeceira
  box([0.4, F2, 0.32], [2.0, 3.35, 2.5], 'wood_dark'), // estrado
  box([0.45, 3.35, 0.37], [1.95, 3.55, 2.45], 'fabric_light'), // colchão
  box([0.6, 3.55, 0.45], [1.8, 3.67, 0.8], 'fabric_light'), // travesseiro
  box([0.43, 3.55, 1.3], [1.97, 3.6, 2.47], 'fabric'), // cobertor
);
b.inspectable('casa.quarto.diario', box([5.25, 3.78, 0.5], [5.6, 3.82, 0.76], 'leather'));
b.inspectable('casa.quarto.mapa', box([6.86, 4.0, 2.4], [6.9, 4.9, 3.8], 'paper'));

// ─── Andar de cima · quarto 2 ────────────────────────────────────────────────
b.box([10.7, F2, 4.1], [11.75, 3.35, 5.85], 'wood_light') // cama pequena
  .box([10.75, 3.35, 4.15], [11.7, 3.5, 5.8], 'fabric_light')
  .box([7.3, F2, 0.35], [7.85, 3.4, 0.9], 'cardboard') // caixa de brinquedos
  .add(...tableParts([8.0, F2, 4.5], [8.8, 3.5, 5.2], 'wood_light'));

b.inspectable(
  'casa.quarto2.urso_pelucia',
  box([11.0, 3.5, 4.45], [11.3, 3.75, 4.7], 'fabric_brown'),
  box([11.05, 3.75, 4.48], [11.25, 3.93, 4.66], 'fabric_brown'),
);

// ─── Andar de cima · banheiro ────────────────────────────────────────────────
b.box([9.3, F2, 9.0], [12 - T, 3.55, 10 - T], 'ceramic') // banheira
  .box([11.35, 3.75, 7.6], [12 - T, 3.9, 8.3], 'ceramic') // pia
  .box([11.5, F2, 7.85], [11.7, 3.75, 8.05], 'ceramic')
  .box([10.4, F2, 6.2], [10.8, 3.42, 6.75], 'ceramic') // vaso
  .box([10.35, 3.42, 6.1], [10.85, 3.85, 6.3], 'ceramic');

b.inspectable('casa.banheiro.espelho', box([11.77, 4.2, 7.6], [12 - T, 5.0, 8.3], 'mirror'));

export const HOUSE_LEVEL: LevelDef = b.build({
  id: 'casa',
  name: 'Casa',
  spawn: { position: SPAWN, yaw: yawTowards(SPAWN, [5.6, F2, 0.7]), pitch: -0.15 },
  lights: [
    { kind: 'hemisphere', sky: 0x60728f, ground: 0x2a2018, intensity: 2.6 },
    // Luar vindo do noroeste, entrando pelas frestas das janelas da frente e do oeste
    { kind: 'directional', color: 0xa9bde0, intensity: 7, position: [-6, 10, -14], target: [6, 0, 5], castShadow: true },
    // Vela na escrivaninha do quarto
    { kind: 'point', color: 0xff9a40, intensity: 6, distance: 8, position: [6.33, 4.02, 0.63], flicker: true },
    // Lampião na mesa da cozinha
    { kind: 'point', color: 0xffad5c, intensity: 8, distance: 10, position: [9.2, 1.12, 3.9], flicker: true },
  ],
  atmosphere: {
    background: 0x06080b,
    fogColor: 0x06080b,
    fogDensity: 0.04,
    dust: { min: [T, 0.1, T], max: [12 - T, C2 - 0.1, 10 - T], count: 900 },
  },
});
