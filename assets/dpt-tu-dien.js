/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · góp bổ sung từ điển tên riêng ngay trên khung việc, và màn kiểm duyệt
   (Tổng Biên tập duyệt mẫu 04/12/2026, 07:58). Máy chủ: workers/dpt-api/src/tu-dien.js.
   Dùng chung máy gọi, người đăng nhập, hàng đang làm của assets/dpt-tnv.js (window.dptTnv).
   Quy tắc: mọi chữ từ máy chủ và từ người dùng đưa vào trang bằng textContent, không bao giờ innerHTML. */
(() => {
  'use strict';
  const H = () => window.dptTnv;
  if (!H()) return;
  const $ = (id) => document.getElementById(id);

  const T = {
    vi: {
      gop: 'Góp vào từ điển', pop_h: 'Góp vào từ điển tên riêng', row: 'hàng', auto: 'máy ghi sẵn',
      viet: 'Chữ người dịch viết', pali: 'Chữ Pāli đúng', pali_hint: '(bấm chữ ở cột 1)',
      loai: 'Loại', loai_v: { nguoi: 'Người', noi: 'Nơi chốn', khac: 'Khác' },
      viec: 'Máy nên làm gì với chữ này',
      viec_v: {
        sua: ['Sửa thành chữ Pāli ở mọi bài', 'Tên riêng viết sai dấu, đối chiếu được với bản Pāli.'],
        di_ban: ['Dị bản, chỉ đánh dấu', 'Ấn bản khác viết thế; không sửa, để người đọc thấy.'],
        giu: ['Giữ nguyên, không phải lỗi', 'Chữ Việt thông dụng hoặc máy nghi nhầm.'],
      },
      viec_s: { sua: 'sửa', di_ban: 'dị bản', giu: 'giữ nguyên' },
      note: 'Bằng chứng', note_opt: '(không bắt buộc)',
      in_row: (w) => `Có trong bản Pāli của hàng này (${w}).`, not_in_row: 'Chưa thấy chữ này trong bản Pāli của hàng. Người duyệt sẽ xem kỹ hơn.',
      dict_none: 'Từ điển chưa có chữ này.',
      dict_has: (st, n, bai) => `Từ điển đang để "${st}"${n ? `, gặp ở ${n} chỗ` : ''}${bai ? ` (${bai})` : ''}.`,
      dict_locked: 'Dòng này đã được người phụ trách quyết định; chỉ Quản trị đổi được.',
      st_v: { may: 'máy sửa', duyet: 'đã duyệt', cho: 'chờ duyệt', 'di-ban': 'dị bản', giu: 'giữ nguyên' },
      wait_note: 'Chưa đổi gì trên trang cho tới khi được duyệt.', cancel: 'Huỷ', send: 'Gửi đề xuất',
      sent: (v, p) => `Đã gửi đề xuất "${v}${p ? ' → ' + p : ''}". Người duyệt sẽ xem. Quý vị cứ làm tiếp hàng này.`,
      merged: 'Đã có người góp đúng như vậy; quý vị được ghi là người cùng ý. Xin cảm ơn.',
      before: (n) => `Lần trước đề xuất giống thế chưa được nhận${n ? ': ' + n : ''}.`,
      mine_h: 'Đề xuất từ điển của quý vị', mine_left: (l, c) => `Hôm nay còn ${l} / ${c}`,
      mine_how: 'Đang làm việc, bấm một chữ ở cột 3 để mở khung sửa chữ, rồi chọn "Góp vào từ điển".',
      mine_none: 'Quý vị chưa góp mục nào.', mine_paused: 'Nút góp đang tạm khoá. Quản trị sẽ xem lại.',
      s_v: { cho: 'Chờ duyệt', nhan: 'Đã nhận', khong: 'Chưa nhận' },
      cung_y: (n) => `${n} người cùng ý`, reviewer_said: 'Người duyệt: ',
      rv_h: 'Từ điển · kiểm duyệt đề xuất',
      rv_lead: 'Mục đã nhận chưa đổi trang ngay: mỗi đêm máy gom lại để người phụ trách xem rồi đưa vào.',
      f_v: { cho: 'Chờ duyệt', qt: 'Cần Quản trị', nhan: 'Đã nhận, chờ vào kho', khong: 'Không nhận' },
      rv_none: 'Không có đề xuất nào ở đây.', places: 'chỗ',
      by: (n, c) => `${n} gửi${c ? ', ' + c + ' cùng ý' : ''}`,
      k_h: 'Máy kiểm', k_row: (w) => `Có trong bản Pāli của hàng (${w}).`, k_norow: 'Chưa thấy trong bản Pāli của hàng.',
      k_sim: (n) => `Giống chữ Việt ${n}% khi bỏ dấu.`, k_effect: (n, b) => `Nhận thì máy đổi ở ${n} chỗ${b ? ', ' + b + ' bài' : ''}.`,
      d_h: 'Từ điển hiện tại', d_state: 'trạng thái', d_guess: 'chữ Pāli', d_bai: 'bài', d_src: 'nguồn', d_none: 'Chưa có dòng nào.',
      ctx_h: 'Ngữ cảnh', ctx_pali: 'Pāli', ctx_vi: 'bản HT Minh Châu', ev_h: 'Bằng chứng người góp ghi',
      dec_pali: 'Chữ Pāli sẽ ghi', dec_edit: '(sửa được)', dec_st: 'Đặt trạng thái',
      dec_st_v: { duyet: 'Sửa ở mọi bài (duyet)', 'di-ban': 'Dị bản (di-ban)', giu: 'Giữ nguyên (giu)' },
      accept: 'Nhận', reject: 'Không nhận', later: 'Để sau', own: 'Quý vị không duyệt được đề xuất của chính mình.',
      locked: 'Dòng này đã được người phụ trách quyết định; chỉ Quản trị đổi được.',
      reason: 'Lý do (không bắt buộc)', reasons: ['Không có trong bản Pāli', 'Chữ Việt thông dụng', 'Là dị bản, không phải lỗi', 'Đã có trong từ điển'],
      done_ok: 'Đã nhận. Mục này được gom trong đợt cập nhật đêm nay.', done_no: 'Đã ghi "không nhận".',
      out_nhan: (st, p) => `Đã nhận: ${st}${p ? ' · ' + p : ''}`, out_khong: 'Không nhận',
      err: {
        viet_not_in_row: 'Chữ này không có trong cột Việt của hàng.', viet_short: 'Chữ hơi ngắn, xin chọn cả chữ.', viet_long: 'Chữ hơi dài, xin chọn một chữ hay một tên.',
        viet_chars: 'Chữ có ký tự không dùng được.', pali_required: 'Xin ghi chữ Pāli.', pali_short: 'Chữ Pāli quá ngắn.',
        pali_long: 'Chữ Pāli quá dài.', pali_chars: 'Chữ Pāli chỉ gồm chữ cái Pāli (ā ī ū ṅ ñ ṭ ḍ ṇ ḷ ṃ) và dấu cách.',
        bad_viec: 'Xin chọn việc máy nên làm.', bad_row: 'Chưa tìm thấy hàng này, xin tải lại trang.', gop_cap: 'Hôm nay quý vị đã góp đủ số đề xuất. Mai góp tiếp được.',
        gop_paused: 'Nút góp đang tạm khoá. Quản trị sẽ xem lại.', dict_reviewer_only: 'Quý vị chưa được giao duyệt từ điển.',
        not_own: 'Quý vị không duyệt được đề xuất của chính mình.', admin_only_row: 'Dòng này chỉ Quản trị đổi được.',
        already_decided: 'Đề xuất này đã có người xét.',
      },
    },
    en: {
      gop: 'Add to dictionary', pop_h: 'Suggest a proper-name dictionary entry', row: 'row', auto: 'filled in for you',
      viet: 'As the translator wrote it', pali: 'Correct Pāli', pali_hint: '(click a word in column 1)',
      loai: 'Kind', loai_v: { nguoi: 'Person', noi: 'Place', khac: 'Other' },
      viec: 'What should the machine do with this word',
      viec_v: {
        sua: ['Correct to the Pāli in every sutta', 'A proper name with wrong diacritics, confirmed by the Pāli text.'],
        di_ban: ['Variant reading, mark only', 'Another edition spells it this way; do not change, let readers see it.'],
        giu: ['Leave as is, not an error', 'A common Vietnamese word, or the machine flagged it by mistake.'],
      },
      viec_s: { sua: 'correct', di_ban: 'variant', giu: 'leave' },
      note: 'Evidence', note_opt: '(optional)',
      in_row: (w) => `Found in this row's Pāli (${w}).`, not_in_row: 'Not found in this row\'s Pāli yet. The reviewer will look more closely.',
      dict_none: 'The dictionary does not have this word yet.',
      dict_has: (st, n, bai) => `The dictionary has it as "${st}"${n ? `, ${n} places` : ''}${bai ? ` (${bai})` : ''}.`,
      dict_locked: 'This row was decided by the editor: only an administrator can change it.',
      st_v: { may: 'machine fix', duyet: 'approved', cho: 'waiting', 'di-ban': 'variant', giu: 'leave' },
      wait_note: 'Nothing changes on the pages until it is approved.', cancel: 'Cancel', send: 'Send suggestion',
      sent: (v, p) => `Suggestion "${v}${p ? ' → ' + p : ''}" sent. A reviewer will look at it. Please carry on with this row.`,
      merged: 'Someone already suggested exactly this; you are counted as agreeing. Thank you.',
      before: (n) => `A similar suggestion was not accepted before${n ? ': ' + n : ''}.`,
      mine_h: 'Your dictionary suggestions', mine_left: (l, c) => `${l} / ${c} left today`,
      mine_how: 'While working, tap a word in column 3 to open the word editor, then choose "Add to dictionary".',
      mine_none: 'No suggestions yet.', mine_paused: 'Suggestions are paused for now. An administrator will review.',
      s_v: { cho: 'Waiting', nhan: 'Accepted', khong: 'Not accepted' },
      cung_y: (n) => `${n} agreed`, reviewer_said: 'Reviewer: ',
      rv_h: 'Dictionary · review suggestions',
      rv_lead: 'Accepted entries do not change pages at once: each night they are gathered for the editor to review.',
      f_v: { cho: 'Waiting', qt: 'Needs admin', nhan: 'Accepted, not yet merged', khong: 'Not accepted' },
      rv_none: 'Nothing here.', places: 'places',
      by: (n, c) => `sent by ${n}${c ? ', ' + c + ' agreed' : ''}`,
      k_h: 'Machine checks', k_row: (w) => `Found in this row's Pāli (${w}).`, k_norow: 'Not found in this row\'s Pāli.',
      k_sim: (n) => `${n}% similar to the Vietnamese spelling without diacritics.`, k_effect: (n, b) => `Accepting changes ${n} places${b ? ' in ' + b + ' suttas' : ''}.`,
      d_h: 'Current dictionary', d_state: 'status', d_guess: 'Pāli', d_bai: 'suttas', d_src: 'source', d_none: 'No row yet.',
      ctx_h: 'Context', ctx_pali: 'Pāli', ctx_vi: 'Ven. Minh Châu', ev_h: 'Evidence from the contributor',
      dec_pali: 'Pāli to record', dec_edit: '(editable)', dec_st: 'Set status',
      dec_st_v: { duyet: 'Correct everywhere (duyet)', 'di-ban': 'Variant (di-ban)', giu: 'Leave (giu)' },
      accept: 'Accept', reject: 'Do not accept', later: 'Later', own: 'You cannot review your own suggestion.',
      locked: 'Rows already decided by the editor can only be changed by an administrator.',
      reason: 'Reason (optional)', reasons: ['Not in the Pāli', 'Common Vietnamese word', 'Variant, not an error', 'Already in the dictionary'],
      done_ok: 'Accepted. It joins tonight\'s update.', done_no: 'Marked as not accepted.',
      out_nhan: (st, p) => `Accepted: ${st}${p ? ' · ' + p : ''}`, out_khong: 'Not accepted',
      err: {
        viet_not_in_row: 'This word is not in the Vietnamese column of this row.', viet_short: 'The word is a little short; please select the whole word.', viet_long: 'The word is a little long; please select one word or one name.',
        viet_chars: 'Contains characters that cannot be used.', pali_required: 'Please write the Pāli.', pali_short: 'Pāli too short.',
        pali_long: 'Pāli too long.', pali_chars: 'Pāli may only contain Pāli letters (ā ī ū ṅ ñ ṭ ḍ ṇ ḷ ṃ) and spaces.',
        bad_viec: 'Please choose what the machine should do.', bad_row: 'This row could not be found yet; please reload the page.', gop_cap: 'You have reached today\'s suggestion limit. More tomorrow.',
        gop_paused: 'Suggestions are paused for now. An administrator will review.', dict_reviewer_only: 'You have not been asked to review the dictionary.',
        not_own: 'You cannot review your own suggestion.', admin_only_row: 'Only an administrator can change this row.',
        already_decided: 'Someone has already decided this suggestion.',
      },
    },
  };

  // ---- Hướng dẫn (i) cho mọi chỗ người dùng thao tác (Sư dặn 04/12/2026, 08:13) ----
  H().addTips({
    td_what: 'Góp cách viết đúng của một tên riêng, địa danh. Đề xuất vào hàng chờ; người duyệt xem rồi mới đưa vào từ điển. Trang kinh chưa đổi gì cho tới khi được duyệt.',
    td_viet: 'Chữ đúng như Hòa thượng viết ở cột 2, máy tự điền. Không sửa ô này.',
    td_pali: 'Cách viết Pāli đúng của tên ấy, theo cột 1. Bấm vào một chữ ở cột 1 để lấy chữ ấy, rồi bỏ đuôi biến cách nếu có (mālukyaputtassa → Mālukyaputta).',
    td_loai: 'Tên người, tên nơi chốn (làng, thành, sông, núi, tinh xá), hoặc khác. Chỉ để sắp xếp từ điển; không chắc thì để Người.',
    td_viec: 'Sửa: máy đổi chữ này thành chữ Pāli ở mọi bài. Dị bản: ấn bản khác viết thế, máy chỉ gạch sóng. Giữ nguyên: không phải lỗi, máy thôi đánh dấu.',
    td_note: 'Vì sao quý vị chắc: chữ ở cột 1, bài khác cũng viết thế, từ điển nào ghi. Người duyệt đọc phần này trước.',
    td_mach: 'Máy so trước: chữ Pāli có trong cột 1 của hàng này không, và từ điển đang ghi gì cho chữ ấy. Chỉ để quý vị và người duyệt tham khảo; máy không tự chặn.',
    td_send: 'Gửi đề xuất vào hàng chờ. Quý vị vẫn làm tiếp hàng đang làm. Mỗi ngày góp được 10 đề xuất (30 khi đã có 30 việc được giữ).',
    td_sel: 'Chữ máy chưa đánh dấu: bôi đen chữ ấy rồi bấm nút này để góp vào từ điển.',
    td_mine: 'Các đề xuất quý vị đã gửi. Chờ duyệt: chưa ai xem. Đã nhận: được gom trong đêm; người phụ trách đưa vào thì trang kinh đổi. Chưa nhận: xem lời người duyệt bên dưới.',
    td_left: 'Số đề xuất quý vị còn gửi được hôm nay. Tính lại lúc 0 giờ (giờ Việt Nam).',
    td_rv: 'Quản trị và người được giao duyệt từ điển xem từng đề xuất ở đây. Không ai duyệt được đề xuất của chính mình.',
    td_filt: 'Chờ duyệt: chưa ai xét. Cần Quản trị: đụng dòng đã được người phụ trách quyết định. Đã nhận: chờ đợt cập nhật đêm nay. Không nhận: đã từ chối trong 30 ngày qua.',
    td_k: 'Máy so chữ Pāli với cột 1 của hàng, đo độ giống với chữ Việt khi bỏ dấu, và đếm số chỗ sẽ đổi nếu nhận.',
    td_d: 'Dòng đang có trong tệp từ điển cho chữ Việt này: trạng thái, chữ Pāli, các bài có chữ ấy (bấm để mở).',
    td_ctx: 'Hàng kinh nơi người góp thấy chữ này: cột Pāli và bản dịch, chữ được tô vàng.',
    td_dec_pali: 'Chữ Pāli sẽ ghi vào từ điển. Sửa được nếu người góp viết chưa đúng.',
    td_dec_st: 'duyet: máy sửa ở mọi bài. di-ban: chỉ gạch sóng kèm gợi ý. giu: không đụng chữ này nữa.',
    td_reason: 'Lời ngắn cho người góp, hiện trong thẻ đề xuất của họ. Bấm một lý do có sẵn hoặc tự ghi.',
    dict_grant: 'Cho người này duyệt đề xuất từ điển của người khác (thẻ "Từ điển · kiểm duyệt"). Dòng đã được người phụ trách quyết định vẫn chỉ Quản trị đổi được. Bấm lần nữa để thôi.',
    gop_unpause: 'Nút góp từ điển của người này đang tạm khoá vì nhiều đề xuất gần đây chưa được nhận. Bấm để mở lại.',
    td_acts: 'Nhận (phím Y): vào đợt cập nhật đêm nay. Không nhận (N): ghi lý do cho người góp. Để sau (→): sang đề xuất kế, chưa quyết.',
  }, {
    td_what: 'Suggest the correct spelling of a proper name or place name. The suggestion goes into a queue; a reviewer checks it before it enters the dictionary. Nothing changes on the sutta pages until then.',
    td_viet: 'The word exactly as the Venerable wrote it in column 2, filled in for you. Do not change it.',
    td_pali: 'The correct Pāli spelling of the name, from column 1. Click a word in column 1 to take it, then drop any case ending (mālukyaputtassa → Mālukyaputta).',
    td_loai: 'A person, a place (village, city, river, mountain, monastery), or other. Only for sorting the dictionary; if unsure, leave Person.',
    td_viec: 'Correct: the machine changes this word to the Pāli in every sutta. Variant: another edition spells it this way; the machine only underlines it. Leave: not an error; the machine stops flagging it.',
    td_note: 'Why you are sure: the word in column 1, other suttas spell it the same, which dictionary gives it. The reviewer reads this first.',
    td_mach: 'Checks made beforehand: whether the Pāli is in column 1 of this row, and what the dictionary has for the word. For reference only; nothing is blocked.',
    td_send: 'Send the suggestion to the queue. You carry on with the current row. Up to 10 suggestions a day (30 once 30 of your tasks have been kept).',
    td_sel: 'For words the machine did not flag: select the word, then press this button to suggest a dictionary entry.',
    td_mine: 'Suggestions you have sent. Waiting: not reviewed yet. Accepted: gathered that night; the pages change once the editor adds it. Not accepted: see the reviewer\'s note below.',
    td_left: 'How many suggestions you can still send today. Resets at midnight Vietnam time.',
    td_rv: 'Administrators and those asked to review the dictionary check each suggestion here. Nobody can review their own suggestion.',
    td_filt: 'Waiting: not yet decided. Needs admin: touches a row already decided by the editor. Accepted: waiting for tonight\'s update. Not accepted: declined in the last 30 days.',
    td_k: 'The machine looks for the Pāli in column 1 of the row, measures similarity to the Vietnamese spelling without diacritics, and counts how many places would change.',
    td_d: 'The row the dictionary file has now for this word: status, Pāli, and the suttas where it occurs (click to open).',
    td_ctx: 'The row where the contributor saw the word: Pāli and translation, with the word highlighted.',
    td_dec_pali: 'The Pāli that will be recorded. Edit it if the contributor\'s spelling is not quite right.',
    td_dec_st: 'duyet: corrected in every sutta. di-ban: underlined with a hint only. giu: the word is left alone.',
    td_reason: 'A short note for the contributor, shown on their suggestion. Pick a ready reason or write your own.',
    dict_grant: 'Let this person review other people\'s dictionary suggestions (the "Dictionary · review" card). Rows the editor decided still need an administrator. Press again to stop.',
    gop_unpause: 'This person\'s suggestion button is paused because many recent suggestions were not accepted. Press to re-enable.',
    td_acts: 'Accept (Y): joins tonight\'s update. Do not accept (N): give the contributor a reason. Later (→): move to the next suggestion without deciding.',
  });
  const info = (key) => H().info(key);
  const L = () => T[H().lang()] || T.vi;
  const err = (code) => L().err[code] || H().errText(code);
  const call = (p, b) => (H().demo ? demo(p, b || {}) : H().api(p, b || {}));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
  const code = (s) => String(s || '').toUpperCase().replace(/^([A-Z]+)/, '$1 ');

  // ---- Quy tắc giống máy chủ (chỉ để báo trước; máy chủ kiểm lại) ----
  const tdKey = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[\s\-–]+/g, '');
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  function paliInRow(pali, rowPali) {
    const stem = fold(pali).replace(/[^a-z]/g, '').replace(/[aeiou]+$/, '');
    if (stem.length < 3) return null;
    for (const w of String(rowPali || '').split(/[^\p{L}\p{M}]+/u)) if (w && fold(w).replace(/[^a-z]/g, '').includes(stem)) return w.normalize('NFC');
    return null;
  }
  const LOCKED = ['duyet', 'di-ban', 'giu'];
  let dict = null;
  async function loadDict() {
    if (dict) return dict;
    dict = new Map();
    try {
      const r = await fetch('/data/dpt/ten-rieng.tsv', { credentials: 'same-origin' });
      if (r.ok) {
        let cols = null;
        for (const line of (await r.text()).split('\n')) {
          if (!line || line[0] === '#') continue;
          const f = line.replace(/\r$/, '').split('\t');
          if (!cols) { cols = f; continue; }
          const row = {}; cols.forEach((c, i) => { row[c] = f[i] || ''; });
          if (row.viet) dict.set(tdKey(row.viet), row);
        }
      }
    } catch (e) { /* không đọc được thì bỏ qua phần báo trước */ }
    return dict;
  }

  // ================= Người góp: khung nhỏ ngay tại chữ =================
  let pop = null, selBtn = null;
  const canGop = () => { const me = H().me(), cur = H().current(); return !!(me && me.status === 'active' && !me.gop_paused && cur && !cur.practice); };

  function closePop() { if (pop) pop.remove(); pop = null; document.querySelectorAll('#t-c3 .td-on').forEach((x) => x.classList.remove('td-on')); }
  function hideSelBtn() { if (selBtn) selBtn.remove(); selBtn = null; }
  function place(box, rect) {
    const w = Math.min(440, document.documentElement.clientWidth - 16);
    box.style.width = w + 'px';
    let left = rect.left + window.scrollX + rect.width / 2 - w / 2;
    left = Math.max(8 + window.scrollX, Math.min(left, window.scrollX + document.documentElement.clientWidth - w - 8));
    box.style.left = left + 'px'; box.style.top = (rect.bottom + window.scrollY + 10) + 'px';
    const arrow = box.querySelector('.td-arrow');
    if (arrow) arrow.style.left = Math.max(14, Math.min(w - 26, rect.left + window.scrollX + rect.width / 2 - left - 6)) + 'px';
  }

  function openFromSpan(sp) {
    let viet = sp.textContent, guess = '';
    if (sp.classList.contains('fx')) {
      // Chữ máy đã sửa: chữ người dịch viết nằm ở data-o (dpt-tnv.js ghi sẵn).
      if (sp.dataset.o) viet = sp.dataset.o;
      guess = sp.textContent;
    } else {
      const m = /(?:Có thể là|Maybe):\s*([^\s(.,;]+)/.exec(sp.title || '');
      if (m) guess = m[1];
    }
    sp.classList.add('td-on');
    openPop(viet.trim(), guess, sp.getBoundingClientRect());
  }

  function seg(name, opts, value) {
    const box = el('div', 'td-seg'); box.setAttribute('role', 'radiogroup');
    for (const [v, label] of opts) {
      const b = el('button', v === value ? 'on' : '', label); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', v === value ? 'true' : 'false');
      b.addEventListener('click', () => { box.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); box.dataset.value = v; box.dispatchEvent(new Event('change')); });
      box.append(b);
    }
    box.dataset.value = value || ''; box.dataset.name = name;
    return box;
  }
  function chk(kind, text) { const r = el('div', 'td-chk'); r.append(el('span', 'td-d ' + kind, kind === 'ok' ? '✓' : kind === 'w' ? '!' : '✕'), el('span', '', text)); return r; }

  async function openPop(viet, guess, rect) {
    closePop(); hideSelBtn();
    const cur = H().current(); if (!cur) return;
    const t = L();
    pop = el('form', 'td-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t.pop_h);
    const h3 = el('h3', '', t.pop_h); h3.append(info('td_what'));
    pop.append(el('span', 'td-arrow'), h3, el('div', 'td-from', `${code(cur.sutta)} · ${t.row} ${cur.row} · ${t.auto}`));
    const two = el('div', 'td-two');
    const l1 = el('label'); const s1 = el('span', '', t.viet); s1.append(info('td_viet')); l1.append(s1); const iv = el('input', 'td-ro'); iv.type = 'text'; iv.readOnly = true; iv.value = viet; iv.lang = 'vi'; l1.append(iv);
    const l2 = el('label'); const s2 = el('span', '', t.pali + ' '); s2.append(el('small', '', t.pali_hint), info('td_pali')); l2.append(s2);
    const ip = el('input'); ip.type = 'text'; ip.name = 'pali'; ip.lang = 'pi'; ip.maxLength = 60; ip.value = guess; ip.autocomplete = 'off'; ip.spellcheck = false; l2.append(ip);
    two.append(l1, l2); pop.append(two);
    const lb1 = el('div', 'td-lbl', t.loai); lb1.append(info('td_loai')); pop.append(lb1);
    const sLoai = seg('loai', Object.entries(t.loai_v), 'nguoi'); pop.append(sLoai);
    const lb2 = el('div', 'td-lbl', t.viec); lb2.append(info('td_viec')); pop.append(lb2);
    const radios = el('div', 'td-radios');
    for (const [v, [b, s]] of Object.entries(t.viec_v)) {
      const lab = el('label', 'td-radio' + (v === 'sua' ? ' on' : ''));
      const r = el('input'); r.type = 'radio'; r.name = 'viec'; r.value = v; r.checked = v === 'sua';
      const tx = el('span'); tx.append(el('b', '', b), el('small', '', s)); lab.append(r, tx); radios.append(lab);
    }
    radios.addEventListener('change', () => radios.querySelectorAll('.td-radio').forEach((x) => x.classList.toggle('on', x.querySelector('input').checked)));
    pop.append(radios);
    const l3 = el('label'); const s3 = el('span', '', t.note + ' '); s3.append(el('small', '', t.note_opt), info('td_note')); l3.append(s3);
    const nt = el('textarea'); nt.rows = 2; nt.maxLength = 500; l3.append(nt); pop.append(l3);
    const mach = el('div', 'td-mach'); pop.append(mach);
    const act = el('div', 'td-act'); act.append(el('span', 'td-small', t.wait_note));
    const btns = el('span', 'td-btns');
    const bc = el('button', 'btn btn-2', t.cancel); bc.type = 'button'; bc.addEventListener('click', closePop);
    const bs = el('button', 'btn', t.send); bs.type = 'submit';
    btns.append(bc, bs, info('td_send')); act.append(btns); pop.append(act);
    document.body.append(pop); place(pop, rect);

    const d = await loadDict();
    const refresh = () => {
      mach.replaceChildren();
      const mh = el('div', 'td-mh', L().k_h); mh.append(info('td_mach')); mach.append(mh);
      const viec = (pop && pop.viec && pop.viec.value) || 'sua';
      if (viec !== 'giu' || ip.value.trim()) {
        const w = ip.value.trim() ? paliInRow(ip.value, cur.pali) : null;
        mach.append(w ? chk('ok', t.in_row(w)) : chk('w', t.not_in_row));
      }
      const row = d.get(tdKey(viet));
      if (!row) mach.append(chk('ok', t.dict_none));
      else {
        mach.append(chk('w', t.dict_has(t.st_v[row.trang_thai] || row.trang_thai, row.so_lan, String(row.bai || '').split(',').slice(0, 3).map(code).join(', '))));
        if (LOCKED.includes(row.trang_thai) || row.nguon === 'su') mach.append(chk('w', t.dict_locked));
      }
    };
    ip.addEventListener('input', refresh); radios.addEventListener('change', refresh); refresh();
    ip.focus();
    pop.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      bs.disabled = true;
      const viec = pop.viec.value, pali = ip.value.trim();
      try {
        const r = await call('/tu-dien/gop', { viet, pali, loai: sLoai.dataset.value || null, viec, sutta: cur.sutta, row_no: cur.row_no, note: nt.value });
        let msg = r.merged ? t.merged : t.sent(viet, viec === 'giu' ? '' : pali);
        if (r.truoc != null) msg += ' ' + t.before(r.truoc);
        H().say(msg); closePop(); loadMine();
      } catch (e) { H().say(err(e.message), true); bs.disabled = false; }
    });
  }

  // Bấm một chữ ở cột 1 khi khung đang mở: lấy chữ ấy làm chữ Pāli (viết hoa chữ đầu như tên riêng).
  function wordAt(x, y) {
    let node, off;
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return ''; node = r.startContainer; off = r.startOffset; }
    else if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (!p) return ''; node = p.offsetNode; off = p.offset; }
    if (!node || node.nodeType !== 3) return '';
    const s = node.nodeValue, isL = (c) => /[\p{L}\p{M}]/u.test(c);
    let a = off, b = off;
    while (a > 0 && isL(s[a - 1])) a--;
    while (b < s.length && isL(s[b])) b++;
    return s.slice(a, b);
  }

  document.addEventListener('click', (ev) => {
    const tg = ev.target;
    if (selBtn && selBtn.contains(tg)) return;
    if (pop && tg.closest && tg.closest('#t-pali')) {
      const w = wordAt(ev.clientX, ev.clientY);
      if (w) { const ip = pop.querySelector('input[name=pali]'); ip.value = w.charAt(0).toUpperCase() + w.slice(1); ip.dispatchEvent(new Event('input')); }
      return;
    }
    if (pop && !pop.contains(tg)) closePop();
    if (selBtn) hideSelBtn();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { closePop(); hideSelBtn(); } });
  // Bôi đen một chữ máy không đánh dấu ở cột 3 (hoặc cột 2) → nút nhỏ "Góp vào từ điển".
  const onSelect = () => setTimeout(() => {
    if (pop || !canGop()) return;
    const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return;
    const text = s.toString().replace(/\s+/g, ' ').trim();
    const r = s.getRangeAt(0), host = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
    if (!host.closest || !host.closest('#t-c3, #t-vi') || text.length < 2 || text.length > 60 || /[0-9<>{}]/.test(text)) return;
    hideSelBtn();
    const rect = r.getBoundingClientRect();
    selBtn = el('span', 'td-selwrap'); const sb = el('button', 'td-selbtn', L().gop); sb.type = 'button'; selBtn.append(sb, info('td_sel'));
    selBtn.style.left = (rect.left + window.scrollX) + 'px'; selBtn.style.top = (rect.bottom + window.scrollY + 6) + 'px';
    sb.addEventListener('click', (ev) => { ev.stopPropagation(); hideSelBtn(); openPop(text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''), '', rect); });
    document.body.append(selBtn);
  }, 0);
  document.addEventListener('mouseup', onSelect);
  document.addEventListener('touchend', onSelect);

  // ================= "Đề xuất từ điển của quý vị" =================
  function section(id, after) {
    let s = $(id);
    if (!s) { s = el('section', 'tnv-card td-card'); s.id = id; s.hidden = true; const a = $(after); a.parentNode.insertBefore(s, a.nextSibling); }
    return s;
  }
  function pill(st, text) { return el('span', 'td-pill ' + st, text); }
  async function loadMine() {
    const me = H().me(), s = section('v-gop', 'v-work');
    if (!me || me.status !== 'active') { s.hidden = true; return; }
    const t = L(); s.replaceChildren();
    const head = el('div', 'td-head'); const h2 = el('h2', '', t.mine_h); h2.append(info('td_mine')); head.append(h2);
    const leftW = el('span', 'td-small'); const left = el('span'); leftW.append(left, info('td_left')); head.append(leftW); s.append(head);
    s.append(el('p', 'td-small', me.gop_paused ? t.mine_paused : t.mine_how));
    const ul = el('ul', 'td-mine'); s.append(ul); s.hidden = false;
    let d;
    try { d = await call('/tu-dien/cua-toi', {}); } catch (e) { s.hidden = true; return; }
    left.textContent = t.mine_left(d.left, d.cap);
    if (!d.items.length) { ul.append(el('li', 'td-small', t.mine_none)); return; }
    for (const it of d.items.slice(0, 20)) {
      const li = el('li'), w = el('div', 'td-w'), name = el('span');
      name.append(el('b', '', it.viet));
      const p = it.status === 'nhan' ? it.pali_nhan : it.pali;
      if (p) { name.append(' → '); name.append(el('span', 'td-pali', p)); }
      w.append(name, pill(it.status, t.s_v[it.status])); li.append(w);
      const bits = [t.loai_v[it.loai] || '', t.viec_s[it.viec], `${code(it.sutta)} · ${t.row} ${it.row_label || it.row_no}`, new Date(it.reviewed_at || it.created_at).toLocaleDateString(H().lang() === 'vi' ? 'vi-VN' : 'en-GB')];
      if (it.cung_y) bits.push(t.cung_y(it.cung_y));
      li.append(el('div', 'td-r', bits.filter(Boolean).join(' · ')));
      if (it.review_note) li.append(el('div', 'td-rv', t.reviewer_said + it.review_note));
      ul.append(li);
    }
  }

  // ================= Kiểm duyệt (Quản trị và người được giao) =================
  let rvLoc = 'cho', rvItems = [], rvSel = null, rvAdmin = false;
  async function loadReview() {
    const me = H().me(), s = section('v-tudien', 'v-gop');
    if (!me || !(me.can_dict || me.role === 'quan_tri') || me.status !== 'active') { s.hidden = true; return; }
    const t = L(); s.hidden = false; s.replaceChildren();
    const rh = el('h2', '', t.rv_h); rh.append(info('td_rv')); s.append(rh, el('p', 'td-small', t.rv_lead));
    let d;
    try { d = await call('/tu-dien/cho', { loc: rvLoc }); } catch (e) { H().say(err(e.message), true); return; }
    rvItems = d.items; rvAdmin = !!d.admin;
    const filt = el('div', 'td-filt');
    for (const k of ['cho', 'qt', 'nhan', 'khong']) {
      const n = d.counts && d.counts[k] != null ? ' ' + d.counts[k] : '';
      const b = el('button', k === rvLoc ? 'on' : '', t.f_v[k] + n); b.type = 'button';
      b.addEventListener('click', () => { rvLoc = k; rvSel = null; loadReview(); });
      filt.append(b);
    }
    filt.append(info('td_filt')); s.append(filt);
    const body = el('div', 'td-body'), list = el('div', 'td-list'), det = el('div', 'td-det'); det.id = 'td-det';
    body.append(list, det); s.append(body);
    if (!rvItems.length) { list.append(el('div', 'td-small td-empty', t.rv_none)); return; }
    if (!rvSel || !rvItems.some((x) => x.id === rvSel)) rvSel = rvItems[0].id;
    for (const it of rvItems) {
      const b = el('button', 'td-it' + (it.id === rvSel ? ' on' : '')); b.type = 'button';
      const w = el('div', 'td-w'), name = el('span'); name.append(el('b', '', it.viet));
      const p = it.status === 'nhan' ? it.pali_nhan : it.pali;
      if (p) { name.append(' → '); name.append(el('span', 'td-pali', p)); }
      w.append(name, pill(it.viec === 'sua' ? 'duyet' : 'khong', t.viec_s[it.viec])); b.append(w);
      const k = it.kiem || {}, dd = k.tu_dien || {};
      const bits = [t.loai_v[it.loai] || '', code(it.sutta), dd.so_lan ? `${dd.so_lan} ${t.places}` : '', it.cung_y ? t.cung_y(it.cung_y + 1) : ''];
      b.append(el('div', 'td-r', bits.filter(Boolean).join(' · ')));
      if (k.can_qt && it.status === 'cho') b.append(el('div', 'td-lock', '🔒 ' + t.f_v.qt));
      b.addEventListener('click', () => { rvSel = it.id; list.querySelectorAll('.td-it').forEach((x) => x.classList.toggle('on', x === b)); showDetail(it); });
      list.append(b);
    }
    showDetail(rvItems.find((x) => x.id === rvSel));
  }

  // Tô chữ trong ngữ cảnh: tìm không phân biệt hoa thường; không thấy thì để nguyên.
  function marked(text, word) {
    const p = el('p', 'td-ctx-t'); const s = String(text || '');
    const i = word ? s.toLowerCase().indexOf(String(word).toLowerCase()) : -1;
    if (i < 0) { p.textContent = s; return p; }
    const from = Math.max(0, i - 160), to = Math.min(s.length, i + word.length + 220);
    p.append((from ? '… ' : '') + s.slice(from, i)); p.append(el('mark', '', s.slice(i, i + word.length))); p.append(s.slice(i + word.length, to) + (to < s.length ? ' …' : ''));
    return p;
  }
  function box(title, tip) { const b = el('div', 'td-box'), h = el('h4', '', title); if (tip) h.append(info(tip)); b.append(h); return b; }

  function showDetail(it) {
    const det = $('td-det'); if (!det || !it) return;
    const t = L(), k = it.kiem || {}, dd = k.tu_dien;
    det.replaceChildren();
    const head = el('div', 'td-dh'); head.append(el('span', 'td-v', it.viet));
    const p = it.status === 'nhan' ? it.pali_nhan : it.pali;
    if (p) { head.append(el('span', 'td-arr', '→'), el('span', 'td-p', p)); }
    head.append(pill(it.status, t.s_v[it.status])); det.append(head);
    det.append(el('div', 'td-meta', [t.loai_v[it.loai] || '', t.viec_v[it.viec][0], t.by(it.by_name, it.cung_y_names || ''), `${code(it.sutta)} · ${t.row} ${it.row_label || it.row_no}`].filter(Boolean).join(' · ')));
    const g = el('div', 'td-grid');
    const bk = box(t.k_h, 'td_k');
    if (it.pali) bk.append(k.in_row ? chk('ok', t.k_row(k.in_row)) : chk('w', t.k_norow));
    if (k.giong != null) bk.append(chk(k.giong >= 70 ? 'ok' : 'w', t.k_sim(k.giong)));
    if (dd && dd.so_lan) bk.append(chk('w', t.k_effect(dd.so_lan, String(dd.bai || '').split(',').filter(Boolean).length)));
    if (k.can_qt) bk.append(chk('w', t.locked));
    const bd = box(t.d_h, 'td_d');
    if (!dd) bd.append(el('div', 'td-small', t.d_none));
    else {
      const tb = el('table', 'td-dict');
      const row = (a, b) => { const tr = el('tr'); tr.append(el('td', '', a)); const td = el('td'); if (b instanceof Node) td.append(b); else td.textContent = b || '—'; tr.append(td); tb.append(tr); };
      row(t.d_state, pill(dd.trang_thai === 'duyet' ? 'duyet' : dd.trang_thai === 'cho' ? 'cho' : 'khong', t.st_v[dd.trang_thai] || dd.trang_thai));
      row(t.d_guess, dd.pali); row(t.d_src, dd.nguon);
      const links = el('span');
      String(dd.bai || '').split(',').filter((x) => /^[a-z]{2,4}[0-9][0-9.\-]*$/.test(x)).slice(0, 8).forEach((b, i) => {
        if (i) links.append(', ');
        const a = el('a', '', code(b)); a.href = '/dpt/' + b + '/'; a.target = '_blank'; a.rel = 'noopener'; links.append(a);
      });
      row(t.d_bai, links); bd.append(tb);
    }
    g.append(bk, bd); det.append(g);
    const bc = box(t.ctx_h, 'td_ctx');
    const c1 = el('div', 'td-ctx'); c1.append(el('small', '', `${code(it.sutta)} · ${it.row_label || it.row_no} · ${t.ctx_pali}`), marked(it.row_pali, k.in_row)); c1.lang = 'pi';
    const c2 = el('div', 'td-ctx'); c2.append(el('small', '', `${code(it.sutta)} · ${it.row_label || it.row_no} · ${t.ctx_vi}`), marked(it.row_vi, it.viet)); c2.lang = 'vi';
    const a = el('a', 'td-small', `/dpt/${it.sutta}/`); a.href = `/dpt/${it.sutta}/`; a.target = '_blank'; a.rel = 'noopener';
    bc.append(c1, c2, a); det.append(bc);
    if (it.note) { const be = box(t.ev_h); be.append(el('div', '', it.note)); det.append(be); }

    if (it.status !== 'cho') {
      const out = el('div', 'td-dec');
      out.append(el('b', '', it.status === 'nhan' ? t.out_nhan(t.dec_st_v[it.trang_thai_nhan] || it.trang_thai_nhan, it.pali_nhan) : t.out_khong));
      if (it.review_note) out.append(el('div', 'td-small', t.reviewer_said + it.review_note));
      det.append(out); return;
    }
    const dec = el('form', 'td-dec');
    const r1 = el('div', 'td-decrow');
    const lp = el('label'); const sp = el('span', '', t.dec_pali + ' '); sp.append(el('small', '', t.dec_edit), info('td_dec_pali')); lp.append(sp);
    const ip = el('input'); ip.type = 'text'; ip.lang = 'pi'; ip.maxLength = 60; ip.value = it.pali || ''; lp.append(ip);
    const ls = el('div'); const lsh = el('div', 'td-lbl', t.dec_st); lsh.append(info('td_dec_st')); ls.append(lsh);
    const sSt = seg('st', Object.entries(t.dec_st_v), ({ sua: 'duyet', di_ban: 'di-ban', giu: 'giu' })[it.viec]); ls.append(sSt);
    const ll = el('div'); const llh = el('div', 'td-lbl', t.loai); llh.append(info('td_loai')); ll.append(llh);
    const sLo = seg('loai', Object.entries(t.loai_v), it.loai || 'nguoi'); ll.append(sLo);
    r1.append(lp, ls, ll); dec.append(r1);
    const lr = el('label'); const lrs = el('span', '', t.reason); lrs.append(info('td_reason')); lr.append(lrs); const ir = el('input'); ir.type = 'text'; ir.maxLength = 300; lr.append(ir); dec.append(lr);
    const chips = el('div', 'td-reasons');
    for (const r of t.reasons) { const c = el('button', '', r); c.type = 'button'; c.addEventListener('click', () => { ir.value = r; }); chips.append(c); }
    dec.append(chips);
    const acts = el('div', 'td-acts');
    const lockedForMe = k.can_qt && !rvAdmin;
    const bOk = el('button', 'btn', (lockedForMe ? '🔒 ' : '') + t.accept); bOk.type = 'button'; bOk.append(el('kbd', '', 'Y'));
    const bNo = el('button', 'btn btn-2 td-bad', t.reject); bNo.type = 'button'; bNo.append(el('kbd', '', 'N'));
    const bLater = el('button', 'btn btn-2', t.later); bLater.type = 'button'; bLater.append(el('kbd', '', '→'));
    if (it.mine || lockedForMe) bOk.disabled = true;
    if (it.mine) bNo.disabled = true;
    acts.append(bOk, bNo, bLater, info('td_acts'));
    if (it.mine) acts.append(el('span', 'td-small', t.own));
    else if (lockedForMe) acts.append(el('span', 'td-small', t.locked));
    dec.append(acts); det.append(dec);
    const decide = async (result) => {
      try {
        await call(`/tu-dien/${it.id}/xet`, { result, trang_thai: sSt.dataset.value, pali: ip.value.trim(), loai: sLo.dataset.value, note: ir.value });
        H().say(result === 'nhan' ? t.done_ok : t.done_no); rvSel = null; loadReview();
        if (H().me().role === 'quan_tri') H().reloadAdmin();
      } catch (e) { H().say(err(e.message), true); }
    };
    bOk.addEventListener('click', () => decide('nhan'));
    bNo.addEventListener('click', () => decide('khong'));
    bLater.addEventListener('click', () => {
      const i = rvItems.findIndex((x) => x.id === it.id), nx = rvItems[(i + 1) % rvItems.length];
      rvSel = nx.id; document.querySelectorAll('#v-tudien .td-it').forEach((x, j) => x.classList.toggle('on', j === (i + 1) % rvItems.length)); showDetail(nx);
    });
    det.dataset.keys = '1';
    det._keys = { y: bOk, n: bNo, r: bLater };
  }
  // Phím Y, N, → khi khung kiểm duyệt đang trên màn hình và không gõ chữ.
  document.addEventListener('keydown', (ev) => {
    const det = $('td-det'), s = $('v-tudien');
    if (!det || !det._keys || !s || s.hidden || pop || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(ev.target.tagName)) return;
    const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
    const b = ({ y: det._keys.y, n: det._keys.n, ArrowRight: det._keys.r })[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    if (b && !b.disabled) { ev.preventDefault(); b.click(); }
  });

  // ================= Bản xem thử (*.pages.dev, ?thu): số liệu giả, không gọi máy chủ =================
  const DH = 3600e3;
  const D = {
    mine: [
      { id: 38, viet: 'Màlunkyà', pali: 'Mālukya', loai: 'nguoi', viec: 'sua', sutta: 'mn63', row_no: 1, status: 'nhan', trang_thai_nhan: 'duyet', pali_nhan: 'Mālukya', created_at: Date.now() - 30 * DH, reviewed_at: Date.now() - 20 * DH, cung_y: 0 },
      { id: 21, viet: 'Tăng già lê', pali: null, loai: 'khac', viec: 'giu', sutta: 'mn10', row_no: 8, status: 'khong', review_note: 'Chữ Việt thông dụng, máy vốn không đụng; không cần thêm vào từ điển.', created_at: Date.now() - 50 * DH, reviewed_at: Date.now() - 48 * DH, cung_y: 0 },
    ],
    queue: [
      { id: 41, viet: 'Malunkyaputta', pali: 'Mālukyaputta', loai: 'nguoi', viec: 'sua', sutta: 'mn63', row_no: 2, row_label: '2.1–2.8', note: 'Cột 1 ghi mālukyaputtassa (sở thuộc cách), tên gốc Mālukyaputta.', by_name: 'Tịnh Minh', cung_y: 1, cung_y_names: 'Diệu Hạnh', status: 'cho', mine: false,
        kiem: { in_row: 'mālukyaputtassa', giong: 92, tu_dien: { trang_thai: 'di-ban', pali: 'Mālukyaputta', nguon: 'may', so_lan: '49', bai: 'mn63,mn64' }, can_qt: true },
        row_pali: 'Atha kho āyasmato mālukyaputtassa rahogatassa paṭisallīnassa evaṁ cetaso parivitakko udapādi: “yānimāni diṭṭhigatāni bhagavatā abyākatāni ṭhapitāni paṭikkhittāni…',
        row_vi: 'Rồi Tôn giả Malunkyaputta, trong khi độc trú tịnh cư, khởi lên sự suy tư như sau: Có một số vấn đề này, Thế Tôn không trả lời, bỏ một bên, loại bỏ ra…' },
      { id: 44, viet: 'Pātikaputta', pali: 'Pāthikaputta', loai: 'nguoi', viec: 'sua', sutta: 'dn24', row_no: 5, row_label: '1.7', note: '', by_name: 'Diệu Hạnh', cung_y: 0, status: 'cho', mine: false,
        kiem: { in_row: 'pāthikaputto', giong: 92, tu_dien: { trang_thai: 'cho', pali: 'Pāthikaputta', nguon: 'may', so_lan: '96', bai: 'dn24' }, can_qt: false },
        row_pali: 'Tena kho pana samayena acelo pāthikaputto vesāliyaṁ paṭivasati lābhaggappatto ceva yasaggappatto ca vajjigāme.',
        row_vi: 'Lúc bấy giờ có lõa thể Pātikaputta sống ở Vesāli, được nhiều lợi dưỡng và danh tiếng tột bậc tại làng Vajji.' },
      { id: 45, viet: 'Tăng già lê', pali: null, loai: 'khac', viec: 'giu', sutta: 'mn10', row_no: 8, row_label: '8.1', note: 'Chữ Việt dịch nghĩa áo Saṅghāṭi.', by_name: 'Tịnh Minh', cung_y: 0, status: 'cho', mine: true,
        kiem: { in_row: null, giong: null, tu_dien: null, can_qt: false },
        row_pali: 'Puna caparaṁ, bhikkhave, bhikkhu abhikkante paṭikkante sampajānakārī hoti… saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti…',
        row_vi: 'Lại nữa, này các Tỷ-kheo, Tỷ-kheo, khi bước tới bước lui, biết rõ việc mình đang làm… khi mang áo Sanghati (Tăng già lê), mang bát, mang y…' },
    ],
  };
  function demo(path, b) {
    const ok = (x) => Promise.resolve(Object.assign({ ok: true }, x));
    const who = new URLSearchParams(location.search).get('xem') === 'quantri' ? 'qt' : 'tnv';
    if (path === '/tu-dien/gop') {
      if (!b.viet || (b.viec !== 'giu' && !b.pali)) return Promise.reject(new Error(b.viet ? 'pali_required' : 'viet_short'));
      D.mine.unshift({ id: 100 + D.mine.length, viet: b.viet, pali: b.pali || null, loai: b.loai, viec: b.viec, sutta: b.sutta, row_no: b.row_no, row_label: (H().current() || {}).row, status: 'cho', created_at: Date.now(), cung_y: 0 });
      return ok({ id: 100, kiem: {} });
    }
    if (path === '/tu-dien/cua-toi') return ok({ items: D.mine, cap: 10, left: 10 - D.mine.filter((x) => Date.now() - x.created_at < 12 * DH).length, paused: false });
    if (path === '/tu-dien/cho') {
      const items = D.queue.filter((x) => b.loc === 'qt' ? x.status === 'cho' && x.kiem.can_qt : b.loc === 'nhan' ? x.status === 'nhan' : b.loc === 'khong' ? x.status === 'khong' : x.status === 'cho')
        .map((x) => Object.assign({}, x, { mine: who === 'tnv' ? x.mine : false }));
      return ok({ items, counts: { cho: D.queue.filter((x) => x.status === 'cho').length, qt: D.queue.filter((x) => x.status === 'cho' && x.kiem.can_qt).length }, admin: who === 'qt' });
    }
    const m = /^\/tu-dien\/(\d+)\/xet$/.exec(path);
    if (m) {
      const it = D.queue.find((x) => x.id === Number(m[1]));
      if (!it || it.status !== 'cho') return Promise.reject(new Error('already_decided'));
      if (b.result === 'nhan' && it.kiem.can_qt && who !== 'qt') return Promise.reject(new Error('admin_only_row'));
      Object.assign(it, b.result === 'nhan' ? { status: 'nhan', trang_thai_nhan: b.trang_thai, pali_nhan: b.pali || it.pali } : { status: 'khong' }, { review_note: b.note || '' });
      return ok({});
    }
    return ok({});
  }
  // Ở bản xem thử, vai "Người góp sức" cũng được giao duyệt để xem cả hai màn.
  function render() {
    closePop(); hideSelBtn();
    const me = H().me();
    if (H().demo && me) me.can_dict = true;
    loadMine(); loadReview();
  }
  // Bấm chữ ở cột 3 là mở khung sửa chữ (dpt-tnv.js); khung ấy có nút "Góp vào từ điển" gọi vào đây.
  function openWord(el, word) {
    if (!canGop()) return;
    if (el.classList.contains('fq') || el.classList.contains('fx')) return openFromSpan(el);
    el.classList.add('td-on'); openPop(word, '', el.getBoundingClientRect());
  }
  window.dptTuDien = { render, openWord, canAdd: canGop };
  if (H().me()) render();
})();
