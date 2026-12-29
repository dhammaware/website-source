# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Sinh tệp chữ Giản thể (assets/i18n/zh-hans.json) từ bản Phồn thể viết tay (assets/i18n/zh-hant.json) bằng OpenCC.
# Từ cần khác bảng chuyển chuẩn ghi ở data/i18n/zh-hans-overrides.json (áp dụng trước OpenCC).
# Chạy: python3 tools/zh_hans_build.py (ghi lại), thêm --check để chỉ so. Cần: pip install opencc-python-reimplemented
import json
import os
import sys

from opencc import OpenCC

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I18N = os.path.join(ROOT, 'assets', 'i18n')


def main():
    cc = OpenCC('tw2sp')
    with open(os.path.join(ROOT, 'data', 'i18n', 'zh-hans-overrides.json'), encoding='utf-8') as f:
        overrides = sorted(json.load(f)['phrases'].items(), key=lambda kv: -len(kv[0]))

    def conv(value):
        if isinstance(value, str):
            for a, b in overrides:
                value = value.replace(a, b)
            return cc.convert(value)
        if isinstance(value, list):
            return [conv(x) for x in value]
        if isinstance(value, dict):
            return {k: conv(v) for k, v in value.items()}
        return value

    with open(os.path.join(I18N, 'zh-hant.json'), encoding='utf-8') as f:
        text = json.dumps(conv(json.load(f)), ensure_ascii=False, indent=1) + '\n'
    path = os.path.join(I18N, 'zh-hans.json')
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    if old != text:
        if '--check' in sys.argv:
            raise SystemExit('zh-hans.json chưa khớp zh-hant.json: chạy python3 tools/zh_hans_build.py')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)
    print('Giản thể: khớp' if old == text else 'Giản thể: đã ghi lại')


if __name__ == '__main__':
    main()
