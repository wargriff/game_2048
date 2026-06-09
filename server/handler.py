"""Handler HTTP personnalisé."""

from __future__ import annotations

import http.server
import json
from urllib.parse import urlparse

from . import config, save_manager
from .logging_utils import log_ai, log_http


class Game2048Handler(http.server.SimpleHTTPRequestHandler):
    """Sert les fichiers statiques et expose une API REST minimale."""

    def __init__(self, *args, **kwargs) -> None:
        super().__init__(*args, directory=str(config.ROOT_DIR), **kwargs)

    def handle(self) -> None:
        try:
            super().handle()
        except Exception:
            pass

    def copyfile(self, source, outputfile) -> None:
        try:
            super().copyfile(source, outputfile)
        except Exception:
            pass

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        if not raw.strip():
            return {}
        return json.loads(raw)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            if path == "/api/ai-log":
                self._handle_ai_log()
                return
            if path == "/api/save":
                data = self._read_json_body()
                result = save_manager.save_all(data)
                log_http(f"SAVE current backup={result.get('backup')}")
                self._send_json(200, result)
                return
            if path == "/api/save/restore":
                data = self._read_json_body()
                backup_id = data.get("backupId") or data.get("id")
                if not backup_id:
                    self._send_json(400, {"ok": False, "error": "backupId requis"})
                    return
                result = save_manager.restore_backup(str(backup_id))
                log_http(
                    f"RESTORE backup={backup_id} ok={result.get('ok')}"
                )
                code = 200 if result.get("ok") else 404
                self._send_json(code, result)
                return
            self._send_json(404, {"error": "Not found"})
        except json.JSONDecodeError as e:
            self._send_json(400, {"ok": False, "error": f"JSON invalide: {e}"})
        except Exception as e:
            log_http(f"POST {path} ERREUR: {e}")
            self._send_json(500, {"ok": False, "error": str(e)})

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        log_http(f"GET {path}")
        if config.DEBUG:
            print(f"[http] GET {path}")

        if path == "/api/health":
            self._send_json(200, {"status": "ok", "version": config.VERSION})
            return
        if path == "/api/version":
            self._send_json(
                200,
                {"version": config.VERSION, "name": "2048 Sinistre"},
            )
            return
        if path == "/api/save":
            self._send_json(200, save_manager.load_all())
            return
        if path == "/api/save/backups":
            self._send_json(200, {"ok": True, "backups": save_manager.list_backups()})
            return
        if path in ("/", "", "/index.html"):
            self.send_response(302)
            self.send_header("Location", config.START_URL)
            self.end_headers()
            return
        if path == config.START_URL:
            if config.START_PAGE.is_file():
                self.path = "/server_securiser/frontend/start_2048.html"
                return super().do_GET()
            self._send_text(500, f"start_2048.html introuvable : {config.START_PAGE}")
            return
        if path == config.LEGACY_GAME_URL:
            self.send_response(302)
            self.send_header("Location", config.GAME_URL)
            self.end_headers()
            return
        if path == config.GAME_URL:
            if config.GAME_PAGE.is_file():
                self.path = "/server_securiser/frontend/game_2048.html"
                return super().do_GET()
            self._send_text(404, "game_2048.html introuvable")
            return

        requested = (config.ROOT_DIR / path.lstrip("/")).resolve()
        if not str(requested).startswith(str(config.ROOT_DIR)):
            self._send_text(403, "Accès refusé")
            return
        if str(requested).startswith(str(config.SAVES_DIR.resolve())):
            self._send_text(403, "Accès direct aux sauvegardes refusé — utilisez /api/save")
            return

        target = config.ROOT_DIR / path.lstrip("/")
        if not target.exists() and path.endswith(".html"):
            alt = (
                config.PROJECT_ROOT
                / "server_securiser"
                / "frontend"
                / path.split("/")[-1]
            )
            if alt.is_file():
                self.path = "/" + str(alt.relative_to(config.ROOT_DIR)).replace("\\", "/")
                return super().do_GET()
            self._send_text(404, "Ressource introuvable")
            return
        return super().do_GET()

    def _handle_ai_log(self) -> None:
        try:
            data = self._read_json_body()
            log_ai(f"[{data.get('level', 'INFO')}] {data.get('message', '')}")
            self._send_json(200, {"status": "ok"})
        except Exception as e:
            log_ai(f"[ERREUR] {e}")
            self._send_json(500, {"error": str(e)})

    def _send_json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_text(self, code: int, message: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write(message.encode("utf-8"))

    def log_message(self, format: str, *args) -> None:
        if config.DEBUG:
            super().log_message(format, *args)
