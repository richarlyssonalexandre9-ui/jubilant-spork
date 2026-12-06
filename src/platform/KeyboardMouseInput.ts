import type { InputFrame } from '../logic/input';

/** Mapa de teclas (KeyboardEvent.code). */
const BINDINGS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  interact: ['KeyE'],
  cancel: ['Escape', 'Backspace', 'KeyQ'],
  flashlight: ['KeyF'],
} as const;

type Action = keyof typeof BINDINGS;

/**
 * Teclado + mouse (Pointer Lock) → `InputFrame`.
 * Acumula bordas (teclas apertadas) e movimento do mouse até serem consumidos,
 * então nada se perde se um frame não tiver passo de lógica.
 */
export class KeyboardMouseInput {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private clickPressed = false;
  private lookX = 0;
  private lookY = 0;
  private readonly lockListeners = new Set<(locked: boolean) => void>();
  private readonly disposers: (() => void)[] = [];

  constructor(private readonly element: HTMLElement) {
    this.listen<KeyboardEvent>(window, 'keydown', (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    });
    this.listen<KeyboardEvent>(window, 'keyup', (e) => this.held.delete(e.code));
    this.listen(window, 'blur', () => this.held.clear());
    this.listen<MouseEvent>(document, 'mousemove', (e) => {
      if (!this.locked) return;
      this.lookX += e.movementX;
      this.lookY += e.movementY;
    });
    this.listen<MouseEvent>(document, 'mousedown', (e) => {
      if (this.locked && e.button === 0) this.clickPressed = true;
    });
    this.listen(document, 'pointerlockchange', () => {
      if (!this.locked) this.held.clear();
      for (const l of this.lockListeners) l(this.locked);
    });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  requestLock(): void {
    const result = this.element.requestPointerLock() as unknown;
    if (result instanceof Promise) result.catch(() => undefined);
  }

  onLockChange(listener: (locked: boolean) => void): () => void {
    this.lockListeners.add(listener);
    return () => this.lockListeners.delete(listener);
  }

  /** Movimento do mouse acumulado desde a última chamada (pixels). */
  consumeLook(): { dx: number; dy: number } {
    const out = { dx: this.lookX, dy: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return out;
  }

  /** Entrada para um passo de lógica. Limpa as bordas acumuladas. */
  consumeFrame(): InputFrame {
    const frame: InputFrame = {
      moveX: this.axis('right') - this.axis('left'),
      moveZ: this.axis('forward') - this.axis('back'),
      sprint: this.isHeld('sprint'),
      jump: this.wasPressed('jump'),
      interact: this.wasPressed('interact') || this.clickPressed,
      cancel: this.wasPressed('cancel'),
      toggleFlashlight: this.wasPressed('flashlight'),
    };
    this.pressed.clear();
    this.clickPressed = false;
    return frame;
  }

  /** Descarta tudo o que foi acumulado (ex.: enquanto pausado). */
  discard(): void {
    this.pressed.clear();
    this.clickPressed = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  dispose(): void {
    for (const d of this.disposers) d();
    this.disposers.length = 0;
  }

  private axis(action: Action): number {
    return this.isHeld(action) ? 1 : 0;
  }

  private isHeld(action: Action): boolean {
    return BINDINGS[action].some((code) => this.held.has(code));
  }

  private wasPressed(action: Action): boolean {
    return BINDINGS[action].some((code) => this.pressed.has(code));
  }

  private listen<E extends Event = Event>(target: EventTarget, type: string, handler: (e: E) => void): void {
    const fn = handler as EventListener;
    target.addEventListener(type, fn);
    this.disposers.push(() => target.removeEventListener(type, fn));
  }
}
