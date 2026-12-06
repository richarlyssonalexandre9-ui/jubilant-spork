import { describe, expect, it } from 'vitest';
import { aabb } from '../core/aabb';
import { lookDirection, vec3 } from '../core/math';
import { box } from '../data/builder';
import type { LevelDef } from '../data/level';
import { emptyInput } from './input';
import { GameLogic } from './GameLogic';
import { InspectableRegistry } from './inspectables';
import { findFocus } from './interaction';
import { CollisionWorld } from './physics/CollisionWorld';

const unitBox = () => aabb(vec3(0, 0, 0), vec3(1, 1, 1));

/** Cenário mínimo: chão, uma TV à frente e (opcionalmente) uma parede no meio. */
const testLevel = (withWall: boolean): LevelDef => ({
  id: 'teste',
  name: 'Teste',
  spawn: { position: [0, 0, 0], yaw: 0, pitch: 0 },
  boxes: [
    box([-5, -1, -5], [5, 0, 5], 'concrete'),
    ...(withWall ? [box([-2, 0, -1.1], [2, 3, -0.9], 'plaster')] : []),
  ],
  inspectables: [{ id: 'casa.sala.tv', parts: [box([-0.4, 1.3, -1.8], [0.4, 1.9, -1.5], 'plastic_dark')] }],
  lights: [],
  atmosphere: { background: 0, fogColor: 0, fogDensity: 0 },
});

describe('InspectableRegistry', () => {
  it('rejeita IDs fora do formato <cenario>.<local>.<objeto>', () => {
    const r = new InspectableRegistry();
    expect(() => r.register('TV', unitBox())).toThrow(/inválido/);
    expect(() => r.register('casa.tv', unitBox())).toThrow(/inválido/);
    expect(() => r.register('casa.Sala.tv', unitBox())).toThrow(/inválido/);
  });

  it('rejeita IDs sem conteúdo cadastrado', () => {
    expect(() => new InspectableRegistry().register('casa.sala.nao_existe', unitBox())).toThrow(/conteúdo/);
  });

  it('rejeita IDs duplicados no mesmo cenário', () => {
    const r = new InspectableRegistry();
    r.register('casa.sala.tv', unitBox());
    expect(() => r.register('casa.sala.tv', unitBox())).toThrow(/duplicado/);
  });

  it('usa a união das partes como área de interação', () => {
    const level = testLevel(false);
    const twoParts: LevelDef = {
      ...level,
      inspectables: [
        { id: 'casa.cozinha.radio', parts: [box([0, 0, 0], [1, 1, 1], 'metal'), box([2, 0, 0], [3, 2, 1], 'metal')] },
      ],
    };
    const entity = InspectableRegistry.fromLevel(twoParts).get('casa.cozinha.radio');
    expect(entity.bounds).toEqual(aabb(vec3(0, 0, 0), vec3(3, 2, 1)));
    expect(entity.content.name).toBe('Rádio');
  });
});

describe('interação', () => {
  it('foca o objeto na mira e é bloqueado por paredes', () => {
    const eye = vec3(0, 1.62, 0);
    const dir = lookDirection(0, 0);
    for (const withWall of [false, true]) {
      const level = testLevel(withWall);
      const hit = findFocus(CollisionWorld.fromLevel(level), InspectableRegistry.fromLevel(level), eye, dir);
      expect(hit?.id ?? null).toBe(withWall ? null : 'casa.sala.tv');
    }
  });

  it('ignora objetos além do alcance', () => {
    const level = testLevel(false);
    const world = CollisionWorld.fromLevel(level);
    const registry = InspectableRegistry.fromLevel(level);
    expect(findFocus(world, registry, vec3(0, 1.62, 3), lookDirection(0, 0))).toBeNull();
  });

  it('abre/fecha a inspeção, registra progresso e emite eventos com o ID', () => {
    const game = new GameLogic(testLevel(false));
    const log: string[] = [];
    game.events.on('interaction:focus', (e) => log.push(`focus:${e.id}`));
    game.events.on('inspect:open', (e) => log.push(`open:${e.id}:${e.firstTime}`));
    game.events.on('inspect:close', (e) => log.push(`close:${e.id}`));

    game.tick(emptyInput());
    expect(game.state.interaction.focusedId).toBe('casa.sala.tv');

    game.tick({ ...emptyInput(), interact: true });
    expect(game.state.mode).toBe('inspecting');
    expect(game.state.progress.inspected.has('casa.sala.tv')).toBe(true);

    game.tick({ ...emptyInput(), moveZ: 1 }); // não anda enquanto examina
    expect(game.state.player.position.z).toBe(0);

    game.tick({ ...emptyInput(), interact: true });
    game.tick({ ...emptyInput(), interact: true });
    expect(log).toEqual([
      'focus:casa.sala.tv',
      'open:casa.sala.tv:true',
      'close:casa.sala.tv',
      'open:casa.sala.tv:false',
    ]);
  });
});
