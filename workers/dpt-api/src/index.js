// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaPāṭha — máy chủ nhỏ cho người góp sức (Cloudflare Worker + D1), chỉ chạy ở dhammaware.org/api/dpt/*.
// Đặc tả: `dhammapatha-xac-thuc-tinh-nguyen-vien-1.3`, kế hoạch `dhammapatha-ke-hoach-dang-ky-tinh-nguyen-vien-1.2`.
// Nguyên tắc: không mật khẩu; chỉ lưu tên hiển thị + email; không ai duyệt từng người đăng ký; người sửa không tự
// xác nhận bản sửa của mình; chỉ đính chính đã chấp nhận mới công khai; không ghi dữ liệu cá nhân ra nhật ký.

import {
  randomToken, sha256, hmac, HttpError, json, fail, readJson, checkOrigin, readCookie, readNamedCookie, sessionCookie, oauthBindCookie, OAUTH_BIND_COOKIE,
  clientIp, rateLimit, verifyTurnstile, sendMail, mailHtml, clip,
} from './lib.js';
import { checkDomain, domainTakesMail } from './email-mien.js';
import {
  LIMITS, dailyCap, vnDayStart, vnDayKey, checkDisplayName, checkEmail, k16, shouldPause,
  canInvite, selfSignupOpen, canReview, newcomerState, newPendingLimit, pickRecheck, DAY_MS, checkMisalign, parsePage, GHEP_LOI_DAY,
} from './rules.js';
import { enabledProviders, startAuth, finishAuth } from './oidc.js';
import { countAndPass, deviceSummary } from './dem-may.js';
import { myHistory } from './viec.js';
import { notifyDaily, unsubscribeRoute } from './notify.js';
import { startSession, newStartToken, blockKey, isBlockedEmail } from './session.js';
import { otpSend, otpVerify, gisNonce, gisToken, requireOpen, inlineOpen } from './inline-auth.js';
import { registerOptions, registerVerify, loginOptions, loginVerify, listPasskeys, removePasskey, passkeyOpen } from './passkey.js';
import { gop, cuaToi, hangCho, xet, daNhan, canReviewDict } from './tu-dien.js';
import KHO from './kho-kinh.json' with { type: 'json' };
import { REVIEWED_SQL } from './reviewed.js';
// Số hàng được giữ (accepted) để người góp sức được xem số chờ sửa và đã xong (Sư chọn 07/12/2026).
const KHO_NGUONG = 10;

const PREFIX = '/api/dpt';

export default {
  async fetch(request, env, ctx) {
    // Đếm máy dùng DhammaKey (latest.json, tải bộ cài): đếm xong trả tệp tĩnh như cũ (src/dem-may.js).
    const passed = countAndPass(request, env, ctx);
    if (passed) return passed;
    try {
      return await route(request, env, ctx);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.code);
      const code = logError(e);
      return fail(code === 'db_daily_limit' ? 503 : 500, code);
    }
  },
  async scheduled(event, env, ctx) {
    const now = Date.now();
    // Mỗi giờ: gửi thư "Mời vào việc" cho người đã gửi khung Liên hệ mà chưa có tài khoản (chỉ khi mở tự đăng ký).
    if (event.cron === env.MOI_CRON) return moiVaoViec(env, now);
    await housekeeping(env, now);
    await moiVaoViec(env, now);
    if (event.cron === env.DIGEST_CRON) await weeklyDigest(env, now);
    // Thư thông báo hằng ngày (Chính sách mục 4): lỗi ở đây không được làm hỏng việc định kỳ khác.
    if (event.cron === env.NOTIFY_CRON) { try { await notifyDaily(env, now); } catch (e) { logError(e); } }
  },
};

// Ghi lỗi bất ngờ (không ghi email, mã đăng nhập, IP) và trả mã lỗi cho trang. Riêng khi D1 hết hạn mức trong ngày
// của gói miễn phí (đặt lại lúc 00:00 UTC, 07:00 giờ Việt Nam) thì trả mã riêng để trang báo giờ thử lại.
function logError(e) {
  const msg = String((e && e.message) || '');
  console.log('loi', e && e.name, msg.slice(0, 200));
  return /D1_ERROR.*exceeded.*daily row (write|read) limit/i.test(msg) ? 'db_daily_limit' : 'server_error';
}

async function route(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(PREFIX + '/') && url.pathname !== PREFIX) return fail(404, 'not_found');
  const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';
  const method = request.method;
  const now = Date.now();
  const phase = (env.PHASE || 'A').toUpperCase();

  // Đọc công khai, không cần đăng nhập.
  if (method === 'GET' && path === '/health') return json({ ok: true, phase });
  if (method === 'GET' && path === '/corrections') return corrections(url, env);
  if (method === 'GET' && path === '/reviewed') return reviewed(env);
  if (method === 'GET' && path === '/tu-dien/da-nhan') return daNhan(url, env);
  if (method === 'GET' && path === '/kho-kinh') return khoKinh(request, env, now);
  if (method === 'GET' && path === '/me') {
    const me = await currentUser(request, env, now);
    return json({ ok: true, user: me ? publicMe(me, phase) : null, phase, signup_open: selfSignupOpen(phase),
      turnstile_site_key: env.TURNSTILE_SITE_KEY || '', providers: enabledProviders(env), inline_open: inlineOpen(env, now), passkey_open: passkeyOpen(env, now) });
  }
  // Hãng (Google, Microsoft, Yahoo) gửi người dùng quay về đây sau khi đăng nhập ở trang của hãng.
  let cb;
  if (method === 'GET' && (cb = path.match(/^\/oauth\/callback\/([a-z]+)$/))) return oauthCallback(request, env, url, cb[1], now, phase);

  // Tắt thư thông báo: GET hiện trang xác nhận một nút, POST mới tắt (cũng là đích của List-Unsubscribe-Post). Không cần Origin.
  if (path === '/notify/off' && (method === 'GET' || method === 'POST')) return unsubscribeRoute(request, env, url);

  if (method !== 'POST') return fail(405, 'method');
  checkOrigin(request, env);
  const body = await readJson(request);

  // Nút "Có giúp ích không?" (bài kinh, mục từ): ai cũng bấm được, không cần đăng nhập, chỉ cộng số đếm.
  if (path === '/helpful') return helpful(request, env, body, now);
  // Khung "Liên hệ để tham gia" (thư mời, Việc cần làm): ai cũng gửi được, có Turnstile và giới hạn số lần.
  if (path === '/lien-he') return lienHe(request, env, body, now);

  switch (path) {
    case '/login': return login(request, env, body, now);
    case '/auth': return auth(env, body, now);
    case '/signup': return signup(request, env, body, now, phase);
    case '/logout': return logout(request, env);
    case '/invite-check': return inviteCheck(env, body, now);
    case '/email-check': return emailCheck(request, env, body, now);
    case '/register': return register(request, env, body, now, phase);
    case '/oauth/start': return oauthStart(request, env, body, now, phase);
    // Xác thực tại chỗ (B2): chỉ mở khi tới ngày INLINE_AUTH_FROM (src/inline-auth.js).
    case '/otp/send': return otpSend(request, env, body, now, phase);
    case '/otp/verify': return otpVerify(request, env, body, now, phase);
    case '/gis/nonce': return gisNonce(request, env, now);
    case '/gis/token': return gisToken(request, env, body, now, phase);
    // Passkey (B6 P2): chỉ mở khi tới ngày PASSKEY_FROM (src/passkey.js).
    case '/passkey/login/options': return loginOptions(request, env, now);
    case '/passkey/login/verify': return loginVerify(request, env, body, now);
  }

  const me = await currentUser(request, env, now);
  if (!me) return fail(401, 'login_required');

  if (path === '/welcome/done') return welcomeDone(env, me, now);
  if (me.status !== 'active') return fail(403, me.status === 'trial' ? 'welcome_required' : 'paused');

  if (path === '/passkey/register/options') return registerOptions(request, env, me, now);
  if (path === '/passkey/register/verify') return registerVerify(request, env, me, body, now);
  if (path === '/passkey/list') return listPasskeys(env, me, now);
  if (path === '/passkey/remove') return removePasskey(env, me, body, now);
  if (path === '/stats') return myStats(env, me, now);
  if (path === '/progress') return myProgress(env, me);
  if (path === '/history') return myHistory(env, me, body, now);
  if (path === '/focus') return setFocus(env, me, body);
  if (path === '/invites') return createInvite(env, me, now, phase);
  if (path === '/invites/list') return listInvites(env, me, now);
  if (path === '/tasks/next') return nextTask(env, me, now, body.skip);
  if (path === '/tasks/claim-row') return claimRow(env, me, body, now);
  let m;
  if ((m = path.match(/^\/tasks\/(\d+)\/submit$/))) return submitTask(env, me, Number(m[1]), body, now);
  if ((m = path.match(/^\/tasks\/(\d+)\/release$/))) return releaseTask(env, me, Number(m[1]), now);
  if ((m = path.match(/^\/tasks\/(\d+)\/ghep-loi$/))) return ghepLoi(env, me, Number(m[1]), body, now);
  if (path === '/gop-y') return algoFeedback(env, me, body, now);
  if (path === '/reviews/next') return nextReview(env, me);
  // Góp bổ sung từ điển tên riêng (src/tu-dien.js).
  if (path === '/tu-dien/gop') return gop(env, me, body, now);
  if (path === '/tu-dien/cua-toi') return cuaToi(env, me, now);
  if (path === '/tu-dien/cho') return hangCho(env, me, body, now);
  if ((m = path.match(/^\/tu-dien\/(\d+)\/xet$/))) return xet(env, me, Number(m[1]), body, now);
  if ((m = path.match(/^\/reviews\/(\d+)$/))) return decideReview(env, me, Number(m[1]), body, now);

  if (me.role !== 'quan_tri') return fail(403, 'admin_only');
  if (path === '/admin/overview') return json({ ok: true, ...(await overview(env, now)) });
  if (path === '/admin/ghep-loi') return adminGhepLoi(env);
  if (path === '/admin/doubts') return adminDoubts(env);
  if (path === '/admin/algo-feedback') return adminAlgoFeedback(env);
  if ((m = path.match(/^\/admin\/ghep-loi\/(\d+)$/))) return adminGhepLoiXet(env, me, Number(m[1]), body, now);
  if ((m = path.match(/^\/admin\/volunteers\/(\d+)$/))) return adminVolunteer(env, me, Number(m[1]), body, now);
  if ((m = path.match(/^\/admin\/flags\/(\d+)\/resolve$/))) {
    await env.DB.prepare('UPDATE flags SET resolved_at = ? WHERE id = ? AND resolved_at IS NULL').bind(now, Number(m[1])).run();
    return json({ ok: true });
  }
  return fail(404, 'not_found');
}

// ---------- Khung "Liên hệ để tham gia" ----------
// Thay liên kết mailto (ứng dụng thư trên máy tính bắt thiết lập tài khoản, Yahoo Mail Android đọc sai mã):
// người gửi ghi tên hiển thị, email, đôi lời; máy chủ chuyển một thư tới contact@ (ô Trả lời là email người gửi)
// và lưu một bản trong `lien_he` phòng khi thư không tới. Không ghi email ra nhật ký.
export async function lienHe(request, env, body, now) {
  const ip = clientIp(request);
  await rateLimit(env, await hmac(env.RATE_PEPPER || '', 'lien-he:' + ip), 5, 3600 * 1000, now);
  const n = checkDisplayName(body.display_name);
  if (!n.ok) return fail(400, n.code);
  const e = checkEmail(body.email);
  if (!e.ok) return fail(400, e.code);
  const note = clip(body.note, 1000);
  const lang = body.lang === 'en' ? 'en' : 'vi';
  await verifyTurnstile(env, body.turnstile, ip);
  const row = await env.DB.prepare(
    'INSERT INTO lien_he (created_at, display_name, email, note, lang) VALUES (?, ?, ?, ?, ?) RETURNING id')
    .bind(now, n.name, e.email, note, lang).first();
  const text = [
    'Có người xin tham gia rà soát DhammaPāṭha (khung Liên hệ trên dhammaware.org).', '',
    `Tên hiển thị muốn dùng: ${n.name}`,
    `Email: ${e.email}`,
    `Ngôn ngữ trang: ${lang === 'en' ? 'tiếng Anh' : 'tiếng Việt'}`, '',
    'Đôi lời:', note || '(không ghi)', '',
    'Bấm Trả lời để viết thẳng cho người này.',
  ].join('\n');
  let mailed = false;
  try {
    const r = await sendMail(env, env.CONTACT_TO || 'contact@dhammaware.org', `Tham gia rà soát DhammaPāṭha: ${n.name}`, text, e.email);
    mailed = !!(r && (r.sent || r.dev));
  } catch (err) {
    console.log('lien_he_mail_failed', err && err.code);   // thư không tới vẫn còn bản lưu; không ghi email
  }
  if (mailed) await env.DB.prepare('UPDATE lien_he SET mailed = 1 WHERE id = ?').bind(row.id).run();
  // Mở tự đăng ký (PHASE "D"): gửi ngay thư mời vào việc cho chính người này, không chờ ai duyệt.
  // Thư không gửi được thì nói thật với người bấm (cron mỗi giờ sẽ thử lại), không báo "đã gửi" suông.
  let dev = null, invFailed = false;
  if (selfSignupOpen((env.PHASE || 'A').toUpperCase())) { const m = await moiVaoViec(env, now, e.email); dev = m.dev; invFailed = m.failed > 0; }
  return json({ ok: true, ...(invFailed ? { invite_failed: true } : {}), ...(dev ? { dev } : {}) });
}

// Thư "Mời vào việc" (Sư dặn 04/12/2026: "những người đã gửi đăng ký rồi thì tự động có hiệu lực"; "vào việc ngay
// sau quy trình kiểm tra thử và vượt qua bài kiểm"). Chỉ khi mở tự đăng ký. Mỗi email MỘT thư: bỏ qua email đã có
// tài khoản; gửi xong ghi invited_at cho mọi dòng của email ấy. Người vừa gửi khung Liên hệ (onlyEmail) thì luôn nhận
// thư ngay, kể cả đã có tài khoản (Sư dặn 04/12/2026: gửi email xong phải nhận lại liên kết, hiệu lực 7 ngày). Nút trong thư là thẻ vào
// việc (signup_tokens): bấm thì chọn tên rồi vào làm quen; KHÔNG phải mã mời (mã mời gắn người giới thiệu). Mỗi lần chạy tối đa 50 thư. Không ghi email ra nhật ký.
export async function moiVaoViec(env, now, onlyEmail) {
  if (!selfSignupOpen((env.PHASE || 'A').toUpperCase())) return { sent: 0 };
  let dev = null;   // chạy thử cục bộ: trả lại liên kết để kiểm thử
  const rows = (await env.DB.prepare(
    `SELECT l.email, MAX(l.display_name) AS display_name, MAX(l.lang) AS lang FROM lien_he l
      WHERE ${onlyEmail ? 'l.email = ?' : `l.invited_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM volunteers v WHERE v.email = l.email)`}
      GROUP BY l.email ORDER BY MIN(l.created_at) LIMIT 50`).bind(...(onlyEmail ? [onlyEmail] : [])).all()).results;
  let sent = 0, failed = 0;
  for (const r of rows) {
    // Nút trong thư mở thẳng bước chọn tên rồi vào làm quen, không phải đăng nhập lại (7 ngày, dùng một lần).
    const token = await newStartToken(env, r.email, r.display_name, now, LIMITS.moiTokenTtlMs);
    const link = `${env.SITE_ORIGIN}/dpt/contribute/#s=${token}`;
    const text = [
      `Kính gửi ${r.display_name},`, '',
      'Cảm ơn quý vị đã muốn cùng rà soát DhammaPāṭha. Bước đầu là làm quen ba hàng mẫu, không chấm điểm; chỗ nào bấm chưa đúng thì trang nhắc nhẹ để bấm lại. Xong ba hàng là đến hàng kinh thật, không phải chờ ai duyệt đơn.', '',
      `Khi thuận tiện, xin mở liên kết này để vào làm quen: ${link}`,
      `Tên hiển thị quý vị đã ghi (${r.display_name}) được điền sẵn, đổi được. Mười hàng kinh đầu tiên được người kiểm xem kỹ, để cùng giữ nhịp rà soát.`,
      'Liên kết dùng một lần, trong 7 ngày.', '',
      'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/',
      'Có điều cần hỏi, xin trả lời thư này.', '',
      '---', '',
      `The first step is three practice rows, with nothing scored: open ${link} when it suits you (single use, 7 days). After that come real sutta rows.`,
    ].join('\n');
    const html = mailHtml({
      title: 'Làm quen để cùng rà soát kinh',
      paras: [`Kính gửi ${r.display_name},`, 'Cảm ơn quý vị đã muốn cùng rà soát DhammaPāṭha. Bước đầu là làm quen ba hàng mẫu, không chấm điểm; xong là đến hàng kinh thật. Khi thuận tiện, xin bấm nút dưới đây.'],
      button: { href: link, label: 'Vào làm quen' },
      after: [`Tên hiển thị quý vị đã ghi (${r.display_name}) được điền sẵn, đổi được.`, 'Liên kết dùng một lần, trong 7 ngày. Có điều cần hỏi, xin trả lời thư này.', 'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/'],
      foot: 'The first step is three practice rows, with nothing scored; then come real sutta rows. Single use, 7 days.',
    });
    try {
      const m = await sendMail(env, r.email, 'DhammaPāṭha: vào làm quen / getting started', text, env.CONTACT_TO || 'contact@dhammaware.org', html);
      if (m.dev) dev = { link };
    } catch (err) {
      console.log('moi_vao_viec_failed', err && err.code);   // để lần sau; không ghi email
      failed++;
      continue;
    }
    await env.DB.prepare('UPDATE lien_he SET invited_at = ? WHERE email = ? AND invited_at IS NULL').bind(now, r.email).run();
    sent++;
  }
  return { sent, failed, dev };
}

// ---------- Nút "Có giúp ích không?" ----------
// Chỉ cộng một con số theo (trang, ngày). Không lưu người bấm. Trang nào được đếm thì phải là trang nội dung
// có thật trên dhammaware.org (bài kinh /dpt/<bài>/, mục từ /sadda/<id>/ hoặc /en/sadda/<id>/).
export const HELPFUL_PAGE = /^\/(?:dpt|sadda|en\/sadda)\/[a-z0-9][a-z0-9.\-]{0,40}\/$/;
async function helpful(request, env, body, now) {
  const page = typeof body.page === 'string' ? body.page : '';
  const vote = body.vote === 'yes' ? 'yes' : body.vote === 'no' ? 'no' : '';
  if (!HELPFUL_PAGE.test(page) || !vote) return fail(400, 'bad_input');
  await rateLimit(env, await hmac(env.RATE_PEPPER || '', 'helpful:' + clientIp(request)), 30, 3600 * 1000, now);
  const day = vnDayKey(now);
  await env.DB.prepare(
    `INSERT INTO helpful (page, day, ${vote}) VALUES (?, ?, 1)
     ON CONFLICT(page, day) DO UPDATE SET ${vote} = ${vote} + 1`).bind(page, day).run();
  return json({ ok: true });
}

async function helpfulSummary(env, now, days = 30) {
  const from = vnDayKey(now - days * DAY_MS);
  return (await env.DB.prepare(
    `SELECT page, SUM(yes) AS yes, SUM(no) AS no FROM helpful WHERE day > ?
      GROUP BY page ORDER BY (SUM(yes) + SUM(no)) DESC LIMIT 50`).bind(from).all()).results;
}

// ---------- Phiên đăng nhập ----------

// Số "chờ sửa", "đã xong" của kho kinh: chỉ quản trị, kiểm duyệt, hoặc người góp sức đang hoạt động đã giữ đủ KHO_NGUONG hàng.
// Khách chưa đăng nhập nhận 401; người chưa đủ điều kiện nhận locked kèm số hàng đã giữ.
async function khoKinh(request, env, now) {
  const me = await currentUser(request, env, now);
  if (!me) return fail(401, 'login_required');
  const active = me.status === 'active';
  const staff = active && (me.role === 'quan_tri' || me.role === 'kiem_duyet');
  const row = await env.DB.prepare("SELECT COUNT(DISTINCT task_id) AS n FROM submissions WHERE volunteer_id = ? AND status = 'accepted'")
    .bind(me.id).first();
  const have = (row && row.n) || 0;
  if (!staff && (!active || have < KHO_NGUONG)) return json({ ok: true, locked: true, need: KHO_NGUONG, have });
  return json({ ok: true, locked: false, total: KHO.total, pending: KHO.pending, done: KHO.done });
}

async function currentUser(request, env, now) {
  const raw = readCookie(request);
  if (!raw || raw.length > 100) return null;
  const idHash = await sha256(raw);
  const row = await env.DB.prepare(
    `SELECT s.id_hash, s.expires_at, s.refreshed_at, v.id, v.display_name, v.role, v.status, v.status_note, v.can_invite, v.focus_sutta,
            v.duyet_tu_dien, v.gop_tam_dung, v.newcomer, v.activated_at
       FROM sessions s JOIN volunteers v ON v.id = s.volunteer_id WHERE s.id_hash = ?`).bind(idHash).first();
  if (!row || row.expires_at < now || row.status === 'locked') return null;
  if (now - row.refreshed_at > LIMITS.sessionRefreshMs) {   // gia hạn khi đang dùng, tối đa một lần mỗi ngày
    await env.DB.prepare('UPDATE sessions SET expires_at = ?, refreshed_at = ? WHERE id_hash = ?')
      .bind(now + LIMITS.sessionTtlMs, now, idHash).run();
  }
  return row;
}

function publicMe(me, phase) {
  return { id: me.id, name: me.display_name, role: me.role, status: me.status,
    can_invite: !!me.can_invite && !me.newcomer && canInvite(me.role, phase), can_review: canReview(me.role, me.newcomer),
    can_dict: canReviewDict(me), gop_paused: !!me.gop_tam_dung };
}

async function login(request, env, body, now) {
  const ip = clientIp(request);
  await verifyTurnstile(env, body.turnstile, ip);
  const e = checkEmail(body.email);
  if (!e.ok) return fail(400, e.code);
  await rateLimit(env, 'login:ip:' + await hmac(env.RATE_PEPPER, vnDayKey(now) + '|' + ip), LIMITS.loginMailsPerHourIp, 3600000, now);
  await rateLimit(env, 'login:em:' + await hmac(env.RATE_PEPPER, e.email), LIMITS.loginMailsPerHourEmail, 3600000, now);
  const v = await env.DB.prepare("SELECT id, status FROM volunteers WHERE email = ?").bind(e.email).first();
  let dev = null;
  if (v && v.status !== 'locked') dev = await sendLoginLink(env, v.id, e.email, now);
  // Mở tự đăng ký: email chưa có tài khoản cũng nhận thư "Bấm để vào việc" (bấm thì chọn tên rồi vào làm quen).
  else if (!v && selfSignupOpen((env.PHASE || 'A').toUpperCase())) dev = await sendStartLink(env, e.email, null, now);
  // Trả lời giống nhau dù email có trong hệ thống hay không, để không ai dò được danh sách.
  return json({ ok: true, ...(dev ? { dev } : {}) });
}

// Thư đăng nhập (Sư dặn 04/12/2026: bấm là vào ngay, không cảm giác chờ). Người chưa làm quen xong (status 'trial') nhận
// thư "Vào làm quen"; người đang làm nhận thư đăng nhập. Cả hai có nút lớn.
async function sendLoginLink(env, volunteerId, email, now) {
  const v = await env.DB.prepare('SELECT status FROM volunteers WHERE id = ?').bind(volunteerId).first();
  const start = !v || v.status === 'trial';
  // Người chưa làm quen xong: liên kết vào việc dùng được 7 ngày. Người đang làm: liên kết đăng nhập 15 phút.
  const token = randomToken();
  await env.DB.prepare('INSERT INTO login_tokens (token_hash, volunteer_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), volunteerId, now + (start ? LIMITS.moiTokenTtlMs : LIMITS.loginTokenTtlMs)).run();
  const link = `${env.SITE_ORIGIN}/dpt/contribute/#t=${token}`;
  const hanVi = start ? 'dùng được trong 7 ngày' : 'hết hạn sau 15 phút';
  const hanEn = start ? 'valid for 7 days' : 'expires in 15 minutes';
  const subject = start ? 'DhammaPāṭha: vào làm quen / getting started' : 'DhammaPāṭha: liên kết đăng nhập / sign-in link';
  const vi = start
    ? ['Xin quý vị bấm liên kết dưới đây để vào làm quen ba hàng mẫu.', 'Phần làm quen không chấm điểm; xong là đến hàng kinh thật.']
    : ['Xin quý vị bấm liên kết dưới đây để đăng nhập và làm tiếp.'];
  const en = start
    ? 'Open the link to try three practice rows. Nothing is scored, and real sutta rows come next.'
    : 'Open the link to sign in and continue.';
  const text = [
    ...vi, '', link, '',
    `Liên kết dùng một lần, ${hanVi}. Nếu quý vị không yêu cầu, xin bỏ qua thư này.`, 'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/', '',
    '---', '', en, '', link, '',
    `Single use, ${hanEn}. If you did not ask for it, please ignore this email.`,
  ].join('\n');
  const html = mailHtml({
    title: start ? 'Làm quen để cùng rà soát kinh' : 'Đăng nhập DhammaPāṭha',
    paras: vi.map((x) => x.replace('bấm liên kết', 'bấm nút')),
    button: { href: link, label: start ? 'Vào làm quen' : 'Đăng nhập' },
    after: [`Liên kết dùng một lần, ${hanVi}. Nút không bấm được thì chép địa chỉ này vào trình duyệt:`, link, 'Nếu quý vị không yêu cầu, xin bỏ qua thư này.', 'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/'],
    foot: `${en} Single use, ${hanEn}.`,
  });
  const r = await sendMail(env, email, subject, text, undefined, html);
  return r.dev ? { link, subject } : null;
}

// ---------- Tên miền email có nhận thư được không ----------
async function emailCheck(request, env, body, now) {
  await rateLimit(env, 'mien:ip:' + await hmac(env.RATE_PEPPER || '', clientIp(request)), 60, 3600000, now);
  const d = checkDomain(body.domain);
  return json({ ok: true, nhan_thu: d ? await domainTakesMail(d) : false });
}

// ---------- Thẻ "vào việc" cho email chưa có tài khoản (migration 0009) ----------
async function sendStartLink(env, email, name, now) {
  if (await isBlockedEmail(env, email)) return null;   // không gửi thư; nơi gọi trả lời như thường để không ai dò được
  if (!name) {   // đã ghi tên ở khung Liên hệ thì điền sẵn
    const l = await env.DB.prepare('SELECT display_name FROM lien_he WHERE email = ? ORDER BY created_at DESC LIMIT 1').bind(email).first();
    name = l ? l.display_name : null;
  }
  const token = await newStartToken(env, email, name, now, LIMITS.moiTokenTtlMs);
  const link = `${env.SITE_ORIGIN}/dpt/contribute/#s=${token}`;
  const vi = ['Xin quý vị bấm liên kết dưới đây để chọn tên hiển thị và làm quen ba hàng mẫu.', 'Phần làm quen không chấm điểm; xong là đến hàng kinh thật.'];
  const en = 'Open the link to choose a display name and try three practice rows. Nothing is scored, and real sutta rows come next.';
  const text = [...vi, '', link, '', 'Liên kết dùng một lần, dùng được trong 7 ngày. Nếu quý vị không yêu cầu, xin bỏ qua thư này.', 'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/', '', '---', '', en, '', link, '',
    'Single use, valid for 7 days. If you did not ask for it, please ignore this email.'].join('\n');
  const html = mailHtml({
    title: 'Làm quen để cùng rà soát kinh', paras: vi.map((x) => x.replace('bấm liên kết', 'bấm nút')), button: { href: link, label: 'Vào làm quen' },
    after: ['Liên kết dùng một lần, dùng được trong 7 ngày. Nút không bấm được thì chép địa chỉ này vào trình duyệt:', link, 'Nếu quý vị không yêu cầu, xin bỏ qua thư này.', 'Hướng dẫn từng bước: https://dhammaware.org/dpt/guide/'],
    foot: en + ' Single use, valid for 7 days.',
  });
  const r = await sendMail(env, email, 'DhammaPāṭha: vào làm quen / getting started', text, undefined, html);
  return r.dev ? { link, subject: 'DhammaPāṭha: vào làm quen / getting started' } : null;
}

// Bấm liên kết #s=: lần đầu chưa có tên hoặc chưa đồng ý thì trả need_name (KHÔNG dùng mất mã) kèm tên gợi ý;
// có đủ thì tạo tài khoản chờ làm quen (trial), dùng mã, mở phiên. Email đã có tài khoản thì mở phiên luôn.
async function signup(request, env, body, now, phase) {
  if (typeof body.token !== 'string' || body.token.length < 20 || body.token.length > 100) return fail(400, 'bad_token');
  const h = await sha256(body.token);
  const t = await env.DB.prepare('SELECT email, display_name, id_hash, provider FROM signup_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?')
    .bind(h, now).first();
  if (!t) return fail(400, 'token_expired');
  const use = () => env.DB.prepare('UPDATE signup_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL RETURNING email').bind(now, h).first();
  // Thẻ từ nút hãng: nếu trong lúc điền tên, cách đăng nhập ấy đã có tài khoản (bấm hãng hai lần, hai thẻ) thì vào
  // tài khoản đó, không tạo thêm. Việc nối với tài khoản email cũ và chặn email đã làm lúc hãng gửi về.
  if (t.id_hash) {
    const linked = await env.DB.prepare(
      'SELECT v.id, v.status FROM identities i JOIN volunteers v ON v.id = i.volunteer_id WHERE i.id_hash = ?').bind(t.id_hash).first();
    if (linked) {
      if (linked.status === 'locked') return fail(403, 'locked');
      if (!(await use())) return fail(400, 'token_expired');
      return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, linked.id, now) });
    }
  }
  const old = t.email ? await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(t.email).first() : null;
  if (old) {
    if (old.status === 'locked') return fail(403, 'locked');
    if (!(await use())) return fail(400, 'token_expired');
    return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, old.id, now) });
  }
  if (t.email && await isBlockedEmail(env, t.email)) return fail(403, 'locked');
  if (!selfSignupOpen(phase)) return fail(403, 'invite_required');
  if (body.display_name == null || body.public_name_ack !== true) return json({ ok: true, need_name: true, name: t.display_name || '' });
  const n = checkDisplayName(body.display_name);
  if (!n.ok) return fail(400, n.code);
  const ip = clientIp(request);
  await rateLimit(env, 'reg:ip:' + await hmac(env.RATE_PEPPER, ip), LIMITS.registerPerHourIp, 3600000, now);
  if (!(await use())) return fail(400, 'token_expired');
  const extra = t.id_hash ? [(vid) => env.DB.prepare(
    'INSERT OR IGNORE INTO identities (id_hash, provider, volunteer_id, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)')
    .bind(t.id_hash, t.provider, vid, now, now)] : [];
  const v = await createVolunteer(env, { name: n.name, email: t.id_hash ? null : t.email, invite: null, ip, now, extra });
  return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, v.id, now) });
}

async function auth(env, body, now) {
  if (typeof body.token !== 'string' || body.token.length < 20 || body.token.length > 100) return fail(400, 'bad_token');
  const h = await sha256(body.token);
  const res = await env.DB.prepare(
    'UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING volunteer_id')
    .bind(now, h, now).first();
  if (!res) return fail(400, 'token_expired');
  const v = await env.DB.prepare('SELECT id, status FROM volunteers WHERE id = ?').bind(res.volunteer_id).first();
  if (!v || v.status === 'locked') return fail(403, 'locked');
  const sid = randomToken();
  await env.DB.prepare('INSERT INTO sessions (id_hash, volunteer_id, created_at, expires_at, refreshed_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(sid), v.id, now, now + LIMITS.sessionTtlMs, now).run();
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(sid, Math.floor(LIMITS.sessionTtlMs / 1000)) });
}

async function logout(request, env) {
  const raw = readCookie(request);
  if (raw) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(raw)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
}

// ---------- Đăng ký: thỉnh mời (cửa 1) và tự đăng ký (cửa 2) ----------

async function findInvite(env, code, now) {
  if (typeof code !== 'string' || code.length < 20 || code.length > 100) return null;
  return env.DB.prepare(
    `SELECT i.code_hash, i.created_by, v.display_name AS by_name, v.status AS by_status, v.can_invite
       FROM invites i JOIN volunteers v ON v.id = i.created_by
      WHERE i.code_hash = ? AND i.used_by IS NULL AND i.expires_at > ?`).bind(await sha256(code), now).first();
}

async function inviteCheck(env, body, now) {
  const inv = await findInvite(env, body.code, now);
  if (!inv || inv.by_status !== 'active') return json({ ok: true, valid: false });
  return json({ ok: true, valid: true, by: inv.by_name });
}

async function register(request, env, body, now, phase) {
  const ip = clientIp(request);
  await verifyTurnstile(env, body.turnstile, ip);
  const n = checkDisplayName(body.display_name);
  if (!n.ok) return fail(400, n.code);
  const e = checkEmail(body.email);
  if (!e.ok) return fail(400, e.code);
  if (body.public_name_ack !== true) return fail(400, 'ack_required');   // đã đọc: tên hiển thị sẽ công khai
  await rateLimit(env, 'reg:ip:' + await hmac(env.RATE_PEPPER, ip), LIMITS.registerPerHourIp, 3600000, now);

  let invite = null;
  if (body.invite) {
    invite = await findInvite(env, body.invite, now);
    if (!invite || invite.by_status !== 'active') return fail(400, 'invite_invalid');
  } else if (!selfSignupOpen(phase)) {
    return fail(403, 'invite_required');
  }

  const existing = await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(e.email).first();
  if (existing) {
    // Đã có tài khoản: không dùng lời mời, chỉ gửi lại link đăng nhập (trả lời giống trường hợp mới).
    let dev = null;
    if (existing.status !== 'locked') dev = await sendLoginLink(env, existing.id, e.email, now);
    return json({ ok: true, ...(dev ? { dev } : {}) });
  }

  if (await isBlockedEmail(env, e.email)) return json({ ok: true });
  const v = await createVolunteer(env, { name: n.name, email: e.email, invite, ip, now });
  const dev = await sendLoginLink(env, v.id, e.email, now);
  return json({ ok: true, ...(dev ? { dev } : {}) });
}

// ---------- Đăng nhập bằng Google, Microsoft, Yahoo ----------
// Ý định "register": người dùng đã điền tên hiển thị, đánh dấu đồng ý tên công khai (và mã mời nếu có) TRƯỚC khi
// sang trang của hãng; những thứ ấy nằm trong D1 cùng state. Hãng chỉ xác nhận "đây là một tài khoản thật".
async function oauthStart(request, env, body, now, phase) {
  const provider = typeof body.provider === 'string' ? body.provider : '';
  const intent = body.intent === 'register' ? 'register' : 'login';
  const ip = clientIp(request);
  await rateLimit(env, 'oauth:ip:' + await hmac(env.RATE_PEPPER, ip), LIMITS.oauthStartsPerHourIp, 3600000, now);
  const extra = { intent };
  if (intent === 'register') {
    const n = checkDisplayName(body.display_name);
    if (!n.ok) return fail(400, n.code);
    if (body.public_name_ack !== true) return fail(400, 'ack_required');
    if (body.invite) {
      const inv = await findInvite(env, body.invite, now);
      if (!inv || inv.by_status !== 'active') return fail(400, 'invite_invalid');
      extra.invite = inv.code_hash;
    } else if (!selfSignupOpen(phase)) {
      return fail(403, 'invite_required');
    }
    extra.display_name = n.name;
  }
  const started = await startAuth(env, provider, extra, now);
  return json({ ok: true, url: started.url }, 200, { 'Set-Cookie': oauthBindCookie(started.bind) });
}

function backToPage(env, err, cookie) {
  const headers = { Location: `${env.SITE_ORIGIN}/dpt/contribute/${err ? '#loi=' + encodeURIComponent(err) : ''}`,
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  if (cookie) headers['Set-Cookie'] = cookie;
  return new Response(null, { status: 303, headers });
}

// Đây là trang trình duyệt mở thẳng (không phải lời gọi từ mã), nên lỗi nào cũng đưa về trang /dpt/contribute/
// kèm mã lỗi để trang báo bằng tiếng Việt hoặc Anh, không để người dùng thấy màn hình JSON.
async function oauthCallback(request, env, url, provider, now, phase) {
  let res;
  try {
    res = await oauthFinish(request, env, url, provider, now, phase);
  } catch (e) {
    res = backToPage(env, e instanceof HttpError ? e.code : logError(e));
  }
  // Cookie tạm đã hết việc: xoá ngay, dù đăng nhập thành công hay lỗi. Response.redirect có tiêu đề không sửa được nên dựng lại.
  const headers = new Headers(res.headers);
  headers.append('Set-Cookie', oauthBindCookie('', 0));
  return new Response(null, { status: res.status, headers });
}

async function oauthFinish(request, env, url, provider, now, phase) {
  // Người dùng bấm "Huỷ" ở trang của hãng: quay về, không báo lỗi to.
  if (url.searchParams.get('error')) return backToPage(env, 'huy');
  const r = await finishAuth(env, provider, url.searchParams.get('code'), url.searchParams.get('state'),
    readNamedCookie(request, OAUTH_BIND_COOKIE), now);
  const linkIdentity = (vid) => env.DB.prepare(
    'INSERT OR IGNORE INTO identities (id_hash, provider, volunteer_id, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)')
    .bind(r.idHash, provider, vid, now, now);

  // 1. Đã có cách đăng nhập này: vào luôn.
  const known = await env.DB.prepare(
    'SELECT v.id, v.status FROM identities i JOIN volunteers v ON v.id = i.volunteer_id WHERE i.id_hash = ?').bind(r.idHash).first();
  if (known) {
    if (known.status === 'locked') return backToPage(env, 'locked');
    await env.DB.prepare('UPDATE identities SET last_used_at = ? WHERE id_hash = ?').bind(now, r.idHash).run();
    return backToPage(env, null, await startSession(env, known.id, now));
  }
  // 2. Tài khoản cũ đăng ký bằng email trùng với email đã xác minh của hãng: nối vào, rồi vào.
  if (r.email) {
    const old = await env.DB.prepare('SELECT id, status FROM volunteers WHERE email = ?').bind(r.email).first();
    if (old) {
      if (old.status === 'locked') return backToPage(env, 'locked');
      await linkIdentity(old.id).run();
      return backToPage(env, null, await startSession(env, old.id, now));
    }
  }
  // 3. Chưa có tài khoản.
  if (r.email && await isBlockedEmail(env, r.email)) return backToPage(env, 'locked');
  if (r.intent !== 'register') {
    // Chưa có tài khoản và chưa điền tên: giữ danh tính đã xác minh (bản băm) trong một thẻ vào việc, trang hỏi tên rồi
    // vào tiếp. KHÔNG ghi email của hãng vào thẻ (Chính sách: không lưu email từ hãng); cột email để chuỗi rỗng.
    if (!selfSignupOpen(phase)) return backToPage(env, 'chua_co_tai_khoan');
    const tok = randomToken();
    await env.DB.prepare('INSERT INTO signup_tokens (token_hash, email, display_name, created_at, expires_at, id_hash, provider) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(await sha256(tok), '', null, now, now + LIMITS.signupTokenTtlMs, r.idHash, provider).run();
    return Response.redirect(`${env.SITE_ORIGIN}/dpt/contribute/#s=${tok}`, 303);
  }
  let invite = null;
  if (r.invite) {
    invite = await env.DB.prepare(
      `SELECT i.code_hash, i.created_by, v.status AS by_status FROM invites i JOIN volunteers v ON v.id = i.created_by
        WHERE i.code_hash = ? AND i.used_by IS NULL AND i.expires_at > ?`).bind(r.invite, now).first();
    if (!invite || invite.by_status !== 'active') return backToPage(env, 'invite_invalid');
  } else if (!selfSignupOpen(phase)) {
    return backToPage(env, 'invite_required');
  }
  const ip = clientIp(request);
  await rateLimit(env, 'reg:ip:' + await hmac(env.RATE_PEPPER, ip), LIMITS.registerPerHourIp, 3600000, now);
  const v = await createVolunteer(env, { name: r.display_name, email: null, invite, ip, now, extra: [linkIdentity] });
  return backToPage(env, null, await startSession(env, v.id, now));
}

// Tạo tài khoản mới (dùng chung cho đăng ký bằng email và bằng tài khoản Google, Microsoft, Yahoo).
async function createVolunteer(env, { name, email, invite, ip, now, extra = [] }) {
  // Nhiều tài khoản mới cùng một IP trong một ngày: tài khoản thứ ba trở đi tạm dừng, báo Quản trị.
  const dayKey = 'regday:' + await hmac(env.RATE_PEPPER, vnDayKey(now) + '|' + ip);
  const sameIp = await env.DB.prepare('SELECT COUNT(*) AS n FROM rate_events WHERE key = ?').bind(dayKey).first();
  const tooMany = (sameIp?.n || 0) + 1 >= LIMITS.sameIpSignupsPerDay;
  // Ai mới cũng làm quen ba hàng trước, kể cả người được mời (Sư chốt 13/12/2026). Khi cổng rà soát tại chỗ đã mở
  // (INLINE_AUTH_FROM, B5 17/12/2026) thì không còn ba hàng mẫu: người mới vào thẳng 'active' với newcomer = 1 và làm trên hàng thật.
  const direct = !tooMany && inlineOpen(env, now);
  const status = tooMany ? 'paused' : direct ? 'active' : 'trial';

  const v = await env.DB.prepare(
    `INSERT INTO volunteers (display_name, email, role, status, invited_by, status_note, created_at, activated_at, newcomer)
     VALUES (?, ?, 'ra_soat', ?, ?, ?, ?, ?, ?) RETURNING id`)
    .bind(name, email, status, invite ? invite.created_by : null, tooMany ? 'nhieu_tai_khoan_cung_ip' : null, now, direct ? now : null, direct ? 1 : 0).first();
  const stmts = [env.DB.prepare('INSERT INTO rate_events (key, at) VALUES (?, ?)').bind(dayKey, now)];
  if (invite) {
    stmts.push(env.DB.prepare('UPDATE invites SET used_by = ?, used_at = ? WHERE code_hash = ? AND used_by IS NULL')
      .bind(v.id, now, invite.code_hash));
  }
  if (tooMany) {
    stmts.push(env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'nhieu_tai_khoan_cung_ip', ?, ?)")
      .bind(v.id, `Tài khoản mới thứ ${(sameIp?.n || 0) + 1} từ cùng một địa chỉ trong ngày ${vnDayKey(now)}`, now));
  }
  stmts.push(...extra.map(f => f(v.id)));
  await env.DB.batch(stmts);
  return v;
}

async function createInvite(env, me, now, phase) {
  if (!canInvite(me.role, phase) || me.newcomer) return fail(403, 'invite_not_allowed');
  if (!me.can_invite) return fail(403, 'invite_paused');
  if (me.role !== 'quan_tri') {
    const used = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM invites i
        WHERE i.created_by = ? AND (
          (i.used_by IS NULL AND i.expires_at > ?) OR
          (i.used_by IS NOT NULL AND (SELECT COUNT(*) FROM submissions s WHERE s.volunteer_id = i.used_by AND s.status = 'accepted') < ?))`)
      .bind(me.id, now, LIMITS.inviteReleaseKept).first();
    if ((used?.n || 0) >= LIMITS.inviteQuotaReviewer) return fail(403, 'invite_quota');
  }
  const code = randomToken();
  await env.DB.prepare('INSERT INTO invites (code_hash, created_by, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(code), me.id, now, now + LIMITS.inviteTtlMs).run();
  return json({ ok: true, link: `${env.SITE_ORIGIN}/dpt/contribute/#moi=${code}`, expires_at: now + LIMITS.inviteTtlMs });
}

async function listInvites(env, me, now) {
  const r = await env.DB.prepare(
    `SELECT i.created_at, i.expires_at, i.used_at, v.display_name AS used_by_name
       FROM invites i LEFT JOIN volunteers v ON v.id = i.used_by WHERE i.created_by = ? ORDER BY i.created_at DESC LIMIT 50`)
    .bind(me.id).all();
  return json({ ok: true, invites: r.results.map(x => ({ ...x, expired: !x.used_at && x.expires_at < now })) });
}

// ---------- Làm quen (thay bài thử, Sư chốt 13/12/2026) ----------
// Ba hàng làm quen nằm ngay trên trang và không gửi gì về máy chủ; trang chỉ báo đã xong. Không có đậu rớt: chất lượng
// giữ ở đầu ra (mọi hàng đều có người kiểm; người mới tối đa 10 hàng chờ; xem rules.js).
async function welcomeDone(env, me, now) {
  if (me.status === 'active') return json({ ok: true });
  if (me.status !== 'trial') return fail(403, 'paused');
  await env.DB.prepare(
    `UPDATE volunteers SET status = 'active', status_note = NULL, activated_at = ?,
            newcomer = CASE WHEN role = 'quan_tri' THEN 0 ELSE 1 END WHERE id = ? AND status = 'trial'`).bind(now, me.id).run();
  return json({ ok: true });
}

// ---------- Hàng việc ----------

async function keptCount(env, id) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ? AND status = 'accepted'").bind(id).first();
  return r?.n || 0;
}
async function todayCount(env, id, now) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ? AND created_at >= ?')
    .bind(id, vnDayStart(now)).first();
  return r?.n || 0;
}
// Người mới: số hàng đang chờ người xem (bản đã gửi và báo ghép lệch chưa xử lý). Đủ 10 thì tạm chưa phát thêm.
const WAITING_SQL = `((SELECT COUNT(*) FROM submissions WHERE volunteer_id = ? AND status = 'pending')
  + (SELECT COUNT(*) FROM ghep_loi WHERE volunteer_id = ? AND trang_thai = 'cho'))`;
// Trần hàng chờ hiện hành của người mới (10, hoặc 5 khi tỷ lệ giữ lại thấp; xem rules.js newPendingLimit).
async function newcomerLimit(env, me) {
  const r = await env.DB.prepare(
    `SELECT status FROM submissions WHERE volunteer_id = ? AND status IN ('accepted','returned') AND created_at >= ?
      ORDER BY reviewed_at DESC LIMIT ?`).bind(me.id, me.activated_at || 0, LIMITS.newThrottleWindow).all();
  return newPendingLimit(r.results.map(x => x.status === 'accepted'));
}
async function newcomerFull(env, me) {
  if (!me.newcomer) return false;
  const r = await env.DB.prepare(`SELECT ${WAITING_SQL} AS n`).bind(me.id, me.id).first();
  return (r?.n || 0) >= await newcomerLimit(env, me);
}
// Người mới chạm trần hàng chờ: trả 429 kèm số hàng đang chờ và trần hiện hành, để trang nói đúng con số thay vì "10" cố định.
async function newcomerWaitFail(env, me) {
  const r = await env.DB.prepare(`SELECT ${WAITING_SQL} AS n`).bind(me.id, me.id).first();
  return json({ ok: false, error: 'newcomer_wait', waiting: r?.n || 0, limit: await newcomerLimit(env, me) }, 429);
}
// Hàng máy còn nghi (chữ gạch sóng) có priority trên mức này; hàng máy đã sửa ở dưới (tools/dpt_tasks.py: 400 và 350).
const DOUBT_PRIORITY = 350 * 1e8;

async function myStats(env, me, now) {
  const kept = await keptCount(env, me.id);
  const today = await todayCount(env, me.id, now);
  const cap = dailyCap(kept);
  const pending = await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ? AND status = 'pending'").bind(me.id).first();
  const reviewed = await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ? AND status IN ('accepted','returned')").bind(me.id).first();
  return json({ ok: true, kept, today, cap: cap === Infinity ? null : cap, pending: pending?.n || 0, reviewed: reviewed?.n || 0 });
}

function taskView(t) {
  return { id: t.id, sutta: t.sutta, row_no: t.row_no, row: t.row_label, kind: t.kind, pali: t.pali, vi: t.vi, note: t.machine_note,
    claim_expires: t.claim_expires };
}

async function nextTask(env, me, now, skipRaw) {
  // Các việc người này vừa bấm "Để người khác xem" trong phiên trình duyệt (tối đa 50), để không nhận lại ngay.
  const skip = Array.isArray(skipRaw) ? skipRaw.filter(Number.isInteger).slice(0, 50) : [];
  const skipSql = skip.length ? ` AND id NOT IN (${skip.map(() => '?').join(',')})` : '';
  // Hàng đã báo ghép lệch (đang chờ hoặc đã nhận) không hiện cho ai; hàng người này báo thì không hiện lại cho người ấy.
  const ghepSql = " AND id NOT IN (SELECT task_id FROM ghep_loi WHERE volunteer_id = ? OR trang_thai IN ('cho','nhan'))";
  if (await newcomerFull(env, me)) {
    await env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE claimed_by = ? AND status = 'claimed'")
      .bind(now, me.id).run();
    return newcomerWaitFail(env, me);
  }
  const held = await env.DB.prepare("SELECT * FROM tasks WHERE status = 'claimed' AND claimed_by = ? AND claim_expires > ? LIMIT 1")
    .bind(me.id, now).first();
  if (held) return json({ ok: true, task: taskView(held) });
  const kept = await keptCount(env, me.id);
  if (await todayCount(env, me.id, now) >= dailyCap(kept)) return fail(429, 'daily_cap');
  // Bài đang làm: lần lượt từng hàng của bài ấy, từ trên xuống. Bài đã hết hàng thì theo thứ tự chung.
  let focus = me.focus_sutta || null;
  // Người mới: hàng ngắn, rõ ra trước, và cứ 3 hàng có 1 hàng máy còn nghi, để bấm "đồng ý" cho mọi hàng thì không qua.
  let mix = null;
  if (me.newcomer) {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM submissions WHERE volunteer_id = ?').bind(me.id).first();
    mix = (r?.n || 0) % LIMITS.newDoubtEvery === LIMITS.newDoubtEvery - 1 ? 'priority > ?' : 'priority <= ?';
  }
  for (let tries = 0; tries < 3; tries++) {
    const where = `kind = 'chinh_ta' AND (status = 'open' OR (status = 'claimed' AND claim_expires < ?))
          AND id NOT IN (SELECT task_id FROM submissions WHERE volunteer_id = ?)${ghepSql}${skipSql}`;
    let cands = focus ? await env.DB.prepare(`SELECT id FROM tasks WHERE sutta = ? AND ${where} ORDER BY row_no LIMIT 5`)
      .bind(focus, now, me.id, me.id, ...skip).all() : null;
    if (!cands || !cands.results.length) {
      focus = null;
      cands = mix ? await env.DB.prepare(`SELECT id FROM tasks WHERE ${where} AND ${mix} ORDER BY ease DESC, priority DESC, id LIMIT 5`)
        .bind(now, me.id, me.id, ...skip, DOUBT_PRIORITY).all() : null;
      if (!cands || !cands.results.length)
        cands = await env.DB.prepare(`SELECT id FROM tasks WHERE ${where} ORDER BY ease DESC, priority DESC, id LIMIT 5`).bind(now, me.id, me.id, ...skip).all();
    }
    if (!cands.results.length) return json({ ok: true, task: null });
    for (const c of cands.results) {
      const t = await env.DB.prepare(
        `UPDATE tasks SET status = 'claimed', claimed_by = ?, claim_expires = ?, updated_at = ?
          WHERE id = ? AND (status = 'open' OR (status = 'claimed' AND claim_expires < ?)) RETURNING *`)
        .bind(me.id, now + LIMITS.claimTtlMs, now, c.id, now).first();
      if (t) return json({ ok: true, task: taskView(t) });
    }
  }
  return fail(409, 'busy');
}


// Nhận đúng một hàng theo (bài, số đoạn) khi người dùng bắt đầu sửa trên trang kinh (B2). Dùng lại nguyên cơ chế giữ chỗ
// 30 phút, trần hàng chờ của người mới và trần việc mỗi ngày như /tasks/next; chỉ hàng loại chinh_ta có trong tasks.
// Mã lỗi rõ để trang báo nhẹ: row_not_found, row_ambiguous, row_taken, row_done, row_flagged, already_submitted.
async function claimRow(env, me, body, now) {
  requireOpen(env, now);   // cùng cổng INLINE_AUTH_FROM với /otp/* và /gis/*: chưa tới ngày thì 404, chưa ai gọi được
  const sutta = typeof body.sutta === 'string' ? body.sutta : '';
  const label = typeof body.row_label === 'string' ? body.row_label.normalize('NFC').trim() : '';
  if (!SUTTA_ID.test(sutta) || !label || label.length > 40) return fail(400, 'bad_row');
  let rows = (await env.DB.prepare("SELECT * FROM tasks WHERE sutta = ? AND row_label = ? AND kind = 'chinh_ta' ORDER BY row_no").bind(sutta, label).all()).results;
  if (rows.length > 1 && Number.isInteger(body.row_no)) rows = rows.filter(r => r.row_no === body.row_no);
  if (!rows.length) return fail(404, 'row_not_found');
  if (rows.length > 1) return fail(409, 'row_ambiguous');
  const t = rows[0];
  if (await env.DB.prepare('SELECT 1 AS x FROM submissions WHERE task_id = ? AND volunteer_id = ?').bind(t.id, me.id).first()) return fail(409, 'already_submitted');
  if (await env.DB.prepare("SELECT 1 AS x FROM ghep_loi WHERE task_id = ? AND trang_thai IN ('cho','nhan')").bind(t.id).first()) return fail(409, 'row_flagged');
  if (t.status === 'submitted' || t.status === 'done') return fail(409, 'row_done');
  const live = t.status === 'claimed' && t.claim_expires > now;
  if (live && t.claimed_by !== me.id) return fail(409, 'row_taken');
  if (!live || t.claimed_by !== me.id) {   // hàng này chưa phải của mình: áp trần như khi xin hàng mới
    if (await newcomerFull(env, me)) return newcomerWaitFail(env, me);
    if (await todayCount(env, me.id, now) >= dailyCap(await keptCount(env, me.id))) return fail(429, 'daily_cap');
  }
  const got = await env.DB.prepare(
    `UPDATE tasks SET status = 'claimed', claimed_by = ?, claim_expires = ?, updated_at = ?
      WHERE id = ? AND (status = 'open' OR (status = 'claimed' AND (claim_expires <= ? OR claimed_by = ?))) RETURNING *`)
    .bind(me.id, now + LIMITS.claimTtlMs, now, t.id, now, me.id).first();
  if (!got) return fail(409, 'row_taken');
  // Mỗi người giữ một hàng tại một lúc (như /tasks/next): nhả hàng khác đang giữ.
  await env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE claimed_by = ? AND status = 'claimed' AND id != ?")
    .bind(now, me.id, t.id).run();
  return json({ ok: true, task: taskView(got) });
}

// ---------- Bài đang làm và tiến độ (Sư chọn 02/12/2026, 07:44) ----------
const SUTTA_ID = /^[a-z]{2,4}[0-9][0-9.\-]{0,12}$/;
async function suttaProgress(env, sutta, meId) {
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
            SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS pending,
            MIN(CASE WHEN status != 'done' AND status != 'submitted'
                      AND id NOT IN (SELECT task_id FROM submissions WHERE volunteer_id = ?) THEN row_no END) AS next_no
       FROM tasks WHERE sutta = ?`).bind(meId, sutta).first();
  if (!r || !r.total) return null;
  const next = r.next_no ? await env.DB.prepare('SELECT row_label FROM tasks WHERE sutta = ? AND row_no = ?').bind(sutta, r.next_no).first() : null;
  return { sutta, total: r.total, done: r.done || 0, pending: r.pending || 0, next_row: next ? next.row_label : null, next_no: r.next_no || null };
}
async function myProgress(env, me) {
  // Các bài người này đã gửi (mới nhất trước), kèm số hàng của mình; chỉ đọc, không ghi.
  const mine = (await env.DB.prepare(
    `SELECT t.sutta AS sutta, COUNT(*) AS mine, MAX(s.created_at) AS last_at,
            (SELECT COUNT(*) FROM tasks t2 WHERE t2.sutta = t.sutta) AS total
       FROM submissions s JOIN tasks t ON t.id = s.task_id
      WHERE s.volunteer_id = ? GROUP BY t.sutta ORDER BY last_at DESC LIMIT 30`).bind(me.id).all()).results;
  const focus = me.focus_sutta ? await suttaProgress(env, me.focus_sutta, me.id) : null;
  if (focus) focus.mine = (mine.find(m => m.sutta === focus.sutta) || {}).mine || 0;
  return json({ ok: true, focus, suttas: mine });
}
async function setFocus(env, me, body) {
  let sutta = body.sutta == null || body.sutta === '' ? null : String(body.sutta).trim().toLowerCase().replace(/\s+/g, '');
  if (sutta !== null) {
    if (!SUTTA_ID.test(sutta)) return fail(400, 'unknown_sutta');
    const has = await env.DB.prepare('SELECT 1 AS x FROM tasks WHERE sutta = ? LIMIT 1').bind(sutta).first();
    if (!has) return fail(404, 'unknown_sutta');
  }
  if (sutta !== (me.focus_sutta || null)) {
    await env.DB.prepare('UPDATE volunteers SET focus_sutta = ? WHERE id = ?').bind(sutta, me.id).run();
    // Đang giữ một hàng của bài khác thì nhả ra, để hàng kế tiếp là của bài vừa chọn.
    if (sutta) await env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL WHERE claimed_by = ? AND status = 'claimed' AND sutta != ?")
      .bind(me.id, sutta).run();
  }
  return json({ ok: true, focus: sutta });
}
async function adminProgress(env) {
  // Quản trị: mỗi người đang làm bài nào, gửi tới hàng nào, lúc nào (chỉ tên hiển thị, không email).
  const people = (await env.DB.prepare(
    `SELECT v.id, v.display_name, v.focus_sutta,
            (SELECT COUNT(*) FROM submissions s WHERE s.volunteer_id = v.id) AS sent,
            (SELECT COUNT(*) FROM submissions s WHERE s.volunteer_id = v.id AND s.status = 'accepted') AS kept,
            (SELECT s.task_id FROM submissions s WHERE s.volunteer_id = v.id ORDER BY s.created_at DESC LIMIT 1) AS last_task,
            (SELECT MAX(s.created_at) FROM submissions s WHERE s.volunteer_id = v.id) AS last_at
       FROM volunteers v WHERE v.status != 'locked' ORDER BY v.id`).all()).results;
  for (const p of people) {
    const t = p.last_task ? await env.DB.prepare('SELECT sutta, row_label FROM tasks WHERE id = ?').bind(p.last_task).first() : null;
    p.last_sutta = t ? t.sutta : null; p.last_row = t ? t.row_label : null;
    p.name = p.display_name; p.focus = p.focus_sutta;
    delete p.last_task; delete p.display_name; delete p.focus_sutta;
  }
  const suttas = (await env.DB.prepare(
    `SELECT sutta, COUNT(*) AS total, SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
            SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS pending
       FROM tasks WHERE sutta IN (SELECT DISTINCT t.sutta FROM submissions s JOIN tasks t ON t.id = s.task_id)
         OR sutta IN (SELECT focus_sutta FROM volunteers WHERE focus_sutta IS NOT NULL)
      GROUP BY sutta ORDER BY sutta LIMIT 200`).all()).results;
  return { people, suttas };
}

async function releaseTask(env, me, id, now) {
  await env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE id = ? AND claimed_by = ? AND status = 'claimed'")
    .bind(now, id, me.id).run();
  return json({ ok: true });
}

async function submitTask(env, me, id, body, now) {
  const decision = body.decision;
  if (decision !== 'keep' && decision !== 'change') return fail(400, 'bad_decision');
  const note = clip(body.note, 1000);
  let proposal = null;
  if (decision === 'change') {
    // Khoá câu cột 3: đề xuất chỉ được khác bản máy của hàng việc ở từng chữ đơn hợp lệ.
    const base = await env.DB.prepare("SELECT vi, pali FROM tasks WHERE id = ? AND status = 'claimed' AND claimed_by = ?").bind(id, me.id).first();
    if (!base) return fail(409, 'not_claimed');
    // Mỗi chữ đổi phải là chữ nước ngoài, có trong Pāli của hàng, gần chữ gốc và giữ hoa/thường (Sư duyệt mẫu 08/12/2026).
    const c = globalThis.dptWord.checkProposal(base.vi, body.proposal, base.pali || '');
    if (!c.ok) return fail(400, c.code);
    proposal = c.proposal;
    // Sửa chữ phải kèm một nhóm lý do chọn nhanh (nhóm ngoài danh sách bị từ chối); đồng ý bản máy thì không có.
    if (!REASON_GROUPS.has(body.reason)) return fail(400, 'reason_required');
  }
  const reason = decision === 'change' ? body.reason : null;
  // Ghi bản gửi và đóng hàng trong cùng một giao dịch; người mới đã đủ 10 hàng chờ thì không ghi gì (kể cả khi gửi song song).
  const room = me.newcomer ? ` AND ${WAITING_SQL} < ?` : '';
  const [ins] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO submissions (task_id, volunteer_id, decision, proposal, note, reason_group, created_at)
      SELECT id, ?, ?, ?, ?, ?, ? FROM tasks WHERE id = ? AND status = 'claimed' AND claimed_by = ?${room} RETURNING id`)
      .bind(me.id, decision, proposal, note, reason, now, id, me.id, ...(me.newcomer ? [me.id, me.id, await newcomerLimit(env, me)] : [])),
    env.DB.prepare(`UPDATE tasks SET status = 'submitted', claimed_by = NULL, claim_expires = NULL, updated_at = ?
      WHERE id = ? AND status = 'claimed' AND claimed_by = ?
        AND EXISTS (SELECT 1 FROM submissions WHERE task_id = ? AND volunteer_id = ? AND status = 'pending')`)
      .bind(now, id, me.id, id, me.id),
  ]);
  if (!ins.results.length) return (await newcomerFull(env, me)) ? newcomerWaitFail(env, me) : fail(409, 'not_claimed');
  await saveDoubts(env, me, id, body.doubt, now);
  return json({ ok: true });
}

const REASON_GROUPS = new Set(['diacritic', 'typo', 'pali_form', 'other']);

// Nghi ngờ ghi ngay tại hàng (Sư dặn 07/12/2026: "Ghi lại mọi nghi ngờ"). Không chặn việc gửi; lý do ngoài danh sách bị bỏ.
const DOUBT_WHY = new Set(['word', 'split', 'source', 'other']);
async function saveDoubts(env, me, taskId, doubt, now) {
  if (!doubt || typeof doubt !== 'object') return;
  const list = Array.isArray(doubt.why) ? doubt.why : [doubt.why];
  const why = [...new Set(list.filter(w => DOUBT_WHY.has(w)))].slice(0, 4);
  const note = clip(doubt.note, 400);
  if (!why.length && !note) return;
  for (const w of (why.length ? why : ['other'])) {
    await env.DB.prepare('INSERT INTO doubts (task_id, volunteer_id, why, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(taskId, me.id, w, note, now).run();
  }
}
// Quản trị: nghi ngờ gần nhất, kèm hàng; nghi ngờ về tách đoạn không đưa lại cho tình nguyện viên.
async function adminDoubts(env) {
  const rows = (await env.DB.prepare(
    `SELECT d.why, d.note, d.created_at, t.sutta, t.row_label, t.kind, v.display_name AS name
       FROM doubts d JOIN tasks t ON t.id = d.task_id JOIN volunteers v ON v.id = d.volunteer_id
      ORDER BY d.created_at DESC LIMIT 300`).all()).results;
  const byWhy = {}; for (const r of rows) byWhy[r.why] = (byWhy[r.why] || 0) + 1;
  return json({ ok: true, doubts: rows, by_why: byWhy });
}


// ---------- Góp ý cho máy (Sư duyệt mẫu 08/12/2026) ----------
// Người góp sức ghi vài dòng về chỗ máy rà chữ chưa đúng; lưu kèm hàng và chữ đang xem (khi người góp để kèm) để cải tiến thuật toán.
// Không email, không IP, không mã người dùng. Giới hạn 20 lần mỗi ngày đếm bằng bản băm tạm ở rate_events (tự xoá sau 2 ngày).
const FEEDBACK_KIND = new Set(['nghi_nham', 'bo_sot', 'goi_y_sai', 'kho_dung', 'khac']);
const FEEDBACK_DAY = 20;
const word60 = (x) => (typeof x === 'string' ? x.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 60) : '');
async function algoFeedback(env, me, body, now) {
  const kind = body && body.kind;
  if (!FEEDBACK_KIND.has(kind)) return fail(400, 'bad_kind');
  const note = clip(body.note, 600).trim();
  if (note.length < 3) return fail(400, 'note_required');
  await rateLimit(env, 'gopy:' + await hmac(env.RATE_PEPPER, me.id + '|' + vnDayKey(now)), FEEDBACK_DAY, DAY_MS, now);
  let sutta = null, row = null, ctx = null;
  if (body.attach && Number.isInteger(body.task_id)) {
    // Hàng phải là hàng người này đang giữ: không nhận mã hàng bất kỳ, và sutta/hàng lấy từ máy chủ, không từ trang.
    const t = await env.DB.prepare("SELECT sutta, row_label FROM tasks WHERE id = ? AND status = 'claimed' AND claimed_by = ?").bind(body.task_id, me.id).first();
    if (t) {
      sutta = t.sutta; row = t.row_label;
      const c = body.ctx && typeof body.ctx === 'object' ? body.ctx : {};
      const list = (a) => (Array.isArray(a) ? a : []).slice(0, 10);
      ctx = JSON.stringify({
        word: word60(c.word),
        marked: list(c.marked).map(word60).filter(Boolean),
        edits: list(c.edits).map((e) => ({ from: word60(e && e.from), to: word60(e && e.to) })).filter((e) => e.from || e.to),
      });
    }
  }
  await env.DB.prepare('INSERT INTO algo_feedback (kind, note, sutta, row_label, ctx, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(kind, note, sutta, row, ctx, now).run();
  return json({ ok: true });
}
// Quản trị: góp ý gần nhất, không có tên người.
async function adminAlgoFeedback(env) {
  const rows = (await env.DB.prepare('SELECT id, kind, note, sutta, row_label, ctx, created_at FROM algo_feedback ORDER BY created_at DESC LIMIT 500').all()).results;
  const byKind = {};
  for (const r of rows) { byKind[r.kind] = (byKind[r.kind] || 0) + 1; try { r.ctx = r.ctx ? JSON.parse(r.ctx) : null; } catch (e) { r.ctx = null; } }
  return json({ ok: true, items: rows, by_kind: byKind });
}

// ---------- Báo đoạn ghép lệch (Sư duyệt mẫu 04/12/2026) ----------
// Người rà báo "câu Việt không ứng với câu Pāli của hàng này": hàng rời hàng việc của người báo và chờ Quản trị.
// Không đổi chữ cột 2, cột 3. Không tính vào tỉ lệ đúng/sai.
async function ghepLoi(env, me, id, body, now) {
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM ghep_loi WHERE volunteer_id = ? AND created_at >= ?')
    .bind(me.id, vnDayStart(now)).first();
  if ((n?.n || 0) >= GHEP_LOI_DAY) return fail(429, 'ghep_loi_daily_cap');
  if (await newcomerFull(env, me)) return newcomerWaitFail(env, me);
  const task = await env.DB.prepare("SELECT sutta, row_no, row_label FROM tasks WHERE id = ? AND status = 'claimed' AND claimed_by = ?")
    .bind(id, me.id).first();
  if (!task) return fail(409, 'not_claimed');
  // Số câu phải có thật trong trang kinh: đọc đúng trang tĩnh mà người rà đang thấy.
  let rows = [], at = task.row_no - 1;
  if (body && body.kieu === 'so') {
    try { rows = await pageRows(env, task.sutta); } catch (e) { return fail(503, 'page_unavailable'); }
    if (!rows[at] || rows[at].label !== task.row_label) return fail(409, 'page_changed');
  }
  const c = checkMisalign(body, rows, at);
  if (!c.ok) return fail(400, c.code);
  const t = await env.DB.prepare(
    "UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE id = ? AND status = 'claimed' AND claimed_by = ? RETURNING id")
    .bind(now, id, me.id).first();
  if (!t) return fail(409, 'not_claimed');
  await env.DB.prepare('INSERT INTO ghep_loi (task_id, volunteer_id, kieu, vi_ids, pali_ids, trang_thai, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, me.id, c.kieu, c.viIds, c.paliIds, 'cho', now).run();
  return json({ ok: true });
}
// PAGE_ORIGIN chỉ đặt khi kiểm thử cục bộ.
async function pageRows(env, sutta) {
  if (!/^[a-z0-9.\-]+$/.test(sutta)) throw new Error('bad_sutta');
  const r = await fetch(`${env.PAGE_ORIGIN || env.SITE_ORIGIN}/dpt/${sutta}/`, { cf: { cacheTtl: 600 } });
  if (!r.ok) throw new Error('page');
  return parsePage(await r.text());
}
// Quản trị: các hàng đang chờ hoặc đã nhận, gom theo hàng; tên người báo chỉ cho Quản trị xem.
async function adminGhepLoi(env) {
  const rows = (await env.DB.prepare(
    `SELECT g.task_id, g.kieu, g.ghi_chu, g.vi_ids, g.pali_ids, g.trang_thai, g.created_at, t.sutta, t.row_label, t.pali, t.vi, t.machine_note,
            v.display_name AS name
       FROM ghep_loi g JOIN tasks t ON t.id = g.task_id JOIN volunteers v ON v.id = g.volunteer_id
      WHERE g.trang_thai IN ('cho','nhan') ORDER BY g.created_at DESC LIMIT 300`).all()).results;
  const byTask = new Map();
  for (const r of rows) {
    let it = byTask.get(r.task_id);
    if (!it) {
      it = { task_id: r.task_id, sutta: r.sutta, row: r.row_label, pali: r.pali, vi: r.vi, note: r.machine_note,
        trang_thai: r.trang_thai, last_at: r.created_at, reports: [] };
      byTask.set(r.task_id, it);
    }
    it.reports.push({ kieu: r.kieu, ghi_chu: r.ghi_chu, vi_ids: r.vi_ids, pali_ids: r.pali_ids, name: r.name, at: r.created_at });
  }
  const items = [...byTask.values()];
  return json({ ok: true, cho: items.filter(i => i.trang_thai === 'cho').length, items });
}
// Quản trị "nhận" (ghi để ghép lại, hàng vẫn ngoài hàng việc) hoặc "tra" (hàng về hàng việc).
async function adminGhepLoiXet(env, me, taskId, body, now) {
  const kq = body && body.ket_qua;
  if (kq !== 'nhan' && kq !== 'tra') return fail(400, 'bad_result');
  const r = await env.DB.prepare(
    "UPDATE ghep_loi SET trang_thai = ?, reviewer_id = ?, reviewed_at = ? WHERE task_id = ? AND trang_thai IN ('cho','nhan') RETURNING id")
    .bind(kq, me.id, now, taskId).all();
  if (!r.results.length) return fail(409, 'already_decided');
  if (kq === 'tra') await env.DB.prepare("UPDATE tasks SET status = 'open', updated_at = ? WHERE id = ? AND status = 'open'").bind(now, taskId).run();
  return json({ ok: true });
}

// ---------- Kiểm lượt hai ----------

async function nextReview(env, me) {
  if (!canReview(me.role, me.newcomer)) return fail(403, 'reviewer_only');
  const view = (s, recheck) => json({ ok: true, review: {
    id: s.id, decision: s.decision, proposal: s.proposal, note: s.note, reason_group: s.reason_group || null, newcomer: !!s.newcomer, recheck,
    task: { sutta: s.sutta, row_no: s.row_no, row: s.row_label, kind: s.kind, pali: s.pali, vi: s.vi, note: s.machine_note } } });
  // Bản xem lại lượt hai đi trước (chỉ khoảng 10% hàng, và bản công khai đang chờ chúng): người kiểm khác với người gửi và người đã chấp nhận.
  const r = await env.DB.prepare(
    `SELECT s.id, s.decision, s.proposal, s.note, s.reason_group, s.created_at, t.sutta, t.row_no, t.row_label, t.kind, t.pali, t.vi, t.machine_note, 0 AS newcomer
       FROM rechecks r JOIN submissions s ON s.id = r.submission_id JOIN tasks t ON t.id = s.task_id
      WHERE r.status = 'pending' AND s.volunteer_id != ? AND r.first_reviewer_id != ? ORDER BY r.created_at LIMIT 1`).bind(me.id, me.id).first();
  if (r) return view(r, true);
  const s = await env.DB.prepare(
    `SELECT s.id, s.decision, s.proposal, s.note, s.reason_group, s.created_at, t.sutta, t.row_no, t.row_label, t.kind, t.pali, t.vi, t.machine_note, v.newcomer
       FROM submissions s JOIN tasks t ON t.id = s.task_id JOIN volunteers v ON v.id = s.volunteer_id
      WHERE s.status = 'pending' AND s.volunteer_id != ? ORDER BY v.newcomer DESC, s.created_at LIMIT 1`).bind(me.id).first();
  return s ? view(s, false) : json({ ok: true, review: null });
}

async function decideReview(env, me, id, body, now) {
  if (!canReview(me.role, me.newcomer)) return fail(403, 'reviewer_only');
  const result = body.result;
  if (result !== 'accept' && result !== 'return') return fail(400, 'bad_result');
  const note = clip(body.note, 1000);
  const s = await env.DB.prepare(
    `UPDATE submissions SET status = ?, reviewer_id = ?, review_note = ?, reviewed_at = ?
      WHERE id = ? AND status = 'pending' AND volunteer_id != ? RETURNING *`)
    .bind(result === 'accept' ? 'accepted' : 'returned', me.id, note, now, id, me.id).first();
  if (!s) return decideRecheck(env, me, id, result, note, now);
  const t = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(s.task_id).first();
  if (result === 'accept') {
    // Mẫu xem lại: khoảng 10% hàng được nhận chưa vào bản công khai, chờ người kiểm thứ hai.
    // Máy thử (DEV_MODE) không bốc thăm: chỉ test_recheck mới ép được, để kiểm thử không chập chờn.
    const again = env.DEV_MODE === '1' ? body.test_recheck === true : pickRecheck(randomUnit());
    if (again) {
      await env.DB.batch([
        env.DB.prepare("UPDATE tasks SET status = 'done', updated_at = ? WHERE id = ?").bind(now, t.id),
        env.DB.prepare(
          "INSERT INTO rechecks (submission_id, first_reviewer_id, status, created_at) VALUES (?, ?, 'pending', ?)")
          .bind(s.id, me.id, now),
      ]);
    } else {
      await insertCorrection(env, s, t, now);
    }
  } else {
    // "Hoàn lại": đưa việc về hàng chờ, lịch sử giữ nguyên, không xoá.
    await env.DB.prepare("UPDATE tasks SET status = 'open', updated_at = ? WHERE id = ? AND status = 'submitted'").bind(now, t.id).run();
  }
  await checkAccuracy(env, s.volunteer_id, now);
  return json({ ok: true });
}

function randomUnit() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

// Ghi đính chính công khai (tên hiển thị người rà, không email).
async function insertCorrection(env, s, t, now) {
  const by = await env.DB.prepare('SELECT display_name FROM volunteers WHERE id = ?').bind(s.volunteer_id).first();
  await env.DB.batch([
    env.DB.prepare("UPDATE tasks SET status = 'done', updated_at = ? WHERE id = ?").bind(now, t.id),
    env.DB.prepare(
      `INSERT INTO corrections (submission_id, sutta, row_no, row_label, kind, decision, old_text, new_text, note, by_name, accepted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(s.id, t.sutta, t.row_no, t.row_label, t.kind, s.decision, null, s.proposal, s.note,
        by.display_name, now),
  ]);
}

// Lượt hai: người kiểm khác (không phải người gửi, không phải người kiểm lượt một) xét hàng đã được nhận.
async function decideRecheck(env, me, id, result, note, now) {
  const r = await env.DB.prepare(
    `UPDATE rechecks SET status = ?, second_reviewer_id = ?, note = ?, decided_at = ?
      WHERE submission_id = ? AND status = 'pending' AND first_reviewer_id != ?
        AND submission_id IN (SELECT id FROM submissions WHERE volunteer_id != ?) RETURNING *`)
    .bind(result === 'accept' ? 'kept' : 'returned', me.id, note, now, id, me.id, me.id).first();
  if (!r) return fail(409, 'already_decided');
  const s = await env.DB.prepare('SELECT * FROM submissions WHERE id = ?').bind(id).first();
  const t = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(s.task_id).first();
  if (result === 'accept') {
    await insertCorrection(env, s, t, now);
  } else {
    await env.DB.batch([
      env.DB.prepare("UPDATE submissions SET status = 'returned', review_note = ?, reviewed_at = ? WHERE id = ?").bind(note, now, s.id),
      env.DB.prepare("UPDATE tasks SET status = 'open', updated_at = ? WHERE id = ?").bind(now, t.id),
      env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'recheck_reverted', ?, ?)")
        .bind(s.volunteer_id, 'Hàng đã nhận ở lượt một bị người kiểm lượt hai hoàn lại.', now),
    ]);
  }
  await checkAccuracy(env, s.volunteer_id, now);
  return json({ ok: true });
}

// Sau mỗi lần xét: người mới đủ 10 hàng được xem và giữ từ 8 thì hết giai đoạn mới; chưa đạt thì báo Quản trị một lần
// (không khoá). Người bình thường được giữ dưới 60% của 20 hàng gần nhất thì trở lại giai đoạn mới (không thi lại).
async function checkAccuracy(env, volunteerId, now) {
  const v = await env.DB.prepare('SELECT role, status, newcomer, COALESCE(activated_at, 0) AS since FROM volunteers WHERE id = ?')
    .bind(volunteerId).first();
  if (!v || v.status === 'locked' || v.role === 'quan_tri') return;
  const r = await env.DB.prepare(
    `SELECT status, decision FROM submissions WHERE volunteer_id = ? AND status IN ('accepted','returned') AND created_at >= ?
      ORDER BY reviewed_at DESC LIMIT ?`).bind(volunteerId, v.since, LIMITS.pauseWindow).all();
  const recent = r.results.map(x => x.status === 'accepted');
  if (v.newcomer) {
    // Ngưỡng 8/10 chỉ tính hàng có sửa thật; hàng "Đồng ý bản máy" không tính (cả hai phía của phân số).
    const st = newcomerState(r.results.filter(x => x.decision === 'change').map(x => x.status === 'accepted'));
    if (st.done) { await env.DB.prepare('UPDATE volunteers SET newcomer = 0 WHERE id = ?').bind(volunteerId).run(); return; }
    if (st.seen < LIMITS.newWindow) return;
    await env.DB.prepare(
      `INSERT INTO flags (volunteer_id, kind, detail, created_at) SELECT ?, 'newcomer_below', ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM flags WHERE volunteer_id = ? AND kind = 'newcomer_below' AND created_at >= ?)`)
      .bind(volunteerId, `Người mới: giữ ${st.kept}/${st.seen} hàng, chưa đạt ${LIMITS.newKept}/${LIMITS.newWindow}. Xin hướng dẫn thêm, hoặc tạm dừng nếu cần.`,
        now, volunteerId, v.since).run();
    return;
  }
  if (v.status !== 'active' || !shouldPause(recent)) return;
  await env.DB.batch([
    env.DB.prepare('UPDATE volunteers SET newcomer = 1, activated_at = ? WHERE id = ?').bind(now, volunteerId),
    env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'tam_dung_ty_le', ?, ?)")
      .bind(volunteerId, `Dưới ${LIMITS.pauseBelow * 100}% trong ${LIMITS.pauseWindow} việc gần nhất: trở lại giai đoạn mới`, now),
  ]);
}

// ---------- Quản trị ----------

async function overview(env, now) {
  const vols = (await env.DB.prepare(
    'SELECT id, display_name, role, status, status_note, can_invite, invited_by, created_at, duyet_tu_dien, gop_tam_dung, newcomer, activated_at FROM volunteers ORDER BY id').all()).results;
  const decided = (await env.DB.prepare(
    "SELECT volunteer_id, status, decision, reviewed_at, created_at FROM submissions WHERE status IN ('accepted','returned')").all()).results;
  const byVol = new Map();
  for (const d of decided) {
    if (!byVol.has(d.volunteer_id)) byVol.set(d.volunteer_id, []);
    byVol.get(d.volunteer_id).push({ accepted: d.status === 'accepted', at: d.reviewed_at, sent: d.created_at, change: d.decision === 'change' });
  }
  // Người mới: "mới: X/10" tính từ các hàng gửi sau khi vào giai đoạn này, không lưu thêm.
  const newc = (v) => {
    const st = newcomerState((byVol.get(v.id) || []).filter(d => d.sent >= (v.activated_at || 0) && d.change)
      .sort((a, b) => b.at - a.at).map(d => d.accepted));
    return { kept: st.kept, seen: st.seen };
  };
  const volunteers = vols.map(({ activated_at, ...v }) => ({ ...v, k16: k16(byVol.get(v.id) || [], now),
    ...(v.newcomer ? { newc: newc({ ...v, activated_at }) } : {}) }));
  const week = now - 7 * DAY_MS;
  const q = async (sql, ...b) => (await env.DB.prepare(sql).bind(...b).first())?.n || 0;
  const stats = {
    volunteers_active: volunteers.filter(v => v.status === 'active').length,
    new_this_week: volunteers.filter(v => v.created_at > week).length,
    accepted_week: await q("SELECT COUNT(*) AS n FROM submissions WHERE status = 'accepted' AND reviewed_at > ?", week),
    returned_week: await q("SELECT COUNT(*) AS n FROM submissions WHERE status = 'returned' AND reviewed_at > ?", week),
    pending_reviews: await q("SELECT COUNT(*) AS n FROM submissions WHERE status = 'pending'"),
    tasks_open: await q("SELECT COUNT(*) AS n FROM tasks WHERE status != 'done'"),
    tasks_done: await q("SELECT COUNT(*) AS n FROM tasks WHERE status = 'done'"),
    // Khung Liên hệ: chỉ số đếm (thư đã về contact@); lien_he_unmailed > 0 nghĩa là có thư chưa chuyển được.
    lien_he_week: await q('SELECT COUNT(*) AS n FROM lien_he WHERE created_at > ?', week),
    lien_he_unmailed: await q('SELECT COUNT(*) AS n FROM lien_he WHERE mailed = 0'),
    tu_dien_cho: await q("SELECT COUNT(*) AS n FROM tu_dien_de_xuat WHERE status = 'cho'"),
    lien_he_invited: await q('SELECT COUNT(DISTINCT email) AS n FROM lien_he WHERE invited_at IS NOT NULL'),
  };
  const flags = (await env.DB.prepare(
    `SELECT f.id, f.kind, f.detail, f.created_at, v.display_name FROM flags f LEFT JOIN volunteers v ON v.id = f.volunteer_id
      WHERE f.resolved_at IS NULL ORDER BY f.created_at DESC LIMIT 100`).all()).results;
  const helpful = await helpfulSummary(env, now, 7);
  return {
    stats, flags, helpful, progress: await adminProgress(env), devices: await deviceSummary(env, now),
    eligible: volunteers.filter(v => v.role === 'ra_soat' && v.status === 'active' && !v.newcomer && v.k16.eligible).map(v => ({ id: v.id, name: v.display_name, k16: v.k16 })),
    volunteers,   // không có email: Quản trị không cần liên hệ riêng
  };
}

async function adminVolunteer(env, me, id, body, now) {
  const action = body.action;
  const v = await env.DB.prepare('SELECT id, role, status, invited_by, newcomer FROM volunteers WHERE id = ?').bind(id).first();
  if (!v) return fail(404, 'not_found');
  if (v.newcomer && (action === 'promote' || action === 'grant_dict')) return fail(400, 'still_newcomer');
  if (v.id === me.id && action !== 'allow_invite') return fail(400, 'not_self');
  const set = (sql, ...b) => env.DB.prepare(sql).bind(...b).run();
  switch (action) {
    case 'promote': await set("UPDATE volunteers SET role = 'kiem_duyet' WHERE id = ? AND role = 'ra_soat'", id); break;
    case 'demote': await set("UPDATE volunteers SET role = 'ra_soat' WHERE id = ? AND role = 'kiem_duyet'", id); break;
    case 'make_admin': await set("UPDATE volunteers SET role = 'quan_tri', newcomer = 0 WHERE id = ? AND status = 'active'", id); break;
    case 'pause': await set("UPDATE volunteers SET status = 'paused', status_note = ? WHERE id = ? AND status IN ('active','trial')", clip(body.reason, 200), id); break;
    // Chưa từng vào việc (activated_at trống) thì mở lại về bước làm quen, để vẫn qua 10 hàng đầu như người mới.
    case 'unpause': await set("UPDATE volunteers SET status = CASE WHEN activated_at IS NULL THEN 'trial' ELSE 'active' END, status_note = NULL WHERE id = ? AND status = 'paused'", id); break;
    case 'allow_invite': await set('UPDATE volunteers SET can_invite = 1 WHERE id = ?', id); break;
    case 'stop_invite': await set('UPDATE volunteers SET can_invite = 0 WHERE id = ?', id); break;
    case 'lock': await lockVolunteer(env, v, body.reason, now); break;
    case 'grant_dict': await set("UPDATE volunteers SET duyet_tu_dien = 1 WHERE id = ? AND status = 'active'", id); break;
    case 'revoke_dict': await set('UPDATE volunteers SET duyet_tu_dien = 0 WHERE id = ?', id); break;
    case 'unpause_gop': await set('UPDATE volunteers SET gop_tam_dung = 0 WHERE id = ?', id); break;
    default: return fail(400, 'bad_action');
  }
  return json({ ok: true });
}

// Khoá (không xoá): huỷ mọi phiên và mã đăng nhập, xoá email; giữ tên hiển thị và lịch sử đã công khai.
async function lockVolunteer(env, v, reason, now) {
  const r = ['yeu_cau', 'pha_hoai', 'khac'].includes(reason) ? reason : 'khac';
  // Làm hỏng có chủ ý: giữ mã băm email và cách đăng nhập bằng hãng (vốn đã là mã băm) để không đăng ký lại được.
  const vandal = r === 'pha_hoai';
  const had = vandal ? await env.DB.prepare('SELECT email FROM volunteers WHERE id = ?').bind(v.id).first() : null;
  const block = had && had.email
    ? [env.DB.prepare('INSERT OR IGNORE INTO blocked_emails (email_hash, created_at) VALUES (?, ?)').bind(await blockKey(env, had.email), now)] : [];
  await env.DB.batch([
    ...block,
    env.DB.prepare("UPDATE volunteers SET status = 'locked', email = NULL, lock_reason = ?, locked_at = ?, can_invite = 0 WHERE id = ?").bind(r, now, v.id),
    env.DB.prepare('DELETE FROM sessions WHERE volunteer_id = ?').bind(v.id),
    env.DB.prepare('DELETE FROM login_tokens WHERE volunteer_id = ?').bind(v.id),
    ...(vandal ? [] : [env.DB.prepare('DELETE FROM identities WHERE volunteer_id = ?').bind(v.id)]),
    env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE claimed_by = ? AND status = 'claimed'").bind(now, v.id),
    env.DB.prepare('UPDATE invites SET expires_at = ? WHERE created_by = ? AND used_by IS NULL').bind(now, v.id),
  ]);
  // Trách nhiệm dây chuyền: người được mời bị khoá vì phá hoại → quyền mời của người giới thiệu tạm dừng;
  // người giới thiệu có từ 2 người như vậy → tài khoản tạm dừng. Cả hai chờ Quản trị xem, không công khai.
  if (r === 'pha_hoai' && v.invited_by) {
    const inviter = v.invited_by;
    await env.DB.batch([
      // Quản trị không bị dừng quyền mời (Quản trị tự xem lại); chỉ áp cho người kiểm duyệt.
      env.DB.prepare("UPDATE volunteers SET can_invite = 0 WHERE id = ? AND role != 'quan_tri'").bind(inviter),
      env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'dung_quyen_moi', 'Người được mời bị khoá vì làm hỏng có chủ ý', ?)").bind(inviter, now),
    ]);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM volunteers WHERE invited_by = ? AND status = 'locked' AND lock_reason = 'pha_hoai'").bind(inviter).first();
    if ((n?.n || 0) >= LIMITS.lockedInviteesPause) {
      const p = await env.DB.prepare("UPDATE volunteers SET status = 'paused', status_note = 'nguoi_moi_bi_khoa' WHERE id = ? AND status = 'active' AND role != 'quan_tri' RETURNING id").bind(inviter).first();
      if (p) await env.DB.prepare("INSERT INTO flags (volunteer_id, kind, detail, created_at) VALUES (?, 'nguoi_moi_bi_khoa', ?, ?)")
        .bind(inviter, `${n.n} người được mời bị khoá vì làm hỏng có chủ ý`, now).run();
    }
  }
}

// ---------- Đính chính công khai (Actions của kho website kéo về) ----------

async function corrections(url, env) {
  const after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
  const limit = Math.min(500, Math.max(1, parseInt(url.searchParams.get('limit') || '500', 10) || 500));
  const r = await env.DB.prepare(
    `SELECT id, sutta, row_no, row_label, kind, decision, old_text, new_text, note, by_name, accepted_at
       FROM corrections WHERE id > ? ORDER BY id LIMIT ?`).bind(after, limit).all();
  const items = r.results;
  return json({ ok: true, items, last: items.length ? items[items.length - 1].id : after }, 200,
    { 'Cache-Control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' });
}

// ---------- Bài đã kiểm duyệt hoàn chỉnh (Actions của kho website kéo về thành dpt/reviewed.json) ----------

// Bài có ít nhất một hàng việc chính tả, mọi hàng đã xong, không còn bài nộp chờ duyệt và không còn bản sửa chờ người kiểm thứ hai.
// Chỉ xét loại chinh_ta vì chỉ loại này được phát cho người góp sức; hàng loại khác không bao giờ "xong". Chỉ trả mã bài.

async function reviewed(env) {
  const r = await env.DB.prepare(REVIEWED_SQL).all();
  return json({ ok: true, suttas: r.results.map(x => x.sutta) }, 200,
    { 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' });
}

// ---------- Việc định kỳ ----------

async function housekeeping(env, now) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM rate_events WHERE at < ?').bind(now - 2 * DAY_MS),
    env.DB.prepare('DELETE FROM login_tokens WHERE expires_at < ?').bind(now - DAY_MS),
    env.DB.prepare('DELETE FROM signup_tokens WHERE expires_at < ?').bind(now - DAY_MS),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM otp_codes WHERE expires_at < ?').bind(now - 2 * DAY_MS),   // bản băm mã tạm: xoá sau 2 ngày
    env.DB.prepare('DELETE FROM webauthn_challenges WHERE expires_at < ?').bind(now - DAY_MS),   // mã thử Passkey: dùng một lần, quá hạn thì xoá
    env.DB.prepare('DELETE FROM lien_he WHERE created_at < ?').bind(now - 90 * DAY_MS),
    env.DB.prepare('DELETE FROM algo_feedback WHERE created_at < ?').bind(now - 365 * DAY_MS),
    env.DB.prepare("UPDATE tasks SET status = 'open', claimed_by = NULL, claim_expires = NULL, updated_at = ? WHERE status = 'claimed' AND claim_expires < ?").bind(now, now),
  ]);
}

export function digestText(o) {
  const s = o.stats;
  const rate = s.accepted_week + s.returned_week ? Math.round(100 * s.accepted_week / (s.accepted_week + s.returned_week)) + '%' : '—';
  const lines = [
    'DhammaPāṭha — tóm tắt tuần', '',
    `Người góp sức đang làm: ${s.volunteers_active} (mới trong tuần: ${s.new_this_week})`,
    `Việc được giữ trong tuần: ${s.accepted_week}; hoàn lại: ${s.returned_week}; tỷ lệ giữ: ${rate}`,
    `Chờ kiểm lượt hai: ${s.pending_reviews}`,
    `Hàng việc: ${s.tasks_done} xong, ${s.tasks_open} còn lại`, '',
    'Đủ điều kiện xét lên kiểm duyệt (K16):',
    ...(o.eligible.length ? o.eligible.map(e => `- ${e.name}: ${e.k16.kept} việc giữ, ${Math.round(e.k16.accuracy * 100)}%, ${e.k16.weeks} tuần`) : ['- (chưa có)']),
    '', 'Điều cần xem:',
    ...(o.flags.length ? o.flags.map(f => `- ${f.display_name || '?'}: ${f.detail || f.kind}`) : ['- (không có)']),
    '', 'Nút "Có giúp ích không?" trong tuần (có / không):',
    ...((o.helpful || []).length ? o.helpful.slice(0, 10).map(h => `- ${h.page}: ${h.yes} / ${h.no}`) : ['- (chưa có lượt bấm)']),
    '', 'Xem và quyết ở: https://dhammaware.org/dpt/contribute/#admin',
  ];
  return lines.join('\n');
}

async function weeklyDigest(env, now) {
  const o = await overview(env, now);
  const admins = (await env.DB.prepare("SELECT email FROM volunteers WHERE role = 'quan_tri' AND status = 'active' AND email IS NOT NULL").all()).results;
  const text = digestText(o);
  for (const a of admins) {
    try { await sendMail(env, a.email, 'DhammaPāṭha: tóm tắt tuần', text); } catch (e) { console.log('digest_mail_failed'); }
  }
}
