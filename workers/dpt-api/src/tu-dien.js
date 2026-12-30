// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — người góp sức góp bổ sung từ điển tên riêng (data/dpt/ten-rieng.tsv), có kiểm duyệt.
// Tổng Biên tập duyệt mẫu 04/12/2026, 07:58 và quyết: Quản trị + người được giao quyền duyệt; không ghi tên người góp
// vào tệp từ điển; mỗi đêm workflow dpt-tu-dien.yml mở một PR khi có mục đã nhận. Đề xuất: kho docs
// de-xuat/dhammapatha-gop-tu-dien.md. Không lưu email, IP; mọi chữ người dùng gửi đưa lên trang bằng textContent.

import { json, fail, clip } from './lib.js';
import { vnDayStart, DAY_MS } from './rules.js';

// ---------- Quy tắc thuần (kiểm thử riêng ở test/tu-dien.test.js) ----------

export const TD_LIMITS = {
  capNew: 10, capKept: 30, capKeptFrom: 30,   // đề xuất mỗi ngày: 10, từ 30 việc được giữ: 30
  pauseWindow: 10, pauseBelow: 0.5,           // 10 đề xuất đã xét gần nhất được nhận dưới 50% thì tạm khoá nút góp
  maxWord: 60, maxNote: 500,
};
// Dòng Sư đã quyết: chỉ Quản trị đổi được (người được giao thấy nhưng không nhận được).
export const LOCKED_STATES = ['duyet', 'di-ban', 'giu'];
const VIEC = ['sua', 'di_ban', 'giu'];
const LOAI = ['nguoi', 'noi', 'khac'];
const NHAN = { sua: 'duyet', di_ban: 'di-ban', giu: 'giu' };

// Khoá giống td_key của tools/dpt/fix_words.py: chữ thường, bỏ khoảng trắng và gạch nối, giữ dấu.
export function tdKey(s) {
  return String(s || '').toLowerCase().normalize('NFC').replace(/[\s\-–]+/g, '');
}
// Bỏ dấu để so sánh lỏng (Pāli và Việt).
export function fold(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
}
export function checkViet(raw) {
  if (typeof raw !== 'string') return { ok: false, code: 'viet_required' };
  const v = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (v.length < 2) return { ok: false, code: 'viet_short' };
  if (v.length > TD_LIMITS.maxWord) return { ok: false, code: 'viet_long' };
  if (/[<>{}\[\]\\`@\/:;=]/.test(v) || /[\u0000-\u001f\u007f]/.test(v) || /[0-9]/.test(v)) return { ok: false, code: 'viet_chars' };
  return { ok: true, viet: v };
}
// Chữ Pāli: chỉ chữ cái Latin và dấu Pāli (ā ī ū ṅ ñ ṭ ḍ ṇ ḷ ṃ ṁ), cách nhau bằng dấu cách. Viết hoa chữ đầu như tên riêng.
const PALI_RE = /^[a-zA-ZāīūĀĪŪṅṄñÑṭṬḍḌṇṆḷḶṃṂṁṀ]+( [a-zA-ZāīūĀĪŪṅṄñÑṭṬḍḌṇṆḷḶṃṂṁṀ]+)*$/;
export function checkPali(raw) {
  if (typeof raw !== 'string') return { ok: false, code: 'pali_required' };
  const p = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (p.length < 2) return { ok: false, code: 'pali_short' };
  if (p.length > TD_LIMITS.maxWord) return { ok: false, code: 'pali_long' };
  if (!PALI_RE.test(p)) return { ok: false, code: 'pali_chars' };
  return { ok: true, pali: p };
}
export function levenshtein(a, b) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// Độ giống (0–100) giữa chữ Việt và chữ Pāli khi bỏ dấu, bỏ khoảng trắng.
export function similarity(viet, pali) {
  const a = fold(viet).replace(/[^a-z]/g, ''), b = fold(pali).replace(/[^a-z]/g, '');
  if (!a || !b) return 0;
  return Math.round(100 * (1 - levenshtein(a, b) / Math.max(a.length, b.length)));
}
// Chữ Pāli (hoặc dạng biến cách: cùng gốc, bỏ nguyên âm cuối) có trong cột Pāli của hàng không. Trả chữ tìm thấy hoặc null.
export function paliInRow(pali, rowPali) {
  const stem = fold(pali).replace(/[^a-z]/g, '').replace(/[aeiou]+$/, '');
  if (stem.length < 3) return null;
  for (const w of String(rowPali || '').split(/[^\p{L}\p{M}]+/u)) {
    if (w && fold(w).replace(/[^a-z]/g, '').includes(stem)) return w.normalize('NFC');
  }
  return null;
}
// Chữ Việt có thật trong cột Việt của hàng (bỏ dấu, bỏ khoảng trắng và gạch nối để chịu được Nan-da-na).
export function vietInRow(viet, rowVi) {
  const k = fold(viet).replace(/[^a-z]/g, '');
  return k.length >= 2 && fold(rowVi).replace(/[^a-z]/g, '').includes(k);
}
export function dailyGopCap(kept) { return kept >= TD_LIMITS.capKeptFrom ? TD_LIMITS.capKept : TD_LIMITS.capNew; }
// `recent`: kết quả đã xét mới nhất trước (true = nhận).
export function shouldPauseGop(recent) {
  if (recent.length < TD_LIMITS.pauseWindow) return false;
  const w = recent.slice(0, TD_LIMITS.pauseWindow);
  return w.filter(Boolean).length / TD_LIMITS.pauseWindow < TD_LIMITS.pauseBelow;
}
// Người đang ở giai đoạn mới chưa được duyệt từ điển, kể cả khi quyền đã giao từ trước.
export function canReviewDict(me) { return !!me && !me.newcomer && (me.role === 'quan_tri' || !!me.duyet_tu_dien); }
// Dòng từ điển hiện có buộc phải để Quản trị quyết không.
export function needsAdmin(dictRow) {
  return !!dictRow && (LOCKED_STATES.includes(dictRow.trang_thai) || dictRow.nguon === 'su');
}
export function parseTsv(text) {
  const map = new Map();
  let cols = null;
  for (const line of String(text || '').split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const f = line.replace(/\r$/, '').split('\t');
    if (!cols) { cols = f; continue; }
    const r = {}; cols.forEach((c, i) => { r[c] = f[i] || ''; });
    if (r.viet) map.set(tdKey(r.viet), r);
  }
  return map;
}

// ---------- Từ điển hiện tại (đọc tệp tĩnh của website, giữ 10 phút) ----------

let dictCache = { at: 0, map: null };
export async function loadDict(env, now) {
  if (env.DEV_MODE === '1') {
    // Chạy thử: từ điển nhỏ trong biến TU_DIEN_DEV, dạng "viet|pali|trang_thai|nguon;…".
    const map = new Map();
    for (const it of String(env.TU_DIEN_DEV || '').split(';')) {
      const [viet, pali, trang_thai, nguon] = it.split('|');
      if (viet) map.set(tdKey(viet), { viet, pali, trang_thai, nguon, so_lan: '', bai: '' });
    }
    return map;
  }
  if (dictCache.map && now - dictCache.at < 600000) return dictCache.map;
  try {
    const r = await fetch((env.SITE_ORIGIN || 'https://dhammaware.org') + '/data/dpt/ten-rieng.tsv', { cf: { cacheTtl: 600 } });
    if (r.ok) dictCache = { at: now, map: parseTsv(await r.text()) };
  } catch (e) { /* không đọc được thì coi như chưa biết; workflow vẫn kiểm lại lúc gộp */ }
  return dictCache.map || new Map();
}

// ---------- Máy chủ ----------

async function keptCount(env, id) {
  return (await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ? AND status = 'accepted'").bind(id).first())?.n || 0;
}
async function todayGop(env, id, now) {
  return (await env.DB.prepare('SELECT COUNT(*) AS n FROM tu_dien_de_xuat WHERE volunteer_id = ? AND created_at >= ?')
    .bind(id, vnDayStart(now)).first())?.n || 0;
}

// Góp một mục. body: {viet, pali, loai, viec, sutta, row_no, note}
export async function gop(env, me, body, now) {
  if (me.gop_tam_dung) return fail(403, 'gop_paused');
  const v = checkViet(body.viet); if (!v.ok) return fail(400, v.code);
  const viec = VIEC.includes(body.viec) ? body.viec : null; if (!viec) return fail(400, 'bad_viec');
  const loai = LOAI.includes(body.loai) ? body.loai : null;
  let pali = null;
  if (viec !== 'giu' || body.pali) { const p = checkPali(body.pali); if (!p.ok) return fail(400, p.code); pali = p.pali; }
  const sutta = String(body.sutta || '').toLowerCase(), rowNo = Number(body.row_no);
  if (!/^[a-z]{2,4}[0-9][0-9.\-]{0,12}$/.test(sutta) || !Number.isInteger(rowNo) || rowNo < 1) return fail(400, 'bad_row');
  const t = await env.DB.prepare('SELECT pali, vi FROM tasks WHERE sutta = ? AND row_no = ?').bind(sutta, rowNo).first();
  if (!t) return fail(404, 'bad_row');
  if (!vietInRow(v.viet, t.vi)) return fail(400, 'viet_not_in_row');
  const cap = dailyGopCap(await keptCount(env, me.id));
  if (await todayGop(env, me.id, now) >= cap) return fail(429, 'gop_cap');
  const note = clip(body.note, TD_LIMITS.maxNote);
  const key = tdKey(v.viet);

  // Trùng một đề xuất đang chờ (cùng chữ, cùng Pāli, cùng việc) thì chỉ cộng "người cùng ý".
  const same = await env.DB.prepare(
    "SELECT id, volunteer_id FROM tu_dien_de_xuat WHERE status = 'cho' AND viet_key = ? AND viec = ? AND IFNULL(pali, '') = ? LIMIT 1")
    .bind(key, viec, pali || '').first();
  if (same) {
    if (same.volunteer_id !== me.id) {
      await env.DB.prepare('INSERT OR IGNORE INTO tu_dien_cung_y (de_xuat_id, volunteer_id, created_at) VALUES (?, ?, ?)').bind(same.id, me.id, now).run();
    }
    return json({ ok: true, id: same.id, merged: true });
  }
  const dict = await loadDict(env, now);
  const d = dict.get(key) || null;
  const kiem = {
    in_row: pali ? paliInRow(pali, t.pali) : null,
    giong: pali ? similarity(v.viet, pali) : null,
    tu_dien: d ? { trang_thai: d.trang_thai, pali: d.pali, nguon: d.nguon, so_lan: d.so_lan, bai: d.bai } : null,
    can_qt: needsAdmin(d),
  };
  // Lần trước cùng chữ, cùng ý đã "không nhận": trả lời người duyệt để người góp biết.
  const before = await env.DB.prepare(
    "SELECT review_note FROM tu_dien_de_xuat WHERE status = 'khong' AND viet_key = ? AND viec = ? AND IFNULL(pali, '') = ? ORDER BY reviewed_at DESC LIMIT 1")
    .bind(key, viec, pali || '').first();
  const row = await env.DB.prepare(
    `INSERT INTO tu_dien_de_xuat (viet, viet_key, pali, loai, viec, sutta, row_no, note, kiem, volunteer_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`)
    .bind(v.viet, key, pali, loai, viec, sutta, rowNo, note, JSON.stringify(kiem), me.id, now).first();
  return json({ ok: true, id: row.id, kiem, truoc: before ? (before.review_note || '') : null });
}

// "Đề xuất của quý vị": 50 mục gần nhất và số còn được góp hôm nay.
export async function cuaToi(env, me, now) {
  const items = (await env.DB.prepare(
    `SELECT d.id, d.viet, d.pali, d.loai, d.viec, d.sutta, d.row_no, d.status, d.trang_thai_nhan, d.pali_nhan,
            d.review_note, d.created_at, d.reviewed_at,
            (SELECT COUNT(*) FROM tu_dien_cung_y c WHERE c.de_xuat_id = d.id) AS cung_y,
            (SELECT t.row_label FROM tasks t WHERE t.sutta = d.sutta AND t.row_no = d.row_no) AS row_label
       FROM tu_dien_de_xuat d WHERE d.volunteer_id = ? ORDER BY d.created_at DESC LIMIT 50`).bind(me.id).all()).results;
  const cap = dailyGopCap(await keptCount(env, me.id));
  return json({ ok: true, items, cap, left: Math.max(0, cap - await todayGop(env, me.id, now)), paused: !!me.gop_tam_dung });
}

// Hàng chờ cho người duyệt. body.loc: 'cho' (mặc định) | 'qt' (cần Quản trị) | 'nhan' (đã nhận 30 ngày) | 'khong'
export async function hangCho(env, me, body, now) {
  if (!canReviewDict(me)) return fail(403, 'dict_reviewer_only');
  const loc = ['cho', 'qt', 'nhan', 'khong'].includes(body.loc) ? body.loc : 'cho';
  const where = loc === 'nhan' ? "d.status = 'nhan' AND d.reviewed_at > ?" : loc === 'khong' ? "d.status = 'khong' AND d.reviewed_at > ?"
    : loc === 'qt' ? "d.status = 'cho' AND d.kiem LIKE '%\"can_qt\":true%' AND ? >= 0" : "d.status = 'cho' AND ? >= 0";
  const items = (await env.DB.prepare(
    `SELECT d.id, d.viet, d.pali, d.loai, d.viec, d.sutta, d.row_no, d.note, d.kiem, d.status, d.trang_thai_nhan, d.pali_nhan,
            d.review_note, d.created_at, d.reviewed_at, d.volunteer_id, v.display_name AS by_name,
            (SELECT COUNT(*) FROM tu_dien_cung_y c WHERE c.de_xuat_id = d.id) AS cung_y,
            (SELECT GROUP_CONCAT(v2.display_name, ', ') FROM tu_dien_cung_y c JOIN volunteers v2 ON v2.id = c.volunteer_id WHERE c.de_xuat_id = d.id) AS cung_y_names,
            t.pali AS row_pali, t.vi AS row_vi, t.row_label
       FROM tu_dien_de_xuat d JOIN volunteers v ON v.id = d.volunteer_id
       LEFT JOIN tasks t ON t.sutta = d.sutta AND t.row_no = d.row_no
      WHERE ${where} ORDER BY cung_y DESC, d.created_at LIMIT 100`).bind(now - 30 * DAY_MS).all()).results;
  for (const it of items) { it.kiem = it.kiem ? JSON.parse(it.kiem) : null; it.mine = it.volunteer_id === me.id; delete it.volunteer_id; }
  const count = async (sql) => (await env.DB.prepare(sql).first())?.n || 0;
  const counts = {
    cho: await count("SELECT COUNT(*) AS n FROM tu_dien_de_xuat WHERE status = 'cho'"),
    qt: await count("SELECT COUNT(*) AS n FROM tu_dien_de_xuat WHERE status = 'cho' AND kiem LIKE '%\"can_qt\":true%'"),
  };
  return json({ ok: true, items, counts, admin: me.role === 'quan_tri' });
}

// Xét một đề xuất. body: {result: 'nhan'|'khong', trang_thai, pali, loai, note}
export async function xet(env, me, id, body, now) {
  if (!canReviewDict(me)) return fail(403, 'dict_reviewer_only');
  const d = await env.DB.prepare("SELECT * FROM tu_dien_de_xuat WHERE id = ? AND status = 'cho'").bind(id).first();
  if (!d) return fail(409, 'already_decided');
  if (d.volunteer_id === me.id) return fail(403, 'not_own');
  const isAdmin = me.role === 'quan_tri';
  const note = clip(body.note, 300);
  if (body.result === 'khong') {
    await env.DB.prepare("UPDATE tu_dien_de_xuat SET status = 'khong', reviewer_id = ?, reviewer_admin = ?, review_note = ?, reviewed_at = ? WHERE id = ? AND status = 'cho'")
      .bind(me.id, isAdmin ? 1 : 0, note, now, id).run();
  } else if (body.result === 'nhan') {
    // Kiểm lại dòng từ điển lúc duyệt (có thể đã đổi từ khi góp).
    const dict = await loadDict(env, now);
    if (needsAdmin(dict.get(d.viet_key)) && !isAdmin) return fail(403, 'admin_only_row');
    const tt = LOCKED_STATES.includes(body.trang_thai) ? body.trang_thai : NHAN[d.viec];
    let pali = d.pali;
    if (body.pali != null && body.pali !== '') { const p = checkPali(body.pali); if (!p.ok) return fail(400, p.code); pali = p.pali; }
    if (tt !== 'giu' && !pali) return fail(400, 'pali_required');
    const loai = LOAI.includes(body.loai) ? body.loai : d.loai;
    await env.DB.prepare(
      `UPDATE tu_dien_de_xuat SET status = 'nhan', trang_thai_nhan = ?, pali_nhan = ?, loai_nhan = ?, reviewer_id = ?, reviewer_admin = ?,
              review_note = ?, reviewed_at = ? WHERE id = ? AND status = 'cho'`)
      .bind(tt, pali, loai, me.id, isAdmin ? 1 : 0, note, now, id).run();
  } else return fail(400, 'bad_result');
  await checkGop(env, d.volunteer_id, now);
  return json({ ok: true });
}

async function checkGop(env, volunteerId, now) {
  const r = (await env.DB.prepare(
    "SELECT status FROM tu_dien_de_xuat WHERE volunteer_id = ? AND status IN ('nhan','khong') ORDER BY reviewed_at DESC LIMIT ?")
    .bind(volunteerId, TD_LIMITS.pauseWindow).all()).results;
  if (!shouldPauseGop(r.map(x => x.status === 'nhan'))) return;
  const v = await env.DB.prepare("UPDATE volunteers SET gop_tam_dung = 1 WHERE id = ? AND gop_tam_dung = 0 AND role != 'quan_tri' RETURNING id").bind(volunteerId).first();
  if (v) await env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'gop_tam_dung', ?, ?)")
    .bind(volunteerId, `Góp từ điển: dưới ${TD_LIMITS.pauseBelow * 100}% được nhận trong ${TD_LIMITS.pauseWindow} đề xuất gần nhất`, now).run();
}

// Đường công khai cho workflow dpt-tu-dien.yml: chỉ mục đã nhận, không tên người.
export async function daNhan(url, env) {
  const after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
  const items = (await env.DB.prepare(
    `SELECT id, viet, pali_nhan AS pali, loai_nhan AS loai, trang_thai_nhan AS trang_thai, sutta, row_no, reviewed_at, reviewer_admin AS admin
       FROM tu_dien_de_xuat WHERE status = 'nhan' AND id > ? ORDER BY id LIMIT 500`).bind(after).all()).results;
  for (const it of items) it.admin = !!it.admin;
  return json({ ok: true, items }, 200, { 'Cache-Control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' });
}
