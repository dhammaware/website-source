// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — tiện ích chung: mật mã, HTTP, cookie, gửi thư, Turnstile, giới hạn số lần thử.
// Quy tắc cứng: không bao giờ ghi email, mã đăng nhập hay IP ra nhật ký (console).

const enc = new TextEncoder();

export function randomToken(bytes = 32) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return b64url(b);
}
function b64url(buf) {
  let s = '';
  for (const x of buf) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function hex(buf) {
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}
// HMAC cho khoá đếm (email, IP): không đảo ngược được nếu không có PEPPER.
export async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret || 'dpt-local-dev'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...BASE_HEADERS, ...extra } });
}
export function fail(status, code) { return json({ ok: false, error: code }, status); }

export async function readJson(request) {
  const ct = request.headers.get('Content-Type') || '';
  if (!ct.toLowerCase().startsWith('application/json')) throw new HttpError(415, 'json_required');
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > 64 * 1024) throw new HttpError(413, 'too_large');
  try { return await request.json(); } catch { throw new HttpError(400, 'bad_json'); }
}

// Chặn yêu cầu đổi dữ liệu từ trang khác (bổ sung cho SameSite=Lax).
export function checkOrigin(request, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = request.headers.get('Origin');
  if (!origin || !allowed.includes(origin)) throw new HttpError(403, 'bad_origin');
}

export const COOKIE = '__Host-dpt';
export function readCookie(request) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return null;
}
export function sessionCookie(value, maxAgeSec) {
  return `${COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || '0.0.0.0';
}

// Đếm số lần trong một khoảng; vượt thì từ chối. Khoá đã là bản băm.
export async function rateLimit(env, key, max, windowMs, now) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM rate_events WHERE key = ? AND at > ?').bind(key, now - windowMs).first();
  if ((row?.n || 0) >= max) throw new HttpError(429, 'too_many');
  await env.DB.prepare('INSERT INTO rate_events (key, at) VALUES (?, ?)').bind(key, now).run();
}

export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) {
    if (env.DEV_MODE === '1') return true;     // chỉ khi chạy thử cục bộ
    throw new HttpError(503, 'turnstile_not_configured');
  }
  if (typeof token !== 'string' || !token) throw new HttpError(400, 'turnstile_required');
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  body.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const d = await r.json().catch(() => ({}));
  if (!d.success) throw new HttpError(400, 'turnstile_failed');
  return true;
}

// Gửi thư qua Brevo từ noreply@dhammaware.org. Chạy thử cục bộ (DEV_MODE=1, không có khoá) thì trả lại nội dung
// để kiểm thử đọc được link, không gửi đi đâu.
export async function sendMail(env, to, subject, text, replyTo) {
  if (!env.BREVO_API_KEY) {
    if (env.DEV_MODE === '1') return { dev: true, subject, text };
    throw new HttpError(503, 'mail_not_configured');
  }
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'DhammaWare', email: env.MAIL_FROM || 'noreply@dhammaware.org' },
      to: [{ email: to }],
      subject, textContent: text,
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
    }),
  });
  if (!r.ok) { console.log('mail_failed', r.status); throw new HttpError(502, 'mail_failed'); }
  return { sent: true };
}

export function clip(s, max) {
  if (s == null) return null;
  if (typeof s !== 'string') throw new HttpError(400, 'bad_text');
  const t = s.normalize('NFC').trim();
  if (t.length > max) throw new HttpError(400, 'text_too_long');
  return t || null;
}
