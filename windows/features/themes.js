/** Thème sombre 2048 Sinistre. */
export const SINISTRE_THEME = {
  id: 'sinistre',
  label: '2048 Sinistre',
  vars: {
    '--bg': '#0f0f1a',
    '--panel': '#1a1a2e',
    '--accent': '#ff3366',
    '--accent-dim': '#8b2942',
    '--text': '#e8e8f0',
    '--text-dim': '#8888aa',
    '--grid-bg': '#16162a',
    '--cell': '#2a2a3e',
    '--glow': '0 0 12px rgba(255, 51, 102, 0.4)',
  },
};

export class ThemeManager {
  constructor(root = document.documentElement) {
    this.root = root;
    this.current = SINISTRE_THEME;
    this.apply(SINISTRE_THEME);
  }

  apply(theme) {
    this.current = theme;
    for (const [k, v] of Object.entries(theme.vars)) {
      this.root.style.setProperty(k, v);
    }
    document.body.dataset.theme = theme.id;
  }

  list() {
    return [SINISTRE_THEME];
  }
}
