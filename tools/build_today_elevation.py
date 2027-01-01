#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Tính sẵn cao độ cho các nơi trong khay "Hôm nay" từ Copernicus DEM GLO-30 (kho mở trên AWS).

Chạy tay khi thêm hay sửa toạ độ trong assets/today/cities.json (cần: pip install rasterio).
Ghi assets/today/elevation.json, làm tròn 10 m. Trang không gọi mạng nào để lấy số này.
"""
import json
import math
import os

import rasterio

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BASE = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/'


def main():
    with open(os.path.join(ROOT, 'assets', 'today', 'cities.json'), encoding='utf-8') as f:
        cities = json.load(f)
    tiles, out = {}, {}
    for key, place in cities.items():
        # Nhích rất nhỏ để điểm nằm đúng mép ô không rơi ra ngoài tệp
        lat, lon = place[0] - 1e-6, place[1] + 1e-6
        a, b = math.floor(lat), math.floor(lon)
        name = 'Copernicus_DSM_COG_10_%s%02d_00_%s%03d_00_DEM' % (
            'N' if a >= 0 else 'S', abs(a), 'E' if b >= 0 else 'W', abs(b))
        if name not in tiles:
            tiles[name] = rasterio.open('%s%s/%s.tif' % (BASE, name, name))
        metres = float(next(tiles[name].sample([(lon, lat)]))[0])
        out[key] = int(round(metres / 10.0)) * 10
    with open(os.path.join(ROOT, 'assets', 'today', 'elevation.json'), 'w', encoding='utf-8') as f:
        json.dump({'source': 'Copernicus DEM GLO-30', 'elevation_m': out}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('đã ghi %d nơi' % len(out))


if __name__ == '__main__':
    main()
