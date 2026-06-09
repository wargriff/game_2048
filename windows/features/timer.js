/** Chronomètre de partie. */
export class GameTimer {
  constructor(onTick) {
    this.onTick = onTick;
    this._interval = null;
    this.startedAt = null;
    this.pausedMs = 0;
    this._pauseStart = null;
  }

  start() {
    if (this._interval) return;
    this.startedAt = Date.now();
    this.pausedMs = 0;
    this._interval = setInterval(() => this.onTick?.(this.elapsed()), 1000);
  }

  pause() {
    if (this._pauseStart) return;
    this._pauseStart = Date.now();
    clearInterval(this._interval);
    this._interval = null;
  }

  resume() {
    if (!this._pauseStart) return;
    this.pausedMs += Date.now() - this._pauseStart;
    this._pauseStart = null;
    this._interval = setInterval(() => this.onTick?.(this.elapsed()), 1000);
  }

  stop() {
    clearInterval(this._interval);
    this._interval = null;
  }

  elapsed() {
    if (!this.startedAt) return 0;
    const pause = this._pauseStart ? Date.now() - this._pauseStart : 0;
    return Math.floor((Date.now() - this.startedAt - this.pausedMs - pause) / 1000);
  }

  format(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
}
