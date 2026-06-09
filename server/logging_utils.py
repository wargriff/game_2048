"""Utilitaires de journalisation."""

from __future__ import annotations

from . import config


def _ensure_log_dir() -> None:
    config.LOG_DIR.mkdir(parents=True, exist_ok=True)


def log_http(msg: str) -> None:
    _ensure_log_dir()
    with open(config.LOG_HTTP, "a", encoding="utf-8") as f:
        f.write(f"[INFO] {msg}\n")


def log_ai(msg: str) -> None:
    _ensure_log_dir()
    with open(config.LOG_AI, "a", encoding="utf-8") as f:
        f.write(f"[AI] {msg}\n")
