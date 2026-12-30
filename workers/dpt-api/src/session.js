// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — phiên đăng nhập, thẻ "vào việc" và danh sách email bị chặn đăng ký lại.
// Tách khỏi index.js để index.js và inline-auth.js cùng dùng, không import vòng.
import { randomToken, sha256, hmac, sessionCookie } from './lib.js';
import { LIMITS } from './rules.js';

// Thẻ "vào việc" cho email (hoặc danh tính hãng) chưa có tài khoản (migration 0009, 0014).
export async function newStartToken(env, email, name, now, ttl) {
  const token = randomToken();
  await env.DB.prepare('INSERT INTO signup_tokens (token_hash, email, display_name, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(token), email, name || null, now, now + ttl).run();
  return token;
}

// Email bị chặn đăng ký lại (migration 0011): so bằng mã băm HMAC.
export const blockKey = (env, email) => hmac(env.RATE_PEPPER, 'block|' + email);
export async function isBlockedEmail(env, email) {
  return !!(await env.DB.prepare('SELECT 1 AS x FROM blocked_emails WHERE email_hash = ?').bind(await blockKey(env, email)).first());
}

export async function startSession(env, volunteerId, now) {
  const sid = randomToken();
  await env.DB.prepare('INSERT INTO sessions (id_hash, volunteer_id, created_at, expires_at, refreshed_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(sid), volunteerId, now, now + LIMITS.sessionTtlMs, now).run();
  return sessionCookie(sid, Math.floor(LIMITS.sessionTtlMs / 1000));
}
