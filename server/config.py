"""Configuration centralisée du serveur."""

from __future__ import annotations

import os
from pathlib import Path


def find_project_root(start: Path) -> Path:
    cur = start.resolve()
    while True:
        if (cur / "server_securiser").is_dir():
            return cur
        if cur.parent == cur:
            return start.resolve()
        cur = cur.parent


_PROJECT = find_project_root(Path(__file__).resolve())

PROJECT_ROOT: Path = _PROJECT
ROOT_DIR: Path = _PROJECT
START_PAGE: Path = _PROJECT / "server_securiser" / "frontend" / "start_2048.html"
GAME_PAGE: Path = _PROJECT / "server_securiser" / "frontend" / "game_2048.html"

START_URL = "/start_2048.html"
GAME_URL = "/game_2048.html"
LEGACY_GAME_URL = "/game.html"

FALLBACK_PORTS = [8765, 8000, 8080, 9000, 4443, 5555]
DEFAULT_PORT: int = 8765

LOG_DIR: Path = _PROJECT / "server_securiser" / "Logs"
LOG_HTTP: Path = LOG_DIR / "server_http.log"
LOG_AI: Path = LOG_DIR / "server_https.log"

SAVES_DIR: Path = _PROJECT / "saves"
PORT_FILE: Path = SAVES_DIR / "server.port"

DEBUG: bool = bool(os.getenv("DEBUG"))
VERSION: str = "3.3.0"

API_ROUTES = {
    "/api/ai-log": "POST",
    "/api/health": "GET",
    "/api/version": "GET",
    "/api/save": "GET/POST",
    "/api/save/backups": "GET",
    "/api/save/restore": "POST",
}
