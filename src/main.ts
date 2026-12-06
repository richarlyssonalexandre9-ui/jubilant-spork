import './ui/hud.css';
import { HOUSE_LEVEL } from './data/levels/house';
import { SIM } from './logic/config';
import { GameLogic } from './logic/GameLogic';
import { FixedStepLoop } from './platform/FixedStepLoop';
import { KeyboardMouseInput } from './platform/KeyboardMouseInput';
import { GameRenderer } from './render/GameRenderer';
import { Hud } from './ui/Hud';

/**
 * Raiz de composição: o ÚNICO lugar que conhece todas as camadas e as conecta.
 *   platform (input) → logic (tick) → render + ui (leem o estado)
 */

const container = document.getElementById('game');
if (!container) throw new Error('#game não encontrado');

const logic = new GameLogic(HOUSE_LEVEL);
const renderer = new GameRenderer(container, HOUSE_LEVEL);
const input = new KeyboardMouseInput(renderer.domElement);
const hud = new Hud(document.body, logic);

let started = false;
const overlay = document.getElementById('overlay');
overlay?.addEventListener('click', () => input.requestLock());
input.onLockChange((locked) => {
  if (locked) {
    started = true;
    input.discard();
    hud.hideOverlay();
  } else {
    hud.showOverlay(started);
  }
});

const loop = new FixedStepLoop(SIM.dt, SIM.maxFrameTime, {
  beginFrame: () => {
    if (!input.locked) {
      input.discard();
      return false; // pausado: a simulação não avança
    }
    const { dx, dy } = input.consumeLook();
    logic.look(dx, dy);
    return true;
  },
  tick: (dt) => logic.tick(input.consumeFrame(), dt),
  render: (alpha, frameTime) => {
    renderer.render(logic.state, alpha, frameTime);
    hud.update(logic.state);
  },
});
loop.start();

// Ganchos de depuração (só em desenvolvimento): window.__game.logic.inspect('casa.sala.tv')
if (import.meta.env.DEV) {
  Object.assign(window, { __game: { logic, renderer, input, loop } });
}
