// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Thư "DhammaPāṭha: tóm tắt tuần": bản HTML và bản chữ thường dựng từ CÙNG một dữ liệu (digestView).
// Mở thư là nắm tình hình (Sư dặn 28/12/2026): tiêu đề thư nêu việc đang chờ,
// trong thư là các số chính rồi chi tiết; mục trống thì bỏ.
import { mailShell, mailPara, mailHeading, mailFigures, figureText, mailList, mailLink } from './lib.js';

const ADMIN_LINK = 'https://dhammaware.org/dpt/contribute/#admin';
const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round(100 * a / b))) : 0);

export function digestView(o) {
  const s = o.stats;
  const decided = s.accepted_week + s.returned_week;
  const todo = [o.flags.length && `${o.flags.length} điều cần xem`, s.pending_reviews && `${s.pending_reviews} hàng chờ kiểm`,
    o.eligible.length && `${o.eligible.length} người đủ điều kiện xét lên kiểm duyệt`].filter(Boolean);
  return {
    subject: `DhammaPāṭha tuần này: ${todo.join(', ') || 'không có việc nào đang chờ'}`,
    calm: todo.length ? '' : 'Tuần này không có việc nào đang chờ.',
    figures: [
      { value: String(o.flags.length), label: 'điều cần xem' },
      { value: String(s.pending_reviews), label: 'hàng chờ kiểm lượt hai' },
      { value: decided ? pct(s.accepted_week, decided) + '%' : '—', label: 'được giữ trong tuần', note: `${s.accepted_week} giữ, ${s.returned_week} hoàn lại` },
      { value: pct(s.tasks_done, s.tasks_done + s.tasks_open) + '%', label: 'hàng việc đã xong', note: `còn ${s.tasks_open}` },
      { value: String(s.volunteers_active), label: 'người đang làm', note: `${s.new_this_week} mới` },
    ],
    sections: [
      { title: 'Điều cần xem', items: o.flags.map((f) => `${f.display_name || '?'}: ${f.detail || f.kind}`) },
      { title: 'Đủ điều kiện xét lên kiểm duyệt (K16)', items: o.eligible.map((x) => `${x.name}: ${x.k16.kept} việc giữ, ${Math.round(x.k16.accuracy * 100)}%, ${x.k16.weeks} tuần`) },
      { title: 'Nút "Có giúp ích không?" trong tuần', items: (o.helpful || []).slice(0, 10).map((h) => `${h.page}: có ${h.yes} / không ${h.no}`) },
    ].filter((sec) => sec.items.length),
  };
}

export function digestText(o) {
  const v = digestView(o);
  const lines = ['DhammaPāṭha: tóm tắt tuần', '', ...(v.calm ? [v.calm, ''] : []), ...v.figures.map((f) => '- ' + figureText(f)), ''];
  for (const sec of v.sections) lines.push(`${sec.title}:`, ...sec.items.map((x) => `- ${x}`), '');
  lines.push(`Xem và quyết ở: ${ADMIN_LINK}`);
  return lines.join('\n');
}

export function digestHtml(o, link = ADMIN_LINK) {
  const v = digestView(o);
  const names = [...o.eligible.map((x) => x.name), ...o.flags.map((f) => f.display_name)];
  const bodyHtml = [v.calm ? mailPara(v.calm) : '', mailFigures(v.figures), ...v.sections.map((sec) => mailHeading(sec.title) + mailList(sec.items, names)), mailLink(link, 'Xem và quyết')].join('\n');
  return mailShell({ title: 'Tóm tắt tuần', bodyHtml, foot: 'Thư gửi tới địa chỉ Quản trị đã đăng ký ở DhammaPāṭha.' });
}
