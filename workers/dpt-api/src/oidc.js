// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — đăng nhập bằng tài khoản Google, Microsoft, Yahoo (OpenID Connect, luồng mã ủy quyền).
// Sư chọn 30/11/2026, 23:01: ba hãng này + giữ liên kết qua email cho người dùng email khác (iCloud…).
// Apple chưa có vì cần thành viên Apple Developer trả phí.
//
// Dữ liệu: máy chủ CHỈ giữ bản băm HMAC của (hãng, mã định danh "sub" do hãng cấp) trong bảng identities.
// Không lưu email, tên hay ảnh từ hãng. Email do hãng trả về (nếu đã xác minh) chỉ dùng ngay lúc ấy để nối với
// một tài khoản cũ đã đăng ký bằng email, rồi bỏ đi.
// Chống giả mạo: state (một lần, 10 phút, lưu dạng băm), nonce trong ID token, PKCE (Google, Microsoft),
// kiểm chữ ký ID token bằng khoá công khai của hãng (JWKS), kiểm iss, aud, exp.

import { randomToken, sha256, hmac, HttpError } from './lib.js';

const enc = new TextEncoder();
const STATE_TTL_MS = 10 * 60 * 1000;

const BUILTIN = {
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    jwks: 'https://www.googleapis.com/oauth2/v3/certs',
    iss: (c) => c.iss === 'https://accounts.google.com' || c.iss === 'accounts.google.com',
    scope: 'openid email', pkce: true, basicAuth: false, extra: { prompt: 'select_account' },
  },
  microsoft: {
    // "common": cả tài khoản cá nhân (Outlook, Hotmail, MSN, Live) lẫn tài khoản cơ quan, trường học.
    auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    jwks: 'https://login.microsoftonline.com/common/discovery/v2.0/keys',
    iss: (c) => typeof c.tid === 'string' && /^[0-9a-f-]{36}$/.test(c.tid) && c.iss === `https://login.microsoftonline.com/${c.tid}/v2.0`,
    scope: 'openid email', pkce: true, basicAuth: false, extra: { prompt: 'select_account' },
  },
  facebook: {
    // Facebook không cấp ID token trên web: đổi code lấy access token rồi hỏi Graph API mã định danh (id).
    // Chỉ xin quyền public_profile; không xin email.
    kind: 'graph',
    auth: 'https://www.facebook.com/dialog/oauth',
    token: 'https://graph.facebook.com/v21.0/oauth/access_token',
    me: 'https://graph.facebook.com/v21.0/me',
    scope: 'public_profile', pkce: false, basicAuth: false, extra: {},
  },
  yahoo: {
    auth: 'https://api.login.yahoo.com/oauth2/request_auth',
    token: 'https://api.login.yahoo.com/oauth2/get_token',
    jwks: 'https://api.login.yahoo.com/openid/v1/certs',
    iss: (c) => c.iss === 'https://api.login.yahoo.com',
    scope: 'openid email', pkce: false, basicAuth: true, extra: {},
  },
};
const ENV_PREFIX = { google: 'GOOGLE', microsoft: 'MICROSOFT', yahoo: 'YAHOO', facebook: 'FACEBOOK', dev: 'DEV' };

// Hãng nào có đủ mã khách (biến công khai *_CLIENT_ID) và khoá bí mật (Secret *_CLIENT_SECRET) thì mới bật.
function providerConfig(env, name) {
  let p = BUILTIN[name];
  if (name === 'dev') {   // chỉ khi chạy thử cục bộ: máy chủ OIDC giả trong test/flow.mjs
    if (env.DEV_MODE !== '1' || !env.OIDC_DEV_BASE) return null;
    const b = env.OIDC_DEV_BASE;
    p = { auth: b + '/authorize', token: b + '/token', jwks: b + '/jwks', iss: (c) => c.iss === b,
      scope: 'openid email', pkce: true, basicAuth: false, extra: {} };
    return { ...p, name, clientId: 'dev-client', secret: 'dev-secret' };
  }
  if (name === 'devfb') {   // chạy thử cục bộ: Graph API giả
    if (env.DEV_MODE !== '1' || !env.OIDC_DEV_BASE) return null;
    const b = env.OIDC_DEV_BASE;
    return { kind: 'graph', auth: b + '/fb/dialog', token: b + '/fb/token', me: b + '/fb/me', scope: 'public_profile',
      pkce: false, basicAuth: false, extra: {}, name, clientId: 'dev-fb', secret: 'dev-fb-secret' };
  }
  if (!p) return null;
  const k = ENV_PREFIX[name];
  const clientId = env[k + '_CLIENT_ID'], secret = env[k + '_CLIENT_SECRET'];
  if (!clientId || !secret) return null;
  return { ...p, name, clientId, secret };
}

export function enabledProviders(env) {
  return ['google', 'microsoft', 'yahoo', 'facebook', 'dev', 'devfb'].filter(n => providerConfig(env, n));
}

function b64url(bytes) {
  let s = '';
  for (const x of new Uint8Array(bytes)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  const s = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

export function callbackUrl(env, name) {
  return `${env.SITE_ORIGIN}/api/dpt/oauth/callback/${name}`;
}

// Bước 1: tạo state, nonce, PKCE; trả địa chỉ trang đăng nhập của hãng. `extra` (ý định, tên hiển thị, lời mời)
// nằm trong D1 cùng state, không đi qua trình duyệt hay hãng.
// Trả { url, bind }: `bind` là mã ngẫu nhiên đưa vào cookie tạm của chính trình duyệt này; D1 chỉ giữ bản băm của nó.
export async function startAuth(env, name, extra, now) {
  const p = providerConfig(env, name);
  if (!p) throw new HttpError(400, 'provider_unavailable');
  const state = randomToken(), nonce = randomToken(), verifier = randomToken(48), bind = randomToken();
  await env.DB.prepare(
    `INSERT INTO oauth_states (state_hash, provider, nonce, verifier, intent, display_name, invite_code, created_at, expires_at, bind_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(await sha256(state), name, nonce, verifier, extra.intent, extra.display_name || null, extra.invite || null,
      now, now + STATE_TTL_MS, await sha256(bind)).run();
  const q = new URLSearchParams({
    response_type: 'code', client_id: p.clientId, redirect_uri: callbackUrl(env, name),
    scope: p.scope, state, ...(p.kind === 'graph' ? {} : { nonce }), ...p.extra,
  });
  if (p.pkce) {
    q.set('code_challenge', b64url(await crypto.subtle.digest('SHA-256', enc.encode(verifier))));
    q.set('code_challenge_method', 'S256');
  }
  return { url: `${p.auth}?${q}`, bind };
}

// Bước 2: hãng gửi người dùng về kèm code và state. Đổi code lấy ID token, kiểm tra kỹ, trả mã định danh.
// `bind` là giá trị cookie tạm của trình duyệt vừa quay về; phải khớp với trình duyệt đã bắt đầu lượt này.
export async function finishAuth(env, name, code, state, bind, now) {
  const p = providerConfig(env, name);
  if (!p) throw new HttpError(400, 'provider_unavailable');
  if (typeof code !== 'string' || !code || code.length > 2048) throw new HttpError(400, 'bad_code');
  if (typeof state !== 'string' || state.length < 20 || state.length > 100) throw new HttpError(400, 'bad_state');
  const st = await env.DB.prepare(
    'DELETE FROM oauth_states WHERE state_hash = ? AND provider = ? AND expires_at > ? RETURNING nonce, verifier, intent, display_name, invite_code, bind_hash')
    .bind(await sha256(state), name, now).first();
  if (!st) throw new HttpError(400, 'state_expired');
  // Dòng state đã bị xoá ở trên (dùng một lần) dù khớp hay không. Không có cookie hoặc không khớp: từ chối, như một lượt do người khác bắt đầu.
  if (!st.bind_hash || typeof bind !== 'string' || !bind || bind.length > 100 || st.bind_hash !== await sha256(bind)) throw new HttpError(400, 'state_mismatch');

  const form = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: callbackUrl(env, name) });
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' };
  if (p.basicAuth) headers.Authorization = 'Basic ' + btoa(`${p.clientId}:${p.secret}`);
  else { form.set('client_id', p.clientId); form.set('client_secret', p.secret); }
  if (p.pkce) form.set('code_verifier', st.verifier);
  // Facebook nhận mã đổi bằng GET (client_id, redirect_uri, client_secret, code), không có grant_type.
  let r;
  if (p.kind === 'graph') { form.delete('grant_type'); r = await fetch(`${p.token}?${form}`, { headers: { Accept: 'application/json' } }); }
  else r = await fetch(p.token, { method: 'POST', headers, body: form });
  const tok = await r.json().catch(() => ({}));
  // Ghi loại lỗi của hãng để chẩn đoán; chỉ ghi tên hãng, mã HTTP và mã lỗi của hãng, không ghi code, token, email hay IP.
  if (!r.ok) console.log('oauth_token_error', name, r.status, safeErr(tok));
  let claims;
  if (p.kind === 'graph') {
    if (!r.ok || typeof tok.access_token !== 'string') throw new HttpError(400, 'token_exchange_failed');
    claims = await graphMe(p, tok.access_token);
  } else {
    if (!r.ok || typeof tok.id_token !== 'string') throw new HttpError(400, 'token_exchange_failed');
    claims = await verifyIdToken(p, tok.id_token, st.nonce, now);
  }
  const idHash = await hmac(env.RATE_PEPPER, `oidc|${name}|${claims.sub}`);
  // Email chỉ dùng tạm để nối với tài khoản cũ đăng ký bằng email; không lưu.
  const email = claims.email_verified === true || claims.email_verified === 'true'
    ? String(claims.email || '').trim().toLowerCase() : '';
  return { idHash, email, intent: st.intent, display_name: st.display_name, invite: st.invite_code };
}

const jwksCache = new Map();   // trong một phiên chạy của Worker; hết hạn sau 1 giờ
async function getKeys(url, now) {
  const c = jwksCache.get(url);
  if (c && now - c.at < 3600000) return c.keys;
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(d.keys)) throw new HttpError(502, 'jwks_unavailable');
  jwksCache.set(url, { at: now, keys: d.keys });
  return d.keys;
}

export async function verifyIdToken(p, jwt, nonce, now) {
  const parts = jwt.split('.');
  if (parts.length !== 3) throw new HttpError(400, 'bad_id_token');
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  } catch { throw new HttpError(400, 'bad_id_token'); }
  const algs = { RS256: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, ES256: { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' } };
  const alg = algs[header.alg];
  if (!alg) throw new HttpError(400, 'bad_id_token_alg');
  let keys = await getKeys(p.jwks, now);
  let jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) { jwksCache.delete(p.jwks); keys = await getKeys(p.jwks, now); jwk = keys.find(k => k.kid === header.kid); }
  if (!jwk) throw new HttpError(400, 'unknown_key');
  const keyAlg = header.alg === 'RS256' ? { name: alg.name, hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' };
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, crv: jwk.crv, x: jwk.x, y: jwk.y },
    keyAlg, false, ['verify']);
  const sigAlg = header.alg === 'RS256' ? { name: alg.name } : { name: 'ECDSA', hash: 'SHA-256' };
  const valid = await crypto.subtle.verify(sigAlg, key, b64urlDecode(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
  if (!valid) throw new HttpError(400, 'bad_signature');
  const t = Math.floor(now / 1000);
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!p.iss(claims)) throw new HttpError(400, 'bad_issuer');
  if (!aud.includes(p.clientId)) throw new HttpError(400, 'bad_audience');
  if (typeof claims.exp !== 'number' || claims.exp < t - 60) throw new HttpError(400, 'id_token_expired');
  if (typeof claims.iat === 'number' && claims.iat > t + 300) throw new HttpError(400, 'bad_iat');
  if (claims.nonce !== nonce) throw new HttpError(400, 'bad_nonce');
  if (typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 255) throw new HttpError(400, 'bad_sub');
  return claims;
}

// Facebook: hỏi mã định danh của người vừa đăng nhập. appsecret_proof chứng minh lời hỏi đến từ máy chủ có khoá bí mật,
// nên access token lọt ra ngoài cũng không dùng được ở nơi khác. Mã chỉ dùng một lần ở đây, không lưu.
// Mã lỗi của hãng, cắt gọn: chỉ các trường mô tả loại lỗi (không có dữ liệu người dùng).
function safeErr(d) {
  const e = (d && typeof d.error === 'object') ? d.error : d || {};
  const pick = (v) => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 120) : '';
  return [pick(e.type), pick(e.code), pick(e.error_subcode), pick(typeof d?.error === 'string' ? d.error : ''), pick(e.message)].filter(Boolean).join(' | ');
}

async function graphMe(p, accessToken) {
  const key = await crypto.subtle.importKey('raw', enc.encode(p.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const proof = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(accessToken)))]
    .map(x => x.toString(16).padStart(2, '0')).join('');
  const q = new URLSearchParams({ fields: 'id', access_token: accessToken, appsecret_proof: proof });
  const r = await fetch(`${p.me}?${q}`, { headers: { Accept: 'application/json' } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) console.log('oauth_me_error', 'facebook', r.status, safeErr(d));
  if (!r.ok || typeof d.id !== 'string' || !/^[0-9]{1,40}$/.test(d.id)) throw new HttpError(400, 'bad_sub');
  return { sub: d.id };   // không có email: không nối với tài khoản email cũ
}

// ---------- Google một chạm tại chỗ (Google Identity Services, B2) ----------
// Hộp thoại xác nhận ngay trên trang kinh nhận từ Google một ID token (credential). Máy chủ: (1) cấp nonce mới cho mỗi lần
// mở hộp thoại, gắn với cookie tạm của chính trình duyệt đó; (2) nhận credential, kiểm chữ ký, iss, aud, hạn, nonce bằng
// verifyIdToken; nonce dùng một lần. Tái dùng bảng oauth_states (provider 'google_gis'), nên không cần bảng mới.
// Chỉ giữ mã định danh (băm) như luồng chuyển hướng; không lấy tên, ảnh của Google; email chỉ dùng tạm để nối tài khoản cũ.
export const GIS_PROVIDER = 'google_gis';
export function googleClientId(env) { const c = providerConfig(env, 'google'); return c ? c.clientId : null; }

export async function startGis(env, now) {
  const p = providerConfig(env, 'google');
  if (!p) throw new HttpError(400, 'provider_unavailable');
  const nonce = randomToken(), bind = randomToken();
  await env.DB.prepare(
    `INSERT INTO oauth_states (state_hash, provider, nonce, verifier, intent, created_at, expires_at, bind_hash)
     VALUES (?, ?, ?, '-', 'login', ?, ?, ?)`)
    .bind(await sha256(randomToken()), GIS_PROVIDER, nonce, now, now + STATE_TTL_MS, await sha256(bind)).run();
  return { nonce, bind, clientId: p.clientId };
}

export async function finishGis(env, credential, bind, now) {
  const p = providerConfig(env, 'google');
  if (!p) throw new HttpError(400, 'provider_unavailable');
  if (typeof credential !== 'string' || credential.length < 20 || credential.length > 4096) throw new HttpError(400, 'bad_id_token');
  if (typeof bind !== 'string' || !bind || bind.length > 100) throw new HttpError(400, 'state_mismatch');
  // Dùng một lần: dòng bị xoá dù credential sau đó đúng hay sai.
  const st = await env.DB.prepare(
    'DELETE FROM oauth_states WHERE bind_hash = ? AND provider = ? AND expires_at > ? RETURNING nonce')
    .bind(await sha256(bind), GIS_PROVIDER, now).first();
  if (!st) throw new HttpError(400, 'state_expired');
  const claims = await verifyIdToken(p, credential, st.nonce, now);
  const idHash = await hmac(env.RATE_PEPPER, `oidc|google|${claims.sub}`);   // cùng khoá với luồng chuyển hướng: một người, một tài khoản
  const email = claims.email_verified === true || claims.email_verified === 'true'
    ? String(claims.email || '').trim().toLowerCase() : '';
  return { idHash, email };
}
