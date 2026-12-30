// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — quy tắc thuần (không gọi mạng, không gọi cơ sở dữ liệu), để kiểm thử riêng.
// Mọi con số lấy từ kế hoạch `dhammapatha-ke-hoach-dang-ky-tinh-nguyen-vien-1.2` (Tổng Biên tập duyệt 29/11/2026).

// Quy tắc khoá câu cột 3 dùng chung với trang (một nguồn duy nhất): đặt globalThis.dptWord.
import '../../../assets/dpt-word.js';

export const DAY_MS = 86400000;
export const VN_OFFSET_MS = 7 * 3600000; // ngày tính theo giờ Việt Nam

export const LIMITS = {
  loginTokenTtlMs: 15 * 60000,      // link đăng nhập: 15 phút, dùng một lần
  signupTokenTtlMs: 30 * 60000,     // giữ danh tính hãng đã xác minh trong lúc điền tên: 30 phút
  moiTokenTtlMs: 7 * 24 * 3600000,  // nút "Vào làm quen" trong thư vào việc: 7 ngày, dùng một lần
  sessionTtlMs: 30 * DAY_MS,        // phiên đăng nhập 30 ngày, gia hạn khi đang dùng
  sessionRefreshMs: DAY_MS,         // gia hạn tối đa một lần mỗi ngày
  inviteTtlMs: 7 * DAY_MS,          // liên kết mời hết hạn sau 7 ngày
  claimTtlMs: 30 * 60000,           // giữ một việc 30 phút, quá hạn thì tự nhả
  inviteQuotaReviewer: 3,           // người kiểm duyệt mời tối đa 3 người
  inviteReleaseKept: 30,            // người được mời có 30 việc được giữ thì trả lại một suất mời
  newWindow: 10, newKept: 8,        // người mới: trong 10 hàng được xem gần nhất giữ từ 8 thì hết giai đoạn mới
  newPendingMax: 10,                // người mới: tối đa 10 hàng đang chờ xem
  recheckPercent: 10,               // xem lại lượt hai: 10% bản sửa đã chấp nhận được giữ lại cho người kiểm thứ hai
  newPendingMin: 5,                 // trần thu hẹp khi tỷ lệ giữ lại thấp (xem newPendingLimit)
  newThrottleWindow: 5, newThrottleBelow: 0.6, // 5 hàng được xem gần nhất giữ dưới 60% thì hạ trần xuống newPendingMin
  newDoubtEvery: 3,                 // người mới: cứ 3 hàng thì 1 hàng máy còn nghi (thường phải sửa)
  pauseWindow: 20, pauseBelow: 0.6, // 20 việc gần nhất được giữ dưới 60% thì trở lại giai đoạn mới
  sameIpSignupsPerDay: 3,           // từ 3 tài khoản mới cùng một IP trong một ngày thì báo
  lockedInviteesPause: 2,           // người mời có từ 2 người được mời bị khoá thì tạm dừng
  loginMailsPerHourEmail: 5, loginMailsPerHourIp: 20, registerPerHourIp: 10,
  otpTtlMs: 10 * 60000,          // mã 6 số: 10 phút, dùng một lần
  otpMaxAttempts: 5,             // nhập sai 5 lần thì khoá mã
  otpMailsPerHourEmail: 3, otpMailsPerDayEmail: 8, otpMailsPerHourIp: 10, otpMailsPerDayIp: 30,
  otpDailyCap: 100,              // trần cứng số thư mã mỗi 24 giờ (giữ hạn mức Brevo cho thư khác); đặt lại bằng OTP_DAILY_CAP
  otpVerifyPerHourIp: 60,        // số lần nhập mã mỗi giờ cho mỗi mạng
  gisPerHourIp: 30,              // mở hộp thoại Google, đổi mã Google
  oauthStartsPerHourIp: 30,      // bấm nút đăng nhập bằng Google/Microsoft/Yahoo
  passkeyChallengeTtlMs: 5 * 60000,  // mã thử Passkey: 5 phút, dùng một lần
  passkeyOptionsPerHourIp: 30,       // xin mã thử (đăng ký hoặc đăng nhập) mỗi giờ cho mỗi mạng
  passkeyVerifyPerHourIp: 30,        // nộp kết quả mỗi giờ cho mỗi mạng (đếm cả lần sai)
  passkeyMaxPerAccount: 10,          // số Passkey tối đa của một tài khoản
};

// Trần số việc mỗi ngày theo số việc đã được giữ (mục 4 của kế hoạch).
export function dailyCap(kept) {
  if (kept >= 80) return Infinity;
  if (kept >= 30) return 50;
  return 20;
}

// Ngày (giờ Việt Nam) bắt đầu lúc nào, tính bằng ms UTC.
export function vnDayStart(now) {
  return Math.floor((now + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
}
export function vnDayKey(now) {
  return new Date(now + VN_OFFSET_MS).toISOString().slice(0, 10);
}

// Tên hiển thị: người dùng tự chọn (pháp danh, biệt danh). Không nhận tên trông như email hay số điện thoại.
export function checkDisplayName(raw) {
  if (typeof raw !== 'string') return { ok: false, code: 'name_required' };
  const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return { ok: false, code: 'name_short' };
  if (name.length > 40) return { ok: false, code: 'name_long' };
  if (/[<>{}\[\]\\`]/.test(name) || /[\u0000-\u001f\u007f]/.test(name)) return { ok: false, code: 'name_chars' };
  if (/@/.test(name) || /\b[\w.+-]+\s*(\.|chấm|dot)\s*(com|net|org|vn)\b/i.test(name)) return { ok: false, code: 'name_email' };
  if (/^https?:|www\./i.test(name)) return { ok: false, code: 'name_link' };
  const digits = name.replace(/[^0-9]/g, '');
  if (digits.length >= 7) return { ok: false, code: 'name_phone' };
  return { ok: true, name };
}

export function checkEmail(raw) {
  if (typeof raw !== 'string') return { ok: false, code: 'email_required' };
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, code: 'email_invalid' };
  return { ok: true, email };
}

// Số liệu K16 (đã duyệt mức "Vừa", 24/11/2026): 80 việc được giữ; ≥85% trên tối thiểu 20 việc đã xét;
// có việc được giữ trong ít nhất 8 tuần riêng biệt, trải dài tối thiểu 10 tuần.
// `decided` là danh sách {accepted: bool, at: ms} các bản đã được xét (giữ hoặc trả lại).
export function k16(decided, now) {
  const kept = decided.filter(d => d.accepted);
  const total = decided.length;
  const accuracy = total ? kept.length / total : 0;
  const weeks = new Set(kept.map(d => Math.floor((d.at + VN_OFFSET_MS) / (7 * DAY_MS))));
  const first = kept.length ? Math.min(...kept.map(d => d.at)) : now;
  const spanWeeks = Math.floor((now - first) / (7 * DAY_MS));
  const eligible = kept.length >= 80 && total >= 20 && accuracy >= 0.85 && weeks.size >= 8 && spanWeeks >= 10;
  return { kept: kept.length, decided: total, accuracy, weeks: weeks.size, spanWeeks, eligible };
}

// 20 việc gần nhất được giữ dưới 60% thì trở lại giai đoạn mới (không khoá, không thi lại; Sư 13/12/2026). `recent` là kết quả mới nhất trước (true = giữ).
export function shouldPause(recent) {
  if (recent.length < LIMITS.pauseWindow) return false;
  const w = recent.slice(0, LIMITS.pauseWindow);
  return w.filter(Boolean).length / LIMITS.pauseWindow < LIMITS.pauseBelow;
}

// Ai được mời ở giai đoạn nào (mục 5 của kế hoạch). Giai đoạn A, B: chỉ Quản trị; C, D: thêm người kiểm duyệt.
export function canInvite(role, phase) {
  if (role === 'quan_tri') return true;
  if (role === 'kiem_duyet') return phase === 'C' || phase === 'D';
  return false;
}
export function selfSignupOpen(phase) { return phase === 'D'; }

// Người đang ở giai đoạn mới chưa được kiểm bài (và chưa duyệt từ điển, chưa mời người).
export function canReview(role, newcomer) { return !newcomer && (role === 'kiem_duyet' || role === 'quan_tri'); }

// Giai đoạn mới: `recent` là kết quả đã xét từ lúc vào giai đoạn này, mới nhất trước (true = giữ).
// seen/kept tính trên tối đa 10 hàng gần nhất; done: đủ 10 hàng được xem và giữ từ 8.
export function newcomerState(recent) {
  const w = recent.slice(0, LIMITS.newWindow);
  const kept = w.filter(Boolean).length;
  return { seen: w.length, kept, done: w.length >= LIMITS.newWindow && kept >= LIMITS.newKept };
}

// Chọn ngẫu nhiên bản sửa đã chấp nhận để người kiểm thứ hai xem lại. `r` là số ngẫu nhiên [0,1) do nơi gọi cấp
// (máy chủ dùng crypto, kiểm thử đưa số cố định); người kiểm không đoán trước được bản nào bị chọn.
export function pickRecheck(r, percent = LIMITS.recheckPercent) { return r * 100 < percent; }
// Trần hàng chờ của người mới: bình thường 10; khi 5 hàng được xem gần nhất giữ dưới 60% (nghĩa là từ 3 hàng bị trả lại trở lên)
// thì hạ còn 5, để người kiểm không bị ngập bởi bản sửa chưa chắc. Tự trở lại 10 khi tỷ lệ phục hồi. Chưa đủ 5 hàng được xem
// thì giữ 10 (chưa có đủ dữ kiện). `recent` là kết quả đã xét từ lúc vào giai đoạn này, mới nhất trước (true = giữ).
export function newPendingLimit(recent) {
  const w = recent.slice(0, LIMITS.newThrottleWindow);
  if (w.length < LIMITS.newThrottleWindow) return LIMITS.newPendingMax;
  return w.filter(Boolean).length / w.length < LIMITS.newThrottleBelow ? LIMITS.newPendingMin : LIMITS.newPendingMax;
}

// ---------- Báo đoạn ghép lệch (Sư duyệt mẫu 04/12/2026) ----------
export const KIEU_LECH = ['tren', 'duoi', 'thieu_viet', 'thieu_pali', 'cat_sai', 'khac'];
export const GHEP_LOI_DAY = 30; // số lần báo mỗi người mỗi ngày (giờ Việt Nam)
// Kiểm dữ liệu báo (khoá câu cột 3, 05/12/2026): không còn ô gõ. Hai kiểu: 'so' (chọn số câu Pāli mà câu Việt thuộc về)
// và 'thieu_viet' / 'thieu_pali'. `rows` là các hàng của trang kinh (parsePage), `at` là vị trí hàng đang báo.
export const MAX_PALI_IDS = 12;
export function checkMisalign(body, rows, at) {
  const kieu = body && body.kieu;
  if (kieu === 'thieu_viet' || kieu === 'thieu_pali') return { ok: true, kieu, viIds: null, paliIds: null };
  if (kieu !== 'so') return { ok: false, code: 'bad_kieu' };
  const row = rows[at];
  if (!row || !Number.isInteger(body.vi_b) || !row.vi.includes(body.vi_b)) return { ok: false, code: 'bad_sentence' };
  const own = row.pali.filter((g) => g.b === body.vi_b).flatMap((g) => g.ids);
  const ids = body.pali_ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > MAX_PALI_IDS || new Set(ids).size !== ids.length) return { ok: false, code: 'bad_number' };
  const where = new Map();
  for (const n of globalThis.dptWord.neighborRows(rows, at)) for (const g of rows[n.at].pali) for (const id of g.ids) where.set(id, n.rel);
  if (!ids.every((id) => typeof id === 'string' && where.has(id))) return { ok: false, code: 'bad_number' };
  if (ids.length === own.length && ids.every((id) => own.includes(id))) return { ok: false, code: 'same_number' };
  const rel = ids.map((id) => where.get(id));
  const stored = rel.every((r) => r < 0) ? 'tren' : rel.every((r) => r > 0) ? 'duoi' : 'cat_sai';
  return { ok: true, kieu: stored, viIds: globalThis.dptWord.rangeLabel(own) || null, paliIds: ids.join(',') };
}

// Đọc các hàng của trang /dpt/<bài>/: số câu Pāli (span.sg[data-id]) theo nhóm data-b, thứ tự hàng như hàng việc.
export function parsePage(html) {
  const GROUP = /<span class="s(?: low)?" data-b="(\d+)"[^>]*>/g;
  const groups = (frag) => {
    const marks = [...frag.matchAll(GROUP)];
    return marks.map((m, k) => {
      const part = frag.slice(m.index, k + 1 < marks.length ? marks[k + 1].index : frag.length);
      return { b: Number(m[1]), ids: [...part.matchAll(/<span class="sg" data-id="([^"]+)"/g)].map((x) => x[1]) };
    });
  };
  const label = (frag) => (/^<span class="n">([^<]*)<\/span>/.exec(frag) || [])[1];
  return String(html).split('<p class="para pali" lang="pi">').slice(1).map((chunk) => {
    const end = chunk.indexOf('</p>'), pali = chunk.slice(0, end);
    const vi = (/^<\/p>\s*<p class="para" lang="vi">([\s\S]*?)<\/p>/.exec(chunk.slice(end)) || [])[1] || '';
    const text = vi.replace(/^<span class="n">[^<]*<\/span>/, '').replace(/<[^>]+>/g, '').trim();
    return { label: (label(pali) || label(vi) || '—').trim(), pali: groups(pali), vi: groups(vi).map((g) => g.b), hasVi: !!text };
  });
}
