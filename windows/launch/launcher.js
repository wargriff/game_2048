import { audio } from '../audio.js';

/** Menu de lancement start_2048.html */
async function initLauncher() {
  const playBtn = document.getElementById('btn-play');
  const soundBtn = document.getElementById('btn-sound-menu');
  const versionEl = document.getElementById('version');

  try {
    const res = await fetch('/api/version');
    if (res.ok) {
      const data = await res.json();
      if (versionEl) versionEl.textContent = `${data.name} v${data.version}`;
    }
  } catch {
    if (versionEl) versionEl.textContent = '2048 Sinistre';
  }

  playBtn?.addEventListener('click', () => {
    audio.play('start');
    window.location.href = '/game_2048.html';
  });

  soundBtn?.addEventListener('click', () => {
    const on = audio.toggle();
    soundBtn.textContent = on ? '🔊 Son' : '🔇 Muet';
  });

  document.addEventListener('click', () => audio.play('move'), { once: true });
}

initLauncher();
