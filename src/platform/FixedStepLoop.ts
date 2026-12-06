/**
 * Laço principal com passo fixo para a lógica e renderização a cada quadro.
 *
 *   frame ─┬─ input de visão (por frame)
 *          ├─ N × tick(dt fixo)   ← lógica determinística
 *          └─ render(alpha)       ← alpha = fração até o próximo passo (interpolação)
 */
export interface LoopCallbacks {
  /** Chamado uma vez por quadro, antes dos passos. Retorne false para pausar a simulação. */
  beginFrame(frameTime: number): boolean;
  tick(dt: number): void;
  render(alpha: number, frameTime: number): void;
}

export class FixedStepLoop {
  private accumulator = 0;
  private last = 0;
  private handle = 0;
  private running = false;

  constructor(
    private readonly dt: number,
    private readonly maxFrameTime: number,
    private readonly callbacks: LoopCallbacks,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.handle = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.handle);
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    const frameTime = Math.min((now - this.last) / 1000, this.maxFrameTime);
    this.last = now;

    if (this.callbacks.beginFrame(frameTime)) {
      this.accumulator += frameTime;
      while (this.accumulator >= this.dt) {
        this.callbacks.tick(this.dt);
        this.accumulator -= this.dt;
      }
    } else {
      this.accumulator = 0;
    }

    this.callbacks.render(this.accumulator / this.dt, frameTime);
    this.handle = requestAnimationFrame(this.frame);
  };
}
