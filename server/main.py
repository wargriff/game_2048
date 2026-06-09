"""Point d'entrée du serveur 2048 Sinistre."""

from __future__ import annotations

import signal
import socket
import socketserver
import subprocess
import sys
import threading
import webbrowser

from . import config
from .handler import Game2048Handler


def read_saved_port() -> int | None:
    """Lit le port utilisé lors du dernier lancement."""
    try:
        if config.PORT_FILE.is_file():
            value = int(config.PORT_FILE.read_text(encoding="utf-8").strip())
            if 1024 <= value <= 65535:
                return value
    except (OSError, ValueError):
        pass
    return None


def write_saved_port(port: int) -> None:
    config.SAVES_DIR.mkdir(parents=True, exist_ok=True)
    config.PORT_FILE.write_text(str(port), encoding="utf-8")


def find_free_port(preferred: int | None = None) -> int:
    """Réutilise le même port à chaque lancement (localStorage + URL stables)."""
    saved = read_saved_port()
    candidates: list[int | None] = [preferred, saved, config.DEFAULT_PORT]
    ports: list[int] = []
    for p in candidates:
        if p is None or p in ports:
            continue
        ports.append(p)
    for p in config.FALLBACK_PORTS:
        if p not in ports:
            ports.append(p)

    for port in ports:
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                s.bind(("", port))
                write_saved_port(port)
                return port
        except OSError:
            continue

    with socket.socket() as s:
        s.bind(("", 0))
        port = s.getsockname()[1]
        write_saved_port(port)
        return port


def start_monitor() -> None:
    monitor_path = config.PROJECT_ROOT / "server_securiser" / "backend" / "server_monitor.py"
    if monitor_path.is_file():
        subprocess.Popen([sys.executable, str(monitor_path)])
        print(f"[MAIN] Moniteur lancé : {monitor_path}")


def run() -> None:
    signal.signal(signal.SIGINT, lambda s, f: sys.exit(0))
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    if not config.START_PAGE.is_file():
        print(f"[ERREUR] start_2048.html introuvable : {config.START_PAGE}")
        sys.exit(1)

    config.LOG_DIR.mkdir(parents=True, exist_ok=True)

    from . import save_manager

    save_manager.ensure_dirs()
    port = find_free_port()
    url = f"http://localhost:{port}{config.START_URL}"

    print("\n======================================================================")
    print(f"  2048 SINISTRE - SERVEUR LOCAL v{config.VERSION}")
    print(f"  Racine : {config.PROJECT_ROOT}")
    print(f"  Port   : {port}  (fixe — sauvegardé dans saves/server.port)")
    print(f"  Saves  : {config.SAVES_DIR}")
    print(f"  URL    : {url}")
    print("======================================================================\n")

    start_monitor()

    with socketserver.ThreadingTCPServer(("", port), Game2048Handler) as httpd:
        httpd.allow_reuse_address = True
        print(f"Serveur demarre -> {url}\n", flush=True)

        def _open_browser() -> None:
            try:
                webbrowser.open(url)
            except Exception:
                pass

        threading.Thread(target=_open_browser, daemon=True).start()
        httpd.serve_forever()


if __name__ == "__main__":
    run()
