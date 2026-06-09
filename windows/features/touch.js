import { DIRECTIONS } from '../core/config.js';

/** Gestes tactiles (swipe). */
export function bindTouch(el, onSwipe) {
  let startX = 0;
  let startY = 0;
  const threshold = 30;

  const onStart = (e) => {
    const t = e.touches?.[0] || e;
    startX = t.clientX;
    startY = t.clientY;
  };

  const onEnd = (e) => {
    const t = e.changedTouches?.[0] || e;
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      onSwipe(dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT);
    } else {
      onSwipe(dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP);
    }
  };

  el.addEventListener('touchstart', onStart, { passive: true });
  el.addEventListener('touchend', onEnd, { passive: true });
  return () => {
    el.removeEventListener('touchstart', onStart);
    el.removeEventListener('touchend', onEnd);
  };
}
