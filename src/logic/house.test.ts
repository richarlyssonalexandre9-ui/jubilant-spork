import { describe, expect, it } from 'vitest';
import { INSPECTABLE_IDS } from '../data/inspectables';
import { emptyInput, type InputFrame } from './input';
import { GameLogic } from './GameLogic';
import { PLAYER_SHAPE } from './player';
import { characterBox } from './physics/character';
import { HOUSE_LEVEL } from '../data/levels/house';

/** Roda N segundos de simulação com a mesma entrada. */
const run = (game: GameLogic, seconds: number, input: Partial<InputFrame>) => {
  let airborne = 0;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    game.tick({ ...emptyInput(), ...input });
    if (!game.state.player.grounded) airborne++;
  }
  return { airborne };
};

const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const SOUTH = Math.PI; // +Z

describe('cenário: casa', () => {
  it('carrega sem erros e o jogador nasce num lugar livre', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    expect(game.world.isFree(characterBox(game.state.player.position, PLAYER_SHAPE))).toBe(true);
    run(game, 0.5, {});
    expect(game.state.player.grounded).toBe(true);
    expect(game.state.player.position.y).toBeCloseTo(3.0, 5);
  });

  it('todo conteúdo da casa está colocado exatamente uma vez', () => {
    const placed = HOUSE_LEVEL.inspectables.map((i) => i.id);
    const houseIds = INSPECTABLE_IDS.filter((id) => id.startsWith('casa.'));
    expect([...placed].sort()).toEqual([...houseIds].sort());
  });

  it('sobe a escada do térreo até o patamar', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    game.teleport(7.2, 0, 9.3, WEST);
    run(game, 4, { moveZ: 1 });
    const p = game.state.player.position;
    expect(p.y).toBeCloseTo(3.0, 5);
    expect(p.x).toBeLessThan(2.0);
  });

  it('desce a escada sem "voar" entre os degraus', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    game.teleport(1.0, 3.0, 9.3, EAST);
    const { airborne } = run(game, 4, { moveZ: 1 });
    const p = game.state.player.position;
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.x).toBeGreaterThan(6.5);
    expect(airborne).toBeLessThanOrEqual(2);
  });

  it('a mureta impede de cair no vão da escada', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    game.teleport(4.0, 3.0, 8.0, SOUTH);
    run(game, 2, { moveZ: 1 });
    expect(game.state.player.position.z).toBeCloseTo(8.7 - PLAYER_SHAPE.radius, 5);
    expect(game.state.player.position.y).toBeCloseTo(3.0, 5);
  });

  it('as portas barricadas não deixam sair de casa', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    game.teleport(3.5, 0, 2.0, 0); // diante da porta da frente, olhando para fora (-Z)
    run(game, 3, { moveZ: 1 });
    expect(game.state.player.position.z).toBeGreaterThan(0.25);
  });

  it('examina a TV da sala pelo ID', () => {
    const game = new GameLogic(HOUSE_LEVEL);
    game.teleport(2.05, 0, 2.0, 0, -0.5);
    run(game, 0.1, {});
    expect(game.state.interaction.focusedId).toBe('casa.sala.tv');
    game.tick({ ...emptyInput(), interact: true });
    expect(game.state.interaction.inspectingId).toBe('casa.sala.tv');
  });
});
