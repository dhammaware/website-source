// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — "Việc đã làm": người góp sức xem lại từng câu mình đã chỉnh và báo cáo riêng của chính mình
// (Tổng Biên tập giao 08/12/2026). Chỉ đọc; chỉ trả việc của người đang đăng nhập, không email, không tên người kiểm.

import { json, fail } from './lib.js';
import { vnDayStart, DAY_MS } from './rules.js';

export const HIST_MAX = 500;
const PERIODS = new Set([0, 7, 30, 90]);   // 0 = tất cả

// Gom trạng thái đưa ra ngoài về ba nhóm dễ hiểu; tên người kiểm không bao giờ ra ngoài.
const SUB_ST = { pending: 'cho', accepted: 'giu', returned: 'tra' };
const LECH_ST = { cho: 'qt', nhan: 'nhan', tra: 'tra_ve' };

export async function myHistory(env, me, body, now) {
  const days = PERIODS.has(Number(body && body.days)) ? Number(body.days) : 0;
  const since = days ? vnDayStart(now) - (days - 1) * DAY_MS : 0;
  const subs = (await env.DB.prepare(
    `SELECT s.id, s.decision, s.proposal, s.status, s.review_note, s.created_at,
            t.sutta, t.row_no, t.row_label, t.vi AS old,
            (SELECT COUNT(*) FROM tasks t2 WHERE t2.sutta = t.sutta) AS total
       FROM submissions s JOIN tasks t ON t.id = s.task_id
      WHERE s.contributor_id = ? AND s.created_at >= ? ORDER BY s.created_at DESC LIMIT ?`).bind(me.id, since, HIST_MAX).all()).results;
  const lech = (await env.DB.prepare(
    `SELECT g.id, g.kieu, g.pali_ids, g.trang_thai, g.created_at, t.sutta, t.row_no, t.row_label,
            (SELECT COUNT(*) FROM tasks t2 WHERE t2.sutta = t.sutta) AS total
       FROM ghep_loi g JOIN tasks t ON t.id = g.task_id
      WHERE g.contributor_id = ? AND g.created_at >= ? ORDER BY g.created_at DESC LIMIT ?`).bind(me.id, since, HIST_MAX).all()).results;
  const items = [];
  for (const s of subs) {
    const changed = s.decision === 'change';
    items.push({ k: changed ? 'sua' : 'dong_y', id: 's' + s.id, sutta: s.sutta, no: s.row_no, row: s.row_label, total: s.total,
      old: changed ? s.old : null, new: changed ? s.proposal : null, st: SUB_ST[s.status] || 'cho',
      note: s.status === 'returned' ? s.review_note || null : null, at: s.created_at });
  }
  for (const g of lech) {
    items.push({ k: 'lech', id: 'g' + g.id, sutta: g.sutta, no: g.row_no, row: g.row_label, total: g.total,
      pali: g.kieu === 'so' ? g.pali_ids || '' : '', st: LECH_ST[g.trang_thai] || 'qt', at: g.created_at });
  }
  items.sort((a, b) => b.at - a.at);
  const truncated = items.length > HIST_MAX;
  if (truncated) items.length = HIST_MAX;
  // Số tổng cho cả khoảng thời gian (không bị cắt ở HIST_MAX).
  const c = await env.DB.prepare(
    `SELECT COUNT(*) AS sent, SUM(s.status = 'accepted') AS kept, SUM(s.status = 'pending') AS pending, SUM(s.status = 'returned') AS returned,
            SUM(s.decision = 'change') AS sua, SUM(s.decision = 'keep') AS dong_y, COUNT(DISTINCT t.sutta) AS suttas
       FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE s.contributor_id = ? AND s.created_at >= ?`).bind(me.id, since).first();
  const l = await env.DB.prepare('SELECT COUNT(*) AS n FROM ghep_loi WHERE contributor_id = ? AND created_at >= ?').bind(me.id, since).first();
  return json({ ok: true, days, truncated, name: me.display_name,
    summary: { sent: c?.sent || 0, kept: c?.kept || 0, pending: c?.pending || 0, returned: c?.returned || 0,
      sua: c?.sua || 0, dong_y: c?.dong_y || 0, lech: l?.n || 0, suttas: c?.suttas || 0 },
    items });
}
