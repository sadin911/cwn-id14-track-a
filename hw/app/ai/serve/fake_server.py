"""server จำลองสำหรับซ้อม cluster.sh / loadgen โดยไม่มี GPU (stdlib เท่านั้น) · ห้ามใช้ทำหลักฐาน"""
import json, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1])
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def _send(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self): self._send(200, {"status": "ok", "server": f"fake-{PORT}"})
    def do_POST(self):
        self.rfile.read(int(self.headers.get("Content-Length", 0))); time.sleep(0.05)
        self._send(200, {"raw": {"boxes": [{"cls": "Person", "conf": 0.9, "xyxy": [1, 2, 3, 4]}], "conf_threshold": 0.25, "imgsz": 640}, "server": f"fake-{PORT}"})
ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
