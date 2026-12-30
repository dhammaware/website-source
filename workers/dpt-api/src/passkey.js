// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — đăng nhập bằng Passkey (B6 P2, Sư duyệt kế hoạch 17/12/2026; Chính sách mục 4 đã ghi trước khi có mã).
// Cổng bằng ngày PASSKEY_FROM (giờ Việt Nam): chưa đặt hoặc chưa tới ngày thì mọi route trả 404 'not_available', nên gộp
// mã này không đổi gì cho đến khi Sư đặt ngày. Chỉ lưu khoá công khai, mã nhận dạng khoá, lần dùng; không email, IP, tên thiết bị.
// Kiểm bằng @simplewebauthn/server (ghim một phiên bản): origin, rpIdHash, cờ UP (và UV), chữ ký; attestation "none".
// signCount chỉ ghi lại, không dùng để từ chối: khoá đồng bộ (iCloud, Google) luôn báo 0.
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { decodeCredentialPublicKey } from '@simplewebauthn/server/helpers';
import { sha256, hmac, HttpError, json, fail, clientIp, rateLimit } from './lib.js';
import { LIMITS } from './rules.js';
import { startSession } from './session.js';

const RP_NAME = 'DhammaPāṭha';
const enc = new TextEncoder();

export function passkeyFromMs(env) {
  const v = String(env.PASSKEY_FROM || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(v + 'T00:00:00+07:00');
  return Number.isFinite(t) ? t : null;   // ngày sai lịch ra NaN: coi như chưa đặt, cổng vẫn khoá
}
export function passkeyOpen(env, now) {
  const from = passkeyFromMs(env);
  return from != null && now >= from;
}
function requireOpen(env, now) { if (!passkeyOpen(env, now)) throw new HttpError(404, 'not_available'); }

const rpId = (env) => env.PASSKEY_RP_ID || 'dhammaware.org';
const origins = (env) => String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

// So hai chuỗi cùng độ dài theo kiểu hằng thời gian.
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const b64urlToBytes = (s) => {
  const t = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '='.repeat((4 - t.length % 4) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const bytesToB64url = (b) => {
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// Mã nhận dạng người dùng gửi cho thiết bị: mờ, không suy ra được số tài khoản nếu không có PEPPER.
async function userHandle(env, volunteerId) {
  return enc.encode((await hmac(env.RATE_PEPPER, 'passkey-user|' + volunteerId)).slice(0, 32));
}

// Mã thử: lưu bản băm của mã (không lưu mã), dùng một lần, hạn 5 phút.
async function saveChallenge(env, challenge, kind, volunteerId, now) {
  await env.DB.prepare('INSERT INTO webauthn_challenges (id, kind, volunteer_id, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(challenge), kind, volunteerId, now + LIMITS.passkeyChallengeTtlMs).run();
}
// Lấy mã thử từ clientDataJSON của phản hồi rồi tiêu thụ đúng một lần (một lệnh nguyên tử). Sai loại, hết hạn, đã dùng: null.
function challengeOf(response) {
  try {
    const cd = JSON.parse(new TextDecoder().decode(b64urlToBytes(response.response.clientDataJSON)));
    return typeof cd.challenge === 'string' && cd.challenge.length <= 128 ? cd.challenge : null;
  } catch { return null; }
}
async function useChallenge(env, challenge, kind, now) {
  if (!challenge) return null;
  return env.DB.prepare('DELETE FROM webauthn_challenges WHERE id = ? AND kind = ? AND expires_at > ? RETURNING volunteer_id')
    .bind(await sha256(challenge), kind, now).first();
}
const ipKey = async (env, ip) => hmac(env.RATE_PEPPER, 'passkey-ip|' + ip);
function checkResponse(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || r.id.length > 1400 || !r.response || typeof r.response !== 'object') throw new HttpError(400, 'passkey_failed');
}

// ---------- Đăng ký (cần đang đăng nhập) ----------
export async function registerOptions(request, env, me, now) {
  requireOpen(env, now);
  await rateLimit(env, 'passkey:opt:' + await ipKey(env, clientIp(request)), LIMITS.passkeyOptionsPerHourIp, 3600000, now);
  const have = await env.DB.prepare('SELECT cred_id, transports FROM passkeys WHERE volunteer_id = ?').bind(me.id).all();
  if (have.results.length >= LIMITS.passkeyMaxPerAccount) return fail(409, 'passkey_limit');
  const opts = await generateRegistrationOptions({
    rpName: RP_NAME, rpID: rpId(env),
    userName: me.display_name, userDisplayName: me.display_name,   // tên hiển thị vốn công khai, không có email
    userID: await userHandle(env, me.id),
    attestationType: 'none',
    excludeCredentials: have.results.map((p) => ({ id: p.cred_id, transports: p.transports ? p.transports.split(',') : undefined })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
    timeout: LIMITS.passkeyChallengeTtlMs,
  });
  await saveChallenge(env, opts.challenge, 'register', me.id, now);
  return json({ ok: true, options: opts });
}

export async function registerVerify(request, env, me, body, now) {
  requireOpen(env, now);
  await rateLimit(env, 'passkey:ver:' + await ipKey(env, clientIp(request)), LIMITS.passkeyVerifyPerHourIp, 3600000, now);
  const r = body.response; checkResponse(r);
  const challenge = challengeOf(r);
  const used = await useChallenge(env, challenge, 'register', now);
  if (!used || used.volunteer_id !== me.id) throw new HttpError(400, 'passkey_failed');   // mã của người khác hoặc đã dùng
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE volunteer_id = ?').bind(me.id).first()).n;
  if (n >= LIMITS.passkeyMaxPerAccount) return fail(409, 'passkey_limit');
  let v;
  try {
    v = await verifyRegistrationResponse({
      response: r, expectedChallenge: challenge, expectedOrigin: origins(env), expectedRPID: rpId(env),
      requireUserPresence: true, requireUserVerification: true,
    });
  } catch { throw new HttpError(400, 'passkey_failed'); }
  if (!v.verified || !v.registrationInfo) throw new HttpError(400, 'passkey_failed');
  const c = v.registrationInfo.credential;
  const ins = await env.DB.prepare(
    `INSERT OR IGNORE INTO passkeys (volunteer_id, cred_id, public_key, alg, sign_count, transports, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(me.id, c.id, bytesToB64url(c.publicKey), Number(decodeCredentialPublicKey(c.publicKey).get(3)), c.counter | 0,
      (Array.isArray(r.response.transports) ? r.response.transports : []).filter((t) => /^[a-z-]{2,12}$/.test(t)).slice(0, 6).join(','), now).run();
  if (!ins.meta.changes) return fail(409, 'passkey_exists');   // khoá này đã đăng ký (ở tài khoản này hoặc tài khoản khác)
  return json({ ok: true });
}

// ---------- Đăng nhập (không cần gõ email; khoá tìm thấy trên thiết bị) ----------
export async function loginOptions(request, env, now) {
  requireOpen(env, now);
  await rateLimit(env, 'passkey:opt:' + await ipKey(env, clientIp(request)), LIMITS.passkeyOptionsPerHourIp, 3600000, now);
  const opts = await generateAuthenticationOptions({ rpID: rpId(env), userVerification: 'preferred', timeout: LIMITS.passkeyChallengeTtlMs });
  await saveChallenge(env, opts.challenge, 'login', null, now);
  return json({ ok: true, options: opts });
}

export async function loginVerify(request, env, body, now) {
  requireOpen(env, now);
  await rateLimit(env, 'passkey:ver:' + await ipKey(env, clientIp(request)), LIMITS.passkeyVerifyPerHourIp, 3600000, now);
  const r = body.response; checkResponse(r);
  const challenge = challengeOf(r);
  const used = await useChallenge(env, challenge, 'login', now);
  const row = used && await env.DB.prepare(
    `SELECT p.id, p.cred_id, p.public_key, p.transports, p.volunteer_id, v.status FROM passkeys p JOIN volunteers v ON v.id = p.volunteer_id WHERE p.cred_id = ?`)
    .bind(r.id).first();
  // Mọi lỗi trước chữ ký trả cùng một mã: không ai dò được khoá nào có thật.
  if (!used || !row) throw new HttpError(400, 'passkey_failed');
  let v;
  try {
    v = await verifyAuthenticationResponse({
      response: r, expectedChallenge: challenge, expectedOrigin: origins(env), expectedRPID: rpId(env),
      // counter luôn 0: chỉ ghi lại, không dùng để từ chối (khoá đồng bộ luôn báo 0)
      credential: { id: row.cred_id, publicKey: b64urlToBytes(row.public_key), counter: 0, transports: row.transports ? row.transports.split(',') : undefined },
      requireUserVerification: true,
    });
  } catch { throw new HttpError(400, 'passkey_failed'); }
  if (!v.verified) throw new HttpError(400, 'passkey_failed');
  // Thiết bị gửi lại mã người dùng đã nhận lúc đăng ký: phải khớp tài khoản của khoá (nếu có gửi).
  if (r.response.userHandle && !safeEqual(r.response.userHandle, bytesToB64url(await userHandle(env, row.volunteer_id)))) throw new HttpError(400, 'passkey_failed');
  if (row.status === 'locked') throw new HttpError(403, 'locked');   // chỉ báo sau khi chữ ký đúng
  await env.DB.prepare('UPDATE passkeys SET sign_count = ?, last_used_at = ? WHERE id = ?').bind(v.authenticationInfo.newCounter | 0, now, row.id).run();
  return json({ ok: true, signed_in: true }, 200, { 'Set-Cookie': await startSession(env, row.volunteer_id, now) });
}

// ---------- Danh sách và xoá (của chính mình) ----------
export async function listPasskeys(env, me, now) {
  requireOpen(env, now);
  const rows = (await env.DB.prepare('SELECT id, transports, created_at, last_used_at FROM passkeys WHERE volunteer_id = ? ORDER BY id').bind(me.id).all()).results;
  return json({ ok: true, passkeys: rows.map((p) => ({ id: p.id, transports: p.transports ? p.transports.split(',') : [], created_at: p.created_at, last_used_at: p.last_used_at })) });
}
export async function removePasskey(env, me, body, now) {
  requireOpen(env, now);
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return fail(400, 'bad_request');
  const r = await env.DB.prepare('DELETE FROM passkeys WHERE id = ? AND volunteer_id = ?').bind(id, me.id).run();
  return r.meta.changes ? json({ ok: true }) : fail(404, 'not_found');
}
