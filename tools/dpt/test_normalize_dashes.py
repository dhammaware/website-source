#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import unittest
import normalize_dashes as N

class Dashes(unittest.TestCase):
    def test_text(self):
        for old, new in [("—Này các Tỷ-kheo", "- Này các Tỷ-kheo"), ("Tỷ—kheo", "Tỷ-kheo"), ("ánh sáng xanh—như bông", "ánh sáng xanh - như bông"),
                         ("Thế Tôn —Bạch", "Thế Tôn - Bạch"), ("rằng:—Này", "rằng: - Này"), ("—“Thưa", "- “Thưa"), ("“—Này", "“- Này")]:
            self.assertEqual(N.normalize(old), new)
            self.assertEqual(N.normalize(new), new)

    def test_page_keeps_pali_and_number(self):
        page = '<p class="para pali" lang="pi">Evaṁ me sutaṁ—</p>\n<p class="para" lang="vi"><span class="n">—</span><span class="sn">—Này <span class="fx" data-o="A—B">C</span></span></p>'
        out = N.fix_page(page)
        self.assertIn("sutaṁ—", out)
        self.assertIn('<span class="n">—</span><span class="sn">- Này', out)
        self.assertIn('data-o="A - B"', out)
        self.assertFalse(N.has_long(out))

if __name__ == "__main__":
    unittest.main()
