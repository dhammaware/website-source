#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Danh sách chùa Theravāda (Nam tông Kinh và Nam tông Khmer) ở Việt Nam cho khay "Hôm nay".

  python3 tools/fetch_temples_vn.py --fetch tmp.json   lấy điểm ứng viên từ Overture Maps để người rà xem
  python3 tools/fetch_temples_vn.py                    dựng assets/today/temples-vn.json từ bản đã rà

Nguồn duy nhất của tệp phát hành là data/temples-vn-review.json ("release": đã rà; "verify": cần xác minh,
không phát hành). Toạ độ lấy nguyên từ nguồn, không đoán. Cần: pip install pyarrow fsspec aiohttp rasterio.
"""
import json
import math
import os
import re
import sys
import unicodedata
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
REVIEW = os.path.join(ROOT, 'data', 'temples-vn-review.json')
OUTPUT = os.path.join(ROOT, 'assets', 'today', 'temples-vn.json')
BOUNDS = (8.18, 23.39, 102.14, 109.47)  # vĩ độ thấp, cao; kinh độ thấp, cao
BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
RELEASE = '2026-12-16.0'
DEM = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/'
NAME_HINT = re.compile(r'(?i)theravad|nam tông|nam tong|nguyên thủy|nguyên thuỷ|khmer|khơ ?me|\bwath?\b|[\u1780-\u17ff]')
CODES = {'TP. Hồ Chí Minh': 'hcm', 'TP. Cần Thơ': 'ct', 'TP. Đà Nẵng': 'dn', 'TP. Huế': 'hue', 'Thành phố Huế': 'hue',
         'TP. Hà Nội': 'hn', 'Vĩnh Long': 'vl', 'An Giang': 'ag', 'Cà Mau': 'cm', 'Đồng Nai': 'dna',
         'Đồng Tháp': 'dt', 'Lâm Đồng': 'ld'}


def in_bounds(lat, lon):
    return BOUNDS[0] <= lat <= BOUNDS[1] and BOUNDS[2] <= lon <= BOUNDS[3]


def fold(text):
    text = unicodedata.normalize('NFD', text.lower().replace('đ', 'd'))
    return re.sub(r'[^a-z0-9\u1780-\u17ff]+', ' ', ''.join(c for c in text if not '\u0300' <= c <= '\u036f')).strip()


def metres(a, b):
    x = math.radians(b['lon'] - a['lon']) * math.cos(math.radians((a['lat'] + b['lat']) / 2))
    return 6371000 * math.hypot(x, math.radians(b['lat'] - a['lat']))


def similar(a, b):
    drop = {'chua', 'thien', 'vien', 'wat', 'wath', 'khmer'}
    return bool((set(fold(a['n'] + ' ' + a['a']).split()) - drop) & (set(fold(b['n'] + ' ' + b['a']).split()) - drop))


def dedupe(rows):
    """Hai điểm cách dưới 150 m, tên gần nhau: giữ điểm có tên đầy đủ hơn."""
    kept = []
    for row in sorted(rows, key=lambda r: -(len(r['n']) + len(r['a']))):
        if not any(metres(row, other) < 150 and similar(row, other) for other in kept):
            kept.append(row)
    return kept


def fetch(target):
    import fsspec
    import pyarrow.parquet as pq
    listing = urllib.request.urlopen(BUCKET + '?list-type=2&prefix=release/%s/theme=places/type=place/' % RELEASE)
    keys = re.findall(r'<Key>([^<]+)</Key>', listing.read().decode())
    web = fsspec.filesystem('https', client_kwargs={'trust_env': True})
    found = []
    for key in keys:
        with web.open(BUCKET + key, block_size=2 ** 22) as handle:
            table = pq.ParquetFile(handle, pre_buffer=True)
            columns = [table.metadata.schema.column(i).path for i in range(table.metadata.num_columns)]
            edges = [columns.index('bbox.' + n) for n in ('xmin', 'xmax', 'ymin', 'ymax')]
            for group in range(table.metadata.num_row_groups):
                left, right, low, high = [table.metadata.row_group(group).column(i).statistics for i in edges]
                if left.min > BOUNDS[3] or right.max < BOUNDS[2] or low.min > BOUNDS[1] or high.max < BOUNDS[0]:
                    continue
                for row in table.read_row_group(group, columns=['names', 'confidence', 'bbox', 'addresses']).to_pylist():
                    name = (row['names'] or {}).get('primary') or ''
                    lat, lon = round(row['bbox']['ymin'], 5), round(row['bbox']['xmin'], 5)
                    country = ((row['addresses'] or [{}])[0] or {}).get('country')
                    if country in (None, 'VN') and in_bounds(lat, lon) and NAME_HINT.search(name):
                        found.append({'source_name': name, 'lat': lat, 'lon': lon, 'confidence': row['confidence']})
    with open(target, 'w', encoding='utf-8') as out:
        json.dump(found, out, ensure_ascii=False, indent=1)
    print('đã ghi %d điểm ứng viên' % len(found))


def build():
    import rasterio
    with open(REVIEW, encoding='utf-8') as f:
        rows = json.load(f)['release']
    rows = dedupe([r for r in rows if in_bounds(r['lat'], r['lon'])])
    tiles, items, used = {}, [], set()
    for row in sorted(rows, key=lambda r: (r['p'], fold(r['n']), r['n'], r['lat'])):
        lat, lon = row['lat'] - 1e-6, row['lon'] + 1e-6
        name = 'Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM' % (math.floor(lat), math.floor(lon))
        if name not in tiles:
            tiles[name] = rasterio.open('%s%s/%s.tif' % (DEM, name, name))
        elevation = float(next(tiles[name].sample([(lon, lat)]))[0])
        slug = fold(row['n']).encode('ascii', 'ignore').decode().split()
        key = base = 'vn-%s-%s' % (CODES[row['p']], '-'.join(w for w in slug if w not in ('chua', 'khmer'))[:40] or 'wat')
        number = 2
        while key in used:
            key, number = '%s-%d' % (base, number), number + 1
        used.add(key)
        items.append({'id': key, 'n': row['n'], 'a': row['a'], 'p': row['p'], 't': row['t'],
                      'lat': round(row['lat'], 4), 'lon': round(row['lon'], 4), 'el': int(round(elevation / 10.0)) * 10})
    with open(OUTPUT, 'w', encoding='utf-8') as f:
        json.dump({'v': 1, 'items': items}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('đã ghi %d chùa' % len(items))


if __name__ == '__main__':
    if sys.argv[1:2] == ['--fetch']:
        fetch(sys.argv[2])
    else:
        build()
