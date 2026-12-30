# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm thử tools/dpt_pull_corrections.py với máy chủ giả trong máy (không gọi dhammaware.org).
Chạy: python3 tools/test_dpt_pull_corrections.py
Tệp để ở tools/, không để ở tools/dpt/: đẩy vào tools/dpt/*.py trên nhánh dhammapatha/ sẽ dựng lại mọi trang kinh."""
import http.server, json, os, pathlib, shutil, subprocess, sys, tempfile, threading

SCRIPT = pathlib.Path(__file__).resolve().parent / "dpt_pull_corrections.py"
STATE = {}

class Mock(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        STATE["calls"] += 1
        # Giả đúng hành vi đã thấy trên trang thật: nhãn mặc định của Python bị 403.
        if self.headers.get("User-Agent", "").startswith("Python-urllib"):
            code, body = 403, b"Forbidden"
        else:
            code, body = STATE["replies"][min(STATE["calls"], len(STATE["replies"])) - 1]
        self.send_response(code); self.end_headers(); self.wfile.write(body)

def reply(items, code=200):
    return code, json.dumps({"ok": True, "items": items, "last": items[-1]["id"] if items else 0}).encode()

def item(i, sutta, new_text="chữ mới"):
    return {"id": i, "sutta": sutta, "row_no": 1, "row_label": "1.1", "kind": "chinh_ta", "decision": "change",
            "old_text": None, "new_text": new_text, "note": None, "by_name": "Thử", "accepted_at": 1}

def run(kho, url, *replies):
    STATE.update(calls=0, replies=list(replies))
    r = subprocess.run([sys.executable, str(kho / "tools" / SCRIPT.name)], capture_output=True, text=True,
                       env={**os.environ, "DPT_API": url, "DPT_RETRY_WAIT": "0", "no_proxy": "127.0.0.1"})
    return r.returncode, r.stdout + r.stderr

def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Mock)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_port}/api/dpt/corrections"
    with tempfile.TemporaryDirectory() as d:
        kho = pathlib.Path(d); (kho / "tools").mkdir(); shutil.copy(SCRIPT, kho / "tools")
        out = kho / "data" / "dpt" / "dinh-chinh"

        code, log = run(kho, url, reply([]))
        assert code == 0 and "Thêm 0 đính chính" in log and not out.exists(), log

        for status in (403, 404):   # lỗi hẳn: thất bại ngay, không thử lại
            code, log = run(kho, url, (status, b"x"))
            assert code == 1 and "::error::" in log and STATE["calls"] == 1, log
        for bad in ((503, b"x"), (429, b"x"), (200, b"<html>"), (200, b'{"ok": false}'), (200, b"[]")):
            code, log = run(kho, url, bad)
            assert code == 1 and "::error::" in log, (bad, log)
        assert run(kho, "http://127.0.0.1:1/x", reply([]))[0] == 1
        assert not out.exists()

        code, log = run(kho, url, (503, b"x"), reply([item(1, "mn10"), item(2, "an1.1-10", "a" * 6000)]))
        assert code == 0 and "Thêm 2 đính chính; mốc 2" in log, log
        assert sorted(f.name for f in out.iterdir()) == ["an1.1-10.json", "mn10.json"]

        code, log = run(kho, url, reply([item(2, "an1.1-10")]))   # trùng số: không thêm lại
        assert code == 0 and "Thêm 0" in log, log

        for wrong in (item(3, "../x"), item(3, "mn10", "a" * 20001), {**item(3, "mn10"), "email": "x"}):
            assert run(kho, url, reply([wrong]))[0] == 1
    srv.shutdown()
    print("Đạt.")

if __name__ == "__main__":
    main()
