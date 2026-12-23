// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Thư HTML "DhammaPāṭha: tóm tắt tuần" (Sư dặn 23/12/2026): bốn ô số, thanh ngang mảnh bằng HTML/CSS nội tuyến,
// nền cảnh báo nhẹ chỉ khi có việc cần xem. Không ảnh, không script; bản chữ thường (digestText) gửi kèm.
import { MAIL, escHtml as e, mailShell, mailButton } from './lib.js';

const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round(100 * a / b))) : 0);

// Thanh ngang: bảng một hàng hai ô để ứng dụng thư nào cũng vẽ được (không dựa vào flex hay biến CSS).
function bar(p) {
  const w = Math.max(0, Math.min(100, p));
  const fill = w ? `<td class="mf" width="${w}%" style="background:${MAIL.ok};height:8px;font-size:0;line-height:0">&nbsp;</td>` : '';
  const rest = w < 100 ? `<td style="font-size:0;line-height:0">&nbsp;</td>` : '';
  return `<table role="presentation" class="mo" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${MAIL.line};border-radius:4px;margin:6px 0 4px"><tr>${fill}${rest}</tr></table>`;
}

function tile(label, value, sub) {
  return `<td class="mx" width="49%" valign="top" style="background:${MAIL.soft};border:1px solid ${MAIL.line};border-radius:6px;padding:9px 10px">
<div class="mm" style="font-size:12px;line-height:1.3;color:${MAIL.muted}">${e(label)}</div>
<div class="mt" style="font-size:24px;line-height:1.25;font-weight:600;color:${MAIL.ink}">${e(value)}</div>
<div class="mm" style="font-size:12px;line-height:1.3;color:${MAIL.muted}">${e(sub || '\u00a0')}</div></td>`;
}

const h2 = (x) => `<h2 class="mh" style="margin:22px 0 6px;font-size:16px;line-height:1.4;color:${MAIL.ink}">${e(x)}</h2>`;
const li = (x) => `<p class="mt" style="margin:0 0 4px;font-size:14px;line-height:1.5;color:${MAIL.ink}">${e(x)}</p>`;

export function digestHtml(o, link = 'https://dhammaware.org/dpt/contribute/#admin') {
  const s = o.stats;
  const decided = s.accepted_week + s.returned_week;
  const rate = decided ? Math.round(100 * s.accepted_week / decided) : null;
  const total = s.tasks_done + s.tasks_open;
  const doneP = pct(s.tasks_done, total);
  const gap = `<td width="2%" style="font-size:0;line-height:0">&nbsp;</td>`;
  const tiles = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 4px"><tr>
${tile('Người góp sức', String(s.volunteers_active), `mới trong tuần: ${s.new_this_week}`)}${gap}${tile('Chờ kiểm lượt hai', String(s.pending_reviews), '')}</tr>
<tr><td colspan="3" height="8" style="font-size:0;line-height:0">&nbsp;</td></tr><tr>
${tile('Hàng việc đã xong', String(s.tasks_done), `còn lại: ${s.tasks_open}`)}${gap}${tile('Tỷ lệ giữ việc', rate == null ? '—' : rate + '%', `giữ ${s.accepted_week}, hoàn lại ${s.returned_week}`)}</tr></table>`;

  const progress = h2('Tiến độ hàng việc') + li(`${s.tasks_done} xong, ${s.tasks_open} còn lại (${doneP}%)`) + bar(doneP);

  const elig = o.eligible.length
    ? o.eligible.map((x) => li(`${x.name}: ${x.k16.kept} việc giữ, ${Math.round(x.k16.accuracy * 100)}%, ${x.k16.weeks} tuần`)).join('')
    : li('(chưa có)');
  const k16 = h2('Đủ điều kiện xét lên kiểm duyệt (K16)') + elig;

  const flagRows = o.flags.map((f) => `<p class="mt" style="margin:0 0 4px;font-size:14px;line-height:1.5;color:${MAIL.ink}">${e(`${f.display_name || '?'}: ${f.detail || f.kind}`)}</p>`).join('');
  const flags = h2('Điều cần xem') + (o.flags.length
    ? `<div class="mz" style="background:${MAIL.warnBg};border:1px solid ${MAIL.line};border-left:3px solid ${MAIL.warn};border-radius:6px;padding:8px 12px">${flagRows}</div>`
    : li('(không có)'));

  const hp = (o.helpful || []).slice(0, 10);
  const helpful = h2('Nút "Có giúp ích không?" trong tuần') + (hp.length
    ? hp.map((h) => `<div style="margin:0 0 8px"><div class="mt" style="font-size:14px;line-height:1.4;color:${MAIL.ink}">${e(h.page)} <span class="mm" style="color:${MAIL.muted}">· có ${h.yes} / không ${h.no}</span></div>${bar(pct(h.yes, h.yes + h.no))}</div>`).join('')
    : li('(chưa có lượt bấm)'));

  const bodyHtml = tiles + progress + k16 + flags + helpful + mailButton(link, 'Xem và quyết');
  return mailShell({ title: 'Tóm tắt tuần', bodyHtml, foot: 'Thư gửi tới địa chỉ Quản trị đã đăng ký ở DhammaPāṭha.' });
}
