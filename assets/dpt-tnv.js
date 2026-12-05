/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · trang tình nguyện viên. Gọi máy chủ /api/dpt/* cùng tên miền (cookie HttpOnly, không mật khẩu).
   Quy tắc: mọi chữ từ máy chủ (tên, kinh, đề xuất) đưa vào trang bằng textContent, không bao giờ innerHTML. */
(() => {
  'use strict';
  const API = '/api/dpt';
  // Bản xem thử của nhánh (*.pages.dev) không có máy chủ /api/dpt: dùng số liệu giả (xem demoApi).
  const DEMO = /\.pages\.dev$/.test(location.hostname) || new URLSearchParams(location.search).has('thu');
  const T = {
    vi: {
      guide: 'Hướng dẫn sử dụng, từng bước', back: 'Mục lục', logout: 'Đăng xuất', signed_out: 'Đã đăng xuất khỏi máy này.', title: 'Tình nguyện viên DhammaPāṭha', policy: 'Chính sách & Điều khoản',
      login_h: 'Đăng nhập', login_p: 'Không có mật khẩu. Chọn tài khoản đã dùng khi tham gia, hoặc nhận một liên kết đăng nhập qua email (dùng một lần, hết hạn sau 15 phút).',
      or_email: 'hoặc dùng email', with_p: (p) => `Tiếp tục với ${p}`, need_name: 'Xin điền tên hiển thị và đánh dấu ô đồng ý trước.',
      email: 'Email', send_link: 'Gửi link đăng nhập',
      no_invite: 'Chưa có lời mời? Hiện DhammaPāṭha nhận tình nguyện viên qua lời mời. Khi mở đăng ký, trang này sẽ có ô đăng ký.',
      reg_h: 'Nhận lời mời', reg_h_self: 'Vào việc',
      one_p: 'Không mật khẩu. Chọn một cách bên dưới, làm bài thử ngắn: đúng từ 8/10 hàng thì được rà soát kinh.', one_btn: 'Gửi thư làm bài thử', name: 'Tên hiển thị',
      name_hint: 'Pháp danh hoặc biệt danh đều được. Không dùng email hay số điện thoại.',
      email_hint: 'Email chỉ dùng để gửi link đăng nhập, không hiện ở đâu.',
      ack: 'Tôi biết tên hiển thị sẽ hiện công khai cùng các bản sửa được giữ lại.',
      reg_btn: 'Nhận lời mời', reg_btn_self: 'Đăng ký', invited_by: 'Lời mời của: ',
      quiz_h: 'Bài thử rà soát', quiz_p: 'Bài thử ngắn để làm quen việc rà soát bản dịch trước khi nhận kinh thật. Mười hàng dưới đây hiện đúng như khung việc thật: cột 3 là bản máy, chữ gạch sóng đỏ là chỗ máy nghi. Với mỗi hàng, chọn "Đồng ý bản máy" nếu cột 3 đã đúng, hoặc "Sửa bản máy" rồi sửa thẳng chữ sai.',
      q_f1: '10 hàng đã có đáp án', q_f2: 'Đúng từ 8 hàng thì được rà soát kinh thật', q_f3: 'Chưa đạt thì làm lại sau 24 giờ, tối đa 3 lần', q_f4: 'Bài thử không gửi gì vào kho kinh',
      q_ex_h: 'Hai hàng mẫu đã làm sẵn', q_ex_ok: 'Hàng đúng · chọn "Đồng ý bản máy"', q_ex_ok_t: 'Cột 3 giống cột 2, không có chữ máy nghi, câu Việt dịch đúng câu Pāli của hàng này.',
      q_ex_fix: 'Hàng còn lỗi · chọn "Sửa bản máy"', q_ex_fix_t: 'Cột 1 viết saṅghāṭi, nên sửa thành Saṅghāṭi. Chỉ sửa tên ấy, lời dịch của Hòa thượng giữ nguyên.',
      q_prog: 'Tiến độ bài thử', q_tag: 'Thử', q_why: 'Máy nghi chữ:', q_c3_h: 'Cột 3 · bản máy', q_proposal: 'Sửa trên cột 3 (đã điền sẵn)',
      q_scope: 'Chỉ sửa lỗi chữ (chính tả, tên riêng Pāli viết sai theo cột 1) hoặc báo lệch hàng. Không đổi lời dịch của Hòa thượng.', q_keys: 'Phím 1, 2 để chọn · Ctrl+Enter để sang hàng sau',
      q_row: (i, n) => `Hàng ${i} / ${n}`, q_next: (n) => `Lưu và sang hàng ${n}`, q_back: (n) => `← Hàng ${n}`, q_title: (i, n) => `Bài thử · hàng ${i} / ${n}`,
      quiz_btn: 'Nộp bài', work_h: 'Việc của bạn', no_task: 'Hiện chưa có việc nào cho bạn. Xin cảm ơn.', row: 'hàng',
      viet: 'Việt · bản dịch Hòa thượng Thích Minh Châu', decide: 'Bản máy ở cột 3 đã đúng chưa?', keep_s: 'Cột 3 không còn lỗi chữ, đúng hàng', change_s: 'Sửa thẳng trên chữ cột 3 đã điền sẵn',
      c1_h: 'Cột 1 · Pāli', c2_h: 'Cột 2 · bản dịch HT Thích Minh Châu', c3_h: 'Cột 3 · bản máy',
      tg1: 'Đối chiếu · chỉ đọc', tg2: 'Bản gốc · chỉ đọc', tg3: '✎ Việc của bạn', noedit: 'Không sửa',
      lg_h: 'Chú giải màu', lg_r: '⚠ gạch sóng đỏ', lg_r_s: 'nghi lỗi, cần xem', lg_y: 'nền vàng', lg_y_s: 'lưu ý, giữ nguyên', lg_g: '✓ nền xanh', lg_g_s: 'máy đã sửa',
      cnt_r: 'nghi lỗi', cnt_y: 'lưu ý', cnt_g: 'máy đã sửa', cnt_none: 'Máy không đánh dấu chữ nào',
      guide_h: 'Cách làm', pr_again: 'Làm lại hàng tập', pr_note: 'Hàng tập không gửi lên kho, không tính vào số liệu.', guide_sub: 'Mỗi cột có màu riêng; chú giải màu ở ngay trên khung việc', g_scope: 'Không đổi lời dịch của Hòa thượng. Cột 1 và cột 2 không sửa; chỉ cột 3 là việc của bạn.', g1_h: 'So cột 2 với cột 3', g2_h: 'Đối chiếu khi cần', g3_h: 'Đồng ý hoặc sửa cột 3',
      g1: 'Cột 2 là bản dịch gốc. Cột 3 là bản máy đã rà soát: chỗ máy sửa tô xanh, chỗ máy nghi gạch sóng đỏ. Lỗi mã (như Ð thành Đ) máy đã sửa sẵn, không cần xem.',
      g2: 'Tên riêng và chữ Pāli thì so với cột 1. Xem câu Việt có đúng là bản dịch của câu Pāli hàng này không.',
      g3: 'Đồng ý nếu bản máy đã đúng. Sửa thẳng trên cột 3 nếu còn lỗi. Một người khác kiểm lượt hai. Không chắc thì bấm "Để người khác xem".',
      pr: {
        again: 'Làm lại hàng tập', count: (i, n) => `Hàng tập ${i}/${n}.`, note: 'Hàng tập không gửi lên kho, không tính vào số liệu.',
        steps: ['Máy nghi chữ thiếu dấu', 'Máy nghi một tên Pāli', 'Máy nghi ghép đoạn'], tag: 'Tập', check: 'Kiểm tra', next: 'Sang hàng tập sau', go: 'Vào việc thật',
        done: 'Xong ba hàng tập. Từ hàng sau là việc thật, bản gửi sẽ có người kiểm lượt hai.',
        task: ['Cột 3 có một chữ máy nghi (gạch sóng đỏ). So với cột 1: chữ ấy đã đúng chưa? Chưa đúng thì chọn "Sửa bản máy" và sửa.', 'Cột 3 có một chữ máy nghi (gạch sóng đỏ) mà chưa sửa. Đối chiếu cột 1 rồi chọn.', 'Đọc nghĩa: câu Việt ở cột 3 có phải là bản dịch của câu Pāli hàng này không? Nếu không, chọn "Đoạn ghép lệch".'],
        why: ['Hàng tập: máy nghi một tên Pāli thiếu dấu.', 'Hàng tập: máy nghi một tên Pāli viết sai.', 'Hàng tập: máy nghi ngờ ghép đoạn.'],
      },
      cur_h: 'Bài đang làm', cur_none: 'Chưa chọn bài. Máy đang đưa hàng cần xem theo thứ tự chung.', cur_change: 'Đổi bài',
      cur_go: (r) => `Tiếp tục từ hàng ${r}`, cur_done: 'Bài này đã có người làm hết các hàng.', cur_leg: (d, p, r, n, m) => [`Đã giữ ${d}`, `Chờ kiểm ${p}`, `Còn lại ${r}`, `Tổng ${n} hàng`, `Bạn đã làm ${m}`],
      focus_l: 'Mã bài', focus_ph: 'ví dụ: mn10, dn1', focus_go: 'Làm bài này', focus_auto: 'Để máy chọn hàng cần xem',
      mine_h: 'Các bài bạn đã làm', mine_go: 'Làm tiếp', mine_now: 'đang làm',
      adm_prog_p: 'Tiến độ theo người', adm_prog_s: 'Tiến độ theo bài', ap_focus: 'Bài đang làm', ap_last: 'Gửi tới hàng', ap_at: 'Lần cuối', ap_sent: 'Đã gửi / được giữ',
      ap_sutta: 'Bài', ap_done: 'Đã giữ / tổng số hàng', ap_pending: 'Chờ kiểm', ap_auto: '(máy chọn)',
      j_h: 'Tham gia rà soát DhammaPāṭha', j1_h: 'Nhận lời mời', j1_s: 'Liên kết mời, hoặc liên hệ để tham gia', j2_h: 'Đăng nhập', j2_s: 'Google, Yahoo, Facebook hoặc liên kết qua email; không mật khẩu',
      j3_h: 'Bài thử rà soát', j3_s: '10 hàng như việc thật, đúng 8 là đạt', j4_h: 'Vào việc', j4_s: 'Ba hàng tập, rồi việc thật',
      contact_h: 'Chưa có lời mời', contact_p: 'Hiện DhammaPāṭha nhận tình nguyện viên qua lời mời. Bạn muốn tham gia thì bấm Liên hệ để tham gia, ghi tên hiển thị muốn dùng và email; Quản trị sẽ gửi liên kết mời về địa chỉ ấy.',
      contact_btn: 'Liên hệ để tham gia', letter: 'Đọc thư mời', mail_subj: 'Tham gia rà soát DhammaPāṭha', mail_body: 'Tên hiển thị muốn dùng: ', info: 'Hướng dẫn',
      tips: {
        why_keep: 'Ghi ngắn vì sao bạn đồng ý hoặc sửa. Người kiểm lượt hai đọc được.', mm: 'Ghi chỗ bản dịch thừa chữ hoặc thiếu ý so với cột Pāli. Chỉ ghi chú, không sửa lời dịch.', 
        lech: 'Chọn khi cột 1 và cột 2 không nói cùng một ý: câu Việt thuộc hàng khác, hoặc một bên thiếu câu. Không sửa chữ cột 3. Bạn chỉ báo kiểu lệch; hàng chuyển sang Quản trị xem, bạn sang hàng sau. Lời dịch không bị đổi.',
        kieu_h: 'Chọn một kiểu gần nhất. Không chắc thì chọn "Khác" và ghi vài chữ.',
        kieu_tren: 'Câu Việt ở hàng này dịch câu Pāli của hàng ngay trên. Ví dụ: "Các Tỷ-kheo ấy hoan hỷ…" dịch "Attamanā te bhikkhū…" ở hàng trên.',
        kieu_duoi: 'Câu Việt ở hàng này dịch câu Pāli của hàng ngay dưới.',
        kieu_thieu_viet: 'Cột 1 có câu Pāli mà cột 2 không có câu dịch tương ứng, ví dụ kệ tóm tắt mà bản dịch bỏ qua.',
        kieu_thieu_pali: 'Cột 2 có câu dịch mà cột 1 không có câu Pāli tương ứng.',
        kieu_cat_sai: 'Hàng thừa hoặc thiếu một vài câu ở đầu hoặc cuối; phần còn lại khớp.',
        kieu_khac: 'Lệch kiểu khác. Ghi ngắn điều bạn thấy vào ô ghi chú.',
        ghi_chu_lech: 'Chỉ Quản trị đọc. Không bắt buộc, trừ khi chọn "Khác".',
        tab_ghep: 'Tình nguyện viên báo hàng có câu Việt không ứng với câu Pāli. Nhận thì hàng được ghi để ghép lại; "Không lệch" thì hàng về hàng việc.',
        tab_vol: 'Việc rà soát của tình nguyện viên: số liệu trong tuần, người đủ điều kiện lên kiểm duyệt, điều cần xem, tiến độ theo người và theo bài, danh sách tình nguyện viên.',
        tab_dev: 'Số máy đang dùng DhammaKey theo hệ điều hành, chip, đời máy và phiên bản, cùng lượt tải bộ cài. Chỉ có số đếm, không có tên, địa chỉ IP hay mã máy. Trang nhớ tab đã chọn lần trước.',
        logout: 'Thoát khỏi tài khoản trên máy này. Lần sau muốn vào việc, đăng nhập lại.',
        j1: 'Hiện DhammaPāṭha nhận người qua lời mời. Người đã tham gia hoặc Quản trị gửi bạn một liên kết mời, dùng một lần, hết hạn sau 7 ngày. Chưa quen ai thì bấm "Liên hệ để tham gia".',
        j2: 'Không có mật khẩu. Đăng nhập bằng tài khoản Google, Yahoo, Facebook, hoặc nhận liên kết qua email (dùng một lần; lần đầu dùng được trong 7 ngày, lần sau 15 phút).',
        f_name: 'Chỉ cần ở lần đầu. Đã có tài khoản thì để trống.',
        f_oauth: 'Vào bằng tài khoản Google, Yahoo hoặc Facebook, không cần email hay mật khẩu. Lần đầu, điền tên hiển thị và đánh dấu ô đồng ý ở trên trước.',
        f_email: 'Nhập email, bấm "Gửi thư làm bài thử": thư có nút "Làm bài thử" sẽ tới, bấm để làm bài thử. Dùng được trong 7 ngày. Đã có tài khoản thì thư là liên kết đăng nhập.',
        f_send: 'Gửi một thư có nút làm bài thử tới email ở trên.',
        start_go: 'Tạo tài khoản với tên này và mở bài thử ngắn: 10 hàng, đúng từ 8 hàng trở lên thì được rà soát kinh.',
        j3: 'Mười hàng kinh đã biết đáp án, làm đúng như việc thật. Đúng 8 hàng là bắt đầu rà soát kinh. Chưa đạt thì làm lại sau 24 giờ, tối đa 3 lần.',
        lg: 'Máy rà soát cột 3 và đánh dấu bằng màu. Đỏ gạch sóng kèm ⚠: máy nghi chữ này sai, cần bạn xem. Vàng: lưu ý, giữ nguyên. Xanh kèm ✓: máy đã sửa, bạn chỉ cần xem lại. Màu luôn đi kèm ký hiệu và chữ.',
        q_h: 'Bài thử ngắn trước khi nhận kinh thật. Mười hàng đã biết đáp án, làm đúng như việc thật. Đúng từ 8 hàng thì bắt đầu rà soát kinh. Chưa đạt thì làm lại sau 24 giờ, tối đa 3 lần.',
        q_priv: 'Câu trả lời chỉ dùng để chấm bài thử. Không có chữ nào của bạn được đưa vào bản dịch.',
        q_ex: 'Một hàng đúng và một hàng còn lỗi, làm sẵn để xem cách chọn. Đọc xong có thể thu gọn.',
        q_dots: 'Mười chấm là mười hàng. Làm lần lượt; được quay lại hàng trước để đổi lựa chọn trước khi nộp.',
        q_why: 'Chữ máy nghi ở hàng này (gạch sóng đỏ ở cột 3). Đối chiếu cột 1 rồi quyết định.',
        q_send: 'Lưu lựa chọn hàng này rồi sang hàng sau. Hàng cuối là "Nộp bài". Bài thử không gửi gì vào kho kinh.',
        j4: 'Lần đầu, bạn làm ba hàng tập có nhận xét ngay (không gửi đi). Sau đó máy đưa từng hàng thật; mỗi bản gửi có người kiểm lượt hai.',
        c1: 'Bản Pāli gốc (SuttaCentral), chỉ để đối chiếu tên riêng, chữ Pāli và nghĩa của hàng. Không sửa.',
        c2: 'Bản dịch của HT Thích Minh Châu, đúng như nguồn. Đây là bản được rà soát. Không sửa.',
        c3: 'Bản máy đã rà soát từ cột 2. Chữ tô xanh là chỗ máy đã sửa; chữ gạch sóng đỏ là chỗ máy nghi mà chưa sửa. Đồng ý nếu đã đúng, hoặc sửa thẳng trên cột 3.',
        why: 'Lý do máy chọn hàng này cho bạn: chưa ai rà, máy nghi một chữ, hoặc máy nghi ghép đoạn (câu Việt có thể thuộc hàng khác).',
        decide: 'Chỉ xét lỗi chữ (chính tả, tên Pāli viết sai theo cột 1) và đúng hàng. Không đổi lời dịch của Hòa thượng. Lỗi mã như Ð thành Đ máy đã sửa sẵn. Phím 1: đồng ý; phím 2: sửa.',
        skip: 'Không chắc thì nhả hàng này cho người khác. Không bị tính là sai.',
        cur: 'Chọn một bài thì máy đưa lần lượt từng hàng của bài ấy, từ trên xuống. Máy chủ nhớ bài đang làm: hôm sau hay đổi máy, vào lại vẫn tiếp tục đúng chỗ. Thanh tiến độ tính cả hàng người khác đã làm trong bài.',
        today: 'Số hàng bạn gửi hôm nay. Người mới có mức trần mỗi ngày.', kept: 'Số bản đã được người kiểm giữ lại.', pending: 'Số bản đang chờ người kiểm lượt hai.',
      },
      why: 'Vì sao máy đưa hàng này:', keys: 'Phím 1, 2 để chọn · Ctrl+Enter để gửi', diff_h: 'Chỗ bạn sửa so với cột 3:',
      keep: 'Đồng ý bản máy', change: 'Sửa bản máy',
      lech: 'Đoạn ghép lệch', lech_s: 'Câu Việt không ứng với câu Pāli của hàng này', lech_submit: 'Báo và sang hàng sau', kieu_h: 'Lệch kiểu nào?',
      kieu: { tren: 'Câu Việt thuộc hàng trên', duoi: 'Câu Việt thuộc hàng dưới', thieu_viet: 'Hàng này thiếu câu Việt', thieu_pali: 'Hàng này thiếu câu Pāli', cat_sai: 'Cắt đoạn sai chỗ', khac: 'Khác' },
      ghi_chu_lech: 'Ghi chú (không bắt buộc, trừ khi chọn "Khác"; tối đa 300 chữ)', lech_done: 'Đã báo đoạn ghép lệch. Hàng chuyển sang Quản trị xem; mời bạn làm hàng sau.',
      lech_no: 'Chưa đúng. Nếu câu Việt không ứng với câu Pāli của hàng này thì chọn "Đoạn ghép lệch". Chỉ chọn "Sửa bản máy" khi lỗi là chữ.',
      tab_ghep: 'Đoạn ghép lỗi', ghep_p: 'Hàng tình nguyện viên báo đoạn ghép lệch. Nhận thì hàng vào danh sách ghép lại; trả thì hàng về hàng việc.',
      ghep_what: 'Bài · hàng', ghep_kind: 'Kiểu lệch', ghep_pair: 'Cột 1 / cột 2 (đầu câu)', ghep_who: 'Số người báo', ghep_note: 'Ghi chú', ghep_act: 'Việc',
      ghep_accept: 'Nhận, ghi để ghép lại', ghep_return: 'Không lệch, trả về', ghep_nhan: 'Đã ghi để ghép lại', ghep_done: 'Đã ghi nhận.',
      proposal: 'Sửa trên cột 3 (đã điền sẵn), hoặc ghi câu nào thuộc hàng nào', why_keep: 'Vì sao đồng ý với máy? (không bắt buộc)', mm_h: 'Bản dịch chưa khớp Pāli? (không bắt buộc)', mm_thua: 'Thừa chữ', mm_thieu: 'Thiếu ý', mm_note: 'Chữ Pāli nào, chữ Việt nào', note: 'Lý do, bằng chứng (không bắt buộc)',
      scope: 'Chỉ sửa lỗi chữ (chính tả, lỗi mã, tên riêng Pāli viết sai theo cột 1) hoặc báo lệch hàng. Không đổi lời dịch của Hòa thượng.',
      submit: 'Gửi và sang hàng sau', skip: 'Để người khác xem', rev_h: 'Kiểm lượt hai', no_rev: 'Không còn bản nào chờ kiểm.',
      their: 'Người rà soát chọn:', proposal_s: 'Đề xuất:', note_s: 'Lý do:', rev_note: 'Ghi chú của người kiểm (không bắt buộc)',
      accept: 'Giữ', return: 'Hoàn lại', inv_h: 'Mời người cùng làm', inv_p: 'Mỗi liên kết dùng một lần, hết hạn sau 7 ngày. Người bạn mời làm được ngay.',
      inv_btn: 'Tạo liên kết mời', copy: 'Chép', copied: 'Đã chép.', dict_grant: 'Giao duyệt từ điển', dict_revoke: 'Thôi duyệt từ điển', gop_unpause: 'Mở lại nút góp', adm_h: 'Quản trị', tab_vol: 'Tình nguyện viên', adm_elig: 'Đủ điều kiện xét lên kiểm duyệt (K16)',
      adm_flags: 'Điều cần xem', adm_vols: 'Tình nguyện viên', role: 'Vai trò', status: 'Trạng thái', kept: 'Giữ', acc: 'Chính xác',
      none: '(chưa có)', resolve: 'Đã xem', promote: 'Nâng lên kiểm duyệt', demote: 'Về rà soát', pause: 'Tạm dừng', unpause: 'Cho làm lại',
      lock: 'Khoá', lock_ask: 'Lý do khoá: gõ 1 = người ấy yêu cầu, 2 = làm hỏng có chủ ý, 3 = khác', lock_sure: 'Khoá tài khoản này? Email sẽ bị xoá, tên trong lịch sử giữ nguyên.',
      stop_invite: 'Dừng quyền mời', allow_invite: 'Cho mời lại',
      kind: { ghep_doan: 'máy nghi ngờ ghép đoạn', thieu_viet: 'Pāli chưa có câu Việt', thieu_pali: 'câu Việt chưa có đoạn Pāli', ra_soat: 'chưa rà soát' },
      roles: { ra_soat: 'rà soát', kiem_duyet: 'kiểm duyệt', quan_tri: 'quản trị' },
      states: { active: 'đang làm', paused: 'tạm dừng', locked: 'đã khoá', trial: 'chờ bài thử' },
      dec: { keep: 'giữ nguyên', change: 'cần sửa' },
      prog: { today: 'Hôm nay', kept: 'Đã được giữ', pending: 'Chờ kiểm lượt hai' },
      dev_h: 'Máy dùng DhammaKey', dev_p: 'Chỉ có loại máy, hệ điều hành, phiên bản và lượt tải. Không có tên, địa chỉ IP hay mã máy. Mỗi máy tự kiểm tra bản mới 7 ngày một lần, nên số lượt kiểm tra định kỳ trong 7 ngày gần bằng số máy đang dùng.',
      dev: { at: 'Số tức thời lúc mở trang', all: 'Máy đang dùng', all_s: 'kiểm tra định kỳ trong 7 ngày', dl: 'Lượt tải bộ cài', dl_s: '30 ngày qua',
        os: 'Hệ điều hành', arch: 'Chip', ver: 'Đời', app: 'Phiên bản DhammaKey', n: 'Số máy', times: 'Lượt', what: 'Việc', dls: 'Lượt tải',
        b1: 'Theo hệ điều hành và chip', h1: '7 ngày qua. Bản cũ chưa gửi loại máy được đếm chung một dòng.',
        b2: 'Đời hệ điều hành', h2: '7 ngày qua. Cho biết còn bao nhiêu máy đời cũ.',
        b3: 'Phiên bản đang chạy', h3: '7 ngày qua. Cho biết bao nhiêu máy đã lên bản mới.',
        b4: 'Hôm nay', h4: 'Từ 0 giờ, giờ Việt Nam.',
        b5: 'Lượt tải bộ cài · 30 ngày', h5: 'Đếm khi tải tệp từ dhammaware.org/download/dhammakey/.',
        cu: 'Bản cũ (chưa gửi loại máy)', none: 'Chưa có số liệu.',
        why: { tuan: 'Kiểm tra hằng tuần', ngay: 'Kiểm tra khi mở máy', tay: 'Người dùng bấm kiểm tra', '': 'Kiểm tra (bản cũ)' }, tai: 'Tải bộ cài' },
      st: { volunteers_active: 'Đang làm', new_this_week: 'Mới trong tuần', accepted_week: 'Giữ trong tuần', returned_week: 'Hoàn lại trong tuần', pending_reviews: 'Chờ kiểm lượt hai', tasks_done: 'Việc xong', tasks_open: 'Việc còn lại', tu_dien_cho: 'Đề xuất từ điển chờ duyệt' },
      who: (u) => `${u.name} · ${({ ra_soat: 'người rà soát', kiem_duyet: 'người kiểm duyệt', quan_tri: 'quản trị' })[u.role]}`,
      roleName: { ra_soat: 'Người rà soát', kiem_duyet: 'Người kiểm duyệt', quan_tri: 'Quản trị' },
      sent: (e) => `Đã gửi thư tới ${e}. Mở thư, bấm nút trong thư là vào. Không thấy thư thì xem mục thư rác.`,
      reg_sent: (e) => `Đã gửi thư tới ${e}. Mở thư, bấm nút "Làm bài thử": đúng từ 8 trong 10 hàng thì được rà soát kinh. Không thấy thư thì xem mục thư rác.`,
      start_h: 'Chọn tên hiển thị để vào việc', start_btn: 'Vào bài thử', logged_start: 'Đã vào. Bước đầu là bài thử ngắn.',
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
        bad_kieu: 'Chọn một kiểu lệch trước khi báo.', note_required: 'Chọn "Khác" thì xin ghi chú ngắn.', ghep_loi_daily_cap: 'Hôm nay đã báo đủ 30 đoạn. Mai báo tiếp.',
        proposal_required: 'Chọn "Cần sửa" thì xin ghi đề xuất.', not_claimed: 'Việc này đã quá giờ giữ. Xin nhận việc mới.',
        already_decided: 'Bản này đã có người kiểm.', invite_quota: 'Bạn đã dùng đủ 3 suất mời. Suất mời được trả lại khi người bạn mời có 30 việc được giữ.',
        invite_paused: 'Quyền mời đang tạm dừng. Quản trị sẽ xem lại.', invite_not_allowed: 'Giai đoạn này chỉ Quản trị mời được.',
        quiz_wait: 'Bạn làm lại bài thử được sau 24 giờ.', quiz_no_more_tries: 'Bạn đã làm bài thử đủ 3 lần.', quiz_not_ready: 'Bài thử chưa sẵn sàng.',
        login_required: 'Xin đăng nhập lại.', mail_not_configured: 'Máy chủ chưa sẵn sàng gửi thư.', turnstile_not_configured: 'Máy chủ chưa sẵn sàng.',
        unknown_sutta: 'Không có bài này trong hàng việc. Xin xem lại mã bài (ví dụ mn10).', network: 'Không kết nối được máy chủ.', _: 'Có lỗi. Xin thử lại sau.',
        chua_co_tai_khoan: 'Tài khoản này chưa tham gia. Xin điền tên hiển thị, đánh dấu ô đồng ý rồi bấm lại.', huy: 'Đã huỷ đăng nhập.',
        state_expired: 'Phiên đăng nhập đã hết hạn. Xin bấm lại.', locked: 'Tài khoản này đã khoá.', provider_unavailable: 'Cách đăng nhập này chưa sẵn sàng.',
        token_exchange_failed: 'Không xác nhận được với hãng. Xin thử lại.', bad_nonce: 'Không xác nhận được với hãng. Xin thử lại.', bad_signature: 'Không xác nhận được với hãng. Xin thử lại.',
      },
    },
    en: {
      guide: 'Step-by-step guide (in Vietnamese)', back: 'Contents', logout: 'Sign out', signed_out: 'Signed out on this device.', title: 'DhammaPāṭha volunteers', policy: 'Privacy & Terms',
      login_h: 'Sign in', login_p: 'There is no password. Choose the account used when joining, or receive a sign-in link by email (single use, expires in 15 minutes).',
      or_email: 'or use email', with_p: (p) => `Continue with ${p}`, need_name: 'Please fill in a display name and tick the agreement box first.',
      email: 'Email', send_link: 'Send sign-in link',
      no_invite: 'No invitation yet? DhammaPāṭha currently takes volunteers by invitation. When sign-up opens, this page will show a form.',
      reg_h: 'Accept invitation', reg_h_self: 'Start',
      one_p: 'No password. Choose one way below and take a short test: with 8 of 10 rows right you can review the sutta text.', one_btn: 'Send the test email', name: 'Display name',
      name_hint: 'A Dhamma name or a nickname is fine. Do not use an email address or a phone number.',
      email_hint: 'Your email is only used to send sign-in links and is never shown.',
      ack: 'I understand that my display name will be shown publicly with the corrections that are kept.',
      reg_btn: 'Accept invitation', reg_btn_self: 'Sign up', invited_by: 'Invitation from: ',
      quiz_h: 'Review test', quiz_p: 'A short test to get used to reviewing the translation before real suttas. The ten rows below look exactly like the real work panel: column 3 is the machine version, and a red wavy line marks a word the machine doubts. For each row choose "Agree with the machine" if column 3 is right, or "Edit the machine version" and fix the wrong word.',
      q_f1: '10 rows with known answers', q_f2: 'With 8 or more right you can review real suttas', q_f3: 'If not, retry after 24 hours, up to 3 times', q_f4: 'The test sends nothing to the sutta store',
      q_ex_h: 'Two worked examples', q_ex_ok: 'A correct row · choose "Agree with the machine"', q_ex_ok_t: 'Column 3 matches column 2, no doubted word, and the Vietnamese translates this row\'s Pāli.',
      q_ex_fix: 'A row with an error · choose "Edit the machine version"', q_ex_fix_t: 'Column 1 has saṅghāṭi, so fix it to Saṅghāṭi. Only that name changes; the Venerable\'s wording stays.',
      q_prog: 'Test progress', q_tag: 'Test', q_why: 'Word the machine doubts:', q_c3_h: 'Column 3 · machine version', q_proposal: 'Edit in column 3 (already filled in)',
      q_scope: 'Fix only spelling, or Pāli names written wrongly against column 1, or report a row mismatch. Do not change the Venerable\'s wording.', q_keys: 'Keys 1, 2 to choose · Ctrl+Enter for next row',
      q_row: (i, n) => `Row ${i} / ${n}`, q_next: (n) => `Save and go to row ${n}`, q_back: (n) => `← Row ${n}`, q_title: (i, n) => `Test · row ${i} / ${n}`,
      quiz_btn: 'Submit', work_h: 'Your task', no_task: 'There is no task for you at the moment. Thank you.', row: 'row',
      viet: 'Vietnamese · translation by Most Ven. Thích Minh Châu', decide: 'Is the machine version in column 3 right?', keep_s: 'Column 3 has no letter errors and is on the right row', change_s: 'Edit the column 3 text filled in for you',
      c1_h: 'Column 1 · Pāli', c2_h: 'Column 2 · translation by Most Ven. Thích Minh Châu', c3_h: 'Column 3 · machine version',
      tg1: 'For checking · read only', tg2: 'Original · read only', tg3: '✎ Your task', noedit: 'Not edited',
      lg_h: 'Colour key', lg_r: '⚠ red wavy line', lg_r_s: 'doubted, please check', lg_y: 'yellow', lg_y_s: 'note, keep as is', lg_g: '✓ green', lg_g_s: 'fixed by the machine',
      cnt_r: 'doubted', cnt_y: 'notes', cnt_g: 'fixed by machine', cnt_none: 'The machine marked no word',
      guide_h: 'How it works', pr_again: 'Practice again', pr_note: 'Practice rows are not sent or counted.', guide_sub: 'Each column has its own colour; the colour key sits right above the panel', g_scope: 'Do not change the translation. Columns 1 and 2 are not edited; only column 3 is your task.', g1_h: 'Compare columns 2 and 3', g2_h: 'Check when needed', g3_h: 'Agree or edit column 3',
      g1: 'Column 2 is the original translation. Column 3 is the machine-checked version: machine fixes in green, machine doubts with a red wavy line. Encoding errors (such as Ð to Đ) are already fixed and need no check.',
      g2: 'Check proper names and Pāli words against column 1. Make sure the Vietnamese really translates this row\'s Pāli.',
      g3: 'Agree if the machine version is right. Edit column 3 if an error remains. Someone else does a second check. Not sure? Choose "Leave for someone else".',
      pr: {
        again: 'Practice again', count: (i, n) => `Practice row ${i}/${n}.`, note: 'Practice rows are not sent or counted.',
        steps: ['A name missing its marks', 'A misspelt Pāli name', 'The machine doubts the pairing'], tag: 'Practice', check: 'Check', next: 'Next practice row', go: 'Start real work',
        done: 'Three practice rows done. From the next row on it is real work, and someone will do a second check.',
        task: ['Column 3 has a word the machine doubts (red wavy line). Compare it with column 1: is it right? If not, choose "Edit the machine version" and fix it.', 'Column 3 has a word the machine doubts (red wavy line) but did not fix. Check column 1, then choose.', 'Compare the meaning: is the Vietnamese in column 3 the translation of this row\'s Pāli? If not, choose "Misaligned join".'],
        why: ['Practice: the machine suspects a Pāli name that lost its marks.', 'Practice: the machine suspects a misspelt Pāli name.', 'Practice: the machine suspects the pairing.'],
      },
      cur_h: 'Current sutta', cur_none: 'No sutta chosen. The machine is giving rows that need checking, in the general order.', cur_change: 'Change sutta',
      cur_go: (r) => `Continue from row ${r}`, cur_done: 'Every row of this sutta has been taken.', cur_leg: (d, p, r, n, m) => [`Kept ${d}`, `Awaiting check ${p}`, `Left ${r}`, `${n} rows`, `You did ${m}`],
      focus_l: 'Sutta code', focus_ph: 'e.g. mn10, dn1', focus_go: 'Work on this sutta', focus_auto: 'Let the machine choose rows',
      mine_h: 'Suttas you have worked on', mine_go: 'Continue', mine_now: 'current',
      adm_prog_p: 'Progress by person', adm_prog_s: 'Progress by sutta', ap_focus: 'Current sutta', ap_last: 'Last row sent', ap_at: 'Last time', ap_sent: 'Sent / kept',
      ap_sutta: 'Sutta', ap_done: 'Kept / rows', ap_pending: 'Awaiting check', ap_auto: '(machine)',
      j_h: 'Join the DhammaPāṭha review', j1_h: 'Get an invitation', j1_s: 'An invitation link, or get in touch to join', j2_h: 'Sign in', j2_s: 'Google, Yahoo, Facebook or an email link; no password',
      j3_h: 'Review test', j3_s: '10 rows like real work, 8 right to pass', j4_h: 'Start', j4_s: 'Three practice rows, then real work',
      contact_h: 'No invitation yet', contact_p: 'DhammaPāṭha currently takes volunteers by invitation. To join, choose Get in touch to join and give the display name you would like and your email; an admin will send an invitation link to that address.',
      contact_btn: 'Get in touch to join', letter: 'Read the invitation (in Vietnamese)', mail_subj: 'Joining the DhammaPāṭha review', mail_body: 'Display name I would like: ', info: 'Help',
      tips: {
        why_keep: 'Briefly say why you agree or edit. The second checker can read it.', mm: 'Note where the translation adds words or misses sense against the Pāli column. A note only; the translation is not edited.', 
        lech: 'Choose this when columns 1 and 2 do not say the same thing: the Vietnamese belongs to another row, or one side is missing. Do not edit column 3. You only report the kind of mismatch; the row goes to an administrator and you move on. The translation is not changed.',
        kieu_h: 'Pick the closest kind. If unsure, choose "Other" and add a few words.',
        kieu_tren: 'The Vietnamese here translates the Pāli of the row just above. For example, "The monks rejoiced…" translates "Attamanā te bhikkhū…" on the row above.',
        kieu_duoi: 'The Vietnamese here translates the Pāli of the row just below.',
        kieu_thieu_viet: 'Column 1 has Pāli with no matching Vietnamese, for example a summary verse the translation leaves out.',
        kieu_thieu_pali: 'Column 2 has a translation with no matching Pāli in column 1.',
        kieu_cat_sai: 'The row has a sentence or two too many or too few at its start or end; the rest matches.',
        kieu_khac: 'Another kind of mismatch. Note briefly what you see in the note box.',
        ghi_chu_lech: 'Only administrators read this. Optional, unless you choose "Other".',
        tab_ghep: 'Volunteers reported rows whose Vietnamese does not match the Pāli. Accept marks the row for re-alignment; "Not misaligned" returns it to the work queue.',
        tab_vol: 'Volunteer review work: this week\'s figures, people eligible to become checkers, things to look at, progress by person and by text, and the list of volunteers.',
        tab_dev: 'Computers using DhammaKey by operating system, chip, system release and version, plus installer downloads. Counts only: no names, IP addresses or machine IDs. The page remembers the tab chosen last time.',
        logout: 'Sign out of your account on this device. To work again, sign in once more.',
        j1: 'DhammaPāṭha currently takes people by invitation. Someone who has joined, or an admin, sends you an invitation link (single use, expires in 7 days). If you know no one, choose "Get in touch to join".',
        j2: 'There is no password. Sign in with Google, Yahoo or Facebook, or receive a link by email (single use; valid 7 days the first time, 15 minutes after that).',
        f_name: 'Only needed the first time. If you already have an account, leave it empty.',
        f_oauth: 'Sign in with Google, Yahoo or Facebook, no email or password needed. The first time, fill in a display name and tick the box above first.',
        f_email: 'Enter your email and press the button: a message with a "Take the test" button arrives, press it to take the test. Valid for 7 days. If you already have an account, the message is a sign-in link.',
        f_send: 'Sends one message with a test button to the email above.',
        start_go: 'Creates your account with this name and opens a short test: 10 rows; with 8 or more right you can review the sutta text.',
        j3: 'Ten rows with known answers, done exactly like real work. Eight right and you can start reviewing. If not, you can retry after 24 hours, up to 3 times.',
        lg: 'The machine checks column 3 and marks it with colour. Red wavy line with ⚠: the machine doubts this word, please check. Yellow: a note, keep as is. Green with ✓: fixed by the machine, just look it over. Colour always comes with a symbol and words.',
        q_h: 'A short test before real suttas. Ten rows with known answers, done exactly like real work. Eight right and you can start reviewing. If not, retry after 24 hours, up to 3 times.',
        q_priv: 'Your answers are used only to mark the test. None of your words go into the translation.',
        q_ex: 'One correct row and one with an error, done for you to see how to choose. You can fold it once read.',
        q_dots: 'Ten dots, ten rows. Go in order; you can return to an earlier row to change a choice before submitting.',
        q_why: 'The word the machine doubts in this row (red wavy line in column 3). Check column 1, then decide.',
        q_send: 'Saves this row\'s choice and goes on. The last row is "Submit". The test sends nothing to the sutta store.',
        j4: 'First you do three practice rows with instant feedback (not sent). Then the machine gives you real rows; each one sent gets a second check.',
        c1: 'The Pāli source (SuttaCentral), only for checking proper names, Pāli words and the meaning of the row. Not edited.',
        c2: 'The translation by Most Ven. Thích Minh Châu, as in the source. This is what is being reviewed. Not edited.',
        c3: 'The machine-checked version of column 2. Green: words the machine fixed; red wavy line: words the machine doubts but did not fix. Agree if it is right, or edit column 3.',
        why: 'Why the machine chose this row: not yet reviewed, a doubted word, or doubted pairing (the Vietnamese may belong to another row).',
        decide: 'Only letter errors (typos, Pāli names misspelt against column 1) and the right row. Do not change the translation. Encoding errors such as Ð to Đ are already fixed. Key 1: agree; key 2: edit.',
        skip: 'Not sure? Leave this row for someone else. It does not count as wrong.',
        cur: 'Choose a sutta and the machine gives you its rows one by one, from the top. The server remembers it: tomorrow or on another device you continue from the same place. The bar counts rows done by others too.',
        today: 'Rows you sent today. New volunteers have a daily limit.', kept: 'Rows a checker has kept.', pending: 'Rows waiting for a second check.',
      },
      why: 'Why the machine picked this row:', keys: 'Keys 1, 2 to choose · Ctrl+Enter to send', diff_h: 'Your changes against column 3:',
      keep: 'Agree with the machine', change: 'Edit the machine version',
      lech: 'Misaligned join', lech_s: 'The Vietnamese sentence does not match the Pāli sentence of this row', lech_submit: 'Report and go to the next row', kieu_h: 'Which kind of mismatch?',
      kieu: { tren: 'Vietnamese belongs to the row above', duoi: 'Vietnamese belongs to the row below', thieu_viet: 'This row lacks Vietnamese', thieu_pali: 'This row lacks Pāli', cat_sai: 'Wrong cut point', khac: 'Other' },
      ghi_chu_lech: 'Note (optional, required for "Other"; up to 300 characters)', lech_done: 'Misaligned join reported. The row goes to an administrator; you can move on to another row.',
      lech_no: 'Not yet. If the Vietnamese sentence does not match the Pāli sentence of this row, choose "Misaligned join". Choose "Edit the machine version" only for a wording fault.',
      tab_ghep: 'Misaligned joins', ghep_p: 'Rows where volunteers reported a misaligned join. Accept puts the row on the re-alignment list; return sends it back to the work queue.',
      ghep_what: 'Text · row', ghep_kind: 'Kind', ghep_pair: 'Column 1 / column 2 (start)', ghep_who: 'Reporters', ghep_note: 'Note', ghep_act: 'Action',
      ghep_accept: 'Accept, mark for re-alignment', ghep_return: 'Not misaligned, return', ghep_nhan: 'Marked for re-alignment', ghep_done: 'Recorded.',
      proposal: 'Edit column 3 (filled in for you), or say which sentence belongs to which row', why_keep: 'Why do you agree with the machine? (optional)', mm_h: 'Translation not matching the Pāli? (optional)', mm_thua: 'Extra words', mm_thieu: 'Missing sense', mm_note: 'Which Pāli words, which Vietnamese words', note: 'Reason, evidence (optional)',
      scope: 'Only fix letter errors (typos, encoding, Pāli names misspelt against column 1) or report a wrong row. Do not change the translation.',
      submit: 'Send and go to the next row', skip: 'Leave for someone else', rev_h: 'Second check', no_rev: 'Nothing is waiting to be checked.',
      their: 'The reviewer chose:', proposal_s: 'Proposal:', note_s: 'Reason:', rev_note: 'Checker\'s note (optional)',
      accept: 'Keep', return: 'Send back', inv_h: 'Invite someone', inv_p: 'Each link works once and expires after 7 days. The person you invite can start right away.',
      inv_btn: 'Create invitation link', copy: 'Copy', copied: 'Copied.', dict_grant: 'Allow dictionary review', dict_revoke: 'Stop dictionary review', gop_unpause: 'Re-enable suggestions', adm_h: 'Administration', tab_vol: 'Volunteers', adm_elig: 'Eligible to become checkers (K16)',
      adm_flags: 'To look at', adm_vols: 'Volunteers', role: 'Role', status: 'Status', kept: 'Kept', acc: 'Accuracy',
      none: '(none)', resolve: 'Seen', promote: 'Make checker', demote: 'Back to reviewer', pause: 'Pause', unpause: 'Resume',
      lock: 'Lock', lock_ask: 'Reason: type 1 = they asked, 2 = deliberate damage, 3 = other', lock_sure: 'Lock this account? The email is deleted; the name in the history stays.',
      stop_invite: 'Stop invitations', allow_invite: 'Allow invitations',
      kind: { ghep_doan: 'machine suspects pairing', thieu_viet: 'Pāli without Vietnamese', thieu_pali: 'Vietnamese without Pāli', ra_soat: 'not reviewed yet' },
      roles: { ra_soat: 'reviewer', kiem_duyet: 'checker', quan_tri: 'admin' },
      states: { active: 'active', paused: 'paused', locked: 'locked', trial: 'awaiting test' },
      dec: { keep: 'keep as is', change: 'needs fixing' },
      prog: { today: 'Today', kept: 'Kept', pending: 'Awaiting second check' },
      dev_h: 'Computers using DhammaKey', dev_p: 'Only the kind of computer, operating system, version and downloads. No names, IP addresses or machine IDs. Each computer checks for a new version every 7 days, so the scheduled checks over 7 days are close to the number of computers in use.',
      dev: { at: 'Live figures when the page opened', all: 'Computers in use', all_s: 'scheduled checks in 7 days', dl: 'Installer downloads', dl_s: 'last 30 days',
        os: 'Operating system', arch: 'Chip', ver: 'Release', app: 'DhammaKey version', n: 'Computers', times: 'Count', what: 'Event', dls: 'Downloads',
        b1: 'By operating system and chip', h1: 'Last 7 days. Old versions that send no device type share one row.',
        b2: 'Operating system release', h2: 'Last 7 days. Shows how many older systems remain.',
        b3: 'Versions in use', h3: 'Last 7 days. Shows how many computers have the new version.',
        b4: 'Today', h4: 'Since midnight, Vietnam time.',
        b5: 'Installer downloads · 30 days', h5: 'Counted when a file is downloaded from dhammaware.org/download/dhammakey/.',
        cu: 'Old version (no device type)', none: 'No figures yet.',
        why: { tuan: 'Weekly check', ngay: 'Check at start-up', tay: 'User pressed check', '': 'Check (old version)' }, tai: 'Installer download' },
      st: { volunteers_active: 'Active', new_this_week: 'New this week', accepted_week: 'Kept this week', returned_week: 'Sent back this week', pending_reviews: 'Awaiting second check', tasks_done: 'Tasks done', tasks_open: 'Tasks left', tu_dien_cho: 'Dictionary suggestions waiting' },
      who: (u) => `${u.name} · ${({ ra_soat: 'reviewer', kiem_duyet: 'checker', quan_tri: 'admin' })[u.role]}`,
      roleName: { ra_soat: 'Reviewer', kiem_duyet: 'Checker', quan_tri: 'Admin' },
      sent: (e) => `A message has been sent to ${e}. Open it and press the button to come in. If it is not there, check spam.`,
      reg_sent: (e) => `A message has been sent to ${e}. Open it and press "Take the test": with 8 of 10 rows right you can review the sutta text. If it is not there, check spam.`,
      start_h: 'Choose a display name to start', start_btn: 'Start the test', logged_start: 'You are in. First, a short test.',
      logged: 'Signed in.', thanks: 'Sent. Thank you.', quiz_pass: (s, n) => `${s}/${n}. You can start reviewing now.`,
      quiz_fail: (s, n) => `${s}/${n}, not yet. You can try again after 24 hours.`,
      err: {
        token_expired: 'This link was used or has expired. Please request a new one.', invite_invalid: 'This invitation was used or has expired.',
        invite_required: 'Volunteers are currently accepted by invitation only.', name_phone: 'The display name looks like a phone number. Please choose another.',
        name_email: 'The display name looks like an email address. Please choose another.', name_link: 'The display name cannot be a web address.',
        name_short: 'The display name needs at least 2 characters.', name_long: 'The display name can have at most 40 characters.', name_chars: 'The display name has characters that cannot be used.',
        email_invalid: 'The email is not valid.', ack_required: 'Please tick the box about the display name.', too_many: 'Too many tries. Please wait a while.',
        turnstile_failed: 'The anti-bot check did not pass. Please try again.', turnstile_required: 'Please wait for the anti-bot check to finish.',
        daily_cap: 'You have done today\'s number of tasks for new volunteers. You can continue tomorrow. Thank you.', paused: 'This account is paused. An admin will look at it.',
        bad_kieu: 'Choose a kind of mismatch before reporting.', note_required: 'If you choose "Other", please write a short note.', ghep_loi_daily_cap: 'You have reported 30 rows today. Please report more tomorrow.',
        proposal_required: 'If you choose "Needs fixing", please write the proposal.', not_claimed: 'Your hold on this task has expired. Please take a new one.',
        already_decided: 'Someone has already checked this.', invite_quota: 'You have used all 3 invitations. One comes back when a person you invited has 30 kept tasks.',
        invite_paused: 'Invitations are paused for you. An admin will look at it.', invite_not_allowed: 'At this stage only admins can invite.',
        quiz_wait: 'You can retake the test after 24 hours.', quiz_no_more_tries: 'You have taken the test 3 times.', quiz_not_ready: 'The test is not ready yet.',
        login_required: 'Please sign in again.', mail_not_configured: 'The server cannot send email yet.', turnstile_not_configured: 'The server is not ready yet.',
        unknown_sutta: 'This sutta is not in the work queue. Please check the code (e.g. mn10).', network: 'Cannot reach the server.', _: 'Something went wrong. Please try later.',
        chua_co_tai_khoan: 'This account has not joined yet. Please fill in a display name, tick the agreement box and try again.', huy: 'Sign-in cancelled.',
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
    document.querySelectorAll('[data-ph]').forEach((el) => { const v = L()[el.dataset.ph]; if (typeof v === 'string') el.placeholder = v; });
    setText($('lang'), lang === 'vi' ? 'English' : 'Tiếng Việt');
  }
  function say(text, bad) {
    const m = $('msg'); setText(m, text); m.hidden = !text; m.classList.toggle('bad', !!bad);
  }
  // Báo "đã gửi" ngay dưới nút vừa bấm (trên điện thoại, dòng báo ở đầu trang nằm ngoài màn hình).
  function sayNear(form, text) {
    say('');
    let n = form.querySelector('.tnv-sent');
    if (!n) { n = document.createElement('p'); n.className = 'notice tnv-sent'; n.setAttribute('role', 'status'); form.append(n); }
    setText(n, text); n.hidden = false; n.scrollIntoView({ block: 'center' });
  }
  const errText = (code) => L().err[code] || L().err._;

  async function api(path, body) {
    if (DEMO) return demoApi(path, body || {});
    const opt = body === undefined ? { method: 'GET', credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let r;
    try { r = await fetch(API + path, opt); } catch (e) { throw new Error('network'); }
    const d = await r.json().catch(() => ({ ok: false, error: '_' }));
    if (!r.ok || d.ok === false) throw new Error(d.error || '_');
    return d;
  }

  // ---- Bản xem thử (địa chỉ *.pages.dev): máy chủ /api/dpt chỉ chạy ở dhammaware.org, nên ở đây trang dùng số liệu giả
  // trong máy, KHÔNG gọi máy chủ, không gửi gì đi. ?xem=khach | tnv | quantri để xem từng vai. Không có ở dhammaware.org.
  function demoApi(path, b) {
    const D = demoState, ok = (x) => Promise.resolve(Object.assign({ ok: true }, x));
    const now = Date.now(), H = 3600e3;
    if (path === '/me') {
      const users = { trial: { name: 'Maggadassana', status: 'trial', role: 'ra_soat' }, tnv: { name: 'Tịnh Minh', status: 'active', role: 'ra_soat' }, quantri: { name: 'Quản trị', status: 'active', role: 'quan_tri' } };
      return ok({ user: users[D.who] || null, phase: 'D', signup_open: true, providers: D.who === 'khach' ? ['google', 'microsoft', 'yahoo'] : [] });
    }
    if (path === '/email-check') return ok({ nhan_thu: !/khong-co|\.invalid$/.test(b.domain) });
    if (path === '/stats') return ok({ today: D.sent, cap: 20, kept: 12, pending: 2 });
    if (path === '/signup') { if (b.display_name == null) return ok({ need_name: true, name: 'Maggadassana' }); D.who = 'trial'; return ok({}); }
    // Bản xem thử: bài thử giả (10 hàng, đáp án giả), đạt thì thành tình nguyện viên như thật.
    if (path === '/quiz/start') return ok({ items: Array.from({ length: 10 }, (_, i) => i % 3 === 1
      ? { id: i + 1, prompt: 'parinibbāyati', pali: 'Anupādiyaṁ na paritassati. Aparitassaṁ paccattaññeva parinibbāyati.', vi: 'Do không chấp thủ, nên không dao động (paritassati), do không dao động, vị ấy tự mình được tịch tịnh (parinibbāyati).' }
      : i % 3 === 2
        ? { id: i + 1, prompt: 'Sarandada', pali: 'Atha kho bhagavā yena sārandadaṁ cetiyaṁ tenupasaṅkami.', vi: 'Rồi Thế Tôn đi đến đền Sarandada.' }
        : { id: i + 1, prompt: 'Sakkaccam', pali: 'Sakko, bhikkhave, devānamindo pubbe manussabhūto samāno sakkaccaṁ dānaṁ adāsi, tasmā sakkoti vuccati.', vi: 'Này các Tỷ-kheo, thuở xưa, khi Thiên chủ Sakka còn là người, vị ấy thường bố thí một cách trọn vẹn (Sakkaccam), do vậy được tên là Sakka.' }) });
    if (path === '/quiz/finish') { const a = b.answers || {}; let sc = 0; for (let i = 1; i <= 10; i++) if (a[i] === ((i - 1) % 3 === 1 ? 'keep' : 'change')) sc++; if (sc >= 8) D.who = 'tnv'; return ok({ score: sc, total: 10, passed: sc >= 8 }); }
    if (path === '/focus') {
      const v = b.sutta ? String(b.sutta).toLowerCase().replace(/\s+/g, '') : null;
      if (v && !DEMO_TOTAL[v]) return Promise.reject(new Error('unknown_sutta'));
      D.focus = v; return ok({});
    }
    if (path === '/progress') return demoTask(D.focus || 'mn10').then((x) => {
      const f = D.focus, t = DEMO_TOTAL[f], row = D.rows[f] || 11, label = x.task && x.task.row;
      return ok({ focus: f ? { sutta: f, total: t, done: Math.min(t, row - 1 - 6), pending: 6, next_row: label || null, next_no: row, mine: row - 1 } : null,
        suttas: [{ sutta: 'mn10', mine: (D.rows.mn10 || 11) - 1, last_at: now - H, total: DEMO_TOTAL.mn10 },
          { sutta: 'dn1', mine: 14, last_at: now - 72 * H, total: DEMO_TOTAL.dn1 }, { sutta: 'mn1', mine: 3, last_at: now - 216 * H, total: DEMO_TOTAL.mn1 }] });
    });
    if (path === '/tasks/next') return demoTask(D.focus || 'mn10');
    if (/^\/tasks\/\d+\/(submit|release)$/.test(path)) {
      const f = D.focus || 'mn10'; D.rows[f] = (D.rows[f] || 11) + 1; if (path.endsWith('submit')) D.sent++; return ok({});
    }
    if (path === '/reviews/next') return ok({ review: null });
    if (path === '/admin/overview') return ok({
      stats: { volunteers_active: 2, new_this_week: 1, accepted_week: 29, returned_week: 1, pending_reviews: 6, tasks_done: 45, tasks_open: 261 }, eligible: [], flags: [], volunteers: [],
      progress: { people: [{ id: 1, name: 'Tịnh Minh', focus: D.focus, sent: 22, kept: 20, last_at: now - H, last_sutta: 'mn10', last_row: '7.3' },
        { id: 2, name: 'Diệu Hạnh', focus: null, sent: 9, kept: 9, last_at: now - 48 * H, last_sutta: 'dn1', last_row: '1.12' }],
      suttas: [{ sutta: 'mn10', total: DEMO_TOTAL.mn10, done: 31, pending: 6 }, { sutta: 'dn1', total: DEMO_TOTAL.dn1, done: 14, pending: 0 }] },
      devices: { may_7_ngay: [{ os: 'windows', arch: 'x64', n: 96 }, { os: 'macos', arch: 'arm64', n: 19 }, { os: 'cu', arch: '', n: 14 }, { os: 'macos', arch: 'x64', n: 8 }, { os: 'windows', arch: 'arm64', n: 3 }, { os: 'linux', arch: 'x64', n: 2 }],
        doi_he_dieu_hanh: [{ os: 'windows', os_ver: '10.0.22631', n: 58 }, { os: 'windows', os_ver: '10.0.19045', n: 36 }, { os: 'macos', os_ver: '15.1', n: 17 }, { os: 'cu', os_ver: '', n: 14 }, { os: 'macos', os_ver: '14.7', n: 10 }, { os: 'windows', os_ver: '6.1.7601', n: 3 }, { os: 'linux', os_ver: '6.8', n: 2 }],
        phien_ban: [{ os: 'windows', app_ver: '0.4.1.22', n: 74 }, { os: 'windows', app_ver: '0.4.1.21', n: 25 }, { os: 'macos', app_ver: '0.4.1.52', n: 22 }, { os: 'cu', app_ver: '', n: 14 }, { os: 'macos', app_ver: '0.4.1.51', n: 5 }, { os: 'linux', app_ver: '0.4.0.9', n: 2 }],
        hom_nay: [{ kind: 'kiem', os: 'windows', arch: 'x64', ly_do: 'tuan', n: 14 }, { kind: 'kiem', os: 'windows', arch: 'x64', ly_do: 'ngay', n: 9 }, { kind: 'tai', os: 'windows', arch: 'x64', ly_do: '', n: 3 }, { kind: 'kiem', os: 'macos', arch: 'arm64', ly_do: 'tay', n: 2 }],
        tai_30_ngay: [{ os: 'windows', arch: 'x64', app_ver: '0.4.1.22', n: 38 }, { os: 'macos', arch: 'arm64', app_ver: '0.4.1.52', n: 13 }, { os: 'macos', arch: 'x64', app_ver: '0.4.1.52', n: 6 }, { os: 'windows', arch: 'arm64', app_ver: '0.4.1.22', n: 3 }, { os: 'linux', arch: 'x64', app_ver: '0.4.0.9', n: 1 }] } });
    return ok({});
  }
  // Hàng việc giả lấy đúng chữ của trang /dpt/<bài>/ (hàng thứ row_no), như hàng việc thật.
  async function demoTask(sutta) {
    const no = demoState.rows[sutta] || 11;
    try {
      const r = await fetch('/dpt/' + sutta + '/'); const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const pi = doc.querySelectorAll('.cols > .para.pali')[no - 1]; if (!pi) return { ok: true, task: null };
      const n = pi.querySelector('.n'), vi = pi.nextElementSibling;
      const pali = norm(Array.from(pi.childNodes).filter((c) => !(c.classList && c.classList.contains('n'))).map((c) => c.textContent).join(''));
      return { ok: true, task: { id: no, sutta, row_no: no, row: n ? norm(n.textContent) : String(no), kind: 'ra_soat', pali, vi: vi ? norm(vi.textContent) : '', note: '' } };
    } catch (e) { return { ok: true, task: null }; }
  }
  const DEMO_TOTAL = { mn10: 94, dn1: 212, mn1: 40, dn2: 160 };
  const demoState = { who: ({ khach: 'khach', quantri: 'quantri', thu: 'trial' })[new URLSearchParams(location.search).get('xem')] || 'tnv', focus: 'mn10', rows: {}, sent: 3 };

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
  const startToken = hash.get('s');   // thẻ vào việc (thư Mời vào việc, hoặc email chưa có tài khoản): 7 ngày
  const inviteCode = hash.get('moi');
  const backErr = hash.get('loi');   // hãng gửi về khi đăng nhập không thành
  if (loginToken || startToken || inviteCode || backErr) history.replaceState(null, '', location.pathname + (location.hash.includes('quan-tri') ? '#quan-tri' : ''));

  let pendingStart = null;   // { token, name } khi thẻ vào việc còn chờ chọn tên
  let me = null, phase = 'A', signupOpen = false, current = null, currentReview = null, providers = [];
  const skipped = [];

  // Nhiều thẻ cùng mở (Sư dặn 05/12/2026): đăng nhập hay đăng xuất ở một thẻ thì các thẻ khác cập nhật theo.
  // Ghi một dấu vào localStorage 'dpt-auth' (trạng thái và mã băm ngắn của tên, không email); thẻ khác nghe sự kiện storage.
  function markAuth(u) {
    if (DEMO) return;
    let h = 0; const s = u ? u.name + '|' + u.role : '';
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    try { localStorage.setItem('dpt-auth', u ? u.status + ':' + h : 'out'); } catch (e) {}
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key !== 'dpt-auth' || (ev.oldValue === null && ev.newValue === 'out')) return;
    location.reload();
  });

  async function start() {
    applyLang();
    if (loginToken) {
      try { await api('/auth', { token: loginToken }); say(L().logged); } catch (e) { say(errText(e.message), true); }
    }
    if (startToken) {
      try {
        const r = await api('/signup', { token: startToken });
        if (r.need_name) pendingStart = { token: startToken, name: r.name || '' }; else say(L().logged);
      } catch (e) { say(errText(e.message), true); }
    }
    let info;
    try { info = await api('/me'); } catch (e) { say(errText(e.message), true); return; }
    try { if (sessionStorage.getItem('dpt-out')) { sessionStorage.removeItem('dpt-out'); if (!info.user) say(L().signed_out); } } catch (e) {}
    markAuth(info.user);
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
    if (intent === 'register' && $('f-register').dataset.mode === 'one' && !$('f-register').display_name.value.trim()) {
      body.intent = 'login';   // một khung: tên để trống nghĩa là đã có tài khoản
    } else if (intent === 'register') {
      const f = $('f-register');
      if (!window.dptDongY.check()) return;
      body.display_name = f.display_name.value; body.public_name_ack = true;
      if (inviteCode) body.invite = inviteCode;
    }
    try { const r = await api('/oauth/start', body); location.assign(r.url); }
    catch (e) { say(errText(e.message), true); }
  }

  async function render() {
    mountOauth();
    ['v-join', 'v-login', 'v-register', 'v-quiz', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
    show('user', !!me); show('who', !!me); if (!me) userMenu(false);
    if (!me) {
      if (pendingStart) return showStartName();
      if (inviteCode) return showRegister(true);
      show('v-join'); show('join-contact', !signupOpen);
      // Mở tự đăng ký (Sư duyệt "vào việc ngay" 04/12/2026): bỏ bước "Nhận lời mời", còn ba bước, đánh số lại.
      if (signupOpen) {
        const moi = document.querySelector('.tnv-path [data-i="j1"]');
        const li = moi && moi.closest('li');
        if (li) {
          const ol = li.parentNode; li.remove();
          ol.classList.add('ba-buoc');
          Array.from(ol.children).forEach((x, k) => { const n = x.querySelector('.n'); if (n) n.textContent = String(k + 1); x.classList.toggle('now', k === 0); });
        }
      }
      // Mã phần trăm viết chữ thường (%c3%a0): ứng dụng Yahoo Mail trên Android đọc sai %C3, %A0... (chữ hoa), làm hỏng tiếng Việt, chữ Pāli.
      var enc = function (x) { return encodeURIComponent(x).replace(/%[0-9A-F]{2}/g, function (m) { return m.toLowerCase(); }); };
      $('contact-btn').href = 'mailto:contact@dhammaware.org?subject=' + enc(L().mail_subj) + '&body=' + enc(L().mail_body);
      show('v-login'); mountTurnstile($('f-login'));
      if (signupOpen) {
        await showRegister(false);
        // Nút "Tham gia" ở trang chủ dẫn tới #dang-ky: cuộn tới ô đăng ký.
        if (location.hash === '#dang-ky') $('v-register').scrollIntoView({ block: 'start' });
      }
      return;
    }
    setText($('who'), L().who(me));
    setText($('user-nm'), me.name); setText($('user-full'), me.name); setText($('user-role'), (L().roleName || {})[me.role] || '');
    $('user-btn').title = me.name;
    if (me.status === 'trial') return loadQuiz();
    if (me.status === 'paused') { say(errText('paused'), true); return; }
    show('v-work');
    if (askBai && !window.__baiDone) { window.__baiDone = true; try { await api('/focus', { sutta: askBai }); } catch (e) { say(errText(e.message), true); } }
    loadTask();
    if (me.role === 'kiem_duyet' || me.role === 'quan_tri') { show('v-review'); loadReview(); }
    if (me.can_invite) { show('v-invite'); loadInvites(); }
    if (me.role === 'quan_tri') { show('v-admin'); loadAdmin(); }
    if (window.dptTuDien) window.dptTuDien.render();
  }

  // Bấm thẻ vào việc lần đầu: chỉ còn tên hiển thị (điền sẵn) và ô đồng ý; không email, không hãng, không Turnstile.
  function showStartName() {
    show('v-register');
    const f = $('f-register'); f.dataset.mode = 'start';
    setText($('v-register').querySelector('h2'), L().start_h); setText($('reg-by'), '');
    const btn = f.querySelector('button[type=submit]'); setText(btn, L().start_btn);
    if (!btn.nextElementSibling || !btn.nextElementSibling.classList.contains('tnv-i')) btn.after(infoBtn('start_go'));
    f.email.required = false;
    [f.email.closest('label'), ...f.querySelectorAll('[data-t="email_hint"], [data-oauth], [data-oauth-or], [data-ts]')].forEach((x) => { x.style.display = 'none'; });
    f.display_name.value = pendingStart.name; f.display_name.focus();
    $('v-register').scrollIntoView({ block: 'start' });
  }

  // Một khung vào việc (Sư duyệt mẫu 04/12/2026): khi mở tự đăng ký và không có mã mời, bỏ khung "Đăng nhập" riêng.
  // Tên để trống thì là người đã có tài khoản (đăng nhập / nhận thư); điền tên thì là người mới.
  function oneFrame(f) {
    show('v-login', false); f.dataset.mode = 'one';
    setText($('v-register').querySelector('h2'), L().reg_h_self); setText($('reg-by'), L().one_p);
    f.display_name.required = false; f.ack.required = false;
    setText(f.querySelector('button[type=submit]'), L().one_btn);
    const inLabel = (input, key) => { const sp = input.closest('label').firstElementChild; if (!sp.querySelector('[data-i="' + key + '"]')) sp.append(infoBtn(key)); };
    inLabel(f.display_name, 'f_name'); inLabel(f.email, 'f_email');
    const sb = f.querySelector('button[type=submit]');
    if (!(sb.nextElementSibling && sb.nextElementSibling.dataset.i)) sb.after(infoBtn('f_send'));
    f.querySelectorAll('.tnv-oauth > .btn').forEach((bt) => {   // mỗi nút hãng nằm cùng hàng với (i)
      const row = document.createElement('div'); row.className = 'tnv-orow'; bt.replaceWith(row); row.append(bt, infoBtn('f_oauth'));
    });
  }

  async function showRegister(byInvite) {
    show('v-register');
    const f = $('f-register');
    setText(f.querySelector('button[type=submit]'), byInvite ? L().reg_btn : L().reg_btn_self);
    setText($('v-register').querySelector('h2'), byInvite ? L().reg_h : L().reg_h_self);
    setText($('reg-by'), '');
    if (!byInvite && signupOpen) oneFrame(f);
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
    try { await api('/login', { email: f.email.value, turnstile: tsToken(f) }); sayNear(f, L().sent(f.email.value.trim())); }
    catch (e) { say(errText(e.message), true); }
    resetTurnstile(f);
  });

  $('f-register').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (f.dataset.mode === 'start') {
      if (!window.dptDongY.check()) return;
      try {
        await api('/signup', { token: pendingStart.token, display_name: f.display_name.value, public_name_ack: true });
        pendingStart = null; delete f.dataset.mode; say(L().logged_start);
        const i = await api('/me'); me = i.user; markAuth(me); render();
      } catch (e) { say(errText(e.message), true); }
      return;
    }
    if (f.dataset.mode === 'one' && !f.display_name.value.trim()) {   // đã có tài khoản: chỉ cần email
      if (!window.dptDongY.checkEmail()) return;
      try { await api('/login', { email: f.email.value, turnstile: tsToken(f) }); sayNear(f, L().sent(f.email.value.trim())); f.reset(); }
      catch (e) { say(errText(e.message), true); }
      resetTurnstile(f); return;
    }
    if (!window.dptDongY.check({ email: true })) return;
    const body = { display_name: f.display_name.value, email: f.email.value, public_name_ack: f.ack.checked, turnstile: tsToken(f) };
    if (inviteCode) body.invite = inviteCode;
    try { await api('/register', body); sayNear(f, L().reg_sent(body.email.trim())); f.reset(); }
    catch (e) { say(errText(e.message), true); }
    resetTurnstile(f);
  });

  // Menu tên người đăng nhập (Sư duyệt mẫu 04/12/2026): tên + vai trò + Đăng xuất; Esc hay bấm chỗ khác thì đóng.
  function userMenu(open) {
    $('user-menu').hidden = !open; $('user-btn').setAttribute('aria-expanded', open ? 'true' : 'false'); $('user-btn').classList.toggle('open', open);
  }
  (function () {
    const it = $('logout').parentNode; if (!it.querySelector('.tnv-i')) it.append(infoBtn('logout'));
  })();
  $('user-btn').addEventListener('click', (ev) => { ev.stopPropagation(); userMenu($('user-menu').hidden); });
  document.addEventListener('click', (ev) => { if (!$('user-menu').hidden && !(ev.target.closest && ev.target.closest('#user-menu'))) userMenu(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') userMenu(false); });
  $('logout').addEventListener('click', async () => {
    userMenu(false);
    try { await api('/logout', {}); } catch (e) { say(errText(e.message), true); return; }   // không báo đã thoát khi máy chủ chưa thoát
    if (DEMO) { me = null; say(L().signed_out); render(); return; }
    markAuth(null);
    // Tải lại trang để mọi khung của người vừa thoát (việc, kiểm lượt hai, từ điển, quản trị) biến mất hẳn.
    try { sessionStorage.setItem('dpt-out', '1'); } catch (e) {}
    location.replace(location.pathname);
  });
  $('lang').addEventListener('click', () => {
    lang = lang === 'vi' ? 'en' : 'vi';
    try { localStorage.setItem('dw-lang', lang); } catch (e) {}
    applyLang(); render();
  });

  // ---- Bài thử rà soát (Sư duyệt mẫu 04/12/2026) ----
  // Cùng khung ba cột với việc thật; mỗi lần một hàng; chữ máy nghi (cột `prompt` của kho bài thử) gạch sóng đỏ ở cột 3.
  // Chỉ lựa chọn Đồng ý / Sửa được gửi đi chấm; chữ người thử sửa chỉ nằm trên trang, không gửi, không lưu.
  const Q = { items: [], i: 0, ans: {}, prop: {} };
  function qMark(el, text, word) {
    el.replaceChildren();
    const t = String(text || ''), w = String(word || '').normalize('NFC'), k = w ? t.normalize('NFC').toLowerCase().indexOf(w.toLowerCase()) : -1;
    if (k < 0 || t.normalize('NFC') !== t) { el.append(t); return false; }
    el.append(t.slice(0, k));
    const sp = document.createElement('span'); sp.className = 'fq'; setText(sp, t.slice(k, k + w.length)); el.append(sp);
    el.append(t.slice(k + w.length)); return true;
  }
  function qDiff() {
    const it = Q.items[Q.i], f = $('f-quiz'), d = $('q-diff');
    const a = String(it && it.vi || '').split(/\s+/), b = f.proposal.value.split(/\s+/);
    if (!it || f.decision.value !== 'change' || a.join(' ') === b.join(' ')) { show('q-diff', false); return; }
    d.replaceChildren(); const h = document.createElement('div'); h.className = 'tnv-small'; setText(h, L().diff_h); d.append(h);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || '', y = b[i] || '';
      if (x === y) { d.append(x + ' '); continue; }
      if (x) { const e = document.createElement('del'); setText(e, x); d.append(e, ' '); }
      if (y) { const e = document.createElement('ins'); setText(e, y); d.append(e, ' '); }
    }
    show('q-diff');
  }
  function qSave() {
    const it = Q.items[Q.i], f = $('f-quiz'); if (!it) return;
    const d = f.decision.value; if (d) Q.ans[it.id] = d;
    Q.prop[it.id] = f.proposal.value;
  }
  function renderQuiz() {
    const C = L(), n = Q.items.length, it = Q.items[Q.i], f = $('f-quiz'), last = Q.i === n - 1;
    setText($('q-count'), C.q_row(Q.i + 1, n)); setText($('q-title'), C.q_title(Q.i + 1, n));
    setText($('q-pali'), it.pali || ''); setText($('q-vi'), it.vi || '');
    const marked = qMark($('q-c3'), it.vi || '', it.prompt); markCounts($('q-c3'), $('q-cnt'));
    setText($('q-note'), it.prompt || ''); show('q-why', !!(marked && it.prompt));
    f.reset(); const d = Q.ans[it.id];
    if (d) f.querySelector(`input[name=decision][value=${d}]`).checked = true;
    f.proposal.value = d === 'change' ? (Q.prop[it.id] || it.vi || '') : '';
    show('q-prop-wrap', d === 'change'); qDiff();
    const send = $('q-send'); setText(send, last ? C.quiz_btn : C.q_next(Q.i + 2)); send.disabled = !d;
    const back = $('q-back'); setText(back, C.q_back(Q.i)); back.hidden = Q.i === 0;
    const ol = $('q-dots'); ol.replaceChildren();
    Q.items.forEach((x, i) => { const li = document.createElement('li'); li.className = Q.ans[x.id] && i !== Q.i ? 'done' : i === Q.i ? 'on' : ''; setText(li, (li.className === 'done' ? '✓ ' : '') + (i + 1)); ol.append(li); });
  }
  async function loadQuiz() {
    show('v-quiz');
    let d;
    try { d = await api('/quiz/start', {}); } catch (e) { say(errText(e.message), true); show('v-quiz', false); return; }
    Q.items = d.items || []; Q.i = 0; Q.ans = {}; Q.prop = {};
    if (!Q.items.length) { show('v-quiz', false); return; }
    renderQuiz();
  }
  function qPick(v) {
    const f = $('f-quiz'), it = Q.items[Q.i]; if (!it || $('v-quiz').hidden) return;
    f.querySelector(`input[name=decision][value=${v}]`).checked = true; $('q-send').disabled = false;
    show('q-prop-wrap', v === 'change');
    if (v === 'change' && !f.proposal.value) f.proposal.value = it.vi || '';
    qDiff();
  }
  $('f-quiz').addEventListener('change', (ev) => { if (ev.target.name === 'decision') qPick(ev.target.value); });
  $('f-quiz').proposal.addEventListener('input', qDiff);
  $('q-back').addEventListener('click', () => { qSave(); if (Q.i > 0) { Q.i--; renderQuiz(); } });
  document.addEventListener('keydown', (ev) => {
    if ($('v-quiz').hidden) return;
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !$('q-send').disabled) { ev.preventDefault(); $('f-quiz').requestSubmit(); return; }
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(ev.target.tagName) && ev.target.type !== 'radio') return;
    if (ev.key === '1') qPick('keep');
    if (ev.key === '2') qPick('change');
  });
  $('f-quiz').addEventListener('submit', async (ev) => {
    ev.preventDefault(); qSave();
    if (Q.i < Q.items.length - 1) { Q.i++; renderQuiz(); window.scrollTo({ top: $('v-quiz').offsetTop, behavior: 'smooth' }); return; }
    const answers = {}; Q.items.forEach((x) => { if (Q.ans[x.id]) answers[x.id] = Q.ans[x.id]; });
    try {
      const d = await api('/quiz/finish', { answers });
      say(d.passed ? L().quiz_pass(d.score, d.total) : L().quiz_fail(d.score, d.total), !d.passed);
      if (d.passed) { const i = await api('/me'); me = i.user; markAuth(me); render(); } else show('v-quiz', false);
    } catch (e) { say(errText(e.message), true); }
  });

  // ---- Làm việc ----
  function fillPair(prefix, t) {
    const a = $(prefix + '-link'); a.href = '/dpt/' + encodeURIComponent(t.sutta) + '/'; setText(a, t.sutta.toUpperCase().replace(/^([A-Z]+)/, '$1 '));
    setText($(prefix + '-row'), t.row); setText($(prefix + '-kind'), L().kind[t.kind] || t.kind);
    setText($(prefix + '-pali'), t.pali); setText($(prefix + '-vi'), t.vi);
  }
  // ---- Ba cột (Sư dặn 02/12/2026): cột 2 bản dịch đúng như nguồn, cột 3 bản máy đã rà soát (việc của tình nguyện viên) ----
  // Đoạn có chữ máy sửa: { fx: 'chữ máy sửa', o: 'chữ gốc', t: 'bằng chứng', ma: true }; chữ máy nghi: { fq: 'chữ', t: 'bằng chứng' }.
  // Dựng lại bằng createElement/textContent; không chép HTML.
  function segsInto(el, segs, col) {
    el.replaceChildren();
    for (const g of segs) {
      if (typeof g === 'string') { el.append(g); continue; }
      if (g.fx != null) {
        const sp = document.createElement('span');
        if (g.ma) { el.append(col === 2 ? g.o : g.fx); continue; }   // lỗi mã: máy sửa luôn, không đánh dấu, không hỏi (Sư dặn 02/12/2026)
        if (col === 2) { sp.className = 'orig'; setText(sp, g.o); }
        else { sp.className = g.ma ? 'fx ma' : 'fx'; setText(sp, g.fx); }
        if (g.t) sp.title = g.t; el.append(sp); continue;
      }
      if (g.fq != null) {
        if (col === 2) { el.append(g.fq); continue; }
        const sp = document.createElement('span'); sp.className = 'fq'; setText(sp, g.fq); if (g.t) sp.title = g.t; el.append(sp);
      }
    }
  }
  const segsText = (segs) => segs.map((g) => typeof g === 'string' ? g : g.fx != null ? g.fx : g.fq).join('');
  const norm = (x) => String(x || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  // Đọc đoạn thứ row_no của trang /dpt/<bài>/ (cùng tên miền, trang tĩnh) để lấy chữ máy sửa (.fx) và chữ máy nghi (.fq).
  function segsFromPara(p) {
    const out = [];
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) { out.push(c.nodeValue); continue; }
        if (c.nodeType !== 1 || c.classList.contains('n')) continue;
        const t = c.getAttribute('title') || '';
        if (c.classList.contains('fx')) out.push({ fx: c.textContent, o: c.getAttribute('data-o') || c.textContent, t, ma: c.classList.contains('ma') });
        else if (c.classList.contains('fq')) out.push({ fq: c.textContent, t });
        else walk(c);
      }
    };
    walk(p);
    return out;
  }
  async function loadSegs(t) {
    try {
      if (!/^[a-z0-9.\-]+$/.test(t.sutta) || !(t.row_no > 0)) return null;
      const r = await fetch('/dpt/' + t.sutta + '/', { credentials: 'same-origin' });
      if (!r.ok) return null;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const pi = doc.querySelectorAll('.cols > .para.pali')[t.row_no - 1], vi = pi && pi.nextElementSibling;
      if (!vi || vi.getAttribute('lang') !== 'vi') return null;
      const piText = norm(Array.from(pi.childNodes).filter((c) => !(c.classList && c.classList.contains('n'))).map((c) => c.textContent).join(''));
      if (t.pali && norm(t.pali).slice(0, 40) !== piText.slice(0, 40)) return null;   // trang đã đổi: dùng chữ của hàng việc
      return segsFromPara(vi);
    } catch (e) { return null; }
  }
  // Chân cột 3: đếm bằng chữ số chữ máy đánh dấu (không chỉ dựa vào màu)
  function markCounts(src, box) {
    const C = L(), n = { r: src.querySelectorAll('.fq').length, y: src.querySelectorAll('.note').length, g: src.querySelectorAll('.fx:not(.ma)').length };
    box.replaceChildren();
    const any = n.r + n.y + n.g > 0;
    if (!any) { setText(box, C.cnt_none); return; }
    for (const k of ['r', 'y', 'g']) {
      if (!n[k]) continue;
      const sp = document.createElement('span'); sp.className = 'cnt ' + k;
      const b = document.createElement('b'); setText(b, n[k]); sp.append(b, ' ' + C['cnt_' + k]); box.append(sp);
    }
  }
  function fillCols(t, segs) {
    const sg = segs || [String(t.vi || '')];
    segsInto($('t-vi'), sg, 2); segsInto($('t-c3'), sg, 3); markCounts($('t-c3'), $('t-cnt'));
    t.c3 = norm(segsText(sg));
  }
  async function loadStats() {
    try {
      const s = await api('/stats', {}), P = L().prog, box = $('stats');
      box.replaceChildren();
      const item = (label, val, extra, key) => {
        const sp = document.createElement('span'); sp.append(label + ' ');
        const b = document.createElement('b'); setText(b, val); sp.append(b);
        if (extra) sp.append(extra);
        if (key) sp.append(infoBtn(key));
        box.append(sp);
      };
      let bar = null;
      if (s.cap) {   // vạch đầy dần tới mức trần mỗi ngày (người mới)
        bar = document.createElement('span'); bar.className = 'tnv-bar';
        const i = document.createElement('i'); i.style.width = Math.min(100, Math.round(100 * s.today / s.cap)) + '%'; bar.append(i);
      }
      item(P.today, s.cap ? `${s.today} / ${s.cap}` : s.today, bar, 'today');
      item(P.kept, s.kept, null, 'kept'); item(P.pending, s.pending, null, 'pending');
    } catch (e) {}
  }

  // ---- Hàng tập cho người mới (Sư chọn 02/12/2026, 01:47: B kết hợp C) ----
  // Ba hàng thật của Satipaṭṭhāna Sutta (MN 10), đúng chữ trên trang /dpt/mn10/; làm ngay trên khung việc thật,
  // KHÔNG gọi máy chủ, không tính số liệu. Việc là xử lý cột 3 (bản máy đã rà soát); cột 1, cột 2 không sửa.
    const T_SG = 'Máy nghi chữ Pāli viết sai. Có thể là: Saṅghāṭi / Saṅghāti (theo bản Pāli của chính bài này: saṅghāṭiṁ, saṅghāṭipi, saṅghāṭiyā). Chưa sửa.';
  const PRACTICE = [
    { sutta: 'mn10', row: '1.2',
      pali: 'ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo.',
      segs: ['Một thời Thế Tôn ở xứ Kuru (Câu-lâu), ', { fq: 'Kammasadhamma', t: 'Máy nghi chữ Pāli thiếu dấu. Đối chiếu cột 1 (kammāsadhammaṁ). Chưa sửa.' }, ' (kiềm-ma sắt đàm) là đô thị của xứ Kuru.'],
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Kammāsadhamma/.test(x) && !/Kammasadhamma/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Tên Pāli trong bản dịch mất dấu; đối chiếu cột 1 (kammāsadhammaṁ) thì viết là "Kammāsadhamma". Chỉ sửa tên ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (kammāsadhammaṁ) thì "Kammasadhamma" viết là "Kammāsadhamma".',
              no_keep: 'Chưa đúng. Cột 3 còn chữ máy nghi mà chưa sửa (gạch sóng đỏ): "Kammasadhamma". Đối chiếu cột 1 (kammāsadhammaṁ) rồi sửa trên cột 3.',
              no_fix: 'Đã chọn đúng "Sửa bản máy". Chữ "Kammasadhamma" trong ô chưa sửa: viết lại cho khớp cột 1 (Kammāsadhamma, có ā).' },
        en: { ok: 'Correct. The Pāli name lost its marks; column 1 (kammāsadhammaṁ) gives "Kammāsadhamma". Only that name changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (kammāsadhammaṁ) gives "Kammāsadhamma" for "Kammasadhamma".',
              no_keep: 'Not yet. Column 3 still has a word the machine doubts (red wavy line): "Kammasadhamma". Check column 1 (kammāsadhammaṁ) and edit column 3.',
              no_fix: '"Edit the machine version" is right. "Kammasadhamma" in the box is not fixed yet: make it match column 1 (Kammāsadhamma, with ā).' } } },
    { sutta: 'mn10', row: '8.1',
      pali: 'Puna caparaṁ, bhikkhave, bhikkhu abhikkante paṭikkante sampajānakārī hoti, ālokite vilokite sampajānakārī hoti, samiñjite pasārite sampajānakārī hoti, saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti, asite pīte khāyite sāyite sampajānakārī hoti, uccārapassāvakamme sampajānakārī hoti, gate ṭhite nisinne sutte jāgarite bhāsite tuṇhībhāve sampajānakārī hoti.',
      segs: ['Lại nữa, này các Tỷ-kheo, Tỷ-kheo, khi bước tới bước lui, biết rõ việc mình đang làm; khi ngó tới ngó lui, biết rõ việc mình đang làm; khi co tay, khi duỗi tay, biết rõ việc mình đang làm; khi mang áo ', { fq: 'Sanghati', t: T_SG }, ' (Tăng già lê), mang bát, mang y, biết rõ việc mình đang làm; khi ăn, uống, nhai, nếm, biết rõ việc mình đang làm; khi đại tiện, tiểu tiện, biết rõ việc mình đang làm; khi đi, đứng, ngồi, ngủ, thức, nói, im lặng, biết rõ việc mình đang làm.'],
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Saṅghāṭi/.test(x) && !/Sanghati/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Tên Pāli trong bản dịch thiếu dấu; đối chiếu cột 1 (saṅghāṭi…) thì viết là "Saṅghāṭi". Chỉ sửa tên ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (saṅghāṭi…) thì "Sanghati" viết là "Saṅghāṭi".',
              no_keep: 'Chưa đúng. Cột 3 còn chữ máy nghi mà chưa sửa (gạch sóng đỏ): "Sanghati". Đối chiếu cột 1 (saṅghāṭi…) rồi sửa trên cột 3.',
              no_fix: 'Đã chọn đúng "Sửa bản máy". Chữ "Sanghati" trong ô chưa sửa: viết lại cho khớp cột 1 (Saṅghāṭi, có ṅ, ā, ṭ).' },
        en: { ok: 'Correct. The Pāli name lacks its diacritics; column 1 (saṅghāṭi…) gives "Saṅghāṭi". Only that name changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (saṅghāṭi…) gives "Saṅghāṭi" for "Sanghati".',
              no_keep: 'Not yet. Column 3 still has a word the machine doubts (red wavy line): "Sanghati". Check column 1 (saṅghāṭi…) and edit column 3.',
              no_fix: '"Edit the machine version" is right. "Sanghati" in the box is not fixed yet: make it match column 1 (Saṅghāṭi, with ṅ, ā, ṭ).' } } },
    { sutta: 'mn10', row: '48.1–48.4',
      pali: 'Mūlasusaṁvaradhammadāyādā, Bheravānaṅgaṇākaṅkheyyavatthaṁ; Sallekhasammādiṭṭhisatipaṭṭhaṁ, Vaggavaro asamo susamatto.',
      segs: [{ fq: 'Các Tỷ-kheo ấy hoan hỷ, tín thọ lời dạy của Thế Tôn.', t: 'Máy nghi: câu Việt này có thể thuộc hàng trên (Pāli hàng này là kệ tóm tắt).' }],
      check: (d) => d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : d === 'lech' ? 'ok' : 'no_change',
      fb: {
        vi: { ok: 'Đúng. Câu Việt này dịch câu "Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandun" ở hàng trên. Pāli hàng này là kệ tóm tắt cuối phẩm, bản dịch không có. Chọn "Đoạn ghép lệch": câu Việt thuộc hàng trên. Không đổi chữ của câu dịch.',
              ok_skip: 'Cũng đúng cách: không chắc thì để người khác xem. Ở đây câu Việt thuộc hàng trên; Pāli hàng này là kệ tóm tắt, bản dịch không có.',
              no_change: 'Chưa đúng. Câu Việt này thuộc hàng trên, nên chọn "Đoạn ghép lệch". Không sửa chữ cột 3 cho việc ấy.',
              no_keep: 'Chưa đúng. Pāli hàng này là kệ tóm tắt tên các kinh (Mūlapariyāya, Sabbāsava…), còn câu Việt là "các Tỷ-kheo hoan hỷ…", thuộc hàng trên. Câu Việt lệch hàng.' },
        en: { ok: 'Correct. This Vietnamese translates "Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandun" on the row above. The Pāli here is the closing summary verse, which the translation leaves out. Choose "Misaligned join": the sentence belongs to the row above. Do not change its words.',
              ok_skip: 'Also right: when unsure, leave it for someone else. The Vietnamese belongs to the row above; this Pāli is the summary verse.',
              no_change: 'Not yet. This Vietnamese sentence belongs to the row above, so choose "Misaligned join". Do not edit column 3 for that.',
              no_keep: 'Not yet. This Pāli is a verse listing sutta names (Mūlapariyāya, Sabbāsava…), but the Vietnamese says "the monks rejoiced…", which belongs to the row above.' } } },
  ];
  const practiceDone = () => { try { return localStorage.getItem('dpt-practice') === 'done'; } catch (e) { return true; } };
  let prIdx = practiceDone() ? -1 : 0, prPassed = false;
  function showPractice() {
    const P = L().pr, r = PRACTICE[prIdx];
    current = Object.assign({ practice: true, note: P.why[prIdx], vi: segsText(r.segs) }, r);
    fillPair('t', current); fillCols(current, r.segs); setText($('t-kind'), P.tag); setText($('t-note'), current.note); show('t-why');
    setText($('pr-count'), P.count(prIdx + 1, PRACTICE.length)); setText($('pr-task'), P.task[prIdx]);
    const ol = $('pr-steps'); ol.replaceChildren();
    P.steps.forEach((t, i) => { const li = document.createElement('li'); li.className = i < prIdx ? 'done' : i === prIdx ? 'on' : ''; setText(li, (i < prIdx ? '✓ ' : '') + t); ol.append(li); });
    const f = $('f-task'); f.reset(); f.noValidate = true; show('prop-wrap', false); show('note-wrap', false); show('lech-wrap', false); show('t-diff', false); show('pr-fb', false);
    prPassed = false; setText($('t-send'), P.check); $('t-send').disabled = true; show('skip');
    show('practice'); show('practice-again', false); show('cur', false); $('guide').open = true; show('task');
  }
  function practiceAnswer(decision) {
    const r = PRACTICE[prIdx], f = $('f-task'), res = decision === 'lech' && prIdx < 2 ? 'no_lech' : r.check(decision, f.proposal.value), lg = lang === 'en' ? 'en' : 'vi';
    const box = $('pr-fb'); prPassed = res.startsWith('ok');
    box.className = 'tnv-fb ' + (prPassed ? 'ok' : 'no'); setText(box, res === 'no_lech' ? L().lech_no : r.fb[lg][res]); show('pr-fb');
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
  // ---- Bài đang làm (Sư chọn 02/12/2026, 07:44) ----
  const code = (x) => String(x || '').toUpperCase().replace(/^([A-Z]+)/, '$1 ');
  const dayText = (ms) => { const d = new Date(ms); return d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB') + ' ' + d.toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-GB', { hour: '2-digit', minute: '2-digit' }); };
  const titles = new Map();
  async function suttaTitle(sutta) {
    if (titles.has(sutta)) return titles.get(sutta);
    let t = '';
    try {
      const r = await fetch('/dpt/' + encodeURIComponent(sutta) + '/', { credentials: 'same-origin' });
      if (r.ok) {
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        const h = doc.querySelector('h1.title'), sub = doc.querySelector('.title-sub');
        t = [h && h.textContent.trim(), sub && sub.textContent.trim().split(' · ')[0]].filter(Boolean).join(' · ');
      }
    } catch (e) {}
    titles.set(sutta, t); return t;
  }
  async function loadProgress() {
    if (prIdx >= 0) { show('cur', false); return; }
    let d; try { d = await api('/progress', {}); } catch (e) { show('cur', false); return; }
    const C = L(), f = d.focus;
    show('cur'); show('f-focus', false);
    show('cur-has', !!f); show('cur-none', !f);
    const a = $('cur-link');
    if (f) {
      a.href = '/dpt/' + encodeURIComponent(f.sutta) + '/'; setText(a, code(f.sutta));
      setText($('cur-title'), ''); suttaTitle(f.sutta).then((t) => setText($('cur-title'), t ? '· ' + t : ''));
      const left = Math.max(0, f.total - f.done - f.pending);
      $('cur-d').style.width = (100 * f.done / f.total) + '%'; $('cur-p').style.width = (100 * f.pending / f.total) + '%';
      const leg = $('cur-leg'); leg.replaceChildren();
      C.cur_leg(f.done, f.pending, left, f.total, f.mine || 0).forEach((t, i) => {
        const sp = document.createElement('span'); if (i < 3) { const k = document.createElement('i'); k.className = ['d', 'p', 'r'][i]; sp.append(k); }
        sp.append(t); leg.append(sp);
      });
      const go = $('cur-go'); show('cur-go', !!f.next_row); if (f.next_row) setText(go, C.cur_go(f.next_row));
      if (!f.next_row) { const sp = document.createElement('span'); sp.className = 'tnv-done'; sp.append(C.cur_done); leg.append(sp); }
    } else { setText(a, ''); setText($('cur-title'), ''); show('cur-go', false); }
    const tb = $('mine-list'); tb.replaceChildren();
    for (const m of d.suttas || []) {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td'); const l = document.createElement('a'); l.href = '/dpt/' + encodeURIComponent(m.sutta) + '/'; setText(l, code(m.sutta)); td1.append(l);
      const td2 = document.createElement('td'); const bar = document.createElement('span'); bar.className = 'tnv-mini'; const bi = document.createElement('i');
      bi.style.width = Math.min(100, Math.round(100 * m.mine / Math.max(1, m.total))) + '%'; bar.append(bi); td2.append(bar, `${m.mine} / ${m.total}`);
      const td3 = document.createElement('td'); setText(td3, dayText(m.last_at));
      const td4 = document.createElement('td');
      if (f && f.sutta === m.sutta) setText(td4, C.mine_now);
      else { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-2 btn-s'; setText(b, C.mine_go); b.addEventListener('click', () => focusOn(m.sutta)); td4.append(b); }
      tr.append(td1, td2, td3, td4); tb.append(tr);
    }
    setText($('mine-n'), (d.suttas || []).length); show('mine', (d.suttas || []).length > 0);
  }
  async function focusOn(sutta) {
    try { await api('/focus', { sutta }); say(''); show('f-focus', false); loadTask(); }
    catch (e) { say(errText(e.message), true); }
  }
  $('cur-change').addEventListener('click', () => { const f = $('f-focus'); show('f-focus', f.hidden); if (!f.hidden) f.sutta.focus(); });
  $('f-focus').addEventListener('submit', (ev) => { ev.preventDefault(); const v = ev.target.sutta.value.trim(); if (v) focusOn(v); });
  $('focus-auto').addEventListener('click', () => focusOn(null));
  $('cur-go').addEventListener('click', () => $('task').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  // ?bai=mn10 (từ trang đọc): chọn bài ấy rồi xoá tham số khỏi thanh địa chỉ
  const askBai = new URLSearchParams(location.search).get('bai');
  if (askBai) history.replaceState(null, '', location.pathname + location.hash);

  async function loadTask() {
    loadStats(); loadProgress();
    if (prIdx >= 0) return showPractice();
    show('practice-again', true); $('guide').open = false;
    show('task', false); show('task-empty', false);
    try {
      const d = await api('/tasks/next', { skip: skipped.slice(-50) });
      current = d.task;
      if (!current) return show('task-empty');
      fillPair('t', current); fillCols(current, null); setText($('t-note'), current.note); show('t-why', !!current.note);
      const t0 = current; loadSegs(t0).then((sg) => { if (sg && current === t0) fillCols(t0, sg); });
      const f = $('f-task'); f.reset(); show('prop-wrap', false); show('note-wrap', false); show('lech-wrap', false); show('t-diff', false); $('t-send').disabled = true; show('task');
    } catch (e) { say(errText(e.message), e.message !== 'daily_cap'); }
  }
  // Chọn "Sửa bản máy": điền sẵn chữ cột 3 để sửa thẳng (cột 1, cột 2 không sửa), hiện chỗ khác nhau (chữ đưa vào bằng textContent)
  function pick(v) {
    const f = $('f-task'); if (!current) return;
    f.querySelector(`input[name=decision][value=${v}]`).checked = true;
    const lech = v === 'lech' && !current.practice;   // hàng tập chỉ hỏi chọn, không hỏi kiểu lệch
    show('lech-wrap', lech);
    $('t-send').disabled = lech && !f.kieu.value;
    setText($('t-send'), lech ? L().lech_submit : L().submit);
    if (current.practice) { prPassed = false; show('pr-fb', false); setText($('t-send'), L().pr.check); show('skip'); }
    show('prop-wrap', v === 'change');
    show('note-wrap', !current.practice && (v === 'keep' || v === 'change')); show('note-keep', v === 'keep'); show('note-change', v === 'change');
    if (v === 'change' && !f.proposal.value) f.proposal.value = current.c3 || current.vi || '';
    showDiff();
  }
  function showDiff() {
    const f = $('f-task'), d = $('t-diff');
    const a = String(current && (current.c3 || current.vi) || '').split(/\s+/), b = f.proposal.value.split(/\s+/);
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
  $('f-task').addEventListener('change', (ev) => {
    if (ev.target.name === 'decision') pick(ev.target.value);
    if (ev.target.name === 'kieu' && current && !current.practice) $('t-send').disabled = !ev.target.checked;
  });
  $('f-task').proposal.addEventListener('input', showDiff);
  document.addEventListener('keydown', (ev) => {
    if ($('v-work').hidden || $('task').hidden) return;
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !$('t-send').disabled) { ev.preventDefault(); $('f-task').requestSubmit(); return; }
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(ev.target.tagName) && ev.target.type !== 'radio') return;
    if (ev.key === '1') pick('keep');
    if (ev.key === '2') pick('change');
    if (ev.key === '3') pick('lech');
  });
  $('f-task').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (!current) return;
    if (current.practice) { if (prPassed) practiceNext(); else practiceAnswer(f.decision.value); return; }
    try {
      if (f.decision.value === 'lech') {
        await api(`/tasks/${current.id}/ghep-loi`, { kieu: f.kieu.value, ghi_chu: f.ghi_chu.value });
        say(L().lech_done); loadTask(); return;
      }
      // Ghi chú thừa chữ / thiếu ý đi cùng ô ghi chú sẵn có (không đổi máy chủ). Nhãn viết tiếng Việt để người kiểm đọc.
      const mm = [f.mm_thua.checked && 'Thừa chữ', f.mm_thieu.checked && 'Thiếu ý'].filter(Boolean).join(', '), mt = f.mm_text.value.trim();
      const note = [f.note.value.trim(), (mm || mt) && `[Chưa khớp Pāli${mm ? ': ' + mm : ''}] ${mt}`.trim()].filter(Boolean).join('\n');
      await api(`/tasks/${current.id}/submit`, { decision: f.decision.value, proposal: f.proposal.value, note });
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
  // ---- Máy dùng DhammaKey (Sư duyệt mẫu 04/12/2026): đọc mục devices của /admin/overview; chữ đưa vào bằng textContent ----
  const OSN = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
  function renderDevices(dv) {
    const box = $('adm-dev'); if (!box) return;
    if (!dv) { box.hidden = true; return; }
    box.hidden = false;
    const D = L().dev, osName = (o) => (o === 'cu' ? D.cu : OSN[o] || o || '—'), mk = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) setText(e, txt); return e; };
    setText($('dev-at'), `${D.at} · ${dayText(Date.now())}`);
    const m7 = dv.may_7_ngay || [], sum = (a) => a.reduce((x, r) => x + (r.n || 0), 0);
    const tiles = $('dev-tiles'); tiles.replaceChildren();
    const tile = (label, val, sub) => { const t = mk('div', 'tnv-dev-tile'); t.append(mk('div', 'l', label), mk('div', 'v', val), mk('div', 's', sub)); tiles.append(t); };
    tile(D.all, sum(m7), D.all_s);
    for (const o of ['windows', 'macos', 'linux']) {
      const rs = m7.filter((r) => r.os === o);
      tile(OSN[o], sum(rs), rs.map((r) => `${r.arch || '—'} ${r.n}`).join(' · ') || '—');
    }
    tile(D.dl, sum(dv.tai_30_ngay || []), D.dl_s);
    const grid = $('dev-boxes'); grid.replaceChildren();
    const table = (title, hint, cols, rows, wide) => {
      const sec = mk('section', 'tnv-dev-box' + (wide ? ' wide' : ''));
      sec.append(mk('h4', '', title), mk('p', '', hint));
      if (!rows.length) { sec.append(mk('p', 'tnv-dev-none', D.none)); grid.append(sec); return; }
      const max = Math.max(...rows.map((r) => r[r.length - 1])) || 1;
      const wrap = mk('div', 'tnv-table'), tb = mk('table'), th = mk('thead'), hr = mk('tr'), body = mk('tbody');
      for (const c of cols) hr.append(mk('th', '', c));
      th.append(hr);
      for (const r of rows) {
        const tr = mk('tr');
        r.slice(0, -1).forEach((c) => tr.append(mk('td', '', c)));
        const td = mk('td', 'tnv-dev-n'), n = r[r.length - 1], bar = mk('span', 'bar');
        bar.style.width = Math.round(n / max * 100) + '%';
        const track = mk('span', 'track'); track.append(bar);
        const w = mk('span', 'w'); w.append(mk('span', 'dn', n), track); td.append(w); tr.append(td); body.append(tr);
      }
      tb.append(th, body); wrap.append(tb); sec.append(wrap); grid.append(sec);
    };
    table(D.b1, D.h1, [D.os, D.arch, D.n], m7.map((r) => [osName(r.os), r.arch || '—', r.n]));
    table(D.b2, D.h2, [D.os, D.ver, D.n], (dv.doi_he_dieu_hanh || []).filter((r) => r.os !== 'cu').map((r) => [osName(r.os), r.os_ver || '—', r.n]));
    table(D.b3, D.h3, [D.os, D.app, D.n], (dv.phien_ban || []).filter((r) => r.os !== 'cu').map((r) => [osName(r.os), r.app_ver || '—', r.n]));
    table(D.b4, D.h4, [D.what, D.os, D.arch, D.times], (dv.hom_nay || []).map((r) => [r.kind === 'tai' ? D.tai : (D.why[r.ly_do] || r.ly_do), osName(r.os), r.arch || '—', r.n]));
    table(D.b5, D.h5, [D.os, D.arch, D.app, D.dls], (dv.tai_30_ngay || []).map((r) => [osName(r.os), r.arch || '—', r.app_ver || '—', r.n]), true);
  }
  // ---- Hai tab trong Quản trị (Sư duyệt mẫu 04/12/2026); nhớ tab đã chọn ở dpt-adm-tab ----
  function admTab(k, save) {
    for (const t of ['vol', 'ghep', 'dev']) {
      const on = t === k, b = $('tab-' + t), p = $('pane-' + t); if (!b || !p) continue;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; p.hidden = !on;
    }
    if (save) try { localStorage.setItem('dpt-adm-tab', k); } catch (e) { /* trình duyệt chặn lưu thì thôi */ }
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.tnv-tabs [role=tab]'); if (b) admTab(b.id.slice(4), true);
  });
  document.addEventListener('keydown', (ev) => {
    const b = ev.target.closest && ev.target.closest('.tnv-tabs [role=tab]');
    if (!b || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
    const tabs = [...document.querySelectorAll('.tnv-tabs [role=tab]')].filter((x) => !x.parentNode.hidden);
    const i = tabs.indexOf(b), n = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    admTab(n.id.slice(4), true); n.focus(); ev.preventDefault();
  });
  // ---- Đoạn ghép lệch do tình nguyện viên báo (Sư duyệt mẫu 04/12/2026) ----
  async function loadGhep() {
    let d; try { d = await api('/admin/ghep-loi', {}); } catch (e) { return; }
    setText($('cnt-ghep'), d.cho ? String(d.cho) : '');
    const tb = $('adm-ghep'); tb.replaceChildren();
    if (!d.items.length) { const tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = 6; setText(td, L().none); tr.append(td); tb.append(tr); return; }
    for (const it of d.items) {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td'); setText(td1, code(it.sutta) + ' · ' + it.row);
      const td2 = document.createElement('td'); setText(td2, (L().kieu || {})[it.reports[0].kieu] || it.reports[0].kieu);
      const td3 = document.createElement('td'), p1 = document.createElement('div'), p2 = document.createElement('div');
      p1.lang = 'pi'; setText(p1, it.pali.slice(0, 60)); setText(p2, it.vi.slice(0, 60)); td3.append(p1, p2);
      const td4 = document.createElement('td'); setText(td4, String(it.reports.length)); td4.title = [...new Set(it.reports.map((r) => r.name))].join(', ');
      const td5 = document.createElement('td'); setText(td5, it.reports.map((r) => r.ghi_chu).filter(Boolean).join(' · '));
      const td6 = document.createElement('td');
      if (it.trang_thai === 'cho') {
        const a = document.createElement('button'); a.type = 'button'; a.className = 'btn btn-s'; setText(a, L().ghep_accept);
        a.addEventListener('click', () => ghepXet(it.task_id, 'nhan'));
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-2 btn-s'; setText(b, L().ghep_return);
        b.addEventListener('click', () => ghepXet(it.task_id, 'tra'));
        td6.append(a, b);
      } else setText(td6, L().ghep_nhan);
      tr.append(td1, td2, td3, td4, td5, td6); tb.append(tr);
    }
  }
  async function ghepXet(taskId, kq) {
    try { await api(`/admin/ghep-loi/${taskId}`, { ket_qua: kq }); say(L().ghep_done); loadGhep(); }
    catch (e) { say(errText(e.message), true); }
  }
  async function loadAdmin() {
    let d;
    try { d = await api('/admin/overview', {}); } catch (e) { say(errText(e.message), true); return; }
    const st = $('adm-stats'); st.replaceChildren();
    for (const [k, label] of Object.entries(L().st)) { const li = document.createElement('li'); setText(li, `${label}: ${d.stats[k]}`); st.append(li); }
    renderDevices(d.devices);
    setText($('cnt-vol'), d.stats && d.stats.volunteers_active != null ? String(d.stats.volunteers_active) : '');
    setText($('cnt-dev'), d.devices ? String((d.devices.may_7_ngay || []).reduce((x, r) => x + (r.n || 0), 0)) : '');
    $('tab-dev').parentNode.hidden = !d.devices;
    let saved = 'vol'; try { saved = localStorage.getItem('dpt-adm-tab') || 'vol'; } catch (e) { /* không đọc được thì về tab đầu */ }
    admTab(saved === 'dev' ? (d.devices ? 'dev' : 'vol') : (saved === 'ghep' ? 'ghep' : 'vol'), false);
    loadGhep();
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
    const P = d.progress || { people: [], suttas: [] }, cell = (tr, v) => { const td = document.createElement('td'); setText(td, v); tr.append(td); };
    const pp = $('adm-prog-p'); pp.replaceChildren();
    for (const x of P.people) {
      const tr = document.createElement('tr');
      cell(tr, x.name); cell(tr, x.focus ? code(x.focus) : L().ap_auto); cell(tr, x.last_sutta ? `${code(x.last_sutta)} · ${x.last_row}` : '—');
      cell(tr, x.last_at ? dayText(x.last_at) : '—'); cell(tr, `${x.sent} / ${x.kept}`); pp.append(tr);
    }
    const ps = $('adm-prog-s'); ps.replaceChildren();
    for (const x of P.suttas) { const tr = document.createElement('tr'); cell(tr, code(x.sutta)); cell(tr, `${x.done} / ${x.total}`); cell(tr, x.pending); ps.append(tr); }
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
        // Góp từ điển (assets/dpt-tu-dien.js): giao hoặc thôi quyền duyệt; mở lại nút góp khi bị tạm khoá.
        if (v.status === 'active') td.append(button(v.duyet_tu_dien ? L().dict_revoke : L().dict_grant, () => act(v.id, v.duyet_tu_dien ? 'revoke_dict' : 'grant_dict')), infoBtn('dict_grant'));
        if (v.gop_tam_dung) td.append(button(L().gop_unpause, () => act(v.id, 'unpause_gop')), infoBtn('gop_unpause'));
        td.append(button(L().lock, () => {
          const r = prompt(L().lock_ask, '1'); if (!r) return;
          if (!confirm(L().lock_sure)) return;
          act(v.id, 'lock', ({ 1: 'yeu_cau', 2: 'pha_hoai', 3: 'khac' })[r.trim()] || 'khac');
        }));
      }
      tr.append(td); tb.append(tr);
    }
  }

  // Cho assets/dpt-tu-dien.js (góp và duyệt từ điển) dùng chung máy gọi, người đăng nhập, hàng đang làm, ngôn ngữ.
  window.dptTnv = { api, demo: DEMO, me: () => me, current: () => current, lang: () => lang, say, errText, reloadAdmin: () => loadAdmin(),
    info: (key) => infoBtn(key), addTips: (vi, en) => { Object.assign(T.vi.tips, vi); Object.assign(T.en.tips, en); } };

  // ---- Biểu tượng (i): rê chuột hoặc chạm thì hiện hướng dẫn (Sư dặn 02/12/2026); chữ đưa vào bằng textContent ----
  function infoBtn(key) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tnv-i'; b.dataset.i = key; b.textContent = 'i';
    b.setAttribute('aria-label', L().info); return b;
  }
  let tipEl = null, tipFor = null, tipPinned = false;
  function tipHide() { if (tipEl) tipEl.remove(); if (tipFor) tipFor.classList.remove('on'); tipEl = tipFor = null; tipPinned = false; }
  function tipShow(btn) {
    const txt = (L().tips || {})[btn.dataset.i]; if (!txt) return;
    tipHide(); tipFor = btn; btn.classList.add('on');
    tipEl = document.createElement('div'); tipEl.className = 'tnv-tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.textContent = txt;
    document.body.append(tipEl);
    const r = btn.getBoundingClientRect(), w = tipEl.offsetWidth, vw = document.documentElement.clientWidth;
    tipEl.style.left = Math.max(8, Math.min(window.scrollX + r.left - 12, window.scrollX + vw - w - 8)) + 'px';
    const below = r.bottom + 8 + tipEl.offsetHeight <= document.documentElement.clientHeight;
    tipEl.style.top = (window.scrollY + (below ? r.bottom + 8 : r.top - tipEl.offsetHeight - 8)) + 'px';
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.tnv-i[data-i]');
    if (!b) { if (!(ev.target.closest && ev.target.closest('.tnv-tip'))) tipHide(); return; }
    ev.preventDefault(); ev.stopPropagation();
    if (tipFor === b && tipPinned) return tipHide();
    tipShow(b); tipPinned = true;
  }, true);
  document.addEventListener('mouseover', (ev) => {
    const b = ev.target.closest && ev.target.closest('.tnv-i[data-i]');
    if (b && b !== tipFor && !tipPinned) tipShow(b);
  });
  document.addEventListener('mouseout', (ev) => {
    const b = ev.target.closest && ev.target.closest('.tnv-i[data-i]');
    if (b && b === tipFor && !tipPinned) tipHide();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') tipHide(); });
  window.addEventListener('scroll', () => { if (!tipPinned) tipHide(); }, { passive: true });

  // Dải báo bản xem thử: số liệu giả, đổi vai để xem từng màn hình.
  if (DEMO) {
    const vi = lang === 'vi', bar = document.createElement('div'); bar.className = 'tnv-demo'; bar.setAttribute('role', 'note');
    const b = document.createElement('b'); setText(b, vi ? 'Bản xem thử' : 'Preview'); bar.append(b);
    bar.append(vi ? ': số liệu giả, không gửi gì lên máy chủ. Xem với vai: ' : ': sample data, nothing is sent. View as: ');
    [['khach', vi ? 'Khách' : 'Guest'], ['tnv', vi ? 'Tình nguyện viên' : 'Volunteer'], ['quantri', vi ? 'Quản trị' : 'Admin']].forEach(([k, t], i) => {
      if (i) bar.append(' · ');
      const a = document.createElement('a'); a.href = '?xem=' + k; setText(a, t);
      if (demoState.who === k) a.setAttribute('aria-current', 'true');
      bar.append(a);
    });
    const h = document.querySelector('h1.title'); h.parentNode.insertBefore(bar, h);
  }
  start();
})();
