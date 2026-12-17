// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — xác thực tại chỗ (B2): mã 6 số qua email và Google một chạm (ID token).
// Chỉ phục vụ hộp thoại xác nhận ở trang kinh (làm ở B4). Cổng bằng ngày INLINE_AUTH_FROM (giờ Việt Nam): chưa đặt hoặc chưa
// tới ngày thì mọi route ở đây trả 404 'not_available', nên gộp mã này không đổi gì cho đến khi Sư đặt ngày.
// Không bao giờ ghi email, mã, IP ra nhật ký. Không lấy tên từ Google: tên hiển thị do người dùng tự điền ở /signup.
import { randomToken, sha256, hmac, HttpError, json, fail, readNamedCookie, GIS_COOKIE, gisCookie, clientIp, rateLimit, verifyTurnstile, sendMail, mailHtml } from './lib.js';
import { LIMITS, DAY_MS, checkEmail, selfSignupOpen } from './rules.js';
import { startGis, finishGis } from './oidc.js';
import { startSession, newStartToken, isBlockedEmail } from './session.js';

export function inlineAuthFromMs(env) {
  const v = String(env.INLINE_AUTH_FROM || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(v + 'T00:00:00+07:00');
  return Number.isFinite(t) ? t : null;   // ngày sai lịch (2026-13-45) ra NaN: coi như chưa đặt, cổng vẫn khoá
}
export function requireOpen(env, now) {
  const from = inlineAuthFromMs(env);
  if (from == null || now < from) throw new HttpError(404, 'not_available');
}
// Cổng đã mở chưa (không ném lỗi): dùng cho /me để trang biết có bật chạm-sửa tại chỗ hay không, và cho /signup.
export function inlineOpen(env, now) {
  const from = inlineAuthFromMs(env);
  return from != null && now >= from;
}
export function otpDailyCap(env) {
  const n = parseInt(env.OTP_DAILY_CAP, 10);
  return Number.isFinite(n) && n >= 0 ? n : LIMITS.otpDailyCap;
}

// So hai chuỗi cùng độ dài theo kiểu hằng thời gian.
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Mã 6 chữ số đều xác suất (loại bỏ phần dư để không lệch).
export function randomCode() {
  const max = Math.floor(0x100000000 / 1e6) * 1e6;
  const u = new Uint32Array(1);
  do crypto.getRandomValues(u); while (u[0] >= max);
  return String(u[0] % 1e6).padStart(6, '0');
}

const emailKey = (env, email) => hmac(env.RATE_PEPPER, 'otp-email|' + email);
const codeKey = (env, emailHash, code) => hmac(env.RATE_PEPPER, `otp-code|${emailHash}|${code}`);
const ipKey = (env, ip) => hmac(env.RATE_PEPPER, 'otp-ip|' + ip);

function otpMail(env, code) {
  const vi = [`Mã xác nhận của quý vị: ${code}`, 'Mã dùng một lần, hết hạn sau 10 phút. Xin nhập mã vào hộp xác nhận trên trang kinh.'];
  const en = `Your confirmation code: ${code}. Single use, valid for 10 minutes. Enter it in the confirmation box on the sutta page.`;
  const text = [...vi, 'Nếu quý vị không yêu cầu, xin bỏ qua thư này.', '', '---', '', en, 'If you did not ask for it, please ignore this email.'].join('\n');
  const html = mailHtml({ title: 'Mã xác nhận DhammaPāṭha', paras: vi, after: ['Nếu quý vị không yêu cầu, xin bỏ qua thư này.'], foot: en });
  return { subject: 'DhammaPāṭha: mã xác nhận / confirmation code', text, html };
}

// Gửi mã. Trả lời giống nhau dù email có tài khoản hay không (không ai dò được danh sách); mã luôn được ghi để nhập sai
// cũng cho kết quả giống nhau. Cloudflare Turnstile bắt buộc để bot không làm cạn hạn mức thư.
export async function otpSend(request, env, body, now, phase) {
  requireOpen(env, now);
  const ip = clientIp(request);
  const e = checkEmail(body.email);   // kiểm định dạng trước, để gõ nhầm email không mất oan một lượt Turnstile
  if (!e.ok) return fail(400, e.code);
  await verifyTurnstile(env, body.turnstile, ip);
  const eh = await emailKey(env, e.email), ih = await ipKey(env, ip);
  await rateLimit(env, 'otp:ip:h:' + ih, LIMITS.otpMailsPerHourIp, 3600000, now);
  await rateLimit(env, 'otp:ip:d:' + ih, LIMITS.otpMailsPerDayIp, DAY_MS, now);
  await rateLimit(env, 'otp:em:h:' + eh, LIMITS.otpMailsPerHourEmail, 3600000, now);
  await rateLimit(env, 'otp:em:d:' + eh, LIMITS.otpMailsPerDayEmail, DAY_MS, now);
  await rateLimit(env, 'otp:all', otpDailyCap(env), DAY_MS, now);

  const code = randomCode();
  // Ghi đè dòng cũ của cùng email: mã cũ chưa dùng bị huỷ, số lần thử về 0.
  await env.DB.prepare(
    `INSERT INTO otp_codes (email_hash, code_hash, attempts, created_at, expires_at) VALUES (?, ?, 0, ?, ?)
     ON CONFLICT(email_hash) DO UPDATE SET code_hash = excluded.code_hash, attempts = 0, created_at = excluded.created_at, expires_at = excluded.expires_at`)
    .bind(eh, await codeKey(env, eh, code), now, now + LIMITS.otpTtlMs).run();

  const v = await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(e.email).first();
  const eligible = v ? v.status !== 'locked' : (selfSignupOpen(phase) && !(await isBlockedEmail(env, e.email)));
  let dev = null;
  if (eligible) {
    const m = otpMail(env, code);
    const r = await sendMail(env, e.email, m.subject, m.text, undefined, m.html);
    if (r.dev) dev = { code, subject: m.subject };   // chỉ khi chạy thử cục bộ (DEV_MODE=1)
  }
  return json({ ok: true, ...(dev ? { dev } : {}) });
}

// Nhập mã. Mỗi lần nhập tính một lần thử TRƯỚC khi so (một lệnh nguyên tử), nên gửi dồn nhiều lượt cùng lúc cũng chỉ được 5 lần so.
// Đúng: dùng mã (xoá dòng), rồi vào tài khoản có sẵn, hoặc trả thẻ để trang hỏi tên hiển thị rồi gọi /signup.
export async function otpVerify(request, env, body, now, phase) {
  requireOpen(env, now);
  const e = checkEmail(body.email);
  if (!e.ok) return fail(400, e.code);
  if (typeof body.code !== 'string' || !/^[0-9]{6}$/.test(body.code.trim())) return fail(400, 'otp_invalid');
  const code = body.code.trim();
  await rateLimit(env, 'otp:vip:' + await ipKey(env, clientIp(request)), LIMITS.otpVerifyPerHourIp, 3600000, now);
  const eh = await emailKey(env, e.email);
  const row = await env.DB.prepare(
    `UPDATE otp_codes SET attempts = attempts + 1 WHERE email_hash = ? AND attempts < ? AND expires_at > ? RETURNING code_hash, attempts`)
    .bind(eh, LIMITS.otpMaxAttempts, now).first();
  if (!row) {
    const old = await env.DB.prepare('SELECT attempts, expires_at FROM otp_codes WHERE email_hash = ?').bind(eh).first();
    if (old && old.attempts >= LIMITS.otpMaxAttempts) return fail(429, 'otp_locked');
    if (old && old.expires_at <= now) return fail(400, 'otp_expired');
    return fail(400, 'otp_invalid');
  }
  if (!safeEqual(row.code_hash, await codeKey(env, eh, code))) {
    return json({ ok: false, error: 'otp_invalid', tries_left: LIMITS.otpMaxAttempts - row.attempts }, 400);
  }
  const used = await env.DB.prepare('DELETE FROM otp_codes WHERE email_hash = ? AND code_hash = ? RETURNING email_hash').bind(eh, row.code_hash).first();
  if (!used) return fail(400, 'otp_invalid');   // lượt song song khác đã dùng mã này

  const v = await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(e.email).first();
  if (v) {
    if (v.status === 'locked') return fail(403, 'locked');
    return json({ ok: true, signed_in: true }, 200, { 'Set-Cookie': await startSession(env, v.id, now) });
  }
  if (await isBlockedEmail(env, e.email)) return fail(403, 'locked');
  if (!selfSignupOpen(phase)) return fail(403, 'invite_required');
  const token = await newStartToken(env, e.email, null, now, LIMITS.signupTokenTtlMs);
  return json({ ok: true, need_name: true, token });
}

// ---------- Google một chạm ----------
export async function gisNonce(request, env, now) {
  requireOpen(env, now);
  await rateLimit(env, 'gis:ip:' + await ipKey(env, clientIp(request)), LIMITS.gisPerHourIp, 3600000, now);
  const s = await startGis(env, now);
  return json({ ok: true, nonce: s.nonce, client_id: s.clientId }, 200, { 'Set-Cookie': gisCookie(s.bind) });
}

export async function gisToken(request, env, body, now, phase) {
  requireOpen(env, now);
  await rateLimit(env, 'gis:ip:' + await ipKey(env, clientIp(request)), LIMITS.gisPerHourIp, 3600000, now);
  const clear = { 'Set-Cookie': gisCookie('', 0) };   // cookie tạm hết việc dù thành công hay lỗi
  let res;
  try {
    res = await gisFinish(request, env, body, now, phase);
  } catch (err) {
    if (err instanceof HttpError) return fail(err.status, err.code, clear);
    throw err;
  }
  const headers = new Headers(res.headers);
  headers.append('Set-Cookie', clear['Set-Cookie']);
  return new Response(res.body, { status: res.status, headers });
}

async function gisFinish(request, env, body, now, phase) {
  const r = await finishGis(env, body.credential, readNamedCookie(request, GIS_COOKIE), now);
  const known = await env.DB.prepare(
    'SELECT v.id, v.status FROM identities i JOIN volunteers v ON v.id = i.volunteer_id WHERE i.id_hash = ?').bind(r.idHash).first();
  if (known) {
    if (known.status === 'locked') throw new HttpError(403, 'locked');
    await env.DB.prepare('UPDATE identities SET last_used_at = ? WHERE id_hash = ?').bind(now, r.idHash).run();
    return json({ ok: true, signed_in: true }, 200, { 'Set-Cookie': await startSession(env, known.id, now) });
  }
  // Tài khoản cũ đăng ký bằng đúng email Google đã xác minh: nối vào rồi vào (email chỉ dùng tạm, không lưu).
  if (r.email) {
    const old = await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(r.email).first();
    if (old) {
      if (old.status === 'locked') throw new HttpError(403, 'locked');
      await env.DB.prepare('INSERT OR IGNORE INTO identities (id_hash, provider, volunteer_id, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)')
        .bind(r.idHash, 'google', old.id, now, now).run();
      return json({ ok: true, signed_in: true }, 200, { 'Set-Cookie': await startSession(env, old.id, now) });
    }
    if (await isBlockedEmail(env, r.email)) throw new HttpError(403, 'locked');
  }
  // Chưa có tài khoản: KHÔNG tạo tài khoản tên rỗng, KHÔNG lấy tên Google. Giữ danh tính đã xác minh (bản băm) trong thẻ vào việc;
  // hộp thoại hỏi tên hiển thị rồi gọi /signup với thẻ này. Cột email để chuỗi rỗng như luồng chuyển hướng.
  if (!selfSignupOpen(phase)) throw new HttpError(403, 'invite_required');
  const tok = randomToken();
  await env.DB.prepare('INSERT INTO signup_tokens (token_hash, email, display_name, created_at, expires_at, id_hash, provider) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(await sha256(tok), '', null, now, now + LIMITS.signupTokenTtlMs, r.idHash, 'google').run();
  return json({ ok: true, need_name: true, token: tok });
}
