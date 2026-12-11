export interface RenderOptions {
  fps60: boolean;
  idle: boolean;
  hidden: boolean;
}
export interface FrameHost {
  now: () => number;
  raf: (callback: (time: number) => void) => number;
  cancelRaf: (id: number) => void;
}

/** Owns the single render clock. No polling remains scheduled in idle/hidden states. */
export class FrameDriver {
  private rafId: number | null = null;
  private previousFrame: number | null = null;
  private nextFrame = 0;
  private time = 0;
  private active = false;
  private dirty = false;
  private advancing = false;
  private invisible = false;
  private disposed = false;
  private suspended = false;

  constructor(private host: FrameHost, private render: (seconds: number) => void,
    private options: RenderOptions, initialTime = 0) { this.time = initialTime; }

  wake = () => {
    if (this.disposed) return;
    this.dirty = true;
    if (!this.active && !this.blocked()) {
      this.active = true;
      this.previousFrame = null;
      this.nextFrame = this.host.now();
    }
    if (!this.advancing) this.schedule();
  };

  /** Components call this only while their motion has not settled. */
  continue = () => { this.dirty = true; };

  setOptions(options: RenderOptions) {
    this.options = options;
    if (this.blocked()) this.stop();
    else this.wake();
  }

  setInvisible(invisible: boolean) {
    this.invisible = invisible;
    if (this.blocked()) this.stop();
    else this.wake();
  }

  /** Independent exclusive-render lock: games suspend the tunnel even if hidden optimization is disabled. */
  setSuspended(suspended: boolean) { this.suspended=suspended; if(this.blocked())this.stop();else this.wake(); }

  private blocked() { return this.suspended || (this.options.hidden && this.invisible); }

  private schedule() {
    if (!this.active || this.blocked() || this.rafId !== null) return;
    // Align presentation to vsync. Skipped ticks do not advance any scene callbacks.
    // Idle and hidden states cancel this callback entirely.
    this.rafId = this.host.raf(this.tick);
  }

  private tick = (now: number) => {
    this.rafId = null;
    if (!this.active || this.blocked() || this.disposed) return;
    const interval = 1000 / 60;
    // Start on an actual display tick, not between two vsync deadlines.
    if (this.previousFrame === null) this.nextFrame = now;
    if (this.options.fps60 && now + 0.5 < this.nextFrame) { this.schedule(); return; }
    const delta = this.previousFrame === null ? 1 / 60 : Math.min((now - this.previousFrame) / 1000, .05);
    this.time += Math.max(0, delta);
    this.previousFrame = now;
    this.nextFrame = this.options.fps60 ? Math.max(this.nextFrame + interval, now) : now;
    this.dirty = false;
    this.advancing = true;
    try { this.render(this.time); }
    finally {
      this.advancing = false;
      if (!this.options.idle || this.dirty) this.schedule();
      else this.stop();
    }
  };

  private stop() {
    if (this.rafId !== null) this.host.cancelRaf(this.rafId);
    this.rafId = null;
    this.active = false;
    this.previousFrame = null;
  }

  dispose() { this.disposed = true; this.stop(); }
}
