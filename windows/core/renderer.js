import { GAME_CONFIG } from './config.js';

const TILE_COLORS = {
  0: '#2a2a3e',
  2: '#3d3d5c',
  4: '#4a4a6a',
  8: '#8b2942',
  16: '#a83050',
  32: '#c43860',
  64: '#e04570',
  128: '#d4a24a',
  256: '#e8b84d',
  512: '#f5c842',
  1024: '#ffe066',
  2048: '#ff3366',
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
