/** Défi quotidien (graine déterministe). */
export function dailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

export function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class DailyChallenge {
  constructor() {
    this.active = false;
    this.seed = dailySeed();
  }

  label() {
    const today = new Date();
    return `Défi du ${today.toLocaleDateString('fr-FR')}`;
  }

  rng() {
    return mulberry32(this.seed);
  }

  toggle() {
    this.active = !this.active;
    if (this.active) this.seed = dailySeed();
    return this.active;
  }
}
