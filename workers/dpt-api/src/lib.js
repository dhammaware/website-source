// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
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

// Thư HTML tối giản theo kiểu thư thông báo (Sư dặn 28/12/2026): nền trắng, không khung, không dải màu, không nút to,
// chỉ chữ, tiêu đề mục đậm, gạch đầu dòng và MỘT màu nhấn (cam đất dịu) cho liên kết. Không ảnh, không tải gì từ mạng.
// Bản chữ thường vẫn gửi kèm.
export const MAIL = { page: '#000000', ink: '#F2F2F2', muted: '#A8A8A8', accent: '#EAB052' };
export const escHtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const anchor = (href, label) => `<a class="ma" href="${href}" style="color:${MAIL.accent};text-decoration:underline">${label}</a>`;
// Thoát HTML rồi đổi địa chỉ web trong chữ thành liên kết (link mở trang, link tắt thông báo).
export const mailText = (x) => escHtml(x).replace(/https?:\/\/[^\s<]*[^\s<.,;:)]/g, (u) => anchor(u, u));

// Như mailText, thêm: con số và tên người tô màu nhấn, đậm. Tách địa chỉ web ra trước để không tô số nằm trong đó;
// số dính chữ hoặc dấu gạch chéo (K16, /dpt/dn1/) giữ nguyên.
const NUMBER = /(?<![\p{L}\d/])(\d+(?:[.,]\d+)*%?)(?![\p{L}\d])/gu;
const mark = (cls, x) => `<span class="${cls}" style="color:${MAIL.accent};font-weight:700">${x}</span>`;
const markNumbers = (x) => x.split(NUMBER).map((part, i) => (i % 2 ? mark('mn', part) : escHtml(part))).join('');
// Mỗi dòng chỉ tô tên ở chỗ đầu tiên (dòng nào cũng mở đầu bằng tên hoặc lời chào), tránh tô nhầm chữ trùng tên về sau.
function markNames(x, names) {
  const list = names.filter(Boolean).sort((a, b) => b.length - a.length).map((n) => String(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const hit = list.length ? new RegExp(`(?<![\\p{L}\\d])(?:${list.join('|')})(?![\\p{L}\\d])`, 'u').exec(x) : null;
  if (!hit) return markNumbers(x);
  return markNumbers(x.slice(0, hit.index)) + mark('mw', escHtml(hit[0])) + markNumbers(x.slice(hit.index + hit[0].length));
}
const mailRich = (x, names) => String(x).split(/(https?:\/\/[^\s<]*[^\s<.,;:)])/).map((part, i) => (i % 2 ? mailText(part) : markNames(part, names))).join('');

export const mailPara = (x, small = false, names = []) => `<p class="${small ? 'mm' : 'mt'}" style="margin:0 0 ${small ? 10 : 14}px;font-size:${small ? 14 : 16}px;line-height:1.6;word-break:break-word;overflow-wrap:anywhere;color:${small ? MAIL.muted : MAIL.ink}">${small ? mailText(x) : mailRich(x, names)}</p>`;
export const mailHeading = (x) => `<h2 class="mt" style="margin:24px 0 8px;font-size:16px;line-height:1.4;font-weight:700;color:${MAIL.ink}">${escHtml(x)}</h2>`;
export const mailList = (items, names = []) => `<ul class="mt" style="margin:0 0 14px;padding:0 0 0 20px;font-size:16px;line-height:1.6;color:${MAIL.ink}">${items.map((x) => `<li style="margin:0 0 4px;word-break:break-word;overflow-wrap:anywhere">${mailRich(x, names)}</li>`).join('')}</ul>`;
// Các con số chính, mỗi số một dòng: số lớn đứng trước, nhãn theo sau, để liếc qua là nắm tình hình.
export const mailFigures = (rows) => rows.map(({ value, label, note }) => `<p class="mt" style="margin:0 0 6px;font-size:16px;line-height:1.4;color:${MAIL.ink}"><span class="mf" style="color:${MAIL.accent};font-size:26px;font-weight:700">${escHtml(value)}</span> ${escHtml(label)}${note ? ` <span class="mm" style="font-size:14px;color:${MAIL.muted}">(${escHtml(note)})</span>` : ''}</p>`).join('');
export const figureText = (f) => `${f.value} ${f.label}${f.note ? ` (${f.note})` : ''}`;   // cùng dòng ấy ở bản chữ thường
export const mailLink = (href, label) => `<p style="margin:18px 0;font-size:16px;line-height:1.6">${anchor(escHtml(href), escHtml(label))}</p>`;

// Khung thư dùng chung. bodyHtml là HTML đã thoát sẵn (do hàm gọi dựng); foot là chữ thường.
// Một giao diện nền đen cho mọi máy: chữ sáng, liên kết và con số màu vàng hổ phách.
export function mailShell({ title, bodyHtml, foot = '', lang = 'vi' }) {
  const e = escHtml;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${e(title)}</title></head>
<body class="mp" style="margin:0;padding:0;background:${MAIL.page}"><div style="background:${MAIL.page};color:${MAIL.ink}"><div style="max-width:560px;margin:0 auto;padding:24px 20px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<p class="mm" style="margin:0 0 20px;font-size:14px;line-height:1.4;color:${MAIL.muted}">DhammaPāṭha</p>
<h1 class="mt" style="margin:0 0 16px;font-size:22px;line-height:1.35;color:${MAIL.ink}">${e(title)}</h1>
${bodyHtml}${foot ? `\n<div style="margin-top:28px">${mailPara(foot, true)}</div>` : ''}
</div></div></body></html>`;
}

// paras: các đoạn chữ thường (sẽ được thoát HTML); figures: số lớn kèm nhãn; items: gạch đầu dòng; link: { href, label }; foot: dòng nhỏ cuối thư; names: tên người cần tô màu.
export function mailHtml({ title, paras = [], figures = [], items = [], link, after = [], foot = '', names = [] }) {
  const bodyHtml = [...paras.map((x) => mailPara(x, false, names)), mailFigures(figures), items.length ? mailList(items, names) : '', link ? mailLink(link.href, link.label) : '',
    ...after.map((x) => mailPara(x, true))].filter(Boolean).join('\n');
  return mailShell({ title, bodyHtml, foot });
}

export function clip(s, max) {
  if (s == null) return null;
  if (typeof s !== 'string') throw new HttpError(400, 'bad_text');
  const t = s.normalize('NFC').trim();
  if (t.length > max) throw new HttpError(400, 'text_too_long');
  return t || null;
}
