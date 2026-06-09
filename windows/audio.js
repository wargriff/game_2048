/** Audio avec repli Web Audio API si les fichiers sont absents. */
const SOUND_PATHS = {
  move: ['/assets/sounds/song_mp3/move_01.mp3', '/assets/sounds/song_wav/move_01.wav', '/assets/sounds/songs_wav/move_01.wav'],
  merge: ['/assets/sounds/song_mp3/merge_01.mp3', '/assets/sounds/song_wav/merge_01.wav', '/assets/sounds/songs_wav/merge_01.wav'],
  win: ['/assets/sounds/song_mp3/winner_01.mp3', '/assets/sounds/song_wav/winner_01.wav', '/assets/sounds/songs_wav/winner_01.wav'],
  over: ['/assets/sounds/song_mp3/game_over_01.mp3', '/assets/sounds/song_wav/game_over_01.wav', '/assets/sounds/songs_wav/game_over_01.wav'],
  start: ['/assets/sounds/song_mp3/game_start_01.mp3', '/assets/sounds/song_wav/game_start_01.wav', '/assets/sounds/songs_wav/game_start_01.wav'],
  bg: ['/assets/sounds/song_mp3/bg_music_01.mp3', '/assets/sounds/songs_mp3/bg_music_01.mp3'],
};

export class AudioManager {
  constructor() {
    this.enabled = true;
    this._volume = 0.7;
    this._ctx = null;
    this._buffers = new Map();
    this._bg = null;
  }

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
  }

  _getCtx() {
    if (!this._ctx) {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return this._ctx;
  }

  async _loadBuffer(url) {
    if (this._buffers.has(url)) return this._buffers.get(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      const ctx = this._getCtx();
      const buf = await ctx.decodeAudioData(ab);
      this._buffers.set(url, buf);
      return buf;
    } catch {
      return null;
    }
  }

  async _playFile(name) {
    const paths = SOUND_PATHS[name] || [];
    for (const url of paths) {
      const buf = await this._loadBuffer(url);
      if (buf) {
        const ctx = this._getCtx();
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        return true;
      }
    }
    return false;
  }

  _beep({ freq = 440, duration = 0.08, type = 'sine', gain = 0.15 } = {}) {
    if (!this.enabled) return;
    const ctx = this._getCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain * this._volume;
    osc.connect(g);
    g.connect(ctx.destination);
    const t = ctx.currentTime;
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration);
  }

  _fallback(name) {
    const tones = {
      move: { freq: 320, duration: 0.05, type: 'triangle' },
      merge: { freq: 520, duration: 0.1, type: 'square' },
      win: { freq: 660, duration: 0.25, type: 'sine' },
      over: { freq: 180, duration: 0.3, type: 'sawtooth' },
      start: { freq: 440, duration: 0.15, type: 'sine' },
    };
    this._beep(tones[name] || { freq: 400, duration: 0.08 });
  }

  async play(name) {
    if (!this.enabled) return;
    try {
      if (this._ctx?.state === 'suspended') await this._ctx.resume();
      const ok = await this._playFile(name);
      if (!ok) this._fallback(name);
    } catch {
      this._fallback(name);
    }
  }

  async playBg(loop = true) {
    if (!this.enabled) return;
    const paths = SOUND_PATHS.bg;
    for (const url of paths) {
      const buf = await this._loadBuffer(url);
      if (buf) {
        const ctx = this._getCtx();
        if (this._bg) this._bg.stop();
        this._bg = ctx.createBufferSource();
        this._bg.buffer = buf;
        this._bg.loop = loop;
        const g = ctx.createGain();
        g.gain.value = 0.2 * this._volume;
        this._bg.connect(g);
        g.connect(ctx.destination);
        this._bg.start(0);
        return;
      }
    }
  }

  stopBg() {
    try {
      this._bg?.stop();
    } catch {
      /* ignore */
    }
    this._bg = null;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stopBg();
    return this.enabled;
  }
}

export const audio = new AudioManager();
