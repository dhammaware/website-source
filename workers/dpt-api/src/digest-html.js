// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Thư "DhammaPāṭha: tóm tắt tuần": bản HTML và bản chữ thường dựng từ CÙNG một dữ liệu (digestSections),
// kiểu tối giản: tiêu đề mục đậm và gạch đầu dòng (Sư dặn 28/12/2026).
import { mailShell, mailHeading, mailList, mailLink } from './lib.js';

const ADMIN_LINK = 'https://dhammaware.org/dpt/contribute/#admin';
const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round(100 * a / b))) : 0);

export function digestSections(o) {
  const s = o.stats;
  const decided = s.accepted_week + s.returned_week;
  const rate = decided ? Math.round(100 * s.accepted_week / decided) + '%' : '—';
  const or = (list, empty) => (list.length ? list : [empty]);
  return [
    { title: 'Tổng quan', items: [
      `Người góp sức đang làm: ${s.volunteers_active} (mới trong tuần: ${s.new_this_week})`,
      `Việc được giữ trong tuần: ${s.accepted_week}; hoàn lại: ${s.returned_week}; tỷ lệ giữ: ${rate}`,
      `Chờ kiểm lượt hai: ${s.pending_reviews}`,
      `Hàng việc: ${s.tasks_done} xong, ${s.tasks_open} còn lại (${pct(s.tasks_done, s.tasks_done + s.tasks_open)}%)`,
    ] },
    { title: 'Đủ điều kiện xét lên kiểm duyệt (K16)', items: or(o.eligible.map((x) => `${x.name}: ${x.k16.kept} việc giữ, ${Math.round(x.k16.accuracy * 100)}%, ${x.k16.weeks} tuần`), '(chưa có)') },
    { title: 'Điều cần xem', items: or(o.flags.map((f) => `${f.display_name || '?'}: ${f.detail || f.kind}`), '(không có)') },
    { title: 'Nút "Có giúp ích không?" trong tuần', items: or((o.helpful || []).slice(0, 10).map((h) => `${h.page}: có ${h.yes} / không ${h.no}`), '(chưa có lượt bấm)') },
  ];
}

export function digestText(o) {
  const lines = ['DhammaPāṭha — tóm tắt tuần', ''];
  for (const sec of digestSections(o)) lines.push(`${sec.title}:`, ...sec.items.map((x) => `- ${x}`), '');
  lines.push(`Xem và quyết ở: ${ADMIN_LINK}`);
  return lines.join('\n');
}

export function digestHtml(o, link = ADMIN_LINK) {
  const bodyHtml = digestSections(o).map((sec) => mailHeading(sec.title) + mailList(sec.items)).join('\n') + mailLink(link, 'Xem và quyết');
  return mailShell({ title: 'Tóm tắt tuần', bodyHtml, foot: 'Thư gửi tới địa chỉ Quản trị đã đăng ký ở DhammaPāṭha.' });
}
