# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm hộp 'Sao lưu danh sách' (S2d): khung có ở hai trang chỉ mục, đủ chữ Việt và Anh, không lọt chữ nội bộ,
hai câu nhắc xuất tệp có lại ở (i) của nút lưu và dòng báo chặn lưu."""
import html, json, pathlib, re, sys, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_sadda as B

BK = [k for k in B.L["vi"] if k.startswith("bk_")]

class BackupBox(unittest.TestCase):
    def test_strings(self):
        self.assertGreaterEqual(len(BK), 20)
        for k in BK:
            vi, en = B.L["vi"][k], B.L["en"].get(k)
            self.assertTrue(en, k)
            both = (vi + " " + en)
            self.assertNotIn("!", both, k)
            self.assertIsNone(re.search(r"(?<!\w)(ạ|nhé|con|Sư|PR)(?!\w)", both), k)
        for k in ("bk_ok",):
            for lang in ("vi", "en"):
                for ph in ("{added}", "{existing}", "{skipped}"): self.assertIn(ph, B.L[lang][k], (lang, ph))

    def test_shell_on_index_pages(self):
        for lang, path in (("vi", "sadda/index.html"), ("en", "en/sadda/index.html")):
            h = (ROOT / path).read_text("utf-8")
            self.assertEqual(h.count('id="saved-backup"'), 1, path)
            self.assertIn("/assets/sadda-backup.js", h)
            m = re.search(r'id="saved-backup"[^>]*data-i18n="([^"]+)"', h)
            i18n = json.loads(html.unescape(m.group(1)))
            self.assertEqual(set(i18n), {k[3:] for k in BK})
            self.assertLess(h.index('id="saved-list"'), h.index('id="saved-backup"'))
            self.assertIn("hidden", re.search(r'<section class="sl sl-bk"[^>]*>', h).group(0))

    def test_export_mentions_restored(self):
        self.assertIn("xuất", B.L["vi"]["sv_tip_off"]); self.assertIn("export", B.L["en"]["sv_tip_off"])
        self.assertIn("xuất", B.L["vi"]["sv_blocked"]); self.assertIn("export", B.L["en"]["sv_blocked"])

    def test_no_network_in_scripts(self):
        for name in ("sadda-backup.js", "sadda-saved.js"):
            src = (ROOT / "assets" / name).read_text("utf-8")
            for bad in ("fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket"): self.assertNotIn(bad, src, name)

if __name__ == "__main__": unittest.main()
