// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — thư thông báo hằng ngày (Chính sách mục 4 "Thư thông báo", áp dụng từ NOTIFY_FROM).
// Hai loại thư:
//  1) Báo kết quả cho người rà soát có email trong cơ sở dữ liệu (tối đa một thư mỗi ngày).
//  2) Gom nhịp cho người kiểm, Quản trị và địa chỉ vận hành NOTIFY_TO: chỉ khi có hàng chờ MỚI; không nêu tên hay email người gửi.
// Tài khoản đăng nhập bằng hãng không có email ở máy chủ nên không nhận thư.
// Thư đăng nhập không đi qua bộ đếm trần của tệp này.
import { hmac, sendMail, mailHtml, figureText } from './lib.js';
import { LIMITS, DAY_MS, vnDayKey, newcomerState } from './rules.js';

export const DEFAULT_DAILY_CAP = 100;   // thư thông báo mỗi ngày; gói Brevo miễn phí hiện 300 thư/ngày, phần còn lại dành cho thư đăng nhập
const MIN_GAP_MS = 20 * 3600000;        // tối đa một thư mỗi ngày cho mỗi người

// Ngày bắt đầu áp dụng (giờ Việt Nam). Không đặt NOTIFY_FROM thì tắt hẳn.
export function notifyFromMs(env) {
  const v = String(env.NOTIFY_FROM || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(v + 'T00:00:00+07:00') : null;
}
export function dailyCap(env) {
  const n = parseInt(env.NOTIFY_DAILY_CAP, 10);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_DAILY_CAP;
}

// ---------- Liên kết tắt thư (ký HMAC, không hết hạn) ----------
export async function unsubToken(env, volunteerId) {
  return volunteerId + '.' + (await hmac(env.RATE_PEPPER, 'notify-off:' + volunteerId)).slice(0, 32);
}
export async function readUnsubToken(env, t) {
  const m = /^(\d{1,9})\.([0-9a-f]{32})$/.exec(String(t || ''));
  if (!m) return null;
  const want = (await hmac(env.RATE_PEPPER, 'notify-off:' + m[1])).slice(0, 32);
  let diff = 0;
  for (let i = 0; i < 32; i++) diff |= want.charCodeAt(i) ^ m[2].charCodeAt(i);
  return diff === 0 ? Number(m[1]) : null;
}
const unsubUrl = (env, token) => `${env.SITE_ORIGIN || 'https://dhammaware.org'}/api/dpt/notify/off?t=${token}`;

// ---------- Trang xác nhận tắt thư: GET chỉ hiện nút; POST mới tắt (bộ quét thư mở liên kết bằng GET không tắt nhầm) ----------
const PAGE_HEAD = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function page(title, lines, button) {
  const body = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{margin:0;background:#F6F8FA;color:#1F2328;font:16px/1.55 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}main{max-width:520px;margin:8vh auto;padding:26px 24px;background:#fff;border:1px solid #D1D9E0;border-radius:8px}h1{font-size:1.25rem;margin:0 0 12px}p{margin:0 0 12px}button{font:inherit;font-weight:600;padding:12px 24px;border-radius:8px;border:1px solid #1A7F37;background:#1F883D;color:#fff;cursor:pointer}a{color:#0969DA}</style></head>
<body><main><h1>${esc(title)}</h1>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}${button || ''}</main></body></html>`;
  return body;
}
// Trả Response: GET hiện trang xác nhận, POST thực hiện việc tắt. Máy khách thư (RFC 8058) gửi POST thẳng tới cùng địa chỉ.
export async function unsubscribeRoute(request, env, url) {
  const id = await readUnsubToken(env, url.searchParams.get('t'));
  const respond = (status, title, lines, button) => new Response(page(title, lines, button), { status, headers: PAGE_HEAD });
  if (id == null) return respond(400, 'Liên kết không đúng', ['Liên kết này không đúng hoặc đã bị cắt bớt. Xin mở lại liên kết trong thư.']);
  if (request.method === 'POST') {
    await env.DB.prepare('UPDATE volunteers SET notify_off = 1 WHERE id = ?').bind(id).run();
    return respond(200, 'Đã tắt thư thông báo', ['Quý vị sẽ không nhận thư thông báo nữa. Thư đăng nhập vẫn được gửi khi quý vị đăng nhập.',
      'Muốn nhận lại, xin viết tới feedback@dhammaware.org.']);
  }
  return respond(200, 'Tắt thư thông báo', ['Bấm nút dưới đây để không nhận thêm thư thông báo về việc rà soát của quý vị.'],
    `<form method="post" action="${esc('/api/dpt/notify/off?t=' + url.searchParams.get('t'))}"><button type="submit">Tắt thư thông báo</button></form>`);
}

// ---------- Bộ đếm trần mỗi ngày ----------
async function takeSlot(env, now) {
  const day = vnDayKey(now), cap = dailyCap(env);
  await env.DB.prepare('INSERT INTO mail_counter (day, sent_count) VALUES (?, 0) ON CONFLICT(day) DO NOTHING').bind(day).run();
  const r = await env.DB.prepare('UPDATE mail_counter SET sent_count = sent_count + 1 WHERE day = ? AND sent_count < ?').bind(day, cap).run();
  return (r.meta && r.meta.changes) > 0;
}
async function giveBackSlot(env, now) {
  await env.DB.prepare('UPDATE mail_counter SET sent_count = sent_count - 1 WHERE day = ? AND sent_count > 0').bind(vnDayKey(now)).run();
}

// ---------- Nội dung thư ----------
export function resultMail(o) {
  const figures = [{ value: o.seen, label: 'hàng đã được người kiểm xem' }, { value: o.kept, label: 'hàng được giữ' }];
  if (o.returned > 0) figures.push({ value: o.returned, label: 'hàng được trả lại' });
  const items = [];
  if (o.newcomer) items.push(`Giai đoạn làm quen: trong ${LIMITS.newWindow} hàng có sửa được xem gần nhất, ${o.newcomer.kept} hàng được giữ (đã xem ${o.newcomer.seen}); hoàn tất khi đủ ${LIMITS.newWindow} hàng và giữ từ ${LIMITS.newKept}.`);
  const intro = `Kính gửi ${o.name}, có kết quả rà soát mới ở DhammaPāṭha.`;
  const link = `${o.origin}/dpt/contribute/#history`;
  const note = 'Ghi chú của người kiểm (nếu có) hiện ở trang "Việc đã làm".';
  const thanks = 'Xin cảm ơn đã dành thời gian rà soát.';
  const foot = 'Thư này gửi tới địa chỉ đã đăng ký ở DhammaPāṭha. Muốn dừng thư thông báo, xin mở: ' + o.unsub;
  return {
    subject: 'DhammaPāṭha: kết quả rà soát',
    text: [intro, '', ...[...figures.map(figureText), ...items].map((x) => '- ' + x), '', note, `Xem chi tiết: ${link}`, '', thanks, '', '--', foot].join('\n'),
    html: mailHtml({ title: 'Kết quả rà soát', paras: [intro], figures, items, link: { href: link, label: 'Xem việc đã làm' }, after: [note, thanks], foot, names: [o.name] }),
  };
}
export function queueMail(o) {
  const figures = [{ value: o.fresh, label: 'hàng mới chờ xem' }, { value: o.total, label: 'hàng đang chờ xem, kể cả hàng mới' }];
  if (o.newcomerRows > 0) figures.push({ value: o.newcomerRows, label: 'hàng đang chờ là của người mới' });
  if (o.atCap > 0) figures.push({ value: o.atCap, label: `người mới đã đủ ${LIMITS.newPendingMax} hàng chờ, đang đợi người kiểm` });
  const link = `${o.origin}/dpt/contribute/`;
  const intro = 'Có hàng mới chờ người kiểm xem ở DhammaPāṭha.';
  const foot = o.unsub ? 'Muốn dừng thư thông báo, xin mở: ' + o.unsub : 'Thư này gửi tới địa chỉ vận hành đã cài ở máy chủ.';
  return {
    subject: 'DhammaPāṭha: có hàng mới chờ xem',
    text: [intro, '', ...figures.map((f) => '- ' + figureText(f)), '', `Xem ở: ${link}`, '', '--', foot].join('\n'),
    html: mailHtml({ title: 'Có hàng mới chờ xem', figures, link: { href: link, label: 'Mở trang rà soát' }, foot }),
  };
}

const listUnsubHeaders = (url) => ({ 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });

// ---------- Việc chạy hằng ngày ----------
export async function notifyDaily(env, now) {
  const from = notifyFromMs(env);
  if (from == null || now < from) return { skipped: true };
  const origin = env.SITE_ORIGIN || 'https://dhammaware.org';
  const out = { queue: 0, results: 0, capped: false };

  // 1) Gom nhịp hàng chờ: người kiểm, Quản trị có email, và địa chỉ vận hành NOTIFY_TO.
  const pend = (await env.DB.prepare(
    `SELECT s.volunteer_id AS vid, s.created_at AS at, v.newcomer AS newc FROM submissions s JOIN volunteers v ON v.id = s.volunteer_id
      WHERE s.status = 'pending' AND v.status <> 'locked'`).all()).results;
  const perVol = new Map();
  for (const r of pend) perVol.set(r.vid, (perVol.get(r.vid) || 0) + 1);
  const stats = (selfId, since) => {
    const rows = pend.filter((r) => r.vid !== selfId);
    const fresh = rows.filter((r) => r.at >= from && r.at > since).length;
    return { fresh, total: rows.length, newcomerRows: rows.filter((r) => r.newc).length,
      atCap: [...perVol].filter(([vid, n]) => vid !== selfId && n >= LIMITS.newPendingMax && pend.some((r) => r.vid === vid && r.newc)).length };
  };
  const checkers = (await env.DB.prepare(
    `SELECT id, email, COALESCE(queue_notified_at, 0) AS since FROM volunteers
      WHERE role IN ('kiem_duyet','quan_tri') AND status = 'active' AND email IS NOT NULL AND notify_off = 0 ORDER BY id`).all()).results;
  for (const c of checkers) {
    const st = stats(c.id, c.since);
    if (st.fresh < 1) continue;
    if (!(await takeSlot(env, now))) { out.capped = true; break; }
    try {
      const token = await unsubToken(env, c.id), url = unsubUrl(env, token);
      const m = queueMail({ ...st, origin, unsub: url });
      await sendMail(env, c.email, m.subject, m.text, undefined, m.html, listUnsubHeaders(url));
      await env.DB.prepare('UPDATE volunteers SET queue_notified_at = ? WHERE id = ?').bind(now, c.id).run();
      out.queue++;
    } catch (e) { await giveBackSlot(env, now); console.log('notify_queue_failed'); }
  }
  const ops = String(env.NOTIFY_TO || '').split(/[,;\s]+/).filter((x) => /^[^@\s]+@[^@\s]+$/.test(x));
  if (ops.length && !out.capped) {
    const cur = (await env.DB.prepare("SELECT value FROM mail_state WHERE name = 'ops_queue_at'").first());
    const st = stats(-1, cur ? cur.value : 0);
    if (st.fresh >= 1) {
      let any = false;
      for (const to of ops) {
        if (!(await takeSlot(env, now))) { out.capped = true; break; }
        try { const m = queueMail({ ...st, origin, unsub: '' }); await sendMail(env, to, m.subject, m.text, undefined, m.html); any = true; out.queue++; }
        catch (e) { await giveBackSlot(env, now); console.log('notify_ops_failed'); }
      }
      if (any) await env.DB.prepare("INSERT INTO mail_state (name, value) VALUES ('ops_queue_at', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value").bind(now).run();
    }
  }

  // 2) Kết quả cho người rà soát: chỉ hàng được xét từ NOTIFY_FROM, tối đa một thư mỗi ngày.
  const people = (await env.DB.prepare(
    `SELECT v.id, v.email, v.display_name AS name, v.newcomer, COALESCE(v.activated_at, 0) AS act, MAX(COALESCE(v.notified_at, 0), ?) AS since
       FROM volunteers v
      WHERE v.status = 'active' AND v.email IS NOT NULL AND v.notify_off = 0 AND (v.notified_at IS NULL OR v.notified_at <= ?)
        AND EXISTS (SELECT 1 FROM submissions s WHERE s.volunteer_id = v.id AND s.status IN ('accepted','returned')
                      AND s.reviewed_at > MAX(COALESCE(v.notified_at, 0), ?))
      ORDER BY v.id`).bind(from, now - MIN_GAP_MS, from).all()).results;
  for (const v of people) {
    if (out.capped) break;
    if (!(await takeSlot(env, now))) { out.capped = true; break; }
    try {
      const rows = (await env.DB.prepare(
        "SELECT status FROM submissions WHERE volunteer_id = ? AND status IN ('accepted','returned') AND reviewed_at > ?").bind(v.id, v.since).all()).results;
      const kept = rows.filter((r) => r.status === 'accepted').length;
      let newcomer = null;
      if (v.newcomer) {
        const r = (await env.DB.prepare(
          `SELECT status FROM submissions WHERE volunteer_id = ? AND decision = 'change' AND status IN ('accepted','returned') AND created_at >= ?
            ORDER BY reviewed_at DESC LIMIT ?`).bind(v.id, v.act, LIMITS.newWindow).all()).results;
        newcomer = newcomerState(r.map((x) => x.status === 'accepted'));
      }
      const token = await unsubToken(env, v.id), url = unsubUrl(env, token);
      const m = resultMail({ name: v.name, seen: rows.length, kept, returned: rows.length - kept, newcomer, origin, unsub: url });
      await sendMail(env, v.email, m.subject, m.text, undefined, m.html, listUnsubHeaders(url));
      await env.DB.prepare('UPDATE volunteers SET notified_at = ? WHERE id = ?').bind(now, v.id).run();
      out.results++;
    } catch (e) { await giveBackSlot(env, now); console.log('notify_result_failed'); }
  }
  return out;
}
