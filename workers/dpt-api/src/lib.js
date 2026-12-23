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

// Thư HTML nhẹ, thanh đạm (Sư dặn 23/12/2026): tông giấy ngà và đỏ đất của dhammaware.org, chữ ghép DhammaPāṭha
// bằng HTML thuần (không ảnh, không SVG vì Gmail và Outlook chặn; không tải gì từ mạng). Bản chữ thường vẫn gửi kèm.
export const MAIL = { page: '#F1E9D9', card: '#FBF7EE', ink: '#2B2119', muted: '#6A5B49', line: '#DFD2BA', accent: '#8A3214', accentBd: '#6E2710', soft: '#F5E4D8', ok: '#2E7D4F', warn: '#8A5A00', warnBg: '#F8EBCB' };
export const escHtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Khung thư dùng chung. bodyHtml là HTML đã thoát sẵn (do hàm gọi dựng); foot là chữ thường.
// Nền tối: meta color-scheme và khối @media cho ứng dụng thư hỗ trợ; ứng dụng tự đảo màu vẫn đọc được vì màu chữ và nền luôn đi cặp.
export function mailShell({ title, bodyHtml, foot = '', lang = 'vi' }) {
  const e = escHtml;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${e(title)}</title>
<style>@media (prefers-color-scheme:dark){.mp{background:#0B0A09!important}.mc{background:#1A1714!important;border-color:#352D22!important}.mt,.mh{color:#F2ECE1!important}.mm{color:#9E9689!important}.mw1{color:#F2ECE1!important;border-color:#EAB052!important}.mw2{color:#EAB052!important}.mb{background:#EAB052!important;border-color:#EAB052!important;color:#0B0A09!important}.mx{background:#221E19!important;border-color:#352D22!important}.mz{background:#2B2210!important;border-color:#EAB052!important}.mo{background:#352D22!important}.mf{background:#EAB052!important}}</style></head>
<body class="mp" style="margin:0;padding:0;background:${MAIL.page}"><div style="max-width:560px;margin:0 auto;padding:24px 14px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div class="mc" style="background:${MAIL.card};border:1px solid ${MAIL.line};border-radius:8px;padding:24px 22px">
<p style="margin:0 0 18px;font-family:'Source Serif 4',Georgia,'Times New Roman',serif;font-size:24px;line-height:1.2;font-weight:600;letter-spacing:.2px"><span class="mw1" style="display:inline-block;padding-bottom:4px;border-bottom:1px solid #8C5A7C;color:#4B1E3F">Dhamma</span><span class="mw2" style="color:#8C5A7C">Pāṭha</span></p>
<h1 class="mh" style="margin:0 0 14px;font-size:21px;line-height:1.35;color:${MAIL.ink}">${e(title)}</h1>
${bodyHtml}
</div>${foot ? `<p class="mm" style="margin:14px 4px 0;font-size:13px;line-height:1.5;word-break:break-word;overflow-wrap:anywhere;color:${MAIL.muted}">${e(foot)}</p>` : ''}</div></body></html>`;
}

export function mailButton(href, label) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0"><tr><td class="mb" style="border-radius:8px;background:${MAIL.accent};border:1px solid ${MAIL.accentBd}">
<a href="${escHtml(href)}" style="display:inline-block;padding:15px 32px;text-align:center;font-size:18px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px"><span class="mb" style="color:#FFFFFF">${escHtml(label)}</span></a></td></tr></table>`;
}

// paras: các đoạn chữ thường (sẽ được thoát HTML); button: { href, label }; foot: dòng nhỏ cuối thư.
export function mailHtml({ title, paras = [], button, after = [], foot = '' }) {
  const e = escHtml;
  const p = (x) => `<p class="mt" style="margin:0 0 14px;font-size:16px;line-height:1.55;color:${MAIL.ink}">${e(x)}</p>`;
  const bodyHtml = `${paras.map(p).join('\n')}${button ? mailButton(button.href, button.label) : ''}${after.map((x) => `<p class="mm" style="margin:0 0 10px;font-size:14px;line-height:1.5;word-break:break-word;overflow-wrap:anywhere;color:${MAIL.muted}">${e(x)}</p>`).join('\n')}`;
  return mailShell({ title, bodyHtml, foot });
}

export function clip(s, max) {
  if (s == null) return null;
  if (typeof s !== 'string') throw new HttpError(400, 'bad_text');
  const t = s.normalize('NFC').trim();
  if (t.length > max) throw new HttpError(400, 'text_too_long');
  return t || null;
}
