import type { GameLogic, ReadonlyGameState } from '../logic/GameLogic';

/**
 * Interface em DOM: mira, prompt de interação, painel de inspeção e tela de pausa.
 * Lê o estado e escuta eventos; para agir no jogo, quem decide é a lógica.
 */
export class Hud {
  private readonly crosshair: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly panelTitle: HTMLElement;
  private readonly panelBody: HTMLElement;
  private readonly panelId: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly overlayTitle: HTMLElement;
  private readonly progress: HTMLElement;
  private lastPrompt = '';
  private readonly unsubscribe: (() => void)[] = [];

  constructor(
    root: HTMLElement,
    private readonly logic: GameLogic,
  ) {
    const q = (sel: string) => {
      const el = root.querySelector<HTMLElement>(sel);
      if (!el) throw new Error(`HUD: elemento ${sel} não encontrado`);
      return el;
    };
    this.crosshair = q('#crosshair');
    this.prompt = q('#prompt');
    this.panel = q('#inspect');
    this.panelTitle = q('#inspect-title');
    this.panelBody = q('#inspect-body');
    this.panelId = q('#inspect-id');
    this.overlay = q('#overlay');
    this.overlayTitle = q('#overlay-title');
    this.progress = q('#progress');

    this.unsubscribe.push(
      logic.events.on('inspect:open', ({ id, firstTime }) => {
        const { content } = logic.inspectables.get(id);
        this.panelTitle.textContent = content.name;
        this.panelBody.replaceChildren(
          ...content.text.map((t) => {
            const p = document.createElement('p');
            p.textContent = t;
            return p;
          }),
        );
        this.panelId.textContent = id;
        this.panel.classList.toggle('first-time', firstTime);
        this.panel.classList.add('visible');
      }),
      logic.events.on('inspect:close', () => this.panel.classList.remove('visible')),
    );
  }

  /** Chamado a cada quadro. */
  update(state: ReadonlyGameState): void {
    const focused = state.mode === 'explore' ? state.interaction.focusedId : null;
    this.crosshair.classList.toggle('active', focused !== null);
    this.crosshair.classList.toggle('hidden', state.mode !== 'explore');

    const text = focused ? this.logic.inspectables.get(focused).content.name : '';
    if (text !== this.lastPrompt) {
      this.lastPrompt = text;
      this.prompt.replaceChildren();
      if (text) {
        const key = document.createElement('kbd');
        key.textContent = 'E';
        this.prompt.append(key, ` Examinar — ${text}`);
      }
      this.prompt.classList.toggle('visible', text !== '');
    }
  }

  showOverlay(started: boolean): void {
    const total = this.logic.inspectables.size;
    this.overlayTitle.textContent = started ? 'Pausado' : 'A Casa';
    this.progress.textContent = started
      ? `Objetos examinados: ${this.logic.state.progress.inspected.size} / ${total}`
      : '';
    this.overlay.classList.add('visible');
  }

  hideOverlay(): void {
    this.overlay.classList.remove('visible');
  }

  dispose(): void {
    for (const u of this.unsubscribe) u();
  }
}
