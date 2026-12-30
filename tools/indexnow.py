#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Báo cho Bing (và các máy tìm kiếm dùng IndexNow: Yandex, Seznam, Naver…) những trang vừa đổi trên dhammaware.org.

Khoá IndexNow KHÔNG phải bí mật: nó nằm công khai ở https://dhammaware.org/<khoá>.txt để máy tìm kiếm xác minh
tên miền. Google không dùng IndexNow; Google đọc sitemap.xml (khai trong Search Console).

Cách dùng:
  python3 tools/indexnow.py --changed <commit cũ> <commit mới>   # chỉ các trang có tệp đổi giữa hai commit
  python3 tools/indexnow.py --all                               # mọi địa chỉ trong sitemap.xml
  thêm --dry để chỉ in danh sách, không gửi.
Chỉ gửi trang có trong sitemap.xml (trang đã duyệt, cho phép lập chỉ mục); trang noindex không bao giờ được gửi.
"""
import json, re, subprocess, sys, urllib.request
from pathlib import Path

SITE = "https://dhammaware.org"
KEY = "3301e7d96c17fff537d7cb42e7fc5ed2"
ROOT = Path(__file__).resolve().parent.parent

def sitemap_urls():
    return re.findall(r"<loc>([^<]+)</loc>", (ROOT / "sitemap.xml").read_text("utf-8"))

def changed_urls(old, new):
    files = subprocess.run(["git", "-C", str(ROOT), "diff", "--name-only", old, new],
                           capture_output=True, text=True, check=True).stdout.split()
    urls = set()
    for f in files:
        if f.endswith("/index.html"):
            urls.add(SITE + "/" + f[: -len("index.html")])
        elif f == "index.html":
            urls.add(SITE + "/")
    allowed = set(sitemap_urls())
    return sorted(u for u in urls if u in allowed)

def submit(urls):
    body = json.dumps({"host": "dhammaware.org", "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt",
                       "urlList": urls}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=30) as r:
        print("IndexNow:", r.status, len(urls), "địa chỉ")

def main(argv):
    dry = "--dry" in argv
    if "--all" in argv:
        urls = sitemap_urls()
    elif "--changed" in argv:
        i = argv.index("--changed"); urls = changed_urls(argv[i + 1], argv[i + 2])
    else:
        print(__doc__); return 2
    for u in urls: print(u)
    if urls and not dry: submit(urls)
    elif not urls: print("Không có trang nào cần báo.")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
