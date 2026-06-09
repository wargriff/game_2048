# Game 2048 — Sinistre

Jeu **2048** dans le navigateur avec IA, sauvegardes et serveur HTTP Python local.

## Structure

- `main_2048.py` — point d'entrée
- `server/` — serveur HTTP et gestion des sauvegardes
- `windows/` — moteur JS, IA (Web Workers), thèmes et statistiques

## Lancement

```bash
python main_2048.py
```

Puis ouvrir l'URL affichée dans la console (port local).

## Notes

- Les sauvegardes locales (`saves/`) ne sont pas versionnées
- `npm install` dans `server_securiser/backend` si le backend Node est utilisé
