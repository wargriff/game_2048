"""Sauvegardes JSON sur disque + dossiers backup."""

from __future__ import annotations

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from . import config

SAVES_DIR: Path = config.SAVES_DIR
CURRENT_DIR: Path = SAVES_DIR / "current"
BACKUPS_DIR: Path = SAVES_DIR / "backups"
MAX_BACKUPS: int = 50

FILES = ("manifest.json", "game.json", "ai.json", "learning.json")


def ensure_dirs() -> None:
    CURRENT_DIR.mkdir(parents=True, exist_ok=True)
    BACKUPS_DIR.mkdir(parents=True, exist_ok=True)


def _write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _read_json(path: Path) -> Any | None:
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return None


def _copy_current_to_backup(backup_id: str) -> Path:
    dest = BACKUPS_DIR / backup_id
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)
    for name in FILES:
        src = CURRENT_DIR / name
        if src.is_file():
            shutil.copy2(src, dest / name)
    return dest


def _prune_backups() -> None:
    if not BACKUPS_DIR.is_dir():
        return
    entries = sorted(
        [p for p in BACKUPS_DIR.iterdir() if p.is_dir()],
        key=lambda p: p.name,
        reverse=True,
    )
    for old in entries[MAX_BACKUPS:]:
        shutil.rmtree(old, ignore_errors=True)


def _state_score(game: dict | None) -> int:
    if not game:
        return 0
    return int(game.get("score") or 0) + int(game.get("moves") or 0) * 10


def _pick_game(existing: dict | None, incoming: dict | None) -> dict | None:
    if not incoming:
        return existing
    if not existing:
        return incoming
    if _state_score(incoming) <= 0 and _state_score(existing) > 0:
        return existing
    in_ts = incoming.get("ts") or 0
    old_ts = existing.get("ts") or 0
    if isinstance(in_ts, str):
        in_ts = 0
    if isinstance(old_ts, str):
        old_ts = 0
    if _state_score(incoming) >= _state_score(existing):
        return incoming
    if in_ts >= old_ts:
        return incoming
    return existing


def _pick_learning(existing: dict | None, incoming: dict | None) -> dict | None:
    if not incoming:
        return existing
    if not existing:
        return incoming
    in_gp = int(incoming.get("gamesPlayed") or 0)
    old_gp = int(existing.get("gamesPlayed") or 0)
    if in_gp >= old_gp:
        return incoming
    return existing


def save_all(payload: dict) -> dict:
    """Écrit saves/current/ et optionnellement un backup daté."""
    ensure_dirs()
    ts = payload.get("ts") or datetime.now(timezone.utc).isoformat()
    create_backup = bool(payload.get("createBackup", False))

    if (CURRENT_DIR / "manifest.json").is_file():
        existing = load_all()
    else:
        existing = {"ok": False}

    incoming_game = payload.get("game")
    incoming_learning = payload.get("learning")
    if existing.get("ok"):
        incoming_game = _pick_game(existing.get("game"), incoming_game)
        incoming_learning = _pick_learning(existing.get("learning"), incoming_learning)

    if incoming_game is not None:
        _write_json(CURRENT_DIR / "game.json", incoming_game)
    if payload.get("ai") is not None:
        _write_json(CURRENT_DIR / "ai.json", payload["ai"])
    if incoming_learning is not None:
        _write_json(CURRENT_DIR / "learning.json", incoming_learning)

    manifest = {
        "version": config.VERSION,
        "savedAt": ts,
        "hasGame": (CURRENT_DIR / "game.json").is_file(),
        "hasAi": (CURRENT_DIR / "ai.json").is_file(),
        "hasLearning": (CURRENT_DIR / "learning.json").is_file(),
    }
    _write_json(CURRENT_DIR / "manifest.json", manifest)

    backup_id = None
    if create_backup:
        backup_id = datetime.now().strftime("%Y-%m-%d_%H%M%S")
        _copy_current_to_backup(backup_id)
        _prune_backups()

    return {
        "ok": True,
        "path": str(CURRENT_DIR.relative_to(config.PROJECT_ROOT)).replace("\\", "/"),
        "backup": backup_id,
        "manifest": manifest,
    }


def load_all() -> dict:
    """Charge saves/current/."""
    ensure_dirs()
    manifest = _read_json(CURRENT_DIR / "manifest.json")
    if not manifest:
        return {"ok": False, "reason": "empty"}
    return {
        "ok": True,
        "manifest": manifest,
        "game": _read_json(CURRENT_DIR / "game.json"),
        "ai": _read_json(CURRENT_DIR / "ai.json"),
        "learning": _read_json(CURRENT_DIR / "learning.json"),
    }


def list_backups() -> list[dict]:
    ensure_dirs()
    out: list[dict] = []
    for p in sorted(BACKUPS_DIR.iterdir(), key=lambda x: x.name, reverse=True):
        if not p.is_dir():
            continue
        manifest = _read_json(p / "manifest.json") or {}
        out.append(
            {
                "id": p.name,
                "savedAt": manifest.get("savedAt"),
                "hasGame": (p / "game.json").is_file(),
                "hasAi": (p / "ai.json").is_file(),
                "hasLearning": (p / "learning.json").is_file(),
            }
        )
    return out


def restore_backup(backup_id: str) -> dict:
    """Restaure un backup vers saves/current/."""
    ensure_dirs()
    safe_id = Path(backup_id).name
    src = BACKUPS_DIR / safe_id
    if not src.is_dir():
        return {"ok": False, "error": "backup introuvable"}

    for name in FILES:
        f = src / name
        if f.is_file():
            shutil.copy2(f, CURRENT_DIR / name)

    return {"ok": True, "restored": safe_id, "data": load_all()}
