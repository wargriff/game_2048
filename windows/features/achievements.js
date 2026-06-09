/** Succès débloquables. */
const DEFS = [
  { id: 'first_64', label: 'Tuile 64', minTile: 64 },
  { id: 'first_256', label: 'Tuile 256', minTile: 256 },
  { id: 'first_512', label: 'Tuile 512', minTile: 512 },
  { id: 'win_2048', label: '2048 atteint !', minTile: 2048 },
  { id: 'score_5k', label: '5000 points', minScore: 5000 },
  { id: 'score_10k', label: '10000 points', minScore: 10000 },
];

export class Achievements {
  constructor() {
    this.unlocked = new Set();
  }

  load(ids = []) {
    this.unlocked = new Set(ids);
  }

  check(score, maxTile, onUnlock) {
    const fresh = [];
    for (const a of DEFS) {
      if (this.unlocked.has(a.id)) continue;
      const ok = (a.minTile && maxTile >= a.minTile) || (a.minScore && score >= a.minScore);
      if (ok) {
        this.unlocked.add(a.id);
        fresh.push(a);
        onUnlock?.(a);
      }
    }
    return fresh;
  }

  toJSON() {
    return [...this.unlocked];
  }
}
