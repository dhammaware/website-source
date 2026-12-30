#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm tệp cụm chủ đề (S1c): chỉ đọc và báo. Dùng: python3 tools/validate_topic_clusters.py data/topic-clusters.json data/sadda"""
import json, pathlib, sys

def validate(data, entries):
    """data: nội dung tệp cụm; entries: {mã mục: dữ liệu mục}. Trả danh sách lỗi (rỗng là đạt)."""
    errs = []
    as_of = data.get("as_of_date", "")
    if data.get("version") != 1: errs.append("version phải là 1")
    ids_seen = set(); order_seen = set(); listed = set()
    def check_entry(i, where):
        e = entries.get(i)
        if e is None: errs.append(f"{where}: mục '{i}' không có trong data/sadda"); return
        if e.get("status") != "approved": errs.append(f"{where}: mục '{i}' chưa duyệt")
        if (e.get("publish_date") or e.get("approved_date", "")) > as_of: errs.append(f"{where}: mục '{i}' chưa tới ngày đăng so với as_of_date {as_of}")
    groups = data.get("groups", []); group_ids = [g.get("id") for g in groups]
    if len(group_ids) != len(set(group_ids)): errs.append("groups: có nhóm trùng mã")
    if len({g.get("order") for g in groups}) != len(groups): errs.append("groups: có nhóm trùng thứ tự")
    for g in groups:
        for lang in ("vi", "en"):
            if not (g.get("title") or {}).get(lang, "").strip(): errs.append(f"nhóm '{g.get('id', '?')}': thiếu title.{lang}")
        if not any(c.get("group") == g.get("id") for c in data.get("clusters", [])): errs.append(f"nhóm '{g.get('id', '?')}': chưa có cụm nào")
    for c in data.get("clusters", []):
        cid = c.get("id", "?")
        if cid in ids_seen: errs.append(f"cụm '{cid}' trùng mã")
        ids_seen.add(cid)
        if c.get("order") in order_seen: errs.append(f"cụm '{cid}' trùng thứ tự {c.get('order')}")
        order_seen.add(c.get("order"))
        if c.get("group") not in group_ids: errs.append(f"cụm '{cid}': nhóm '{c.get('group')}' không có trong groups")
        for k in ("title", "description"):
            for lang in ("vi", "en"):
                if not (c.get(k) or {}).get(lang, "").strip(): errs.append(f"cụm '{cid}': thiếu {k}.{lang}")
        es = c.get("entries", [])
        if len(es) != len(set(es)): errs.append(f"cụm '{cid}': có mục lặp")
        if not es: errs.append(f"cụm '{cid}': rỗng")
        for i in es: check_entry(i, f"cụm '{cid}'"); listed.add(i)
    for u in data.get("unassigned", []):
        i = u.get("id"); check_entry(i, "unassigned"); 
        if i in listed: errs.append(f"unassigned: mục '{i}' vừa nằm trong cụm vừa chưa xếp")
        for lang in ("vi", "en"):
            if not (u.get("reason") or {}).get(lang, "").strip(): errs.append(f"unassigned '{i}': thiếu reason.{lang}")
        listed.add(i)
    for i, e in entries.items():
        if e.get("status") == "approved" and (e.get("publish_date") or e.get("approved_date", "")) <= as_of and i not in listed:
            errs.append(f"mục đã đăng '{i}' chưa ở cụm nào và chưa ở unassigned")
    return errs

def main():
    data = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
    entries = {}
    for f in sorted(pathlib.Path(sys.argv[2]).glob("*.json")):
        e = json.loads(f.read_text("utf-8")); entries[e["id"]] = e
    errs = validate(data, entries)
    for x in errs: print("LỖI:", x)
    print(f"Cụm chủ đề: {len(data.get('clusters', []))} cụm trong {len(data.get('groups', []))} nhóm, {len(errs)} lỗi.")
    return 1 if errs else 0

if __name__ == "__main__":
    sys.exit(main())
