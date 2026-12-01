/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · trang tình nguyện viên. Gọi máy chủ /api/dpt/* cùng tên miền (cookie HttpOnly, không mật khẩu).
   Quy tắc: mọi chữ từ máy chủ (tên, kinh, đề xuất) đưa vào trang bằng textContent, không bao giờ innerHTML. */
(() => {
  'use strict';
  const API = '/api/dpt';
  const T = {
    vi: {
      back: 'Mục lục', logout: 'Đăng xuất', title: 'Tình nguyện viên DhammaPāṭha', policy: 'Chính sách & Điều khoản',
      login_h: 'Đăng nhập', login_p: 'Không có mật khẩu. Chọn tài khoản đã dùng khi tham gia, hoặc nhận một liên kết đăng nhập qua email (dùng một lần, hết hạn sau 15 phút).',
      or_email: 'hoặc dùng email', with_p: (p) => `Tiếp tục với ${p}`, need_name: 'Xin điền tên hiển thị và đánh dấu ô đồng ý trước.',
      email: 'Email', send_link: 'Gửi link đăng nhập',
      no_invite: 'Chưa có lời mời? Hiện DhammaPāṭha nhận tình nguyện viên qua lời mời. Khi mở đăng ký, trang này sẽ có ô đăng ký.',
      reg_h: 'Nhận lời mời', reg_h_self: 'Đăng ký tình nguyện viên', name: 'Tên hiển thị',
      name_hint: 'Pháp danh hoặc biệt danh đều được. Không dùng email hay số điện thoại.',
      email_hint: 'Email chỉ dùng để gửi link đăng nhập, không hiện ở đâu.',
      ack: 'Tôi biết tên hiển thị sẽ hiện công khai cùng các bản sửa được giữ lại.',
      reg_btn: 'Nhận lời mời', reg_btn_self: 'Đăng ký', invited_by: 'Lời mời của: ',
      quiz_h: 'Bài thử', quiz_p: 'Mười hàng kinh. Với mỗi hàng, chọn "Giữ nguyên" nếu chữ và cách ghép đã đúng, hoặc "Cần sửa". Đúng từ 8 hàng là bắt đầu làm việc được.',
      quiz_btn: 'Nộp bài', work_h: 'Việc của bạn', no_task: 'Hiện chưa có việc nào cho bạn. Xin cảm ơn.', row: 'hàng',
      viet: 'Việt · bản dịch Hòa thượng Thích Minh Châu', decide: 'Bạn thấy hàng này thế nào?', keep_s: 'Câu Việt không sai chữ, đúng hàng', change_s: 'Câu Việt sai chữ, lỗi mã, hoặc lệch hàng',
      guide_h: 'Cách làm', pr_again: 'Làm lại hàng tập', pr_note: 'Hàng tập không gửi lên kho, không tính vào số liệu.', guide_sub: 'Số 1, 2, 3 khớp với số trên khung việc', g_scope: 'Chỉ sửa lỗi chữ trong câu Việt (chính tả, lỗi mã, tên Pāli viết sai) hoặc báo lệch hàng. Không đổi lời dịch của Hòa thượng. Cột Pāli không sửa.', g1_h: 'Đọc hai cột', g2_h: 'Chọn một', g3_h: 'Gửi',
      g1: 'Pāli bên trái là bản gốc để đối chiếu, không sửa. Việt bên phải là bản dịch của Hòa thượng: xem có sai chữ không, có đúng hàng không.',
      g2: '"Giữ nguyên" nếu câu Việt không có lỗi. "Cần sửa" thì sửa thẳng trên câu Việt đã điền sẵn.',
      g3: 'Một người khác kiểm lượt hai. Không chắc thì bấm "Để người khác xem".',
      pr: {
        again: 'Làm lại hàng tập', count: (i, n) => `Hàng tập ${i}/${n}.`, note: 'Hàng tập không gửi lên kho, không tính vào số liệu.',
        steps: ['Hàng không lỗi', 'Câu Việt sai một chữ', 'Câu Việt lệch hàng'], tag: 'Tập', check: 'Kiểm tra', next: 'Sang hàng tập sau', go: 'Vào việc thật',
        done: 'Xong ba hàng tập. Từ hàng sau là việc thật, bản gửi sẽ có người kiểm lượt hai.',
        task: ['Đọc câu Việt, đối chiếu với cột Pāli rồi chọn.', 'Câu Việt có một tên riêng viết sai. Đối chiếu với cột Pāli, sửa thẳng trên câu Việt.', 'Đọc nghĩa hai cột: câu Việt có phải là câu của hàng này không?'],
        why: ['Hàng tập: máy đưa một hàng để làm quen.', 'Hàng tập: máy nghi câu Việt có chữ viết sai.', 'Hàng tập: máy chưa chắc câu Việt đúng hàng.'],
      },
      why: 'Vì sao máy đưa hàng này:', keys: 'Phím 1, 2 để chọn · Ctrl+Enter để gửi', diff_h: 'Chỗ bạn sửa:',
      keep: 'Giữ nguyên', change: 'Cần sửa',
      proposal: 'Sửa ngay trên câu Việt, hoặc ghi câu nào thuộc hàng nào', note: 'Lý do, bằng chứng (không bắt buộc)',
      scope: 'Chỉ sửa lỗi chữ trong câu Việt (chính tả, lỗi mã, tên riêng Pāli viết sai theo cột Pāli) hoặc ghép lệch hàng. Không đổi lời dịch. Cột Pāli là bản gốc, không sửa.',
      submit: 'Gửi và sang hàng sau', skip: 'Để người khác xem', rev_h: 'Kiểm lượt hai', no_rev: 'Không còn bản nào chờ kiểm.',
      their: 'Người rà soát chọn:', proposal_s: 'Đề xuất:', note_s: 'Lý do:', rev_note: 'Ghi chú của người kiểm (không bắt buộc)',
      accept: 'Giữ', return: 'Hoàn lại', inv_h: 'Mời người cùng làm', inv_p: 'Mỗi liên kết dùng một lần, hết hạn sau 7 ngày. Người bạn mời làm được ngay.',
      inv_btn: 'Tạo liên kết mời', copy: 'Chép', copied: 'Đã chép.', adm_h: 'Quản trị', adm_elig: 'Đủ điều kiện xét lên kiểm duyệt (K16)',
      adm_flags: 'Điều cần xem', adm_vols: 'Tình nguyện viên', role: 'Vai trò', status: 'Trạng thái', kept: 'Giữ', acc: 'Chính xác',
      none: '(chưa có)', resolve: 'Đã xem', promote: 'Nâng lên kiểm duyệt', demote: 'Về rà soát', pause: 'Tạm dừng', unpause: 'Cho làm lại',
      lock: 'Khoá', lock_ask: 'Lý do khoá: gõ 1 = người ấy yêu cầu, 2 = làm hỏng có chủ ý, 3 = khác', lock_sure: 'Khoá tài khoản này? Email sẽ bị xoá, tên trong lịch sử giữ nguyên.',
      stop_invite: 'Dừng quyền mời', allow_invite: 'Cho mời lại',
      kind: { ghep_doan: 'máy nghi ngờ ghép đoạn', thieu_viet: 'Pāli chưa có câu Việt', thieu_pali: 'câu Việt chưa có đoạn Pāli', ra_soat: 'chưa rà soát' },
      roles: { ra_soat: 'rà soát', kiem_duyet: 'kiểm duyệt', quan_tri: 'quản trị' },
      states: { active: 'đang làm', paused: 'tạm dừng', locked: 'đã khoá', trial: 'chờ bài thử' },
      dec: { keep: 'giữ nguyên', change: 'cần sửa' },
      prog: { today: 'Hôm nay', kept: 'Đã được giữ', pending: 'Chờ kiểm lượt hai' },
      st: { volunteers_active: 'Đang làm', new_this_week: 'Mới trong tuần', accepted_week: 'Giữ trong tuần', returned_week: 'Hoàn lại trong tuần', pending_reviews: 'Chờ kiểm lượt hai', tasks_done: 'Việc xong', tasks_open: 'Việc còn lại' },
      who: (u) => `${u.name} · ${({ ra_soat: 'người rà soát', kiem_duyet: 'người kiểm duyệt', quan_tri: 'quản trị' })[u.role]}`,
      sent: 'Nếu email có trong danh sách, link đăng nhập đã được gửi. Xin xem hộp thư (cả mục thư rác).',
      reg_sent: 'Đã ghi nhận. Link đăng nhập đã được gửi tới email của bạn.',
      logged: 'Đã đăng nhập.', thanks: 'Đã gửi. Xin cảm ơn.', quiz_pass: (s, n) => `Đạt ${s}/${n}. Bạn bắt đầu làm việc được.`,
      quiz_fail: (s, n) => `Được ${s}/${n}, chưa đạt. Bạn làm lại được sau 24 giờ.`,
      err: {
        token_expired: 'Link đã dùng hoặc đã hết hạn. Xin gửi link mới.', invite_invalid: 'Lời mời đã dùng hoặc đã hết hạn.',
        invite_required: 'Hiện chỉ nhận tình nguyện viên qua lời mời.', name_phone: 'Tên hiển thị trông như số điện thoại. Xin chọn tên khác.',
        name_email: 'Tên hiển thị trông như email. Xin chọn tên khác.', name_link: 'Tên hiển thị không dùng địa chỉ trang web.',
        name_short: 'Tên hiển thị cần ít nhất 2 chữ.', name_long: 'Tên hiển thị tối đa 40 chữ.', name_chars: 'Tên hiển thị có ký tự không dùng được.',
        email_invalid: 'Email chưa đúng.', ack_required: 'Xin đánh dấu ô đã đọc về tên hiển thị.', too_many: 'Thử nhiều lần quá. Xin chờ một lúc.',
        turnstile_failed: 'Chưa qua bước kiểm tra chống máy. Xin thử lại.', turnstile_required: 'Xin chờ ô kiểm tra chống máy hiện xong.',
        daily_cap: 'Hôm nay bạn đã làm đủ số việc cho người mới. Mai làm tiếp được. Xin cảm ơn.', paused: 'Tài khoản đang tạm dừng nhận việc. Quản trị sẽ xem lại.',
        proposal_required: 'Chọn "Cần sửa" thì xin ghi đề xuất.', not_claimed: 'Việc này đã quá giờ giữ. Xin nhận việc mới.',
        already_decided: 'Bản này đã có người kiểm.', invite_quota: 'Bạn đã dùng đủ 3 suất mời. Suất mời được trả lại khi người bạn mời có 30 việc được giữ.',
        invite_paused: 'Quyền mời đang tạm dừng. Quản trị sẽ xem lại.', invite_not_allowed: 'Giai đoạn này chỉ Quản trị mời được.',
        quiz_wait: 'Bạn làm lại bài thử được sau 24 giờ.', quiz_no_more_tries: 'Bạn đã làm bài thử đủ 3 lần.', quiz_not_ready: 'Bài thử chưa sẵn sàng.',
        login_required: 'Xin đăng nhập lại.', mail_not_configured: 'Máy chủ chưa sẵn sàng gửi thư.', turnstile_not_configured: 'Máy chủ chưa sẵn sàng.',
        network: 'Không kết nối được máy chủ.', _: 'Có lỗi. Xin thử lại sau.',
        chua_co_tai_khoan: 'Tài khoản này chưa tham gia. Xin đăng ký trước (ô đăng ký ở dưới, hoặc qua lời mời).', huy: 'Đã huỷ đăng nhập.',
        state_expired: 'Phiên đăng nhập đã hết hạn. Xin bấm lại.', locked: 'Tài khoản này đã khoá.', provider_unavailable: 'Cách đăng nhập này chưa sẵn sàng.',
        token_exchange_failed: 'Không xác nhận được với hãng. Xin thử lại.', bad_nonce: 'Không xác nhận được với hãng. Xin thử lại.', bad_signature: 'Không xác nhận được với hãng. Xin thử lại.',
      },
    },
    en: {
      back: 'Contents', logout: 'Sign out', title: 'DhammaPāṭha volunteers', policy: 'Privacy & Terms',
      login_h: 'Sign in', login_p: 'There is no password. Choose the account used when joining, or receive a sign-in link by email (single use, expires in 15 minutes).',
      or_email: 'or use email', with_p: (p) => `Continue with ${p}`, need_name: 'Please fill in a display name and tick the agreement box first.',
      email: 'Email', send_link: 'Send sign-in link',
      no_invite: 'No invitation yet? DhammaPāṭha currently takes volunteers by invitation. When sign-up opens, this page will show a form.',
      reg_h: 'Accept invitation', reg_h_self: 'Volunteer sign-up', name: 'Display name',
      name_hint: 'A Dhamma name or a nickname is fine. Do not use an email address or a phone number.',
      email_hint: 'Your email is only used to send sign-in links and is never shown.',
      ack: 'I understand that my display name will be shown publicly with the corrections that are kept.',
      reg_btn: 'Accept invitation', reg_btn_self: 'Sign up', invited_by: 'Invitation from: ',
      quiz_h: 'Short test', quiz_p: 'Ten rows of text. For each, choose "Keep" if the letters and the pairing are right, or "Needs fixing". Eight right answers and you can start.',
      quiz_btn: 'Submit', work_h: 'Your task', no_task: 'There is no task for you at the moment. Thank you.', row: 'row',
      viet: 'Vietnamese · translation by Most Ven. Thích Minh Châu', decide: 'How is this row?', keep_s: 'No letter errors in the Vietnamese, right row', change_s: 'Vietnamese has wrong letters, encoding error, or wrong row',
      guide_h: 'How it works', pr_again: 'Practice again', pr_note: 'Practice rows are not sent or counted.', guide_sub: 'Numbers 1, 2, 3 match the numbers on the work panel', g_scope: 'Only fix letter errors in the Vietnamese (typos, encoding, misspelt Pāli names) or report a wrong row. Do not change the translation. The Pāli is not edited.', g1_h: 'Read both columns', g2_h: 'Choose one', g3_h: 'Send',
      g1: 'The Pāli on the left is the source for checking; it is not edited. The Vietnamese on the right is the translation: check for wrong letters and the right row.',
      g2: '"Keep as is" if the Vietnamese has no error. "Needs fixing": edit the Vietnamese text filled in for you.',
      g3: 'Someone else does a second check. Not sure? Choose "Leave for someone else".',
      pr: {
        again: 'Practice again', count: (i, n) => `Practice row ${i}/${n}.`, note: 'Practice rows are not sent or counted.',
        steps: ['A row with no error', 'One misspelt word in the Vietnamese', 'Vietnamese on the wrong row'], tag: 'Practice', check: 'Check', next: 'Next practice row', go: 'Start real work',
        done: 'Three practice rows done. From the next row on it is real work, and someone will do a second check.',
        task: ['Read the Vietnamese, check it against the Pāli, then choose.', 'One proper name in the Vietnamese is misspelt. Check it against the Pāli and fix it in the Vietnamese.', 'Compare the meaning: does this Vietnamese sentence belong to this row?'],
        why: ['Practice: a row to get used to the work.', 'Practice: the machine suspects a misspelt word in the Vietnamese.', 'Practice: the machine is not sure the Vietnamese is on the right row.'],
      },
      why: 'Why the machine picked this row:', keys: 'Keys 1, 2 to choose · Ctrl+Enter to send', diff_h: 'Your changes:',
      keep: 'Keep as is', change: 'Needs fixing',
      proposal: 'Edit the Vietnamese text, or say which sentence belongs to which row', note: 'Reason, evidence (optional)',
      scope: 'Only fix letter errors in the Vietnamese (typos, encoding, Pāli names misspelt against the Pāli column) or misaligned rows. Do not change the wording. The Pāli is the source and is not edited.',
      submit: 'Send and go to the next row', skip: 'Leave for someone else', rev_h: 'Second check', no_rev: 'Nothing is waiting to be checked.',
      their: 'The reviewer chose:', proposal_s: 'Proposal:', note_s: 'Reason:', rev_note: 'Checker\'s note (optional)',
      accept: 'Keep', return: 'Send back', inv_h: 'Invite someone', inv_p: 'Each link works once and expires after 7 days. The person you invite can start right away.',
      inv_btn: 'Create invitation link', copy: 'Copy', copied: 'Copied.', adm_h: 'Administration', adm_elig: 'Eligible to become checkers (K16)',
      adm_flags: 'To look at', adm_vols: 'Volunteers', role: 'Role', status: 'Status', kept: 'Kept', acc: 'Accuracy',
      none: '(none)', resolve: 'Seen', promote: 'Make checker', demote: 'Back to reviewer', pause: 'Pause', unpause: 'Resume',
      lock: 'Lock', lock_ask: 'Reason: type 1 = they asked, 2 = deliberate damage, 3 = other', lock_sure: 'Lock this account? The email is deleted; the name in the history stays.',
      stop_invite: 'Stop invitations', allow_invite: 'Allow invitations',
      kind: { ghep_doan: 'machine suspects pairing', thieu_viet: 'Pāli without Vietnamese', thieu_pali: 'Vietnamese without Pāli', ra_soat: 'not reviewed yet' },
      roles: { ra_soat: 'reviewer', kiem_duyet: 'checker', quan_tri: 'admin' },
      states: { active: 'active', paused: 'paused', locked: 'locked', trial: 'awaiting test' },
      dec: { keep: 'keep as is', change: 'needs fixing' },
      prog: { today: 'Today', kept: 'Kept', pending: 'Awaiting second check' },
      st: { volunteers_active: 'Active', new_this_week: 'New this week', accepted_week: 'Kept this week', returned_week: 'Sent back this week', pending_reviews: 'Awaiting second check', tasks_done: 'Tasks done', tasks_open: 'Tasks left' },
      who: (u) => `${u.name} · ${({ ra_soat: 'reviewer', kiem_duyet: 'checker', quan_tri: 'admin' })[u.role]}`,
      sent: 'If the email is on the list, a sign-in link has been sent. Please check your inbox (and spam).',
      reg_sent: 'Done. A sign-in link has been sent to your email.',
      logged: 'Signed in.', thanks: 'Sent. Thank you.', quiz_pass: (s, n) => `${s}/${n}. You can start now.`,
      quiz_fail: (s, n) => `${s}/${n}, not yet. You can try again after 24 hours.`,
      err: {
        token_expired: 'This link was used or has expired. Please request a new one.', invite_invalid: 'This invitation was used or has expired.',
        invite_required: 'Volunteers are currently accepted by invitation only.', name_phone: 'The display name looks like a phone number. Please choose another.',
        name_email: 'The display name looks like an email address. Please choose another.', name_link: 'The display name cannot be a web address.',
        name_short: 'The display name needs at least 2 characters.', name_long: 'The display name can have at most 40 characters.', name_chars: 'The display name has characters that cannot be used.',
        email_invalid: 'The email is not valid.', ack_required: 'Please tick the box about the display name.', too_many: 'Too many tries. Please wait a while.',
        turnstile_failed: 'The anti-bot check did not pass. Please try again.', turnstile_required: 'Please wait for the anti-bot check to finish.',
        daily_cap: 'You have done today\'s number of tasks for new volunteers. You can continue tomorrow. Thank you.', paused: 'This account is paused. An admin will look at it.',
        proposal_required: 'If you choose "Needs fixing", please write the proposal.', not_claimed: 'Your hold on this task has expired. Please take a new one.',
        already_decided: 'Someone has already checked this.', invite_quota: 'You have used all 3 invitations. One comes back when a person you invited has 30 kept tasks.',
        invite_paused: 'Invitations are paused for you. An admin will look at it.', invite_not_allowed: 'At this stage only admins can invite.',
        quiz_wait: 'You can retake the test after 24 hours.', quiz_no_more_tries: 'You have taken the test 3 times.', quiz_not_ready: 'The test is not ready yet.',
        login_required: 'Please sign in again.', mail_not_configured: 'The server cannot send email yet.', turnstile_not_configured: 'The server is not ready yet.',
        network: 'Cannot reach the server.', _: 'Something went wrong. Please try later.',
        chua_co_tai_khoan: 'This account has not joined yet. Please register first (form below, or through an invitation).', huy: 'Sign-in cancelled.',
        state_expired: 'The sign-in session expired. Please try again.', locked: 'This account is locked.', provider_unavailable: 'This sign-in option is not ready yet.',
        token_exchange_failed: 'Could not confirm with the provider. Please try again.', bad_nonce: 'Could not confirm with the provider. Please try again.', bad_signature: 'Could not confirm with the provider. Please try again.',
      },
    },
  };
  let lang = 'vi';
  try { if (localStorage.getItem('dw-lang') === 'en') lang = 'en'; } catch (e) {}
  const L = () => T[lang];
  const $ = (id) => document.getElementById(id);
  const show = (id, on = true) => { $(id).hidden = !on; };
  const setText = (el, s) => { el.textContent = s == null ? '' : String(s); };

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach((el) => { const v = L()[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
    setText($('lang'), lang === 'vi' ? 'English' : 'Tiếng Việt');
  }
  function say(text, bad) {
    const m = $('msg'); setText(m, text); m.hidden = !text; m.classList.toggle('bad', !!bad);
  }
  const errText = (code) => L().err[code] || L().err._;

  async function api(path, body) {
    const opt = body === undefined ? { method: 'GET', credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let r;
    try { r = await fetch(API + path, opt); } catch (e) { throw new Error('network'); }
    const d = await r.json().catch(() => ({ ok: false, error: '_' }));
    if (!r.ok || d.ok === false) throw new Error(d.error || '_');
    return d;
  }

  // ---- Turnstile (chống máy); chỉ tải khi máy chủ có khoá trang ----
  let siteKey = '';
  const tsTokens = new WeakMap();
  function mountTurnstile(form) {
    const box = form.querySelector('[data-ts]');
    if (!siteKey || !box || box.dataset.done) return;
    box.dataset.done = '1';
    const render = () => window.turnstile.render(box, { sitekey: siteKey, language: lang, callback: (t) => tsTokens.set(form, t) });
    if (window.turnstile) return render();
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = render; document.head.appendChild(s);
  }
  const tsToken = (form) => (siteKey ? tsTokens.get(form) || '' : 'x');
  function resetTurnstile(form) {
    const box = form.querySelector('[data-ts]');
    if (siteKey && window.turnstile && box) { try { window.turnstile.reset(box.firstElementChild || box); } catch (e) {} }
    tsTokens.delete(form);
  }

  // ---- Đọc #t= (link đăng nhập) và #moi= (lời mời) rồi xoá khỏi thanh địa chỉ ----
  const hash = new URLSearchParams(location.hash.slice(1));
  const loginToken = hash.get('t');
  const inviteCode = hash.get('moi');
  const backErr = hash.get('loi');   // hãng gửi về khi đăng nhập không thành
  if (loginToken || inviteCode || backErr) history.replaceState(null, '', location.pathname + (location.hash.includes('quan-tri') ? '#quan-tri' : ''));

  let me = null, phase = 'A', signupOpen = false, current = null, currentReview = null, providers = [];
  const skipped = [];

  async function start() {
    applyLang();
    if (loginToken) {
      try { await api('/auth', { token: loginToken }); say(L().logged); } catch (e) { say(errText(e.message), true); }
    }
    let info;
    try { info = await api('/me'); } catch (e) { say(errText(e.message), true); return; }
    me = info.user; phase = info.phase; signupOpen = info.signup_open; siteKey = info.turnstile_site_key || '';
    providers = (info.providers || []).filter((p) => PROVIDER_NAMES[p]);
    // Kèm mã lỗi ngắn để người dùng báo lại khi cần (mã chỉ là tên loại lỗi, không có dữ liệu cá nhân).
    if (backErr && !me) say(errText(backErr) + (backErr !== 'huy' && /^[a-z_]{2,40}$/.test(backErr) ? ` (${backErr})` : ''), backErr !== 'huy');
    render();
  }

  // ---- Nút đăng nhập bằng Google, Microsoft, Yahoo (chỉ hiện hãng máy chủ đã bật) ----
  const PROVIDER_ICONS = { google: 'google-g.svg', microsoft: 'microsoft.svg', yahoo: 'yahoo.svg', facebook: 'facebook.svg', devfb: 'facebook.svg' };
  const PROVIDER_NAMES = { google: 'Google', microsoft: 'Microsoft', yahoo: 'Yahoo', facebook: 'Facebook', dev: 'Thử (dev)', devfb: 'Thử Facebook (dev)' };
  function mountOauth() {
    document.querySelectorAll('[data-oauth]').forEach((box) => {
      box.textContent = '';
      providers.forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn';
        // Biểu tượng chính thức của hãng (assets/brand/, lấy từ bộ thương hiệu của hãng; không vẽ lại).
        if (PROVIDER_ICONS[p]) {
          const img = document.createElement('img');
          img.src = '/assets/brand/' + PROVIDER_ICONS[p]; img.alt = ''; img.width = 20; img.height = 20;
          b.appendChild(img);
        }
        b.appendChild(document.createTextNode(L().with_p(PROVIDER_NAMES[p])));
        b.addEventListener('click', () => oauthGo(p, box.dataset.oauth));
        box.appendChild(b);
      });
      box.hidden = !providers.length;
      const or = box.nextElementSibling;
      if (or && or.hasAttribute('data-oauth-or')) or.hidden = !providers.length;
    });
  }
  async function oauthGo(provider, intent) {
    const body = { provider, intent };
    if (intent === 'register') {
      const f = $('f-register');
      if (!f.display_name.value.trim() || !f.ack.checked) return say(L().need_name, true);
      body.display_name = f.display_name.value; body.public_name_ack = true;
      if (inviteCode) body.invite = inviteCode;
    }
    try { const r = await api('/oauth/start', body); location.assign(r.url); }
    catch (e) { say(errText(e.message), true); }
  }

  async function render() {
    mountOauth();
    ['v-login', 'v-register', 'v-quiz', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
    show('logout', !!me); show('who', !!me);
    if (!me) {
      if (inviteCode) return showRegister(true);
      show('v-login'); mountTurnstile($('f-login'));
      show('no-invite', !signupOpen);
      if (signupOpen) {
        await showRegister(false);
        // Nút "Tham gia" ở trang chủ dẫn tới #dang-ky: cuộn tới ô đăng ký.
        if (location.hash === '#dang-ky') $('v-register').scrollIntoView({ block: 'start' });
      }
      return;
    }
    setText($('who'), L().who(me));
    if (me.status === 'trial') return loadQuiz();
    if (me.status === 'paused') { say(errText('paused'), true); return; }
    show('v-work'); loadTask();
    if (me.role === 'kiem_duyet' || me.role === 'quan_tri') { show('v-review'); loadReview(); }
    if (me.can_invite) { show('v-invite'); loadInvites(); }
    if (me.role === 'quan_tri') { show('v-admin'); loadAdmin(); }
  }

  async function showRegister(byInvite) {
    show('v-register');
    const f = $('f-register');
    setText(f.querySelector('button[type=submit]'), byInvite ? L().reg_btn : L().reg_btn_self);
    setText($('v-register').querySelector('h2'), byInvite ? L().reg_h : L().reg_h_self);
    setText($('reg-by'), '');
    if (byInvite) {
      try {
        const c = await api('/invite-check', { code: inviteCode });
        if (!c.valid) { say(errText('invite_invalid'), true); show('v-register', false); show('v-login'); mountTurnstile($('f-login')); return; }
        setText($('reg-by'), L().invited_by + c.by);
      } catch (e) { say(errText(e.message), true); }
    }
    mountTurnstile(f);
  }

  $('f-login').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    try { await api('/login', { email: f.email.value, turnstile: tsToken(f) }); say(L().sent); }
    catch (e) { say(errText(e.message), true); }
    resetTurnstile(f);
  });

  $('f-register').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    const body = { display_name: f.display_name.value, email: f.email.value, public_name_ack: f.ack.checked, turnstile: tsToken(f) };
    if (inviteCode) body.invite = inviteCode;
    try { await api('/register', body); say(L().reg_sent); f.reset(); }
    catch (e) { say(errText(e.message), true); }
    resetTurnstile(f);
  });

  $('logout').addEventListener('click', async () => {
    try { await api('/logout', {}); } catch (e) {}
    me = null; say(''); render();
  });
  $('lang').addEventListener('click', () => {
    lang = lang === 'vi' ? 'en' : 'vi';
    try { localStorage.setItem('dw-lang', lang); } catch (e) {}
    applyLang(); render();
  });

  // ---- Bài thử ----
  async function loadQuiz() {
    show('v-quiz');
    const ol = $('quiz-items'); ol.replaceChildren();
    let d;
    try { d = await api('/quiz/start', {}); } catch (e) { say(errText(e.message), true); show('v-quiz', false); return; }
    for (const it of d.items) {
      const li = document.createElement('li');
      const p = document.createElement('p'); p.className = 'tnv-text'; p.lang = 'pi'; setText(p, it.pali);
      const v = document.createElement('p'); v.className = 'tnv-text'; v.lang = 'vi'; setText(v, it.vi);
      const q = document.createElement('p'); q.className = 'tnv-note'; setText(q, it.prompt);
      const choice = document.createElement('div'); choice.className = 'tnv-row';
      for (const [val, key] of [['keep', 'keep'], ['change', 'change']]) {
        const lab = document.createElement('label');
        const r = document.createElement('input'); r.type = 'radio'; r.name = 'q' + it.id; r.value = val; r.required = true;
        lab.append(r, ' ', L()[key]); choice.append(lab);
      }
      li.append(q, p, v, choice); li.dataset.id = it.id; ol.append(li);
    }
  }
  $('f-quiz').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const answers = {};
    $('quiz-items').querySelectorAll('li').forEach((li) => {
      const c = li.querySelector('input:checked'); if (c) answers[li.dataset.id] = c.value;
    });
    try {
      const d = await api('/quiz/finish', { answers });
      say(d.passed ? L().quiz_pass(d.score, d.total) : L().quiz_fail(d.score, d.total), !d.passed);
      if (d.passed) { const i = await api('/me'); me = i.user; render(); } else show('v-quiz', false);
    } catch (e) { say(errText(e.message), true); }
  });

  // ---- Làm việc ----
  function fillPair(prefix, t) {
    const a = $(prefix + '-link'); a.href = '/dpt/' + encodeURIComponent(t.sutta) + '/'; setText(a, t.sutta.toUpperCase().replace(/^([A-Z]+)/, '$1 '));
    setText($(prefix + '-row'), t.row); setText($(prefix + '-kind'), L().kind[t.kind] || t.kind);
    setText($(prefix + '-pali'), t.pali); setText($(prefix + '-vi'), t.vi);
  }
  async function loadStats() {
    try {
      const s = await api('/stats', {}), P = L().prog, box = $('stats');
      box.replaceChildren();
      const item = (label, val, extra) => {
        const sp = document.createElement('span'); sp.append(label + ' ');
        const b = document.createElement('b'); setText(b, val); sp.append(b);
        if (extra) sp.append(extra);
        box.append(sp);
      };
      let bar = null;
      if (s.cap) {   // vạch đầy dần tới mức trần mỗi ngày (người mới)
        bar = document.createElement('span'); bar.className = 'tnv-bar';
        const i = document.createElement('i'); i.style.width = Math.min(100, Math.round(100 * s.today / s.cap)) + '%'; bar.append(i);
      }
      item(P.today, s.cap ? `${s.today} / ${s.cap}` : s.today, bar);
      item(P.kept, s.kept); item(P.pending, s.pending);
    } catch (e) {}
  }

  // ---- Hàng tập cho người mới (Sư chọn 02/12/2026, 01:47: B kết hợp C) ----
  // Ba hàng lấy từ Satipaṭṭhāna Sutta (MN 10), làm ngay trên khung việc thật; KHÔNG gọi máy chủ, không tính số liệu.
  // Ba hàng lấy từ Satipaṭṭhāna Sutta (MN 10). Cột Pāli giữ nguyên bản gốc (để đối chiếu, không sửa);
  // lỗi cố ý chỉ nằm ở câu Việt: hàng 2 viết tên riêng theo kiểu phông cũ (Kammàsadhamma), hàng 3 ghép câu Việt của hàng khác.
  const PRACTICE = [
    { sutta: 'mn10', row: '3.1', kind: 'ok',
      pali: 'Katame cattāro?',
      vi: 'Thế nào là bốn?',
      check: (d) => d === 'keep' ? 'ok' : d === 'skip' ? 'ok_skip' : 'no_change',
      fb: {
        vi: { ok: 'Đúng. Câu Việt không sai chữ và nói đúng câu Pāli của hàng này. Hàng như vậy chọn "Giữ nguyên".',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Hàng này thật ra không có lỗi: lần sau chọn "Giữ nguyên".',
              no_change: 'Câu Việt hàng này không có lỗi. Chỉ chọn "Cần sửa" khi thấy chỗ sai cụ thể trong câu Việt. Chọn lại nhé.' },
        en: { ok: 'Correct. The Vietnamese has no letter errors and matches the Pāli of this row. A row like this is "Keep as is".',
              ok_skip: 'When unsure, leaving it for someone else is right. This row in fact has no error: "Keep as is".',
              no_change: 'The Vietnamese on this row has no error. Choose "Needs fixing" only for a specific error in the Vietnamese. Try again.' } } },
    { sutta: 'mn10', row: '1.2', kind: 'spell',
      pali: 'ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo.',
      vi: 'Một thời Thế Tôn ở xứ Kuru (Câu-lâu), Kammàsadhamma (kiềm-ma sắt đàm) là đô thị của xứ Kuru.',
      check: (d, prop) => d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip'
        : (/Kammāsadhamma/.test(prop) && !/Kammàsadhamma/.test(prop)) ? 'ok' : 'no_fix',
      fb: {
        vi: { ok: 'Đúng. Tên riêng "Kammàsadhamma" viết theo phông cũ; đối chiếu cột Pāli (kammāsadhammaṁ) thì đúng là "Kammāsadhamma". Phần còn lại của câu dịch giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây câu Việt viết "Kammàsadhamma"; theo cột Pāli là "Kammāsadhamma".',
              no_keep: 'Câu Việt còn một tên riêng viết sai. Đối chiếu từng tên riêng với cột Pāli, nhất là chữ có dấu huyền thay cho gạch ngang trên a.',
              no_fix: 'Đã chọn đúng "Cần sửa". Tên riêng trong ô chưa sửa: viết lại cho khớp với cột Pāli (ā có gạch ngang).' },
        en: { ok: 'Correct. "Kammàsadhamma" is written in an old font style; the Pāli column (kammāsadhammaṁ) gives "Kammāsadhamma". The rest of the translation stays as it is.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here the Vietnamese has "Kammàsadhamma"; the Pāli gives "Kammāsadhamma".',
              no_keep: 'One proper name in the Vietnamese is misspelt. Check each name against the Pāli column, especially a grave accent where ā should be.',
              no_fix: '"Needs fixing" is right. The name in the box is not fixed yet: make it match the Pāli column (ā with a macron).' } } },
    { sutta: 'mn10', row: '1.1', kind: 'align',
      pali: 'Evaṁ me sutaṁ—',
      vi: 'Thế nào là bốn?',
      check: (d) => d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : 'ok',
      fb: {
        vi: { ok: 'Đúng. "Evaṁ me sutaṁ" là "Như vầy tôi nghe"; câu "Thế nào là bốn?" thuộc hàng khác (Katame cattāro?). Gặp lệch hàng thì ghi vào ô: câu nào thuộc hàng nào.',
              ok_skip: 'Cũng đúng cách: không chắc thì để người khác xem. Ở đây câu Việt thuộc hàng khác; câu đúng của hàng này là "Như vầy tôi nghe."',
              no_keep: 'Chưa đúng. "Evaṁ me sutaṁ" nghĩa là "Như vầy tôi nghe", còn câu Việt là của hàng khác. Câu Việt lệch hàng.' },
        en: { ok: 'Correct. "Evaṁ me sutaṁ" is "Như vầy tôi nghe" (Thus have I heard); "Thế nào là bốn?" belongs to another row. For a wrong row, write which sentence belongs where.',
              ok_skip: 'Also right: when unsure, leave it for someone else. The Vietnamese here belongs to another row.',
              no_keep: 'Not yet. "Evaṁ me sutaṁ" means "Thus have I heard", but the Vietnamese is another row\'s sentence.' } } },
  ];
  const practiceDone = () => { try { return localStorage.getItem('dpt-practice') === 'done'; } catch (e) { return true; } };
  let prIdx = practiceDone() ? -1 : 0, prPassed = false;
  function showPractice() {
    const P = L().pr, r = PRACTICE[prIdx];
    current = Object.assign({ practice: true, note: P.why[prIdx] }, r);
    fillPair('t', current); setText($('t-kind'), P.tag); setText($('t-note'), current.note); show('t-why');
    setText($('pr-count'), P.count(prIdx + 1, PRACTICE.length)); setText($('pr-task'), P.task[prIdx]);
    const ol = $('pr-steps'); ol.replaceChildren();
    P.steps.forEach((t, i) => { const li = document.createElement('li'); li.className = i < prIdx ? 'done' : i === prIdx ? 'on' : ''; setText(li, (i < prIdx ? '✓ ' : '') + t); ol.append(li); });
    const f = $('f-task'); f.reset(); f.noValidate = true; show('prop-wrap', false); show('t-diff', false); show('pr-fb', false);
    prPassed = false; setText($('t-send'), P.check); $('t-send').disabled = true; show('skip');
    show('practice'); show('practice-again', false); $('guide').open = true; show('task');
  }
  function practiceAnswer(decision) {
    const r = PRACTICE[prIdx], f = $('f-task'), res = r.check(decision, f.proposal.value), lg = lang === 'en' ? 'en' : 'vi';
    const box = $('pr-fb'); prPassed = res.startsWith('ok');
    box.className = 'tnv-fb ' + (prPassed ? 'ok' : 'no'); setText(box, r.fb[lg][res]); show('pr-fb');
    if (prPassed) { const P = L().pr; setText($('t-send'), prIdx === PRACTICE.length - 1 ? P.go : P.next); $('t-send').disabled = false; show('skip', false); }
  }
  function practiceNext() {
    prIdx++;
    if (prIdx < PRACTICE.length) return showPractice();
    try { localStorage.setItem('dpt-practice', 'done'); } catch (e) {}
    prIdx = -1; current = null; $('f-task').noValidate = false; show('practice', false); show('pr-fb', false); show('skip');
    setText($('t-send'), L().submit); $('guide').open = false; show('practice-again');
    say(L().pr.done); loadTask();
  }
  $('practice-again').addEventListener('click', () => { prIdx = 0; showPractice(); });
  async function loadTask() {
    loadStats();
    if (prIdx >= 0) return showPractice();
    show('practice-again', true); $('guide').open = false;
    show('task', false); show('task-empty', false);
    try {
      const d = await api('/tasks/next', { skip: skipped.slice(-50) });
      current = d.task;
      if (!current) return show('task-empty');
      fillPair('t', current); setText($('t-note'), current.note); show('t-why', !!current.note);
      const f = $('f-task'); f.reset(); show('prop-wrap', false); show('t-diff', false); $('t-send').disabled = true; show('task');
    } catch (e) { say(errText(e.message), e.message !== 'daily_cap'); }
  }
  // Chọn "Cần sửa": điền sẵn câu Việt để sửa thẳng (cột Pāli là bản gốc, không sửa), hiện chỗ khác nhau (chữ đưa vào bằng textContent)
  function pick(v) {
    const f = $('f-task'); if (!current) return;
    f.querySelector(`input[name=decision][value=${v}]`).checked = true;
    $('t-send').disabled = false;
    if (current.practice) { prPassed = false; show('pr-fb', false); setText($('t-send'), L().pr.check); show('skip'); }
    show('prop-wrap', v === 'change');
    if (v === 'change' && !f.proposal.value) f.proposal.value = current.vi || '';
    showDiff();
  }
  function showDiff() {
    const f = $('f-task'), d = $('t-diff');
    const a = String(current && current.vi || '').split(/\s+/), b = f.proposal.value.split(/\s+/);
    if (!current || f.decision.value !== 'change' || a.join(' ') === b.join(' ')) { show('t-diff', false); return; }
    d.replaceChildren(); const h = document.createElement('div'); h.className = 'tnv-small'; setText(h, L().diff_h); d.append(h);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || '', y = b[i] || '';
      if (x === y) { d.append(x + ' '); continue; }
      if (x) { const e = document.createElement('del'); setText(e, x); d.append(e, ' '); }
      if (y) { const e = document.createElement('ins'); setText(e, y); d.append(e, ' '); }
    }
    show('t-diff');
  }
  $('f-task').addEventListener('change', (ev) => { if (ev.target.name === 'decision') pick(ev.target.value); });
  $('f-task').proposal.addEventListener('input', showDiff);
  document.addEventListener('keydown', (ev) => {
    if ($('v-work').hidden || $('task').hidden) return;
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !$('t-send').disabled) { ev.preventDefault(); $('f-task').requestSubmit(); return; }
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(ev.target.tagName) && ev.target.type !== 'radio') return;
    if (ev.key === '1') pick('keep');
    if (ev.key === '2') pick('change');
  });
  $('f-task').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (!current) return;
    if (current.practice) { if (prPassed) practiceNext(); else practiceAnswer(f.decision.value); return; }
    try {
      await api(`/tasks/${current.id}/submit`, { decision: f.decision.value, proposal: f.proposal.value, note: f.note.value });
      say(L().thanks); loadTask();
    } catch (e) { say(errText(e.message), true); if (e.message === 'not_claimed') loadTask(); }
  });
  $('skip').addEventListener('click', async () => {
    if (!current) return;
    if (current.practice) { practiceAnswer('skip'); return; }
    try { await api(`/tasks/${current.id}/release`, {}); } catch (e) {}
    skipped.push(current.id);   // nhả cho người khác; mình không nhận lại ngay trong phiên này
    loadTask();
  });

  // ---- Kiểm lượt hai ----
  async function loadReview() {
    show('rev', false); show('rev-empty', false);
    try {
      const d = await api('/reviews/next', {});
      currentReview = d.review;
      if (!currentReview) return show('rev-empty');
      fillPair('r', currentReview.task);
      setText($('r-decision'), L().dec[currentReview.decision]);
      show('r-proposal-wrap', !!currentReview.proposal); setText($('r-proposal'), currentReview.proposal);
      show('r-note-wrap', !!currentReview.note); setText($('r-note'), currentReview.note);
      $('f-review').reset(); show('rev');
    } catch (e) { say(errText(e.message), true); }
  }
  $('f-review').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!currentReview) return;
    const result = ev.submitter && ev.submitter.value === 'return' ? 'return' : 'accept';
    try { await api(`/reviews/${currentReview.id}`, { result, note: ev.target.note.value }); say(L().thanks); }
    catch (e) { say(errText(e.message), true); }
    loadReview(); if (me.role === 'quan_tri') loadAdmin();
  });

  // ---- Mời người ----
  async function loadInvites() {
    const ul = $('inv-list'); ul.replaceChildren();
    try {
      const d = await api('/invites/list', {});
      for (const i of d.invites.slice(0, 10)) {
        const li = document.createElement('li');
        const day = new Date(i.created_at).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB');
        setText(li, `${day} · ${i.used_by_name ? '✓ ' + i.used_by_name : (i.expired ? (lang === 'vi' ? 'hết hạn' : 'expired') : (lang === 'vi' ? 'chưa dùng' : 'unused'))}`);
        ul.append(li);
      }
    } catch (e) {}
  }
  $('mk-invite').addEventListener('click', async () => {
    try {
      const d = await api('/invites', {});
      $('inv-link').value = d.link; show('inv-link-wrap'); loadInvites();
    } catch (e) { say(errText(e.message), true); }
  });
  $('inv-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('inv-link').value); say(L().copied); } catch (e) { $('inv-link').select(); }
  });

  // ---- Quản trị ----
  function button(label, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-2 btn-s'; setText(b, label);
    b.addEventListener('click', fn); return b;
  }
  async function act(id, action, reason) {
    try { await api(`/admin/volunteers/${id}`, { action, reason }); loadAdmin(); } catch (e) { say(errText(e.message), true); }
  }
  async function loadAdmin() {
    let d;
    try { d = await api('/admin/overview', {}); } catch (e) { say(errText(e.message), true); return; }
    const st = $('adm-stats'); st.replaceChildren();
    for (const [k, label] of Object.entries(L().st)) { const li = document.createElement('li'); setText(li, `${label}: ${d.stats[k]}`); st.append(li); }
    const el = $('adm-elig'); el.replaceChildren();
    if (!d.eligible.length) { const li = document.createElement('li'); setText(li, L().none); el.append(li); }
    for (const e of d.eligible) {
      const li = document.createElement('li');
      setText(li, `${e.name} · ${e.k16.kept} · ${Math.round(e.k16.accuracy * 100)}% · ${e.k16.weeks} ${lang === 'vi' ? 'tuần' : 'weeks'} `);
      li.append(button(L().promote, () => act(e.id, 'promote'))); el.append(li);
    }
    const fl = $('adm-flags'); fl.replaceChildren();
    if (!d.flags.length) { const li = document.createElement('li'); setText(li, L().none); fl.append(li); }
    for (const f of d.flags) {
      const li = document.createElement('li');
      setText(li, `${new Date(f.created_at).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB')} · ${f.display_name || '?'} · ${f.detail || f.kind} `);
      li.append(button(L().resolve, async () => { try { await api(`/admin/flags/${f.id}/resolve`, {}); loadAdmin(); } catch (e) {} }));
      fl.append(li);
    }
    const tb = $('adm-vols'); tb.replaceChildren();
    for (const v of d.volunteers) {
      const tr = document.createElement('tr');
      const cells = [v.display_name, L().roles[v.role], L().states[v.status] + (v.can_invite ? '' : ' · ✕✉'), v.k16.kept, v.k16.decided ? Math.round(v.k16.accuracy * 100) + '%' : '—'];
      for (const c of cells) { const td = document.createElement('td'); setText(td, c); tr.append(td); }
      const td = document.createElement('td'); td.className = 'tnv-acts';
      if (v.status !== 'locked' && v.id !== me.id) {
        if (v.role === 'ra_soat') td.append(button(L().promote, () => act(v.id, 'promote')));
        if (v.role === 'kiem_duyet') td.append(button(L().demote, () => act(v.id, 'demote')));
        if (v.status === 'paused') td.append(button(L().unpause, () => act(v.id, 'unpause')));
        else td.append(button(L().pause, () => act(v.id, 'pause')));
        td.append(button(v.can_invite ? L().stop_invite : L().allow_invite, () => act(v.id, v.can_invite ? 'stop_invite' : 'allow_invite')));
        td.append(button(L().lock, () => {
          const r = prompt(L().lock_ask, '1'); if (!r) return;
          if (!confirm(L().lock_sure)) return;
          act(v.id, 'lock', ({ 1: 'yeu_cau', 2: 'pha_hoai', 3: 'khac' })[r.trim()] || 'khac');
        }));
      }
      tr.append(td); tb.append(tr);
    }
  }

  start();
})();
