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
export function fail(status, code, extra = {}) { return json({ ok: false, error: code }, status, extra); }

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
export function readNamedCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}
export function readCookie(request) { return readNamedCookie(request, COOKIE); }

// Cookie tạm gắn lượt đăng nhập bằng hãng với đúng trình duyệt đã bấm nút (chống login CSRF).
// Tiền tố __Host- buộc Path=/ và không có Domain, nên trang con khác không ghi đè được. Hết hạn sau 10 phút như state.
export const OAUTH_BIND_COOKIE = '__Host-dpt-oauth';
export const OAUTH_BIND_TTL_SEC = 600;
export function oauthBindCookie(value, maxAgeSec = OAUTH_BIND_TTL_SEC) {
  return `${OAUTH_BIND_COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}
// Cookie tạm gắn nonce của hộp thoại Google (đăng nhập tại chỗ) với đúng trình duyệt đã mở hộp thoại; 10 phút, dùng một lần.
export const GIS_COOKIE = '__Host-dpt-gis';
export function gisCookie(value, maxAgeSec = OAUTH_BIND_TTL_SEC) {
  return `${GIS_COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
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
// headers (tuỳ chọn): tiêu đề thư thêm, ví dụ List-Unsubscribe cho thư thông báo.
export async function sendMail(env, to, subject, text, replyTo, html, headers) {
  if (!env.BREVO_API_KEY) {
    if (env.DEV_MODE === '1') return { dev: true, subject, text, html };
    throw new HttpError(503, 'mail_not_configured');
  }
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'DhammaWare', email: env.MAIL_FROM || 'noreply@dhammaware.org' },
      to: [{ email: to }],
      subject, textContent: text, ...(html ? { htmlContent: html } : {}),
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      ...(headers ? { headers } : {}),
    }),
  });
  if (!r.ok) { console.log('mail_failed', r.status); throw new HttpError(502, 'mail_failed'); }
  return { sent: true };
}

// Thư có nút bấm lớn (Sư dặn 04/12/2026: thư phải nói rõ "bấm là vào việc", nút lớn). Bản chữ thường vẫn gửi kèm.
// paras: các đoạn chữ thường (sẽ được thoát HTML); button: { href, label }; foot: dòng nhỏ cuối thư.
export function mailHtml({ title, paras = [], button, after = [], foot = '' }) {
  const e = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const p = (x) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#1F2328">${e(x)}</p>`;
  const btn = button ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 22px"><tr><td style="border-radius:8px;background:#1F883D">
<a href="${e(button.href)}" style="display:inline-block;padding:16px 34px;font-size:19px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;border:1px solid #1A7F37">${e(button.label)}</a></td></tr></table>` : '';
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title></head>
<body style="margin:0;padding:0;background:#F6F8FA"><div style="max-width:560px;margin:0 auto;padding:28px 18px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="background:#FFFFFF;border:1px solid #D1D9E0;border-radius:8px;padding:26px 24px">
<p style="margin:0 0 18px;font-family:Georgia,serif;font-size:22px;font-weight:600"><span style="color:#4B1E3F">Dhamma</span><span style="color:#8C5A7C">Pāṭha</span></p>
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.35;color:#1F2328">${e(title)}</h1>
${paras.map(p).join('\n')}${btn}${after.map((x) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:#59636E">${e(x)}</p>`).join('\n')}
</div>${foot ? `<p style="margin:16px 4px 0;font-size:13px;line-height:1.5;color:#59636E">${e(foot)}</p>` : ''}</div></body></html>`;
}

export function clip(s, max) {
  if (s == null) return null;
  if (typeof s !== 'string') throw new HttpError(400, 'bad_text');
  const t = s.normalize('NFC').trim();
  if (t.length > max) throw new HttpError(400, 'text_too_long');
  return t || null;
}
