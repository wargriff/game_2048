/** Statistiques de session. */
export class Stats {
  constructor() {
    this.reset();
  }

  reset() {
    this.moves = 0;
    this.merges = 0;
    this.maxTile = 0;
    this.startedAt = Date.now();
  }

  onMove(scoreGain, grid) {
    this.moves += 1;
    if (scoreGain > 0) this.merges += 1;
    for (const row of grid) for (const v of row) if (v > this.maxTile) this.maxTile = v;
  }

  elapsedSec() {
    return Math.floor((Date.now() - this.startedAt) / 1000);
  }

  toDisplay() {
    return {
      coups: this.moves,
      fusions: this.merges,
      tuileMax: this.maxTile,
      temps: this.elapsedSec(),
    };
  }
}
