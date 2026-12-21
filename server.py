import json
import os
import secrets
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DATA_FILE = Path(os.environ.get("DATA_FILE", str(ROOT / "site-data.json")))
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin")
MAX_REQUEST_SIZE = 25 * 1024 * 1024
INVALID_REQUEST = object()
data_lock = threading.Lock()
admin_tokens = set()


class StaticSiteHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _send_json(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self, max_size=MAX_REQUEST_SIZE):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid content length."})
            return INVALID_REQUEST
        if length <= 0 or length > max_size:
            self._send_json(413 if length > max_size else 400, {"error": "Invalid request size."})
            return INVALID_REQUEST
        try:
            return json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send_json(400, {"error": "Invalid JSON."})
            return INVALID_REQUEST

    def _is_admin_authenticated(self):
        authorization = self.headers.get("Authorization", "")
        token = authorization[7:].strip() if authorization.startswith("Bearer ") else ""
        with data_lock:
            return token in admin_tokens

    def do_GET(self):
        if self.path == "/api/session":
            if not self._is_admin_authenticated():
                self._send_json(401, {"error": "يلزم تسجيل الدخول مرة أخرى."})
                return
            self._send_json(200, {"authenticated": True})
            return

        if self.path == "/api/site-data":
            with data_lock:
                try:
                    value = json.loads(DATA_FILE.read_text(encoding="utf-8")) if DATA_FILE.exists() else None
                except (OSError, json.JSONDecodeError) as error:
                    print(f"Unable to read shared site data: {error}", flush=True)
                    self._send_json(500, {"error": "Unable to read shared site data."})
                    return
            self._send_json(200, value)
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/login":
            credentials = self._read_json(16 * 1024)
            if credentials is INVALID_REQUEST:
                return
            if (not isinstance(credentials, dict)
                    or credentials.get("username") != ADMIN_USERNAME
                    or credentials.get("password") != ADMIN_PASSWORD):
                self._send_json(401, {"error": "اسم المستخدم أو الباسورد غير صحيح."})
                return
            token = secrets.token_urlsafe(32)
            with data_lock:
                admin_tokens.add(token)
            self._send_json(200, {"token": token})
            return

        if self.path == "/api/site-data":
            if not self._is_admin_authenticated():
                self._send_json(401, {"error": "يلزم تسجيل دخول الإدارة لحفظ التعديلات."})
                return

            value = self._read_json()
            if value is INVALID_REQUEST:
                return
            if not isinstance(value, dict):
                self._send_json(400, {"error": "Site data must be a JSON object."})
                return

            try:
                serialized = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
                with data_lock:
                    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
                    temporary_file = DATA_FILE.with_name(DATA_FILE.name + ".tmp")
                    temporary_file.write_text(serialized, encoding="utf-8")
                    temporary_file.replace(DATA_FILE)
            except OSError as error:
                print(f"Unable to save shared site data: {error}", flush=True)
                self._send_json(500, {"error": "Unable to save shared site data."})
                return
            self._send_json(200, {"saved": True})
            return

        self._send_json(404, {"error": "Not found."})


def main():
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), StaticSiteHandler)
    print(f"Serving site on port {port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
