# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Sinh tệp chữ Giản thể (assets/i18n/zh-hans.json) từ bản Phồn thể viết tay (assets/i18n/zh-hant.json) bằng OpenCC.
# Từ cần khác bảng chuyển chuẩn ghi ở data/i18n/zh-hans-overrides.json (áp dụng trước OpenCC).
# Chạy: python3 tools/zh_hans_build.py (ghi lại), thêm --check để chỉ so. Cần: pip install opencc-python-reimplemented
import json
import os
import re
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

    stale = []
    for name in ('', 'dpt-', 'sadda-', 'steps-', 'today-'):   # chữ của website, giao diện DhammaPāṭha, DhammaSadda, hướng dẫn từng bước và khung Hôm nay
        with open(os.path.join(I18N, name + 'zh-hant.json'), encoding='utf-8') as f:
            data = json.load(f)
        patterns = data.pop('patterns', None) if name else None
        out = conv(data)
        if patterns is not None:
            out['patterns'] = [[p, conv(r)] for p, r in patterns]   # mẫu khớp là chữ Anh, giữ nguyên
        text = json.dumps(out, ensure_ascii=False, indent=1) + '\n'
        path = os.path.join(I18N, name + 'zh-hans.json')
        old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
        if old != text:
            stale.append(name + 'zh-hans.json')
            if '--check' not in sys.argv:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(text)
    # Chữ bản in tháng: bốn tiếng chung một tệp, khoá zh-hans sinh từ zh-hant
    path = os.path.join(I18N, 'today-print.json')
    data = json.load(open(path, encoding='utf-8'))
    out = conv(data['zh-hant'])
    if data.get('zh-hans') != out:
        stale.append('today-print.json')
        if '--check' not in sys.argv:
            data['zh-hans'] = out
            with open(path, 'w', encoding='utf-8') as f:
                f.write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    # Trang làm tay: bản Giản sinh cả trang từ bản Phồn (đổi luôn mã ngôn ngữ trong địa chỉ)
    for page in ('dpt/origins/index.html',):
        with open(os.path.join(ROOT, 'zh-hant', page), encoding='utf-8') as f:
            text = f.read()
        text = text.replace('<a class="lang" href="/zh-hans/' + page[:-10] + '" hreflang="zh-Hans" lang="zh-Hans" hidden>简</a>', '@HANT@')
        text = text.replace('<span class="lp-cur" aria-current="true" lang="zh-Hant">繁</span>', '@HANS@')
        keep = {a: f'@K{i}@' for i, a in enumerate(re.findall(r'<link rel="alternate"[^>]*>', text))}
        for a, k in keep.items():
            text = text.replace(a, k)
        text = conv(text).replace('lang="zh-Hant"', 'lang="zh-Hans"').replace('/zh-hant/', '/zh-hans/').replace('zh_TW', 'zh_CN')
        for a, k in keep.items():
            text = text.replace(k, a)
        text = text.replace('@HANT@', '<a class="lang" href="/zh-hant/' + page[:-10] + '" hreflang="zh-Hant" lang="zh-Hant" hidden>繁</a>')
        text = text.replace('@HANS@', '<span class="lp-cur" aria-current="true" lang="zh-Hans">简</span>')
        path = os.path.join(ROOT, 'zh-hans', page)
        old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
        if old != text:
            stale.append('zh-hans/' + page)
            if '--check' not in sys.argv:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(text)
    if stale and '--check' in sys.argv:
        raise SystemExit(', '.join(stale) + ' chưa khớp bản Phồn thể: chạy python3 tools/zh_hans_build.py')
    print('Giản thể: đã ghi lại ' + ', '.join(stale) if stale else 'Giản thể: khớp')


if __name__ == '__main__':
    main()
