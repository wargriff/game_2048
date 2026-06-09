/** Statistiques d'apprentissage (learning.json). */
export function defaultLearning() {
  return { gamesPlayed: 0, bestScore: 0 };
}

export class LearningTracker {
  constructor() {
    this.data = defaultLearning();
  }

  load(data) {
    if (!data) return;
    this.data = {
      gamesPlayed: data.gamesPlayed || 0,
      bestScore: data.bestScore || 0,
    };
  }

  recordGame(score) {
    this.data.gamesPlayed += 1;
    if (score > this.data.bestScore) this.data.bestScore = score;
    return this.toJSON();
  }

  toJSON() {
    return { ...this.data };
  }
}
