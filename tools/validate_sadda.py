#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm lỗi dữ liệu mục từ DhammaSadda lúc dựng (S1a, DhammaSadda 1.0).
Dùng:  python3 tools/validate_sadda.py [thư mục dữ liệu, mặc định data/sadda] [--strict]
Chỉ ĐỌC và BÁO, không sửa tệp nào (mục đã duyệt giữ nguyên chữ và ngày duyệt).
 - LỖI (thoát mã 1): thiếu khoá bắt buộc, id không khớp tên tệp, id hoặc lemma trùng, ngày sai hoặc ngày đăng sớm hơn ngày duyệt, version hoặc revised_date sai dạng,
   thiếu bản Việt hoặc Anh, ví dụ thiếu trường, HTML thô trong chữ, ký hiệu không được dùng (™ ®).
 - CẢNH BÁO (mặc định không làm hỏng; --strict thì coi là lỗi): dạng biến cách trùng giữa hai mục, ký tự lạ trong IPA,
   số điểm Việt và Anh của phần ngữ pháp lệch nhau.
Chỉ dùng thư viện chuẩn của Python."""
import sys, json, re, pathlib, datetime

REQUIRED = ["id", "lemma", "status", "approved_date", "ipa", "pos", "meanings", "formation", "related", "examples", "grammar"]
STATUS = {"approved", "draft"}
TIERS = {"canon", "commentary"}
# Ký tự IPA đang dùng trong các mục đã duyệt (kiểm bằng dữ liệu thật); ký tự ngoài tập này chỉ báo cảnh báo.
IPA_OK = set("./abdegijklmnopstuŋɖɭɑəɦɪɲɳɾʃʈʋʒʰˈː̪̃͡ ·-ˌ")
BANNED = ["™", "®"]
HTML_RAW = re.compile(r"<\s*/?\s*[a-zA-Z!]")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID_OK = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def strings(o, path=""):
    """Duyệt mọi chuỗi trong mục, trả (đường dẫn, chuỗi)."""
    if isinstance(o, str):
        yield path, o
    elif isinstance(o, dict):
        for k, v in o.items():
            yield from strings(v, f"{path}.{k}")
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from strings(v, f"{path}[{i}]")


def valid_date(s):
    if not isinstance(s, str) or not DATE.match(s):
        return False
    try:
        datetime.date.fromisoformat(s)
        return True
    except ValueError:
        return False


def check_entry(e, fname, errors, warns):
    E = lambda m: errors.append(f"{fname}: {m}")
    W = lambda m: warns.append(f"{fname}: {m}")
    for k in REQUIRED:
        if k not in e:
            E(f"thiếu khoá '{k}'")
    if "id" in e:
        if not isinstance(e["id"], str) or not ID_OK.match(e["id"]):
            E(f"id '{e['id']}' không hợp lệ (chữ thường không dấu, số, gạch nối)")
        elif e["id"] != pathlib.Path(fname).stem:
            E(f"id '{e['id']}' không khớp tên tệp")
    if not str(e.get("lemma", "")).strip():
        E("lemma trống")
    if e.get("status") not in STATUS:
        E(f"status '{e.get('status')}' không hợp lệ")
    if not valid_date(e.get("approved_date")):
        E(f"approved_date '{e.get('approved_date')}' không phải ngày YYYY-MM-DD")
    pd = e.get("publish_date")
    if pd is not None:
        if not valid_date(pd):
            E(f"publish_date '{pd}' không phải ngày YYYY-MM-DD")
        elif valid_date(e.get("approved_date")) and pd < e["approved_date"]:
            E(f"publish_date {pd} sớm hơn approved_date {e['approved_date']}")
    # phiên bản mục từ (tuỳ chọn): mục đã duyệt chỉ nâng phiên bản khi thật sự sửa (Sư dặn 14/12/2026)
    if "version" in e and not (isinstance(e["version"], int) and not isinstance(e["version"], bool) and e["version"] >= 1):
        E(f"version '{e['version']}' phải là số nguyên từ 1")
    if "revised_date" in e:
        rd = e["revised_date"]
        if not valid_date(rd):
            E(f"revised_date '{rd}' không phải ngày YYYY-MM-DD")
        elif valid_date(e.get("approved_date")) and rd < e["approved_date"]:
            E(f"revised_date {rd} sớm hơn approved_date {e['approved_date']}")
    # nghĩa: phải có cả Việt và Anh
    ms = e.get("meanings")
    if not isinstance(ms, list) or not ms:
        E("meanings rỗng")
    else:
        for i, m in enumerate(ms):
            for lg in ("vi", "en"):
                if not str(m.get(lg, "")).strip():
                    E(f"meanings[{i}].{lg} trống")
    pos = e.get("pos")
    if isinstance(pos, dict):
        for lg in ("vi", "en"):
            if not str(pos.get(lg, "")).strip():
                E(f"pos.{lg} trống")
    elif "pos" in e:
        E("pos phải là {vi, en}")
    # ví dụ
    ex = e.get("examples")
    if isinstance(ex, list):
        for i, x in enumerate(ex):
            for k in ("tier", "pali", "vi", "en", "ref_vi", "ref_en"):
                if not str(x.get(k, "")).strip():
                    E(f"examples[{i}] thiếu '{k}'")
            if x.get("tier") not in TIERS:
                E(f"examples[{i}].tier '{x.get('tier')}' không hợp lệ")
    # ngữ pháp: mỗi hàng bảng 6 cột (cách, số, viết tắt, số ít, số nhiều, sūtra)
    g = e.get("grammar")
    if isinstance(g, dict):
        for ti, tb in enumerate(g.get("tables", [])):
            for ri, r in enumerate(tb.get("rows", [])):
                if len(r) != 6:
                    E(f"grammar.tables[{ti}].rows[{ri}] có {len(r)} cột, cần 6")
        pts = g.get("points", {})
        if isinstance(pts, dict) and len(pts.get("vi", [])) != len(pts.get("en", [])):
            W(f"grammar.points: {len(pts.get('vi', []))} điểm Việt, {len(pts.get('en', []))} điểm Anh")
    # chữ: không HTML thô, không ký hiệu cấm
    for p, s in strings(e):
        if HTML_RAW.search(s):
            E(f"HTML thô ở {p.lstrip('.')}: {s[:50]!r}")
        for b in BANNED:
            if b in s:
                E(f"ký hiệu '{b}' ở {p.lstrip('.')}")
    bad = sorted({c for c in str(e.get("ipa", "")) if c not in IPA_OK})
    if bad:
        W(f"IPA có ký tự lạ: {''.join(bad)} (tệp {e.get('ipa')})")


def forms_of(e):
    fs = {str(e.get("lemma", "")).strip().lower()}
    for tb in e.get("grammar", {}).get("tables", []):
        for r in tb.get("rows", []):
            if len(r) >= 5:
                for c in (r[3], r[4]):
                    fs.update(f.strip().lower() for f in c.split(",") if f.strip())
    return fs


def load_shared(path):
    """Các cặp mục được phép trùng dạng biến cách (có lý do); trả về tập các cặp đã sắp thứ tự."""
    ok = set()
    if path and pathlib.Path(path).exists():
        for r in json.loads(pathlib.Path(path).read_text("utf-8")):
            ids = sorted(r.get("entries", []))
            if len(ids) == 2 and str(r.get("reason_vi", "")).strip():
                ok.add(tuple(ids))
    return ok


def validate(src, shared_path=None):
    errors, warns, ents = [], [], []
    if shared_path is None:
        shared_path = pathlib.Path(src).resolve().parent / "sadda-shared-forms.json"
    shared = load_shared(shared_path)
    files = sorted(pathlib.Path(src).glob("*.json"))
    if not files:
        errors.append(f"{src}: không có tệp .json nào")
    for f in files:
        try:
            e = json.loads(f.read_text("utf-8"))
        except (ValueError, OSError) as ex:
            errors.append(f"{f.name}: không đọc được JSON ({ex})")
            continue
        if not isinstance(e, dict):
            errors.append(f"{f.name}: gốc JSON phải là một đối tượng")
            continue
        check_entry(e, f.name, errors, warns)
        ents.append((f.name, e))
    seen_id, seen_lm, seen_form, clash = {}, {}, {}, {}
    for fname, e in ents:
        i, lm = e.get("id"), str(e.get("lemma", "")).strip().lower()
        if i in seen_id:
            errors.append(f"{fname}: id '{i}' trùng với {seen_id[i]}")
        seen_id.setdefault(i, fname)
        if lm and lm in seen_lm:
            errors.append(f"{fname}: lemma '{lm}' trùng với {seen_lm[lm]}")
        seen_lm.setdefault(lm, fname)
        for fm in sorted(forms_of(e)):
            if fm in seen_form and seen_form[fm][0] != i:
                clash.setdefault((seen_form[fm][0], i), []).append(fm)
            seen_form.setdefault(fm, (i, fname))
    # Gom theo cặp mục để báo gọn: liên kết tự động bỏ các dạng này (xem build_links trong build_sadda.py)
    for (a, b), fs in sorted(clash.items()):
        if tuple(sorted((a, b))) in shared:
            continue  # cặp đã ghi trong sadda-shared-forms.json
        ex = ", ".join(fs[:3]) + (" …" if len(fs) > 3 else "")
        warns.append(f"{len(fs)} dạng biến cách trùng giữa '{a}' và '{b}' (ví dụ {ex}); liên kết tự động sẽ bỏ các dạng này")
    return errors, warns, len(ents)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    strict = "--strict" in sys.argv
    src = args[0] if args else str(pathlib.Path(__file__).resolve().parent.parent / "data" / "sadda")
    errors, warns, n = validate(src)
    for m in errors:
        print("LỖI:", m)
    for m in warns:
        print("CẢNH BÁO:", m)
    print(f"Đã kiểm {n} mục: {len(errors)} lỗi, {len(warns)} cảnh báo.")
    sys.exit(1 if errors or (strict and warns) else 0)


if __name__ == "__main__":
    main()
