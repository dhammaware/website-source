// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — quy tắc thuần (không gọi mạng, không gọi cơ sở dữ liệu), để kiểm thử riêng.
// Mọi con số lấy từ kế hoạch `dhammapatha-ke-hoach-dang-ky-tinh-nguyen-vien-1.2` (Tổng Biên tập duyệt 29/11/2026).

export const DAY_MS = 86400000;
export const VN_OFFSET_MS = 7 * 3600000; // ngày tính theo giờ Việt Nam

export const LIMITS = {
  loginTokenTtlMs: 15 * 60000,      // link đăng nhập: 15 phút, dùng một lần
  moiTokenTtlMs: 7 * 24 * 3600000,  // nút "Làm bài thử" trong thư Mời vào việc: 7 ngày, dùng một lần
  sessionTtlMs: 30 * DAY_MS,        // phiên đăng nhập 30 ngày, gia hạn khi đang dùng
  sessionRefreshMs: DAY_MS,         // gia hạn tối đa một lần mỗi ngày
  inviteTtlMs: 7 * DAY_MS,          // liên kết mời hết hạn sau 7 ngày
  claimTtlMs: 30 * 60000,           // giữ một việc 30 phút, quá hạn thì tự nhả
  inviteQuotaReviewer: 3,           // người kiểm duyệt mời tối đa 3 người
  inviteReleaseKept: 30,            // người được mời có 30 việc được giữ thì trả lại một suất mời
  quizSize: 10, quizPass: 8,        // bài thử 10 việc, đạt từ 8
  quizRetryMs: DAY_MS, quizMaxTries: 3,
  pauseWindow: 20, pauseBelow: 0.6, // 20 việc gần nhất được giữ dưới 60% thì tạm dừng
  sameIpSignupsPerDay: 3,           // từ 3 tài khoản mới cùng một IP trong một ngày thì báo
  lockedInviteesPause: 2,           // người mời có từ 2 người được mời bị khoá thì tạm dừng
  loginMailsPerHourEmail: 5, loginMailsPerHourIp: 20, registerPerHourIp: 10,
  oauthStartsPerHourIp: 30,      // bấm nút đăng nhập bằng Google/Microsoft/Yahoo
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

// Tự tạm dừng khi 20 việc gần nhất được giữ dưới 60%. `recent` là kết quả mới nhất trước (true = giữ).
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

export function canReview(role) { return role === 'kiem_duyet' || role === 'quan_tri'; }

// Chấm bài thử: `items` [{id, answer}], `answers` {id: 'keep'|'change'}.
export function gradeQuiz(items, answers) {
  let score = 0;
  for (const it of items) if (answers && answers[it.id] === it.answer) score++;
  return { score, passed: score >= LIMITS.quizPass };
}

// ---------- Báo đoạn ghép lệch (Sư duyệt mẫu 04/12/2026) ----------
export const KIEU_LECH = ['tren', 'duoi', 'thieu_viet', 'thieu_pali', 'cat_sai', 'khac'];
export const GHEP_LOI_DAY = 30; // số lần báo mỗi người mỗi ngày (giờ Việt Nam)
// Kiểm dữ liệu báo: kiểu phải có trong danh sách; "khác" bắt buộc ghi chú; ghi chú tối đa 300 chữ.
export function checkGhepLoi(body) {
  const kieu = body && body.kieu;
  if (!KIEU_LECH.includes(kieu)) return { ok: false, code: 'bad_kieu' };
  const ghi = String(body.ghi_chu == null ? '' : body.ghi_chu).trim().slice(0, 300);
  if (kieu === 'khac' && !ghi) return { ok: false, code: 'note_required' };
  return { ok: true, kieu, ghi: ghi || null };
}
