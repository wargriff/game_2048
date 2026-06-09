import { GAME_CONFIG } from './config.js';

const TILE_COLORS = {
  0: '#1a1612',
  2: '#2a231c',
  4: '#3d3428',
  8: '#5c1818',
  16: '#6b1a1a',
  32: '#8b1a1a',
  64: '#a82020',
  128: '#8b6914',
  256: '#a67c00',
  512: '#c9a227',
  1024: '#e8c547',
  2048: '#f0d875',
};

export class Renderer {
  constructor(boardEl, tileLayerEl) {
    this.board = boardEl;
    this.tileLayer = tileLayerEl;
    this.size = GAME_CONFIG.defaultSize;
    this._tileCache = new Map();
  }

  setSize(size) {
    this.size = size;
    this.board.style.setProperty('--grid-size', String(size));
    this.board.dataset.size = String(size);
  }

  async preloadTiles() {
    const values = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
    await Promise.all(
      values.map(async (v) => {
        const url = `${GAME_CONFIG.tileAssetsPath}/${v}.svg`;
        try {
          const res = await fetch(url);
          if (res.ok) this._tileCache.set(v, url);
        } catch {
          /* fallback CSS */
        }
      }),
    );
  }

  render(grid, { spawned } = {}) {
    if (!this.tileLayer) return;
    const size = grid.length;
    this.setSize(size);
    this.tileLayer.innerHTML = '';
    const gap = 8;
    const cell = (this.board.clientWidth - gap * (size + 1)) / size;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const value = grid[r][c];
        const cellEl = document.createElement('div');
        cellEl.className = 'tile-cell';
        cellEl.style.width = `${cell}px`;
        cellEl.style.height = `${cell}px`;
        cellEl.style.left = `${gap + c * (cell + gap)}px`;
        cellEl.style.top = `${gap + r * (cell + gap)}px`;

        if (value > 0) {
          const tile = document.createElement('div');
          tile.className = 'tile';
          if (spawned && spawned.r === r && spawned.c === c) tile.classList.add('tile-new');
          tile.dataset.value = String(value);
          tile.style.backgroundColor = TILE_COLORS[value] || '#ff0033';

          if (this._tileCache.has(value)) {
            const img = document.createElement('img');
            img.src = this._tileCache.get(value);
            img.alt = String(value);
            img.draggable = false;
            tile.appendChild(img);
          } else {
            const span = document.createElement('span');
            span.className = 'tile-text';
            span.textContent = String(value);
            tile.appendChild(span);
          }
          cellEl.appendChild(tile);
        }
        this.tileLayer.appendChild(cellEl);
      }
    }
  }
}
