#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử pull_reviewed.py: kiểm chặt dạng câu trả lời, ghi ổn định, lỗi thì không ghi đè tệp cũ."""
import http.server, json, os, pathlib, subprocess, sys, tempfile, threading

TOOL = pathlib.Path(__file__).resolve().parent / "pull_reviewed.py"
sys.path.insert(0, str(TOOL.parent))
import pull_reviewed as pr

def serve(body, code=200):
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(code); self.send_header("Content-Type", "application/json"); self.end_headers()
            self.wfile.write(body.encode())
        def log_message(self, *a): pass
    s = http.server.HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

def run(root, port):
    env = dict(os.environ, DPT_REVIEWED_API=f"http://127.0.0.1:{port}/", DPT_RETRY_WAIT="0")
    return subprocess.run([sys.executable, str(TOOL), str(root)], capture_output=True, text=True, env=env)

def main():
    # dạng câu trả lời
    assert pr.parse({"ok": True, "suttas": ["mn10", "dn1", "dn1", "an1.1-10"]}) == ["an1.1-10", "dn1", "mn10"]
    assert pr.parse({"ok": True, "suttas": []}) == []
    for bad in ({"ok": True}, {"ok": False, "suttas": []}, {"ok": True, "suttas": ["MN10"]},
                {"ok": True, "suttas": ["mn10"], "ten": "A"}, {"ok": True, "suttas": [1]}, []):
        try: pr.parse(bad)
        except ValueError: continue
        raise AssertionError(f"phải từ chối: {bad}")
    with tempfile.TemporaryDirectory() as d:
        root = pathlib.Path(d); out = root / "dpt" / "reviewed.json"
        s = serve(json.dumps({"ok": True, "suttas": ["mn10", "dn1"]}))
        assert run(root, s.server_port).returncode == 0; s.shutdown()
        first = out.read_text("utf-8")
        assert json.loads(first) == {"v": 1, "suttas": ["dn1", "mn10"]} and "@" not in first
        s = serve(json.dumps({"ok": True, "suttas": ["dn1", "mn10"]}))   # thứ tự khác, kết quả giống hệt
        assert run(root, s.server_port).returncode == 0; s.shutdown()
        assert out.read_text("utf-8") == first
        for body, code in (("khong phai json", 200), (json.dumps({"ok": True, "suttas": ["xx"]}), 200), ("{}", 500)):
            s = serve(body, code); r = run(root, s.server_port); s.shutdown()
            assert r.returncode == 1, (body, r.stdout)
            assert out.read_text("utf-8") == first   # lỗi thì giữ tệp cũ
        # bài có hàng đóng không qua người rà thì không vào danh sách
        (root / "data" / "dpt").mkdir(parents=True)
        (root / "data" / "dpt" / "closed-tasks.tsv").write_text("# ghi chú\ndn1\t*\t-\t2026-12-31\t-\n", "utf-8")
        s = serve(json.dumps({"ok": True, "suttas": ["dn1", "mn10"]}))
        assert run(root, s.server_port).returncode == 0; s.shutdown()
        assert json.loads(out.read_text("utf-8"))["suttas"] == ["mn10"]
        # dòng "*" đóng mọi bài: chưa bài nào được coi là đã rà
        (root / "data" / "dpt" / "closed-tasks.tsv").write_text("*\t*\t-\t2026-12-31\t-\n", "utf-8")
        s = serve(json.dumps({"ok": True, "suttas": ["dn1", "mn10"]}))
        assert run(root, s.server_port).returncode == 0; s.shutdown()
        assert json.loads(out.read_text("utf-8"))["suttas"] == []
    print("OK")

if __name__ == "__main__":
    main()
