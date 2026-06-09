# 2048 Sinistre

Jeu **2048** jouable dans le navigateur, avec thème sombre inspiré de Diablo IV, **IA avancée** (Expectimax + Beam Search), sauvegardes locales et serveur HTTP Python.

![Tuile 2048](server_securiser/frontend/assets/tiles/2048.svg)

---

## Fonctionnalités

### Jeu
- Grille 4×4 classique avec fusion, score, record et compteur de coups
- Thème **Sanctuaire D4** (particules, panneaux, tuiles SVG)
- Contrôles clavier (flèches + AZERTY `ZQSD`) et tactile
- Annulation du dernier coup, timer, conseils de coup
- Défi quotidien, succès, statistiques détaillées
- Export / import de partie (JSON)

### Intelligence artificielle
- Recherche **Expectimax** avec élagage par faisceau (beam search)
- Exécution dans un **Web Worker** (UI fluide) + fallback synchrone
- Préréglages : Rapide, Équilibré, Profond, Ultra
- Heuristiques : monotonicité, tuiles vides, coin max, smoothness
- Mode apprentissage progressif (IndexedDB + API serveur)
- Journal IA et statistiques de parties

### Audio
- Effets : déplacement, fusion, victoire, game over
- Musique de fond avec fondu entrant / sortant
- Volume réglable, mute global

### Serveur & sauvegardes
- Serveur HTTP Python multithread, zéro dépendance npm obligatoire
- Port stable mémorisé (`saves/server.port`, défaut **8765**)
- API REST : `/api/save`, `/api/save/backups`, `/api/save/restore`, `/api/health`
- Sauvegardes automatiques sur disque (`saves/current/`) + backups horodatés
- Persistance navigateur (localStorage) en complément

---

## Prérequis

- **Python 3.10+** (3.12 recommandé)
- Navigateur moderne (Chrome, Firefox, Edge)

Aucune installation `npm` n'est requise pour jouer.

---

## Lancement rapide

### Windows

Double-cliquer sur **`Lancer.bat`**, ou en terminal :

```bash
py -3 main_2048.py
```

### Linux / macOS

```bash
python3 main_2048.py
```

Le navigateur s'ouvre sur `http://localhost:8765/start_2048.html` (ou le port affiché dans la console).

Variable d'environnement optionnelle :

```bash
set DEBUG=1
py -3 main_2048.py
```

---

## Structure du projet

```
2048/
├── main_2048.py              # Point d'entrée
├── Lancer.bat                # Lanceur Windows
├── server/                   # Serveur HTTP Python
│   ├── main.py               # Démarrage, port, navigateur
│   ├── handler.py            # Routes statiques + API REST
│   ├── save_manager.py       # Sauvegardes disque / backups
│   └── config.py             # Chemins, ports, version
├── server_securiser/
│   └── frontend/             # Pages HTML, CSS, assets tuiles
│       ├── start_2048.html   # Écran d'accueil
│       ├── game_2048.html    # Partie principale
│       └── assets/
├── windows/                  # Application JavaScript (modules ES)
│   ├── game.js               # Bootstrap + orchestration
│   ├── ui.js                 # Interface utilisateur
│   ├── audio.js              # Gestionnaire audio
│   ├── storage.js            # Persistance locale
│   ├── core/                 # Moteur 2048, rendu, événements
│   ├── ai/                   # IA, worker, heuristiques, presets
│   ├── features/             # Timer, thèmes, succès, export…
│   ├── launch/               # Launcher écran d'accueil
│   └── storage/              # Sauvegarde fichier côté client
└── saves/                    # Données locales (non versionné)
```

---

## Architecture

```mermaid
flowchart LR
  subgraph client [Navigateur]
    HTML[game_2048.html]
    Game[core/engine.js]
    AI[ai/controller.js]
    Worker[ai.worker.js]
    UI[ui.js]
    HTML --> Game
    Game --> UI
    Game --> AI
    AI --> Worker
  end

  subgraph server [Python server/]
    HTTP[handler.py]
    Save[save_manager.py]
    HTTP --> Save
  end

  Game <-->|REST /api/save| HTTP
  AI -->|POST /api/ai-log| HTTP
```

| Couche | Fichiers | Rôle |
|--------|----------|------|
| **Moteur** | `windows/core/engine.js` | Logique 2048 pure |
| **Rendu** | `windows/core/renderer.js` | Tuiles SVG, animations |
| **IA** | `windows/ai/*` | Planification, worker, learning |
| **UI** | `windows/ui.js` | Boutons, clavier, panneaux |
| **Serveur** | `server/*` | Fichiers statiques + API saves |

---

## API serveur

| Route | Méthode | Description |
|-------|---------|-------------|
| `/api/health` | GET | État du serveur |
| `/api/version` | GET | Version (`3.3.0`) |
| `/api/save` | GET / POST | Lire / écrire la sauvegarde courante |
| `/api/save/backups` | GET | Liste des backups |
| `/api/save/restore` | POST | Restaurer un backup |
| `/api/ai-log` | POST | Journal des événements IA |

---

## Contrôles

| Action | Clavier |
|--------|---------|
| Haut | `↑` ou `Z` |
| Bas | `↓` ou `S` |
| Gauche | `←` ou `Q` |
| Droite | `→` ou `D` |
| Annuler | Bouton ↩ ou raccourci UI |

---

## Développement

```bash
# Lancer avec logs HTTP
set DEBUG=1
py -3 main_2048.py

# Debug IA dans la console navigateur
window.__AI_DEBUG__ = true
```

Fichiers ignorés par Git (voir `.gitignore`) :
- `saves/` — parties et backups locaux
- `server_securiser/Logs/` — journaux serveur
- `node_modules/`, `.venv/`, `.idea/`

---

## Crédits & licence

Projet personnel — **wargriff**.

Tuiles et interface : thème original « Sinistre » / Sanctuaire D4.  
Basé sur le jeu [2048](https://github.com/gabrielecirulli/2048) de Gabriele Cirulli.

---

## Auteur

**wargriff** — [GitHub](https://github.com/wargriff)
