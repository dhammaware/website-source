/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · trang người góp sức. Gọi máy chủ /api/dpt/* cùng tên miền (cookie HttpOnly, không mật khẩu).
   Quy tắc: mọi chữ từ máy chủ (tên, kinh, đề xuất) đưa vào trang bằng textContent, không bao giờ innerHTML. */
(() => {
  'use strict';
  const API = '/api/dpt';
  const W = window.dptWord;   // quy tắc khoá câu, dùng chung với máy chủ (assets/dpt-word.js)
  // Bản xem thử của nhánh (*.pages.dev) không có máy chủ /api/dpt: dùng số liệu giả (xem demoApi).
  const DEMO = /\.pages\.dev$/.test(location.hostname) || new URLSearchParams(location.search).has('thu');
  const T = {
    vi: {
      guide: 'Cách tham gia rà soát, từng bước', back: 'Mục lục', logout: 'Đăng xuất', signed_out: 'Đã đăng xuất khỏi máy này.', title: 'Người rà soát DhammaPāṭha', policy: 'Bảo mật & Điều khoản',
      entry_h: 'Tham gia hoặc đăng nhập', entry_p: 'Xin mời chọn một nút dưới đây. Không cần mật khẩu.',
      consent_a: 'Khi tiếp tục đăng nhập, quý vị đồng ý với', consent_link: 'Điều khoản & Chính sách', consent_name: 'Khi bấm Bắt đầu, quý vị đồng ý với', consent_name_b: 'và đồng ý tên trên hiện công khai.',
      entry_new: 'Với người mới, sau khi vào sẽ có một bài thử ngắn 10 hàng để làm quen; đúng từ 8 hàng thì được mời rà soát kinh.',
      email_door: 'Không dùng các tài khoản trên? Vào bằng Email', email_remind: 'Nếu trước đây quý vị đã vào bằng Google, Yahoo hay Facebook, xin bấm lại đúng nút ấy, để công việc đã làm vẫn ở cùng một tài khoản.',
      name_h: 'Quý vị muốn dùng tên (hoặc pháp danh) nào để ghi nhận chỗ sửa?', name_public: 'Tên này sẽ hiện công khai cùng những chỗ sửa được chấp nhận. Quý vị giữ tên gợi ý cũng được.',
      name_suggest: (n) => `Thiện hữu ${n}`, name_expired: 'Màn chọn tên đã để hơi lâu nên đã hết hạn. Xin quý vị bấm lại nút đăng nhập giúp ạ.',
      inapp_h: 'Trang đang mở bên trong một ứng dụng (Zalo, Facebook, Messenger) nên có thể chưa đăng nhập được, không phải do quý vị. Xin làm hai bước sau:', inapp_1: 'Bấm dấu ba chấm ⋯ ở góc trên.', inapp_2: 'Rồi chọn “Mở bằng trình duyệt” (Chrome hoặc Safari).',
      loading: 'Trang đang tải, xin quý vị chờ một chút…', retry: 'Thử lại', boot_fail: (why, code, again) => `${['Trang chưa tải xong.', why, again ? 'Xin bấm “Thử lại” giúp ạ.' : ''].filter(Boolean).join(' ')} (mã: ${code})`, boot_slow: 'Máy chủ đang trả lời chậm hoặc đường truyền chưa ổn.', boot_net: 'Chưa nối được tới máy chủ, có thể do đường truyền.', boot_server: 'Máy chủ đang gặp trục trặc, không phải do quý vị.',
      or_email: 'hoặc dùng email', with_p: (p) => `Tiếp tục với ${p}`,
      email: 'Email', send_link: 'Gửi liên kết qua email',
      no_invite: 'Chưa có lời mời? Hiện DhammaPāṭha nhận người góp sức qua lời mời. Khi mở đăng ký, trang này sẽ có ô đăng ký.',
      reg_h: 'Nhận lời mời', reg_h_self: 'Vào việc',
      name: 'Tên hiển thị',
      name_hint: 'Pháp danh hoặc biệt danh đều được. Không dùng email hay số điện thoại.',
      email_hint: 'Email chỉ dùng để gửi link đăng nhập, không hiện ở đâu.',
      ack: 'Tôi biết tên hiển thị sẽ hiện công khai cùng các bản sửa được giữ lại.',
      reg_btn: 'Nhận lời mời', reg_btn_self: 'Đăng ký', invited_by: 'Lời mời của: ',
      quiz_h: 'Bài thử rà soát', quiz_p: 'Bài thử ngắn để làm quen việc rà soát bản dịch trước khi nhận kinh thật. Mười hàng dưới đây hiện đúng như khung việc thật: cột 3 là bản máy, chữ gạch sóng đỏ là chỗ máy nghi. Với mỗi hàng, chọn "Đồng ý bản máy" nếu cột 3 đã đúng, hoặc "Sửa bản máy" rồi bấm chữ sai để đổi.',
      q_f1: '10 hàng đã có đáp án', q_f2: 'Đúng từ 8 hàng thì được rà soát kinh thật', q_f3: 'Chưa đạt thì làm lại sau 24 giờ, tối đa 3 lần', q_f4: 'Bài thử không gửi gì vào kho kinh',
      q_ex_h: 'Hai hàng mẫu đã làm sẵn', q_ex_ok: 'Hàng đúng · chọn "Đồng ý bản máy"', q_ex_ok_t: 'Cột 3 giống cột 2, không có chữ máy nghi, câu Việt dịch đúng câu Pāli của hàng này.',
      q_ex_fix: 'Hàng còn lỗi · chọn "Sửa bản máy"', q_ex_fix_t: 'Cột 1 viết saṅghāṭi, nên sửa thành Saṅghāṭi. Chỉ sửa tên ấy, lời dịch của Hòa thượng giữ nguyên.',
      q_prog: 'Tiến độ bài thử', q_tag: 'Thử', q_why: 'Máy nghi chữ:', q_c3_h: 'Cột 3 · bản máy', q_scope: 'Câu đã khoá: bấm chữ cần đổi ở cột 3. Chỉ đổi được cách viết của chính chữ ấy. Không đổi lời dịch của Hòa thượng.', q_keys: 'Phím 1, 2 để chọn · Ctrl+Enter để sang hàng sau',
      q_row: (i, n) => `Hàng ${i} / ${n}`, q_next: (n) => `Lưu và sang hàng ${n}`, q_back: (n) => `← Hàng ${n}`, q_title: (i, n) => `Bài thử · hàng ${i} / ${n}`,
      quiz_btn: 'Nộp bài', work_h: 'Việc cần làm', no_task: 'Hiện chưa có việc nào cho quý vị. Xin cảm ơn.', row: 'hàng',
      viet: 'Việt · bản dịch Hòa thượng Thích Minh Châu', decide: 'Bản máy ở cột 3 đã đúng chưa?', keep_s: 'Cột 3 không còn lỗi chữ, đúng hàng', change_s: 'Chỉ đổi từng chữ trong câu cột 3',
      c1_h: 'Cột 1 · Pāli', c2_h: 'Cột 2 · bản dịch HT Thích Minh Châu', c3_h: 'Cột 3 · bản máy',
      tg1: 'Đối chiếu · chỉ đọc', tg2: 'Bản gốc · chỉ đọc', tg3: '✎ Việc cần làm', noedit: 'Không sửa',
      lg_h: 'Chú giải màu', lg_r: '⚠ gạch sóng đỏ', lg_r_s: 'nghi lỗi, cần xem', lg_y: 'nền vàng', lg_y_s: 'lưu ý, giữ nguyên', lg_g: '✓ nền xanh', lg_g_s: 'máy đã sửa',
      cnt_r: 'nghi lỗi', cnt_y: 'lưu ý', cnt_g: 'máy đã sửa', cnt_none: 'Máy không đánh dấu chữ nào',
      guide_h: 'Cách làm', pr_again: 'Làm lại hàng tập', pr_note: 'Hàng tập không gửi lên kho, không tính vào số liệu.', guide_sub: 'Mỗi cột có màu riêng; chú giải màu ở ngay trên khung việc', g_scope: 'Không đổi lời dịch của Hòa thượng. Cột 1 chỉ để đối chiếu; việc của quý vị ở cột 3.', g1_h: 'Xem chữ máy nghi', g2_h: 'Đối chiếu cột 1', g3_h: 'Đổi chữ, hoặc đồng ý',
      g1: 'Cột 3 là bản máy đã rà soát, câu đã khoá. Chữ máy nghi gạch sóng đỏ. Máy bỏ sót thì bấm vào chữ ấy.',
      g2: 'Khung dưới hai cột để sẵn chữ lấy từ cột 1. Chưa đúng thì nhập từ đề xuất của quý vị.',
      g3: 'Đổi chữ rồi bấm gửi; cột 3 đã đúng thì bấm "Đồng ý bản máy". Câu lệch chỗ thì bấm số Pāli. Không chắc thì bấm "Để người khác xem".',
      pr: {
        again: 'Làm lại hàng tập', count: (i, n) => `Hàng tập ${i}/${n}.`, note: 'Hàng tập không gửi lên kho, không tính vào số liệu.',
        steps: ['Máy nghi chữ thiếu dấu', 'Máy nghi một tên Pāli', 'Máy nghi ghép đoạn'], tag: 'Tập', check: 'Kiểm tra', next: 'Sang hàng tập sau', go: 'Vào việc thật',
        done: 'Xong ba hàng tập. Từ hàng sau là việc thật, bản gửi sẽ có người kiểm lượt hai.',
        task: ['Cột 3 có một chữ máy nghi (gạch sóng đỏ). Khung ngay dưới đã để sẵn chữ lấy từ cột 1: bấm chữ xanh để thay, rồi bấm "Kiểm tra".', 'Một chữ máy nghi nữa. Đối chiếu cột 1, đổi chữ ở khung bên dưới rồi bấm "Kiểm tra". Câu đã đúng thì bấm "Đồng ý bản máy".', 'Đọc nghĩa: câu Việt ở cột 3 có phải là bản dịch của câu Pāli hàng này không? Nếu không, bấm số của câu Pāli mà câu ấy dịch ở mục "Câu lệch chỗ?".'],
        why: ['Hàng tập: máy nghi một tên Pāli thiếu dấu.', 'Hàng tập: máy nghi một tên Pāli viết sai.', 'Hàng tập: máy nghi ngờ ghép đoạn.'],
      },
      cur_h: 'Bài đang làm', cur_none: 'Chưa chọn bài. Máy đang đưa hàng cần xem theo thứ tự chung.', cur_change: 'Đổi bài',
      cur_go: (r) => `Tiếp tục từ hàng ${r}`, cur_done: 'Bài này đã có người làm hết các hàng.', cur_leg: (d, p, r, n, m) => [`Đã giữ ${d}`, `Chờ kiểm ${p}`, `Còn lại ${r}`, `Tổng ${n} hàng`, `Quý vị đã làm ${m}`],
      focus_l: 'Mã bài', focus_ph: 'ví dụ: mn10, dn1', focus_go: 'Làm bài này', focus_auto: 'Để máy chọn hàng cần xem',
      mine_h: 'Các bài quý vị đã làm', mine_go: 'Làm tiếp', mine_now: 'đang làm',
      adm_prog_p: 'Tiến độ theo người', adm_prog_s: 'Tiến độ theo bài', ap_focus: 'Bài đang làm', ap_last: 'Gửi tới hàng', ap_at: 'Lần cuối', ap_sent: 'Đã gửi / được giữ',
      ap_sutta: 'Bài', ap_done: 'Đã giữ / tổng số hàng', ap_pending: 'Chờ kiểm', ap_auto: '(máy chọn)',
      contact_h: 'Chưa có lời mời', contact_p: 'Hiện DhammaPāṭha nhận người góp sức qua lời mời. Quý vị muốn tham gia thì bấm Góp sức rà soát, ghi tên hiển thị muốn dùng và email; Quản trị sẽ gửi liên kết mời về địa chỉ ấy.',
      contact_btn: 'Góp sức rà soát', letter: 'Đọc thư mời', mail_subj: 'Tham gia rà soát DhammaPāṭha', mail_body: 'Tên hiển thị muốn dùng: ', info: 'Hướng dẫn',
      tips: {
        dbt: 'Ghi điều quý vị còn nghi, dù đã gửi. Nghi tách đoạn hay nghi nguồn không làm hàng quay lại cho người khác; Quản trị đọc và xử lý riêng. Không chặn việc gửi.', why_keep: 'Ghi ngắn vì sao quý vị đồng ý hoặc sửa. Người kiểm lượt hai đọc được.', mm: 'Ghi chỗ bản dịch thừa chữ hoặc thiếu ý so với cột Pāli. Chỉ ghi chú, không sửa lời dịch.', 
        send: 'Nút "Gửi" sáng khi đã đổi chữ hoặc đã bấm số Pāli; chỉ gửi đúng phần ấy. Cột 3 đã đúng thì bấm "Đồng ý bản máy". Máy hỏi lại một lần; bấm lần nữa mới gửi.',
        lech: 'Chọn khi cột 1 và cột 2 không nói cùng một ý: câu Việt thuộc số Pāli khác, hoặc một bên thiếu câu. Quý vị chỉ bấm chọn số; hàng chuyển sang Quản trị xem, quý vị sang hàng sau. Lời dịch không bị đổi.',
        mis_which: 'Bấm câu Việt đang nằm sai chỗ. Số cạnh câu là số câu Pāli mà máy đang ghép với nó.',
      mis_ids: 'Bấm số của câu Pāli mà câu Việt ấy dịch. Chọn được số ở hàng trước, hàng này, hàng sau; chọn được nhiều số. Chỉ bấm chọn, không gõ gì.',
      mis_missing: 'Chọn khi một bên không có câu tương ứng: cột 1 có câu Pāli mà không có câu Việt, hoặc ngược lại.',
      ed_word: 'Chữ đang mở để đổi. Chỉ đổi được cách viết của chính chữ này; các chữ khác trong câu giữ nguyên.',
      ed_sug: 'Chữ lấy từ bản Pāli của chính hàng này, đã bỏ đuôi biến cách; kèm dạng trong câu làm bằng chứng. Máy không chắc thì không gợi ý. Bấm để dùng.',
      ed_own: '"Dùng chữ này" sáng khi đã chọn một chữ gợi ý hoặc gõ một chữ khớp cột 1. "Giữ như cũ" trả chữ về bản máy.',
      ed_gop: 'Mở khung góp chữ này vào từ điển tên riêng, địa danh. Không đổi gì ở hàng đang làm.',
      gy: 'Ghi vài dòng về chỗ máy chưa đúng: nghi nhầm, bỏ sót, gợi ý chưa hợp, hoặc khung sửa khó dùng. Lời góp ý lưu cùng hàng và chữ đang xem; chỉ Quản trị đọc. Không chặn việc gửi, không tính vào tỷ lệ của quý vị. Mỗi ngày góp được tối đa 20 lần.',
      gy_kind: 'Chọn loại gần nhất với điều quý vị thấy. Không chọn được thì chọn "Khác" và ghi rõ ở ô dưới.',
      gy_attach: 'Khi đánh dấu, máy chủ lưu kèm mã bài, hàng, chữ đang mở, chữ máy nghi và chữ đã đổi để Quản trị hiểu đúng chỗ. Bỏ dấu thì chỉ lưu lời góp ý. Không lưu email, địa chỉ mạng hay tên.',
      ed_pick: 'Các chữ đúng máy tìm được trong bản Pāli của chính hàng này, gần chữ đang mở nhất đứng trước. Bấm chọn một chữ rồi bấm "Dùng chữ này". Không có chữ nào được chọn sẵn. Hoa, thường giữ như bản dịch.',
      ed_type: 'Chỉ dùng khi máy chưa gợi ý đúng chữ. Chữ gõ phải có trong Pāli của hàng này (cột 1) và không quá xa chữ đang mở; máy kiểm ngay khi gõ. Hoa, thường tự theo bản dịch. Không khớp thì dùng "Ghi nghi ngờ".',
      ed_lock: 'Chữ Việt thường. DhammaPāṭha chỉ rà tên riêng và chữ Pāli viết sai dấu; lời dịch của Hòa thượng Thích Minh Châu không sửa. Nghi ngờ thì bấm "Ghi nghi ngờ", Quản trị sẽ xem.',
      ed_doubt: 'Ghi chữ này vào ô "Còn nghi ngờ" của hàng; không chặn việc gửi và không đổi chữ nào.',
      tab_ghep: 'Người góp sức báo hàng có câu Việt không ứng với câu Pāli. Nhận thì hàng được ghi để ghép lại; "Không lệch" thì hàng về hàng việc.',
        tab_vol: 'Việc rà soát của người góp sức: số liệu trong tuần, người đủ điều kiện lên kiểm duyệt, điều cần xem, tiến độ theo người và theo bài, danh sách người góp sức.',
        tab_dev: 'Số máy đang dùng DhammaKey theo hệ điều hành, chip, đời máy và phiên bản, cùng lượt tải bộ cài. Chỉ có số đếm, không có tên, địa chỉ IP hay mã máy. Trang nhớ tab đã chọn lần trước.',
        f_oauth: 'Quý vị vào bằng tài khoản Google, Yahoo hoặc Facebook sẵn có, không cần đặt mật khẩu. Email, tên và ảnh ở hãng không được lưu lại. Lần đầu, đăng nhập xong trang sẽ xin một tên hiển thị.',
        consent: 'Trang Điều khoản & Chính sách mở ở thẻ mới, đọc xong quý vị quay lại thẻ này. Tài khoản chỉ được tạo sau khi quý vị chọn tên và bấm Bắt đầu.',
        email_door: 'Nếu không dùng Google, Yahoo hay Facebook, quý vị mở ô này để vào bằng email.',
        f_email: 'Xin ghi địa chỉ để nhận thư có liên kết vào. Email không hiện công khai.',
        f_send: 'Một thư sẽ được gửi tới email ở trên. Với người mới, thư có nút làm bài thử, dùng một lần trong 7 ngày; người đã có tài khoản thì nhận liên kết đăng nhập.',
        name_rules: 'Pháp danh, biệt danh hoặc tên thường gọi đều được, từ 2 đến 40 chữ. Vì tên hiện công khai, xin không ghi email, số điện thoại hay địa chỉ web, và không lấy tên người khác, tên tổ chức hay phẩm vị mình không có.',
        start_go: 'Tài khoản được tạo với tên này, rồi bài thử ngắn mở ra: 10 hàng, đúng từ 8 hàng trở lên thì được rà soát kinh.',
        retry: 'Nút này hỏi máy chủ thêm một lần. Nếu vẫn chưa được, xin quý vị chụp màn hình có dòng mã và gửi về contact@dhammaware.org giúp ạ.',
        lg: 'Máy rà soát cột 3 và đánh dấu bằng màu. Đỏ gạch sóng kèm ⚠: máy nghi chữ này sai, cần quý vị xem. Vàng: lưu ý, giữ nguyên. Xanh kèm ✓: máy đã sửa, quý vị chỉ cần xem lại. Màu luôn đi kèm ký hiệu và chữ.',
        q_h: 'Bài thử ngắn trước khi nhận kinh thật. Mười hàng đã biết đáp án, làm đúng như việc thật. Đúng từ 8 hàng thì bắt đầu rà soát kinh. Chưa đạt thì làm lại sau 24 giờ, tối đa 3 lần.',
        q_priv: 'Câu trả lời chỉ dùng để chấm bài thử. Không có chữ nào của quý vị được đưa vào bản dịch.',
        q_ex: 'Một hàng đúng và một hàng còn lỗi, làm sẵn để xem cách chọn. Đọc xong có thể thu gọn.',
        q_dots: 'Mười chấm là mười hàng. Làm lần lượt; được quay lại hàng trước để đổi lựa chọn trước khi nộp.',
        q_why: 'Chữ máy nghi ở hàng này (gạch sóng đỏ ở cột 3). Đối chiếu cột 1 rồi quyết định.',
        q_send: 'Lưu lựa chọn hàng này rồi sang hàng sau. Hàng cuối là "Nộp bài". Bài thử không gửi gì vào kho kinh.',
        c1: 'Bản Pāli gốc (SuttaCentral), chỉ để đối chiếu tên riêng, chữ Pāli và nghĩa của hàng. Mỗi câu có số riêng; cột 2 và cột 3 mang cùng số ấy. Không sửa.',
        c2: 'Bản dịch của HT Thích Minh Châu, đúng như nguồn. Đây là bản được rà soát. Không sửa.',
        c3: 'Bản máy đã rà soát từ bản dịch HT Thích Minh Châu, câu đã khoá. Chữ tô xanh là chỗ máy đã sửa; chữ gạch sóng đỏ là chỗ máy nghi mà chưa sửa, mở sẵn ngay dưới ba cột; khung ấy để sẵn chữ lấy từ cột 1, bấm là thay. Máy bỏ sót thì bấm vào chữ ấy để mở. Số đầu câu là số câu Pāli.',
        why: 'Lý do máy chọn hàng này cho quý vị: chưa ai rà, máy nghi một chữ, hoặc máy nghi ghép đoạn (câu Việt có thể thuộc hàng khác).',
        decide: 'Chỉ xét lỗi chữ (chính tả, tên Pāli viết sai theo cột 1) và đúng hàng. Không đổi lời dịch của Hòa thượng. Lỗi mã như Ð thành Đ máy đã sửa sẵn. Phím 1: đồng ý; phím 2: sửa chữ; phím 3: đoạn ghép lệch.',
        skip: 'Không chắc thì nhả hàng này cho người khác. Không bị tính là sai.',
        cur: 'Chọn một bài thì máy đưa lần lượt từng hàng của bài ấy, từ trên xuống. Máy chủ nhớ bài đang làm: hôm sau hay đổi máy, vào lại vẫn tiếp tục đúng chỗ. Thanh tiến độ tính cả hàng người khác đã làm trong bài.',
        today: 'Số hàng quý vị gửi hôm nay. Người mới có mức trần mỗi ngày.', kept: 'Số bản đã được người kiểm giữ lại.', pending: 'Số bản đang chờ người kiểm lượt hai.',
      },
      why: 'Vì sao máy đưa hàng này:', keys: 'Ctrl+Enter để gửi', again: 'Bấm lần nữa để gửi', ask_change: (x) => `${x}. Đã đối chiếu cột 1?`, ask_mis: (r, x) => `${r} → ${x}. Đúng số chưa?`, ask_keep: (d) => d ? `Giữ nguyên cả "${d}"? Đã đối chiếu cột 1?` : 'Không đổi chữ nào. Đã đối chiếu cột 1?', mis_h: 'Câu lệch chỗ?', more: 'Ghi chú (không bắt buộc)', changed: 'Đã đổi:', nothing: 'Chưa đổi chữ nào.', diff_h: 'Chỗ quý vị sửa so với cột 3:',
      keep: 'Đồng ý bản máy', change: 'Sửa bản máy',
      lech: 'Đoạn ghép lệch', lech_s: 'Câu Việt không ứng với câu Pāli của hàng này', lech_submit: 'Báo và sang hàng sau', kieu_h: 'Lệch kiểu nào?',
      kieu: { tren: 'Câu Việt thuộc hàng trên', duoi: 'Câu Việt thuộc hàng dưới', thieu_viet: 'Hàng này thiếu câu Việt', thieu_pali: 'Hàng này thiếu câu Pāli', cat_sai: 'Cắt đoạn sai chỗ', khac: 'Khác' },
      kieu_thieu_viet_l: 'Hàng này thiếu câu Việt', kieu_thieu_pali_l: 'Hàng này thiếu câu Pāli', lech_done: 'Đã báo đoạn ghép lệch. Hàng chuyển sang Quản trị xem; mời quý vị làm hàng sau.',
      lech_no: 'Chưa đúng. Hàng này không lệch chỗ: lỗi nằm ở chữ.',
      tab_ghep: 'Đoạn ghép lỗi', ghep_p: 'Hàng người góp sức báo đoạn ghép lệch. Nhận thì hàng vào danh sách ghép lại; trả thì hàng về hàng việc.',
      ghep_what: 'Bài · hàng', ghep_kind: 'Kiểu lệch', ghep_pair: 'Cột 1 / cột 2 (đầu câu)', ghep_who: 'Số người báo', ghep_note: 'Ghi chú', ghep_act: 'Việc',
      ghep_accept: 'Nhận, ghi để ghép lại', ghep_return: 'Không lệch, trả về', ghep_nhan: 'Đã ghi để ghép lại', ghep_done: 'Đã ghi nhận.',
      why_keep: 'Vì sao đồng ý với máy? (không bắt buộc)', mm_h: 'Bản dịch chưa khớp Pāli? (không bắt buộc)', mm_thua: 'Thừa chữ', mm_thieu: 'Thiếu ý', mm_note: 'Chữ Pāli nào, chữ Việt nào', dbt_h: 'Còn nghi ngờ? (không bắt buộc)', dbt_word: 'Chữ chưa chắc', dbt_split: 'Nghi tách đoạn', dbt_source: 'Nghi nguồn', dbt_other: 'Khác', dbt_note: 'Ghi vài chữ về điều còn nghi', note: 'Lý do, bằng chứng (không bắt buộc)',
      scope: 'Câu đã khoá: bấm chữ cần đổi ở cột 3. Chỉ đổi được cách viết của chính chữ ấy. Không đổi lời dịch của Hòa thượng.',
      mis_which: 'Câu nào bị lệch?', mis_ids: 'Câu ấy thuộc số Pāli:', mis_or: 'Hoặc hàng này thiếu câu:', mis_none: 'Chưa tải được số câu của bài này. Quý vị có thể bấm "Để người khác xem".',
      rel: { '-1': 'Hàng trước', 0: 'Hàng này', 1: 'Hàng sau' },
      gy_h: 'Góp ý cho máy', gy_opt: 'Không bắt buộc · không chặn việc gửi', gy_open: 'Mở ▾', gy_close: 'Thu gọn ▴',
      gy_intro: 'Máy chưa phải lúc nào cũng đúng: có khi nghi nhầm một chữ, bỏ sót một chữ, hay gợi ý chưa hợp. Chỗ nào quý vị thấy như vậy, xin ghi vài dòng ở đây. Lời góp ý được lưu cùng hàng và chữ quý vị đang xem, để người phụ trách hiểu đúng chỗ; chỉ Quản trị đọc, không ghi email hay địa chỉ mạng, không nêu tên. Việc này không chặn việc gửi và không tính vào tỷ lệ của quý vị. Những góp ý ấy dùng để cải tiến cách máy rà chữ về sau.',
      gy_kind: 'Máy chưa đúng ở chỗ nào?', gy_k_nghi_nham: 'Máy nghi nhầm chữ này', gy_k_bo_sot: 'Máy bỏ sót một chữ', gy_k_goi_y_sai: 'Gợi ý chưa đúng', gy_k_kho_dung: 'Khung sửa khó dùng', gy_k_khac: 'Khác',
      gy_ph: 'Ghi vài dòng (tối đa 600 chữ).', gy_att_h: 'Kèm theo:', gy_att_word: (x) => `chữ đang mở "${x}"`, gy_att_marked: (x) => `chữ máy nghi: ${x}`, gy_att_edit: (x) => `chữ đã đổi: ${x}`,
      gy_attach: 'Kèm hàng và chữ đang xem (nên giữ, để Quản trị hiểu đúng chỗ)', gy_send: 'Gửi góp ý', gy_priv: 'Gửi riêng, không thay nút "Gửi và sang hàng sau". Không email, không địa chỉ mạng.',
      gy_done: '✓ Đã nhận góp ý. Xin cảm ơn quý vị. Quý vị vẫn ở hàng này, hàng chưa gửi; có thể ghi thêm.',
      gy_adm_h: 'Góp ý cho máy', gy_adm_p: 'Góp ý của người góp sức về cách máy rà chữ, để cải tiến thuật toán. Không có tên người, không email. Tự xoá sau 365 ngày.', gy_filter: 'Lọc theo loại', gy_all: 'Tất cả', gy_csv: 'Tải CSV',
      gy_col_kind: 'Loại', gy_col_where: 'Hàng · chữ', gy_col_note: 'Góp ý', gy_col_at: 'Ngày',
      ed_pick1: 'Máy gợi ý từ cột 1, quý vị chọn một chữ:', ed_none: 'Máy chưa tìm được gợi ý chắc chắn trong cột 1.', ed_type: 'Gõ chữ khác', ed_typed_ok: (x) => `✓ khớp "${x}" ở cột 1`, ed_noev: '✗ Không thấy chữ này trong Pāli của hàng (cột 1), hoặc quá khác chữ đang mở.', ed_nocase: 'Hoa, thường theo bản dịch:',
      ed_lock: 'Chữ Việt thường. DhammaPāṭha chỉ rà tên riêng và chữ Pāli viết sai dấu, không sửa lời dịch.', ed_doubt: 'Ghi nghi ngờ', ed_doubted: 'Đã ghi vào ô "Còn nghi ngờ" của hàng.', ed_miss: 'Chữ này khác cột 1 mà máy chưa nghi. Bấm để xem.', ask_rest: (x) => ` Còn chữ khác khác cột 1, chưa xử lý: ${x}.`,
      ed_h: (w) => `Đang đổi chữ "${w}"`, ed_from: 'Từ cột 1, đã trả về gốc:', ed_ev: (x) => `trong hàng này: ${x}`, ed_nosug: 'Chưa có gợi ý cho chữ này.', ed_own: 'Từ đề xuất của quý vị', ed_use: 'Dùng chữ này', ed_revert: 'Giữ như cũ', ed_gop: 'Góp vào từ điển',
      ed_one: 'Chỉ nhập một chữ.', ed_other: 'Chỉ nhận cách viết khác của chính chữ ấy.', ed_pick: 'Bấm chữ cần đổi ở cột 3.', w_aria: (w) => `Mở chữ ${w} để đổi`,
      submit: 'Gửi và sang hàng sau', skip: 'Để người khác xem', rev_h: 'Kiểm lượt hai', no_rev: 'Không còn bản nào chờ kiểm.',
      their: 'Người rà soát chọn:', proposal_s: 'Đề xuất:', note_s: 'Lý do:', rev_note: 'Ghi chú của người kiểm (không bắt buộc)',
      accept: 'Giữ', return: 'Hoàn lại', inv_h: 'Mời người cùng làm', inv_p: 'Mỗi liên kết dùng một lần, hết hạn sau 7 ngày. Người quý vị mời làm được ngay.',
      inv_btn: 'Tạo liên kết mời', copy: 'Chép', copied: 'Đã chép.', dict_grant: 'Giao duyệt từ điển', dict_revoke: 'Thôi duyệt từ điển', gop_unpause: 'Mở lại nút góp', adm_h: 'Quản trị', tab_vol: 'Người góp sức', adm_elig: 'Đủ điều kiện xét lên kiểm duyệt (K16)',
      adm_flags: 'Điều cần xem', adm_vols: 'Người góp sức', role: 'Vai trò', status: 'Trạng thái', kept: 'Giữ', acc: 'Chính xác',
      none: '(chưa có)', resolve: 'Đã xem', promote: 'Nâng lên kiểm duyệt', demote: 'Về rà soát', pause: 'Tạm dừng', unpause: 'Cho làm lại',
      lock: 'Khoá', lock_ask: 'Lý do khoá: gõ 1 = người ấy yêu cầu, 2 = làm hỏng có chủ ý, 3 = khác', lock_sure: 'Khoá tài khoản này? Email sẽ bị xoá, tên trong lịch sử giữ nguyên.',
      stop_invite: 'Dừng quyền mời', allow_invite: 'Cho mời lại',
      kind: { chinh_ta: 'chữ máy nghi viết chưa đúng', ghep_doan: 'máy nghi ngờ ghép đoạn', thieu_viet: 'Pāli chưa có câu Việt', thieu_pali: 'câu Việt chưa có đoạn Pāli', ra_soat: 'chưa rà soát' },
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
      start_btn: 'Bắt đầu', logged_start: 'Đã vào. Bước đầu là bài thử ngắn.',
      need_quiz_msg: 'Còn một bước: làm bài thử (10 hàng, đúng từ 8 hàng trở lên) để được vào rà soát kinh.',
      retake_msg: 'Không sao đâu ạ, ai mới làm cũng có lúc lạ tay. Mời quý vị ghé lại bài thử một chút cho quen, đạt là làm tiếp ngay, thử bao nhiêu lần cũng được. 🌱',
      retake_fail: (s, n) => `Được ${s}/${n}, cần 8 câu đúng để đạt. Quý vị thong thả làm lại ngay bên dưới nhé. 🌱`,
      logged: 'Đã đăng nhập.', thanks: 'Đã gửi. Xin cảm ơn.', quiz_pass: (s, n) => `Đạt ${s}/${n}. Chúc mừng, quý vị bắt đầu làm việc được rồi. 🌱`,
      retake_pass: (s, n) => `Đạt ${s}/${n}. Mừng quý vị trở lại, mời quý vị làm tiếp. 🌱`,
      quiz_fail: (s, n) => `Được ${s}/${n}, cần 8 câu đúng để đạt. Không sao đâu ạ, sau 24 giờ quý vị làm lại được (tối đa 3 lần). 🌱`,
      err: {
        token_expired: 'Link đã dùng hoặc đã hết hạn. Xin gửi link mới.', invite_invalid: 'Lời mời đã dùng hoặc đã hết hạn.',
        invite_required: 'Hiện chỉ nhận người góp sức qua lời mời.', name_phone: 'Tên hiển thị trông như số điện thoại. Xin chọn tên khác.',
        name_email: 'Tên hiển thị trông như email. Xin chọn tên khác.', name_link: 'Tên hiển thị không dùng địa chỉ trang web.',
        name_short: 'Tên hiển thị cần ít nhất 2 chữ.', name_long: 'Tên hiển thị tối đa 40 chữ.', name_chars: 'Tên hiển thị có ký tự không dùng được.',
        email_invalid: 'Email chưa đúng.', ack_required: 'Xin đánh dấu ô đã đọc về tên hiển thị.', too_many: 'Thử nhiều lần quá. Xin chờ một lúc.', note_required: 'Xin ghi vài chữ góp ý.', bad_kind: 'Xin chọn một loại góp ý.',
        turnstile_failed: 'Chưa qua bước kiểm tra chống máy. Xin thử lại.', turnstile_required: 'Xin chờ ô kiểm tra chống máy hiện xong.',
        daily_cap: 'Hôm nay quý vị đã làm đủ số việc cho người mới. Mai làm tiếp được. Xin cảm ơn.', paused: 'Tài khoản đang tạm dừng nhận việc. Quản trị sẽ xem lại.',
        bad_kieu: 'Chọn số câu Pāli, hoặc chọn hàng thiếu câu, trước khi báo.', bad_sentence: 'Chọn câu Việt bị lệch trước khi báo.', bad_number: 'Số câu chưa đúng. Chỉ chọn số của hàng trước, hàng này, hàng sau.', same_number: 'Câu ấy đang mang đúng những số này rồi. Xin chọn số khác.', page_unavailable: 'Chưa đọc được trang kinh. Xin thử lại sau.', page_changed: 'Trang kinh đã đổi so với hàng việc. Xin bấm "Để người khác xem".', ghep_loi_daily_cap: 'Hôm nay đã báo đủ 30 đoạn. Mai báo tiếp.',
        proposal_required: 'Chọn "Sửa bản máy" thì xin đổi ít nhất một chữ.', proposal_unchanged: 'Chưa đổi chữ nào. Đổi ít nhất một chữ, hoặc chọn "Đồng ý bản máy".', proposal_locked: 'Câu đã khoá: chỉ đổi được từng chữ nước ngoài. Xin tải lại trang.', word_locked: 'Chữ Việt thường không đổi được. DhammaPāṭha chỉ rà tên riêng và chữ Pāli.', word_case: 'Chữ hoa, chữ thường phải giữ như bản dịch.', word_no_evidence: 'Có chữ đổi không thấy trong Pāli của hàng (cột 1) hoặc quá khác chữ gốc. Bấm "Ghi nghi ngờ" thay vì đổi.', not_claimed: 'Việc này đã quá giờ giữ. Xin nhận việc mới.',
        already_decided: 'Bản này đã có người kiểm.', invite_quota: 'Quý vị đã dùng đủ 3 suất mời. Suất mời được trả lại khi người quý vị mời có 30 việc được giữ.',
        invite_paused: 'Quyền mời đang tạm dừng. Quản trị sẽ xem lại.', invite_not_allowed: 'Giai đoạn này chỉ Quản trị mời được.',
        quiz_wait: 'Quý vị làm lại bài thử được sau 24 giờ.', quiz_no_more_tries: 'Quý vị đã làm bài thử đủ 3 lần.', quiz_not_ready: 'Bài thử chưa sẵn sàng.',
        db_daily_limit: 'Hôm nay hệ thống đã hết lượt ghi dữ liệu. Xin thử lại sau 07:00 (giờ Việt Nam).',
        login_required: 'Xin đăng nhập lại.', mail_not_configured: 'Máy chủ chưa sẵn sàng gửi thư.', turnstile_not_configured: 'Máy chủ chưa sẵn sàng.',
        unknown_sutta: 'Không có bài này trong hàng việc. Xin xem lại mã bài (ví dụ mn10).', network: 'Không kết nối được máy chủ.', _: 'Có lỗi. Xin thử lại sau.',
        chua_co_tai_khoan: 'Tài khoản này chưa tham gia. Xin điền tên hiển thị, đánh dấu ô đồng ý rồi bấm lại nút đăng nhập.', huy: 'Đã huỷ đăng nhập.',
        state_expired: 'Phiên đăng nhập đã hết hạn. Xin bấm lại.', locked: 'Tài khoản này đã khoá.', provider_unavailable: 'Cách đăng nhập này chưa sẵn sàng.',
        token_exchange_failed: 'Không xác nhận được với hãng. Xin thử lại.', bad_nonce: 'Không xác nhận được với hãng. Xin thử lại.', bad_signature: 'Không xác nhận được với hãng. Xin thử lại.',
      },
    },
    en: {
      guide: 'Step-by-step guide (in Vietnamese)', back: 'Contents', logout: 'Sign out', signed_out: 'Signed out on this device.', title: 'DhammaPāṭha reviewers', policy: 'Privacy & Terms',
      entry_h: 'Join or sign in', entry_p: 'Please choose one of the buttons below. No password is needed.',
      consent_a: 'By continuing to sign in, you agree to the', consent_link: 'Terms & Privacy Policy', consent_name: 'When you press Start, you agree to the', consent_name_b: 'and to the name above being shown publicly.',
      entry_new: 'If you are new, a short 10-row test comes after signing in, to help you settle in; with 8 or more right you are welcome to review the sutta text.',
      email_door: 'Not using these accounts? Come in by email', email_remind: 'If you have come in with Google, Yahoo or Facebook before, please press that same button, so that your work stays in one account.',
      name_h: 'Which name (or Dhamma name) should your corrections be credited to?', name_public: 'This name will be shown publicly with the corrections that are accepted. You are welcome to keep the suggested name.',
      name_suggest: (n) => `Dhamma friend ${n}`, name_expired: 'The name screen was open for a while and has expired. Please press the sign-in button once more.',
      inapp_h: 'This page is open inside an app (Zalo, Facebook, Messenger), so signing in may not work. This is not your doing. Two steps will help:', inapp_1: 'Press the three dots ⋯ at the top.', inapp_2: 'Then choose “Open in browser” (Chrome or Safari).',
      loading: 'The page is loading, one moment please…', retry: 'Try again', boot_fail: (why, code, again) => `${['The page has not loaded yet.', why, again ? 'Please press “Try again”.' : ''].filter(Boolean).join(' ')} (code: ${code})`, boot_slow: 'The server is slow to answer, or the connection is unsteady.', boot_net: 'The server could not be reached, possibly because of the connection.', boot_server: 'The server is having trouble; this is not your doing.',
      or_email: 'or use email', with_p: (p) => `Continue with ${p}`,
      email: 'Email', send_link: 'Email me a link',
      no_invite: 'No invitation yet? DhammaPāṭha currently takes contributors by invitation. When sign-up opens, this page will show a form.',
      reg_h: 'Accept invitation', reg_h_self: 'Start',
      name: 'Display name',
      name_hint: 'A Dhamma name or a nickname is fine. Do not use an email address or a phone number.',
      email_hint: 'Your email is only used to send sign-in links and is never shown.',
      ack: 'I understand that my display name will be shown publicly with the corrections that are kept.',
      reg_btn: 'Accept invitation', reg_btn_self: 'Sign up', invited_by: 'Invitation from: ',
      quiz_h: 'Review test', quiz_p: 'A short test to get used to reviewing the translation before real suttas. The ten rows below look exactly like the real work panel: column 3 is the machine version, and a red wavy line marks a word the machine doubts. For each row choose "Agree with the machine" if column 3 is right, or "Edit the machine version" and tap the wrong word to change it.',
      q_f1: '10 rows with known answers', q_f2: 'With 8 or more right you can review real suttas', q_f3: 'If not, retry after 24 hours, up to 3 times', q_f4: 'The test sends nothing to the sutta store',
      q_ex_h: 'Two worked examples', q_ex_ok: 'A correct row · choose "Agree with the machine"', q_ex_ok_t: 'Column 3 matches column 2, no doubted word, and the Vietnamese translates this row\'s Pāli.',
      q_ex_fix: 'A row with an error · choose "Edit the machine version"', q_ex_fix_t: 'Column 1 has saṅghāṭi, so fix it to Saṅghāṭi. Only that name changes; the Venerable\'s wording stays.',
      q_prog: 'Test progress', q_tag: 'Test', q_why: 'Word the machine doubts:', q_c3_h: 'Column 3 · machine version', 
      q_scope: 'The sentence is locked: tap the word to change in column 3. Only the spelling of that same word can change. Do not change the Venerable\'s wording.', q_keys: 'Keys 1, 2 to choose · Ctrl+Enter for next row',
      q_row: (i, n) => `Row ${i} / ${n}`, q_next: (n) => `Save and go to row ${n}`, q_back: (n) => `← Row ${n}`, q_title: (i, n) => `Test · row ${i} / ${n}`,
      quiz_btn: 'Submit', work_h: 'Your task', no_task: 'There is no task for you at the moment. Thank you.', row: 'row',
      viet: 'Vietnamese · translation by Most Ven. Thích Minh Châu', decide: 'Is the machine version in column 3 right?', keep_s: 'Column 3 has no letter errors and is on the right row', change_s: 'Change single words in column 3 only',
      c1_h: 'Column 1 · Pāli', c2_h: 'Column 2 · translation by Most Ven. Thích Minh Châu', c3_h: 'Column 3 · machine version',
      tg1: 'For checking · read only', tg2: 'Original · read only', tg3: '✎ Your task', noedit: 'Not edited',
      lg_h: 'Colour key', lg_r: '⚠ red wavy line', lg_r_s: 'doubted, please check', lg_y: 'yellow', lg_y_s: 'note, keep as is', lg_g: '✓ green', lg_g_s: 'fixed by the machine',
      cnt_r: 'doubted', cnt_y: 'notes', cnt_g: 'fixed by machine', cnt_none: 'The machine marked no word',
      guide_h: 'How it works', pr_again: 'Practice again', pr_note: 'Practice rows are not sent or counted.', guide_sub: 'Each column has its own colour; the colour key sits right above the panel', g_scope: 'Do not change the translation. Column 1 is for checking only; your task is column 3.', g1_h: 'Look at doubted words', g2_h: 'Check column 1', g3_h: 'Change a word, or agree',
      g1: 'Column 3 is the machine-checked version, locked. Doubted words have a red wavy line. If the machine missed one, tap it.',
      g2: 'The box below the columns offers the spelling from column 1. If it is wrong, type your own.',
      g3: 'Change the word and send; if column 3 is right, tap "Agree with the machine". For a misplaced sentence, tap its Pāli number. Not sure? Choose "Leave for someone else".',
      pr: {
        again: 'Practice again', count: (i, n) => `Practice row ${i}/${n}.`, note: 'Practice rows are not sent or counted.',
        steps: ['A name missing its marks', 'A misspelt Pāli name', 'The machine doubts the pairing'], tag: 'Practice', check: 'Check', next: 'Next practice row', go: 'Start real work',
        done: 'Three practice rows done. From the next row on it is real work, and someone will do a second check.',
        task: ['Column 3 has a word the machine doubts (red wavy line). The box below already offers the spelling from column 1: tap the green word to replace it, then "Check".', 'Another doubted word. Compare column 1, change it in the box below, then "Check". If the sentence is right, tap "Agree with the machine".', 'Compare the meaning: is the Vietnamese in column 3 the translation of this row\'s Pāli? If not, tap the number of the Pāli sentence it translates under "Misplaced sentence?".'],
        why: ['Practice: the machine suspects a Pāli name that lost its marks.', 'Practice: the machine suspects a misspelt Pāli name.', 'Practice: the machine suspects the pairing.'],
      },
      cur_h: 'Current sutta', cur_none: 'No sutta chosen. The machine is giving rows that need checking, in the general order.', cur_change: 'Change sutta',
      cur_go: (r) => `Continue from row ${r}`, cur_done: 'Every row of this sutta has been taken.', cur_leg: (d, p, r, n, m) => [`Kept ${d}`, `Awaiting check ${p}`, `Left ${r}`, `${n} rows`, `You did ${m}`],
      focus_l: 'Sutta code', focus_ph: 'e.g. mn10, dn1', focus_go: 'Work on this sutta', focus_auto: 'Let the machine choose rows',
      mine_h: 'Suttas you have worked on', mine_go: 'Continue', mine_now: 'current',
      adm_prog_p: 'Progress by person', adm_prog_s: 'Progress by sutta', ap_focus: 'Current sutta', ap_last: 'Last row sent', ap_at: 'Last time', ap_sent: 'Sent / kept',
      ap_sutta: 'Sutta', ap_done: 'Kept / rows', ap_pending: 'Awaiting check', ap_auto: '(machine)',
      contact_h: 'No invitation yet', contact_p: 'DhammaPāṭha currently takes contributors by invitation. To join, choose Help with the review and give the display name you would like and your email; an admin will send an invitation link to that address.',
      contact_btn: 'Help with the review', letter: 'Read the invitation (in Vietnamese)', mail_subj: 'Joining the DhammaPāṭha review', mail_body: 'Display name I would like: ', info: 'Help',
      tips: {
        dbt: 'Note what you still doubt, even after sending. Doubts about the paragraph split or the source do not send the row back to others; administrators read them separately. It never blocks sending.', why_keep: 'Briefly say why you agree or edit. The second checker can read it.', mm: 'Note where the translation adds words or misses sense against the Pāli column. A note only; the translation is not edited.', 
        mis_which: 'Tap the Vietnamese sentence that is in the wrong place. The number beside it is the Pāli number the machine pairs it with.',
        mis_ids: 'Tap the number of the Pāli sentence that this Vietnamese translates. Numbers come from the previous row, this row and the next row; you may pick several. Tap only, nothing to type.',
        mis_missing: 'Choose when one side has no partner: column 1 has Pāli with no Vietnamese, or the other way round.',
        ed_word: 'The word opened for change. Only the spelling of this word can change; the rest of the sentence stays.',
        ed_sug: 'Taken from the Pāli of this row, with the case ending removed; the form in the sentence is shown as evidence. No suggestion when the machine is not sure. Tap to use it.',
        ed_own: '"Use this word" lights up once you picked a suggestion or typed a word that matches column 1. "Keep as it was" restores the machine word.',
        ed_gop: 'Opens the form to add this word to the dictionary of names and places. Nothing changes in the current row.',
        gy: 'Write a few lines about where the machine is wrong: a wrong doubt, a miss, a poor suggestion, or an edit box that is hard to use. Your note is kept with the row and word you are looking at; only administrators read it. It does not block sending or count against your rate. Up to 20 notes a day.',
        gy_kind: 'Pick the kind closest to what you saw. If none fits, choose "Other" and say so below.',
        gy_attach: 'When ticked, the server keeps the sutta, the row, the open word, the words the machine doubts and your changes, so administrators see where. Untick to keep only your note. No email, network address or name is stored.',
        ed_pick: 'The right words the machine found in the Pāli of this very row, nearest to the opened word first. Tap one, then tap "Use this word". Nothing is chosen for you. Capitals follow the translation.',
        ed_type: 'Only when the machine has not suggested the right word. The word must occur in the Pāli of this row (column 1) and not be too far from the opened word; it is checked as you type. Capitals follow the translation. If it does not match, use "Note a doubt".',
        ed_lock: 'An ordinary Vietnamese word. DhammaPāṭha only reviews proper names and Pāli words with wrong diacritics; the translation itself is not edited. If in doubt, tap "Note a doubt" and an administrator will look.',
        ed_doubt: 'Writes this word into the "Still in doubt?" box of the row. It does not block sending and changes no word.',
        lech: 'Choose this when columns 1 and 2 do not say the same thing: the Vietnamese belongs to another Pāli number, or one side is missing. You only tap numbers; the row goes to an administrator and you move on. The translation is not changed.',
        tab_ghep: 'Contributors reported rows whose Vietnamese does not match the Pāli. Accept marks the row for re-alignment; "Not misaligned" returns it to the work queue.',
        tab_vol: 'Contributor review work: this week\'s figures, people eligible to become checkers, things to look at, progress by person and by text, and the list of contributors.',
        tab_dev: 'Computers using DhammaKey by operating system, chip, system release and version, plus installer downloads. Counts only: no names, IP addresses or machine IDs. The page remembers the tab chosen last time.',
        f_oauth: 'You can come in with the Google, Yahoo or Facebook account you already have, with no new password. The email, name and picture held there are not stored. The first time, the page will ask for a display name once you have signed in.',
        consent: 'The Terms & Privacy page opens in a new tab; come back to this one when you have read it. An account is only created after you choose a name and press Start.',
        email_door: 'If you do not use Google, Yahoo or Facebook, open this to come in by email.',
        f_email: 'Please enter the address for the message with your link. The email is never public.',
        f_send: 'A message will be sent to the address above. If you are new, it has a button for the test, to be used once within 7 days; if you have joined, it has a sign-in link.',
        name_rules: 'A Dhamma name, a nickname or the name people call you, 2 to 40 characters. As the name is public, please leave out email addresses, phone numbers and web addresses, another person\'s or an organisation\'s name, and titles you do not hold.',
        start_go: 'The account is created with this name and the short test opens: 10 rows; with 8 or more right you can review the sutta text.',
        retry: 'This asks the server once more. If it still does not work, please send a screenshot showing the code to contact@dhammaware.org.',
        lg: 'The machine checks column 3 and marks it with colour. Red wavy line with ⚠: the machine doubts this word, please check. Yellow: a note, keep as is. Green with ✓: fixed by the machine, just look it over. Colour always comes with a symbol and words.',
        q_h: 'A short test before real suttas. Ten rows with known answers, done exactly like real work. Eight right and you can start reviewing. If not, retry after 24 hours, up to 3 times.',
        q_priv: 'Your answers are used only to mark the test. None of your words go into the translation.',
        q_ex: 'One correct row and one with an error, done for you to see how to choose. You can fold it once read.',
        q_dots: 'Ten dots, ten rows. Go in order; you can return to an earlier row to change a choice before submitting.',
        q_why: 'The word the machine doubts in this row (red wavy line in column 3). Check column 1, then decide.',
        q_send: 'Saves this row\'s choice and goes on. The last row is "Submit". The test sends nothing to the sutta store.',
        send: '"Send" lights up after you change a word or tap a Pāli number; only that is sent. If column 3 is already right, tap "Agree with the machine". You are asked once more; the second tap sends.',
        c1: 'The Pāli source (SuttaCentral), only for checking proper names, Pāli words and the meaning of the row. Each sentence has its own number; columns 2 and 3 carry the same numbers. Not edited.',
        c2: 'The translation by Most Ven. Thích Minh Châu, as in the source. This is what is being reviewed. Not edited.',
        c3: 'The machine-checked version of the translation by Most Ven. Thích Minh Châu, locked. Green: words the machine fixed; red wavy line: words the machine doubts, already open below the columns; that box offers the spelling from column 1, tap to replace. If the machine missed one, tap it. The number before a sentence is its Pāli number.',
        why: 'Why the machine chose this row: not yet reviewed, a doubted word, or doubted pairing (the Vietnamese may belong to another row).',
        decide: 'Only letter errors (typos, Pāli names misspelt against column 1) and the right row. Do not change the translation. Encoding errors such as Ð to Đ are already fixed. Key 1: agree; key 2: fix words; key 3: misaligned join.',
        skip: 'Not sure? Leave this row for someone else. It does not count as wrong.',
        cur: 'Choose a sutta and the machine gives you its rows one by one, from the top. The server remembers it: tomorrow or on another device you continue from the same place. The bar counts rows done by others too.',
        today: 'Rows you sent today. New contributors have a daily limit.', kept: 'Rows a checker has kept.', pending: 'Rows waiting for a second check.',
      },
      why: 'Why the machine picked this row:', keys: 'Ctrl+Enter to send', again: 'Tap again to send', ask_change: (x) => `${x}. Checked against column 1?`, ask_mis: (r, x) => `${r} → ${x}. Is the number right?`, ask_keep: (d) => d ? `Keep "${d}" as it is? Checked against column 1?` : 'No word changed. Checked against column 1?', mis_h: 'Misplaced sentence?', more: 'Note (optional)', changed: 'Changed:', nothing: 'Nothing changed yet.', diff_h: 'Your changes against column 3:',
      keep: 'Agree with the machine', change: 'Edit the machine version',
      lech: 'Misaligned join', lech_s: 'The Vietnamese sentence does not match the Pāli sentence of this row', lech_submit: 'Report and go to the next row', 
      kieu: { tren: 'Vietnamese belongs to the row above', duoi: 'Vietnamese belongs to the row below', thieu_viet: 'This row lacks Vietnamese', thieu_pali: 'This row lacks Pāli', cat_sai: 'Wrong cut point', khac: 'Other' },
      kieu_thieu_viet_l: 'This row lacks Vietnamese', kieu_thieu_pali_l: 'This row lacks Pāli', lech_done: 'Misaligned join reported. The row goes to an administrator; you can move on to another row.',
      lech_no: 'Not yet. This row is not misplaced: the fault is in a word.',
      tab_ghep: 'Misaligned joins', ghep_p: 'Rows where contributors reported a misaligned join. Accept puts the row on the re-alignment list; return sends it back to the work queue.',
      ghep_what: 'Text · row', ghep_kind: 'Kind', ghep_pair: 'Column 1 / column 2 (start)', ghep_who: 'Reporters', ghep_note: 'Note', ghep_act: 'Action',
      ghep_accept: 'Accept, mark for re-alignment', ghep_return: 'Not misaligned, return', ghep_nhan: 'Marked for re-alignment', ghep_done: 'Recorded.',
      why_keep: 'Why do you agree with the machine? (optional)', mm_h: 'Translation not matching the Pāli? (optional)', mm_thua: 'Extra words', mm_thieu: 'Missing sense', mm_note: 'Which Pāli words, which Vietnamese words', dbt_h: 'Still in doubt? (optional)', dbt_word: 'Unsure of a word', dbt_split: 'Doubt the paragraph split', dbt_source: 'Doubt the source', dbt_other: 'Other', dbt_note: 'A few words on what is in doubt', note: 'Reason, evidence (optional)',
      scope: 'The sentence is locked: tap the word to change in column 3. Only the spelling of that same word can change. Do not change the translation.',
      mis_which: 'Which sentence is misplaced?', mis_ids: 'It belongs to Pāli number:', mis_or: 'Or this row lacks a sentence:', mis_none: 'The numbers of this sutta could not be loaded. You can choose "Leave for someone else".',
      rel: { '-1': 'Previous row', 0: 'This row', 1: 'Next row' },
      gy_h: 'Feedback for the machine', gy_opt: 'Optional · does not block sending', gy_open: 'Open ▾', gy_close: 'Close ▴',
      gy_intro: 'The machine is not always right: it may doubt the wrong word, miss one, or suggest badly. When you see this, please write a few lines here. Your note is kept together with the row and word you are looking at, so the maintainers know exactly where; only administrators read it, with no email or network address and no name. It does not block sending and does not count against your rate. These notes are used to improve how the machine reviews words in the future.',
      gy_kind: 'Where is the machine wrong?', gy_k_nghi_nham: 'It doubted this word wrongly', gy_k_bo_sot: 'It missed a word', gy_k_goi_y_sai: 'The suggestion is wrong', gy_k_kho_dung: 'The edit box is hard to use', gy_k_khac: 'Other',
      gy_ph: 'Write a few lines (up to 600 characters).', gy_att_h: 'Attached:', gy_att_word: (x) => `open word "${x}"`, gy_att_marked: (x) => `words the machine doubts: ${x}`, gy_att_edit: (x) => `changed: ${x}`,
      gy_attach: 'Attach the row and word I am looking at (best kept, so administrators see where)', gy_send: 'Send feedback', gy_priv: 'Sent on its own, it does not replace "Send and next row". No email, no network address.',
      gy_done: '✓ Feedback received. Thank you. You are still on this row, which has not been sent; you may add more.',
      gy_adm_h: 'Feedback for the machine', gy_adm_p: 'Contributors\' notes on how the machine reviews words, for improving the algorithm. No names, no email. Deleted after 365 days.', gy_filter: 'Filter by kind', gy_all: 'All', gy_csv: 'Download CSV',
      gy_col_kind: 'Kind', gy_col_where: 'Row · word', gy_col_note: 'Note', gy_col_at: 'Date',
      ed_pick1: 'Suggested from column 1, choose one word:', ed_none: 'The machine found no sure suggestion in column 1.', ed_type: 'Type another word', ed_typed_ok: (x) => `✓ matches "${x}" in column 1`, ed_noev: '✗ This word is not in the Pāli of the row (column 1), or too far from the opened word.', ed_nocase: 'Capitals follow the translation:',
      ed_lock: 'An ordinary Vietnamese word. DhammaPāṭha only reviews proper names and Pāli words with wrong diacritics, not the translation.', ed_doubt: 'Note a doubt', ed_doubted: 'Noted in the "Still in doubt?" box of the row.', ed_miss: 'This word differs from column 1 and the machine did not flag it. Tap to look.', ask_rest: (x) => ` Other words still differ from column 1 and are untouched: ${x}.`,
      ed_h: (w) => `Changing "${w}"`, ed_from: 'From column 1, base form:', ed_ev: (x) => `in this row: ${x}`, ed_nosug: 'No suggestion for this word.', ed_own: 'Your suggestion', ed_use: 'Use', ed_revert: 'Keep as it was', ed_gop: 'Add to dictionary',
      ed_one: 'Type one word only.', ed_other: 'Only another spelling of the same word is accepted.', ed_pick: 'Tap the word to change in column 3.', w_aria: (w) => `Open the word ${w} to change it`,
      submit: 'Send and go to the next row', skip: 'Leave for someone else', rev_h: 'Second check', no_rev: 'Nothing is waiting to be checked.',
      their: 'The reviewer chose:', proposal_s: 'Proposal:', note_s: 'Reason:', rev_note: 'Checker\'s note (optional)',
      accept: 'Keep', return: 'Send back', inv_h: 'Invite someone', inv_p: 'Each link works once and expires after 7 days. The person you invite can start right away.',
      inv_btn: 'Create invitation link', copy: 'Copy', copied: 'Copied.', dict_grant: 'Allow dictionary review', dict_revoke: 'Stop dictionary review', gop_unpause: 'Re-enable suggestions', adm_h: 'Administration', tab_vol: 'Contributors', adm_elig: 'Eligible to become checkers (K16)',
      adm_flags: 'To look at', adm_vols: 'Contributors', role: 'Role', status: 'Status', kept: 'Kept', acc: 'Accuracy',
      none: '(none)', resolve: 'Seen', promote: 'Make checker', demote: 'Back to reviewer', pause: 'Pause', unpause: 'Resume',
      lock: 'Lock', lock_ask: 'Reason: type 1 = they asked, 2 = deliberate damage, 3 = other', lock_sure: 'Lock this account? The email is deleted; the name in the history stays.',
      stop_invite: 'Stop invitations', allow_invite: 'Allow invitations',
      kind: { chinh_ta: 'machine suspects a misspelling', ghep_doan: 'machine suspects pairing', thieu_viet: 'Pāli without Vietnamese', thieu_pali: 'Vietnamese without Pāli', ra_soat: 'not reviewed yet' },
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
      start_btn: 'Start', logged_start: 'You are in. First, a short test.',
      need_quiz_msg: 'One step left: take the short test (10 rows, 8 or more right) to start reviewing.',
      retake_msg: 'No worries, every new hand needs a little time. Please visit the short test once more; pass it and carry straight on. Try as often as you like. 🌱',
      retake_fail: (s, n) => `${s}/${n}; 8 right answers are needed. Take your time and try again just below. 🌱`,
      logged: 'Signed in.', thanks: 'Sent. Thank you.', quiz_pass: (s, n) => `Passed, ${s}/${n}. Congratulations, you can start reviewing now. 🌱`,
      retake_pass: (s, n) => `Passed, ${s}/${n}. Welcome back, please carry on. 🌱`,
      quiz_fail: (s, n) => `${s}/${n}; 8 right answers are needed. No worries, you can try again after 24 hours (3 tries at most). 🌱`,
      err: {
        token_expired: 'This link was used or has expired. Please request a new one.', invite_invalid: 'This invitation was used or has expired.',
        invite_required: 'Contributors are currently accepted by invitation only.', name_phone: 'The display name looks like a phone number. Please choose another.',
        name_email: 'The display name looks like an email address. Please choose another.', name_link: 'The display name cannot be a web address.',
        name_short: 'The display name needs at least 2 characters.', name_long: 'The display name can have at most 40 characters.', name_chars: 'The display name has characters that cannot be used.',
        email_invalid: 'The email is not valid.', ack_required: 'Please tick the box about the display name.', too_many: 'Too many tries. Please wait a while.', note_required: 'Please write a few words.', bad_kind: 'Please pick a kind.',
        turnstile_failed: 'The anti-bot check did not pass. Please try again.', turnstile_required: 'Please wait for the anti-bot check to finish.',
        daily_cap: 'You have done today\'s number of tasks for new contributors. You can continue tomorrow. Thank you.', paused: 'This account is paused. An admin will look at it.',
        bad_kieu: 'Pick a Pāli number, or a missing sentence, before reporting.', bad_sentence: 'Pick the misplaced Vietnamese sentence first.', bad_number: 'That number is not valid. Only numbers of the previous, this and next rows.', same_number: 'The sentence already carries exactly these numbers. Pick other ones.', page_unavailable: 'The sutta page could not be read. Please try again later.', page_changed: 'The sutta page no longer matches this task. Please choose "Leave for someone else".', ghep_loi_daily_cap: 'You have reported 30 rows today. Please report more tomorrow.',
        proposal_required: 'If you choose to edit, change at least one word.', proposal_unchanged: 'No word was changed. Change at least one, or choose "Agree".', proposal_locked: 'The sentence is locked: only single foreign words can change. Please reload the page.', word_locked: 'An ordinary Vietnamese word cannot be changed. DhammaPāṭha only reviews names and Pāli words.', word_case: 'Capitals must stay as in the translation.', word_no_evidence: 'A changed word is not in the Pāli of the row (column 1) or is too far from the original. Use "Note a doubt" instead.', not_claimed: 'Your hold on this task has expired. Please take a new one.',
        already_decided: 'Someone has already checked this.', invite_quota: 'You have used all 3 invitations. One comes back when a person you invited has 30 kept tasks.',
        invite_paused: 'Invitations are paused for you. An admin will look at it.', invite_not_allowed: 'At this stage only admins can invite.',
        quiz_wait: 'You can retake the test after 24 hours.', quiz_no_more_tries: 'You have taken the test 3 times.', quiz_not_ready: 'The test is not ready yet.',
        db_daily_limit: 'The system has used up its data writes for today. Please try again after 00:00 UTC.',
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
  // Báo "đã gửi" hay báo lỗi ngay dưới nút vừa bấm rồi cuộn tới đó (trên điện thoại, dòng báo ở đầu trang nằm ngoài màn hình).
  // Mỗi lúc chỉ có một dòng. `after`: đặt ngay sau phần tử ấy (nút hãng); không có thì đặt cuối khung.
  function clearNear() { document.querySelectorAll('.tnv-sent').forEach((n) => n.remove()); }
  function sayNear(box, text, bad, after) {
    say(''); clearNear();
    const n = document.createElement('p');
    n.className = 'notice tnv-sent' + (bad ? ' bad' : ''); n.setAttribute('role', bad ? 'alert' : 'status');
    setText(n, text);
    if (after) after.after(n); else box.append(n);
    n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return n;
  }
  const errText = (code) => L().err[code] || L().err._;

  // `limit` (mili giây): quá hạn thì bỏ, mã 'timeout'. Trả lời không phải JSON thì mã 'http_<số>'.
  async function api(path, body, limit) {
    if (DEMO) return demoApi(path, body || {});
    const opt = body === undefined ? { method: 'GET', credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const stop = limit ? new AbortController() : null;
    const timer = stop && setTimeout(() => stop.abort(), limit);
    if (stop) opt.signal = stop.signal;
    const late = () => stop && stop.signal.aborted;
    try {
      let r;
      try { r = await fetch(API + path, opt); } catch (e) { throw new Error(late() ? 'timeout' : 'network'); }
      const d = await r.json().catch(() => ({ ok: false, error: late() ? 'timeout' : 'http_' + r.status }));
      if (!r.ok || d.ok === false) throw new Error(d.error || 'http_' + r.status);
      return d;
    } finally { clearTimeout(timer); }
  }

  // ---- Bản xem thử (địa chỉ *.pages.dev): máy chủ /api/dpt chỉ chạy ở dhammaware.org, nên ở đây trang dùng số liệu giả
  // trong máy, KHÔNG gọi máy chủ, không gửi gì đi. ?xem=khach | tnv | quantri để xem từng vai. Không có ở dhammaware.org.
  function demoApi(path, b) {
    const D = demoState, ok = (x) => Promise.resolve(Object.assign({ ok: true }, x));
    const now = Date.now(), H = 3600e3;
    if (path === '/me') {
      const users = { trial: { name: 'Maggadassana', status: 'trial', role: 'ra_soat' }, tnv: { name: 'Tịnh Minh', status: 'active', role: 'ra_soat' }, quantri: { name: 'Quản trị', status: 'active', role: 'quan_tri' } };
      return ok({ user: users[D.who] || null, phase: 'D', signup_open: true, providers: D.who === 'khach' ? ['google', 'yahoo', 'facebook'] : [] });
    }
    if (path === '/email-check') return ok({ nhan_thu: !/khong-co|\.invalid$/.test(b.domain) });
    if (path === '/stats') return ok({ today: D.sent, cap: 20, kept: 12, pending: 2 });
    if (path === '/signup') { if (b.display_name == null) return ok({ need_name: true, name: '' }); D.who = 'trial'; return ok({}); }
    if (path === '/oauth/start') { const q = new URLSearchParams(location.search); q.set('xem', 'khach'); q.set('buoc', 'ten'); return ok({ url: location.pathname + '?' + q + '#s=xem-thu' }); }
    // Bản xem thử: bài thử giả (10 hàng, đáp án giả), đạt thì thành người góp sức như thật.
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
    if (path === '/history') {
      const day = 24 * H, d0 = b.days || 0;
      const all = [
        { k: 'sua', id: 's1', sutta: 'mn10', no: 3, row: '1.2–2.1', total: 94, old: 'Một thời Thế Tôn ở xứ Kuru (Câu-lâu), Kammasadhamma (kiềm-ma sắt đàm) là đô thị của xứ Kuru.', new: 'Một thời Thế Tôn ở xứ Kuru (Câu-lâu), Kammāsadhamma (kiềm-ma sắt đàm) là đô thị của xứ Kuru.', st: 'giu', note: null, at: now - 20 * H },
        { k: 'sua', id: 's2', sutta: 'mn10', no: 9, row: '8.1', total: 94, old: 'khi mang áo Sanghati (Tăng già lê), mang bát', new: 'khi mang áo Saṅghāṭi (Tăng già lê), mang bát', st: 'giu', note: null, at: now - 19 * H },
        { k: 'dong_y', id: 's3', sutta: 'mn10', no: 12, row: '11.4', total: 94, old: null, new: null, st: 'cho', note: null, at: now - 18 * H },
        { k: 'lech', id: 'g1', sutta: 'mn10', no: 15, row: '12.2', total: 94, pali: '12.1', st: 'qt', at: now - 17 * H },
        { k: 'sua', id: 's4', sutta: 'mn10', no: 20, row: '14.1', total: 94, old: 'Anapana là hơi thở vào ra', new: 'Ānāpāna là hơi thở vào ra', st: 'tra', note: 'Chưa khớp bản Pāli, xin xem lại', at: now - 2 * H },
        { k: 'sua', id: 's5', sutta: 'dn1', no: 7, row: '3.5', total: 212, old: 'con Ðạo', new: 'con Đạo', st: 'giu', note: null, at: now - 72 * H },
        { k: 'dong_y', id: 's6', sutta: 'dn1', no: 11, row: '5.2', total: 212, old: null, new: null, st: 'giu', note: null, at: now - 70 * H }];
      const items = all.filter((x) => !d0 || x.at >= now - d0 * day);
      const c = (f) => items.filter(f).length;
      return ok({ days: d0, truncated: false, name: 'Tịnh Minh', items, summary: { sent: c((x) => x.k !== 'lech'), kept: c((x) => x.st === 'giu'), pending: c((x) => x.st === 'cho'), returned: c((x) => x.st === 'tra' && x.k !== 'lech'),
        sua: c((x) => x.k === 'sua'), dong_y: c((x) => x.k === 'dong_y'), lech: c((x) => x.k === 'lech'), suttas: new Set(items.map((x) => x.sutta)).size } });
    }
    if (path === '/gop-y') return ok({});
    if (path === '/admin/algo-feedback') return ok({ items: [{ id: 1, kind: 'nghi_nham', note: 'Chữ thường dùng, máy không nên gạch.', sutta: 'mn10', row_label: '8.1', ctx: { word: 'Sanghati', marked: ['Sanghati'], edits: [{ from: 'Sanghati', to: 'Saṅghāṭi' }] }, created_at: Date.now() - 3600e3 }, { id: 2, kind: 'bo_sot', note: 'Cột 3 viết "Malunkyà" mà máy không gạch.', sutta: 'mn63', row_label: '2.1', ctx: null, created_at: Date.now() - 86400e3 }], by_kind: { nghi_nham: 1, bo_sot: 1 } });
    if (path === '/tasks/next') return demoTask(D.focus || 'mn10');
    if (/^\/tasks\/\d+\/(submit|release|ghep-loi)$/.test(path)) {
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
      const pi = doc.querySelectorAll('.cols > .para.pali')[no - 1]; doc.querySelectorAll('.cols .n').forEach((x) => { if (x.parentNode !== pi) x.remove(); }); if (!pi) return { ok: true, task: null };
      const n = pi.querySelector('.n'), vi = pi.nextElementSibling;
      const pali = norm(Array.from(pi.childNodes).filter((c) => !(c.classList && c.classList.contains('n'))).map((c) => c.textContent).join(''));
      return { ok: true, task: { id: no, sutta, row_no: no, row: n ? norm(n.textContent) : String(no), kind: 'ra_soat', pali, vi: vi ? norm(vi.textContent) : '', note: '' } };
    } catch (e) { return { ok: true, task: null }; }
  }
  const DEMO_TOTAL = { mn10: 94, dn1: 212, mn1: 40, dn2: 160 };
  const demoState = { who: ({ khach: 'khach', quantri: 'quantri', thu: 'trial' })[new URLSearchParams(location.search).get('xem')] || 'tnv', focus: 'mn10', rows: {}, sent: 3 };

  // ---- Turnstile (chống máy); chỉ tải khi máy chủ có khoá trang ----
  let siteKey = '';
  // Nhớ mã kiểm tra và số hiệu ô (widget id) theo từng khung. Làm lại ô phải gọi bằng số hiệu, nếu không ô vẫn
  // xanh "Thành công" mà trang không còn mã (lỗi Sư gặp ngày 13/12/2026).
  const tsTokens = new WeakMap(), tsIds = new WeakMap();
  let tsScript = null;   // api.js chỉ tải một lần cho cả hai khung
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (!tsScript) tsScript = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = ok; s.onerror = bad; document.head.appendChild(s);
    });
    return tsScript;
  }
  function mountTurnstile(form) {
    const box = form.querySelector('[data-ts]');
    if (!siteKey || !box || box.dataset.done) return;
    box.dataset.done = '1';
    loadTurnstile().then(() => {
      tsIds.set(form, window.turnstile.render(box, { sitekey: siteKey, language: lang,
        callback: (t) => { tsTokens.set(form, t); const n = form.querySelector('.tnv-ts-wait'); if (n) n.remove(); },   // ô đã xanh: bỏ lời "Xin chờ"
        // Mã hết hạn (5 phút) hay ô báo lỗi: bỏ mã cũ; ô tự làm lại và gọi callback khi có mã mới.
        'expired-callback': () => tsTokens.delete(form),
        'error-callback': () => { tsTokens.delete(form); } }));
    }).catch(() => {});
  }
  const tsToken = (form) => (siteKey ? tsTokens.get(form) || '' : 'x');
  // Chưa có mã thì chỉ nhắc: không gửi, không làm lại ô.
  function tsReady(form) {
    if (tsToken(form)) return true;
    sayNear(form, errText('turnstile_required'), true).classList.add('tnv-ts-wait');
    return false;
  }
  function resetTurnstile(form) {
    tsTokens.delete(form);
    const id = tsIds.get(form);
    if (siteKey && window.turnstile && id != null) { try { window.turnstile.reset(id); } catch (e) {} }
  }

  // Tên mục cũ trong địa chỉ (thư đã gửi, dấu trang đã lưu) đổi sang tên mới (Sư duyệt 12/12/2026). Chạy trước dpt-viec.js.
  const OLD_HASH = { '#dang-ky': '#signup', '#quan-tri': '#admin', '#viec-da-lam': '#history' };
  function renameHash() {
    const to = OLD_HASH[location.hash];
    if (to) history.replaceState(null, '', location.pathname + location.search + to);
  }
  renameHash();
  window.addEventListener('hashchange', renameHash);

  // ---- Đọc #t= (link đăng nhập) và #moi= (lời mời) rồi xoá khỏi thanh địa chỉ ----
  const hash = new URLSearchParams(location.hash.slice(1));
  const loginToken = hash.get('t');
  const startToken = hash.get('s');   // thẻ vào việc (thư Mời vào việc, hoặc email chưa có tài khoản): 7 ngày
  const inviteCode = hash.get('moi');
  const backErr = hash.get('loi');   // hãng gửi về khi đăng nhập không thành
  if (loginToken || startToken || inviteCode || backErr) history.replaceState(null, '', location.pathname + (hash.has('admin') || hash.has('quan-tri') ? '#admin' : ''));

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

  // ---- Khởi động: "Đang tải…", hạn 15 giây, lỗi thì báo mã ngắn và nút "Thử lại" ----
  const BOOT_LIMIT = 15000;
  // Trình duyệt trong ứng dụng hay bị hãng chặn đăng nhập.
  const INAPP = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram/i.test(navigator.userAgent);
  const TRANSIENT = /^(timeout|network|server_error|db_daily_limit|http_\d+|_)$/;   // thử lại được, mã #t= #s= còn dùng
  let booted = false, bootError = '', entryError = '', signedIn = false, waitLogin = loginToken, waitStart = startToken;

  function paintBoot() {
    show('inapp', INAPP && !me);
    show('v-boot'); show('boot-act', !!bootError);
    const daily = bootError === 'db_daily_limit';   // câu báo đã nói giờ thử lại
    const why = bootError === 'timeout' ? L().boot_slow : bootError === 'network' ? L().boot_net : daily ? errText(bootError) : /^(server_error|http_5\d\d)$/.test(bootError) ? L().boot_server : '';
    setText($('boot-text'), bootError ? L().boot_fail(why, bootError, !daily) : L().loading);
    $('v-boot').classList.toggle('bad', !!bootError);
  }
  $('boot-retry').addEventListener('click', () => start());

  async function start() {
    applyLang(); booted = false; bootError = ''; say(''); paintBoot();
    try {
      if (waitLogin) {
        try { await api('/auth', { token: waitLogin }, BOOT_LIMIT); signedIn = true; }
        catch (e) { if (TRANSIENT.test(e.message)) throw e; entryError = e.message; }
        waitLogin = null;
      }
      if (waitStart) {
        try {
          const r = await api('/signup', { token: waitStart }, BOOT_LIMIT);
          if (r.need_name) pendingStart = { token: waitStart, name: r.name || '', number: 1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000) };
          else signedIn = true;
        } catch (e) { if (TRANSIENT.test(e.message)) throw e; entryError = e.message; }
        waitStart = null;
      }
      const info = await api('/me', undefined, BOOT_LIMIT);
      me = info.user; phase = info.phase; signupOpen = info.signup_open; siteKey = info.turnstile_site_key || '';
      providers = (info.providers || []).filter((p) => PROVIDER_NAMES[p]);
      if (me) pendingStart = null;
      try { if (sessionStorage.getItem('dpt-out')) { sessionStorage.removeItem('dpt-out'); if (!me) say(L().signed_out); } } catch (e) {}
      markAuth(me);
      if (signedIn && me) say(L().logged);
      // Kèm mã lỗi ngắn để người dùng báo lại khi cần (mã chỉ là tên loại lỗi, không có dữ liệu cá nhân).
      else if (entryError && !me) say(errText(entryError), true);
      else if (backErr && !me) say(errText(backErr) + (backErr !== 'huy' && /^[a-z_]{2,40}$/.test(backErr) ? ` (${backErr})` : ''), backErr !== 'huy');
      booted = true;
      await render();
    } catch (e) {
      booted = false;
      bootError = /^[a-z0-9_]{1,40}$/.test(e.message) ? e.message : 'page';
      ['v-login', 'v-name', 'v-register', 'v-quiz', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
      paintBoot();
    }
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
        b.addEventListener('click', () => oauthGo(p, box.dataset.oauth, b));
        // Cửa vào: mỗi nút hãng nằm cùng hàng với (i).
        if (box.closest('#v-login')) { const row = document.createElement('div'); row.className = 'tnv-orow'; row.append(b, infoBtn('f_oauth')); box.appendChild(row); }
        else box.appendChild(b);
      });
      box.hidden = !providers.length;
      const or = box.nextElementSibling;
      if (or && or.hasAttribute('data-oauth-or')) or.hidden = !providers.length;
    });
  }
  async function oauthGo(provider, intent, btn) {
    clearNear();
    // Cửa vào: bấm là đi ngay (intent 'login'); người mới được hỏi tên sau khi hãng gửi về.
    // Chỉ khung lời mời (intent 'register') mới cần tên và ô đồng ý trước, vì lời mời đi cùng.
    const body = { provider, intent };
    if (intent === 'register') {
      const f = $('f-register');
      if (!window.dptDongY.check()) return;
      body.display_name = f.display_name.value; body.public_name_ack = true;
      if (inviteCode) body.invite = inviteCode;
    }
    try { const r = await api('/oauth/start', body); location.assign(r.url); }
    catch (e) { sayNear(btn.parentNode, errText(e.message), true, btn.closest('.tnv-orow') || btn); }
  }

  async function render() {
    mountOauth();
    ['v-boot', 'v-login', 'v-name', 'v-register', 'v-quiz', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
    show('inapp', INAPP && !me);
    show('user', !!me); show('who', !!me); if (!me) userMenu(false);
    if (!me) {
      if (pendingStart) return showName();
      if (inviteCode) return showRegister(true);
      show('v-login'); mountTurnstile($('f-login'));
      // Chỉ khi chưa mở tự đăng ký: còn khung liên hệ xin lời mời.
      show('join-contact', !signupOpen); show('entry-new', signupOpen);
      // Mã phần trăm viết chữ thường (%c3%a0): ứng dụng Yahoo Mail trên Android đọc sai %C3, %A0... (chữ hoa), làm hỏng tiếng Việt, chữ Pāli.
      var enc = function (x) { return encodeURIComponent(x).replace(/%[0-9A-F]{2}/g, function (m) { return m.toLowerCase(); }); };
      $('contact-btn').href = 'mailto:contact@dhammaware.org?subject=' + enc(L().mail_subj) + '&body=' + enc(L().mail_body);
      return;
    }
    setText($('who'), L().who(me));
    setText($('user-nm'), me.name); setText($('user-full'), me.name); setText($('user-role'), (L().roleName || {})[me.role] || '');
    $('user-btn').title = me.name;
    if (me.status === 'trial') { say(me.retake ? L().retake_msg : L().need_quiz_msg); return loadQuiz(); }
    if (me.status === 'paused') { say(errText('paused'), true); return; }
    show('v-work');
    if (askBai && !window.__baiDone) {
      window.__baiDone = true;
      try { sessionStorage.removeItem('dpt-bai'); } catch (e) {}
      try { await api('/focus', { sutta: askBai }); } catch (e) { if (baiFromUrl) say(errText(e.message), true); }
    }
    loadTask();
    if (me.role === 'kiem_duyet' || me.role === 'quan_tri') { show('v-review'); loadReview(); }
    if (me.can_invite) { show('v-invite'); loadInvites(); }
    if (me.role === 'quan_tri') { show('v-admin'); loadAdmin(); }
    if (window.dptTuDien) window.dptTuDien.render();
    if (window.dptViec) window.dptViec.render();
  }

  // Vào trước, hỏi tên sau: chỉ tên hiển thị và nút "Bắt đầu". Tên gợi ý do trang tự đặt (hoặc tên đã ghi ở khung
  // Liên hệ), không lấy từ tên hay email của hãng. Không tự đặt con trỏ vào ô để bàn phím điện thoại khỏi che nút.
  function showName() {
    show('v-name');
    const input = $('f-name').display_name;
    const suggest = pendingStart.name || L().name_suggest(pendingStart.number);
    if (!input.value || input.value === pendingStart.shown) input.value = suggest;
    pendingStart.shown = suggest;
    if (!input.dataset.sel) { input.dataset.sel = '1'; input.addEventListener('focus', () => input.select()); }
  }

  async function showRegister(byInvite) {
    show('v-register');
    const f = $('f-register');
    setText(f.querySelector('button[type=submit]'), L().reg_btn);
    setText($('v-register').querySelector('h2'), L().reg_h);
    setText($('reg-by'), '');
    try {
      const c = await api('/invite-check', { code: inviteCode });
      if (!c.valid) { say(errText('invite_invalid'), true); show('v-register', false); show('v-login'); mountTurnstile($('f-login')); return; }
      setText($('reg-by'), L().invited_by + c.by);
    } catch (e) { say(errText(e.message), true); }
    mountTurnstile(f);
  }

  $('f-login').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    clearNear(); if (!window.dptDongY.checkEmail() || !tsReady(f)) return;
    try { await api('/login', { email: f.email.value, turnstile: tsToken(f) }); sayNear(f, L().sent(f.email.value.trim())); }
    catch (e) { sayNear(f, errText(e.message), true); }
    resetTurnstile(f);
  });

  $('f-name').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    clearNear(); const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await api('/signup', { token: pendingStart.token, display_name: f.display_name.value, public_name_ack: true });
      pendingStart = null; say(L().logged_start);
      const i = await api('/me'); me = i.user; markAuth(me); await render();
    } catch (e) {
      // Thẻ tạm hết hạn (30 phút với nút hãng): quay về cửa vào, nói rõ việc cần làm.
      if (e.message === 'token_expired') { pendingStart = null; await render(); say(L().name_expired, true); }
      else sayNear(f, errText(e.message), true);
    } finally { btn.disabled = false; }
  });

  // Khung lời mời.
  $('f-register').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    clearNear();
    if (!window.dptDongY.check({ email: true }) || !tsReady(f)) return;
    const body = { display_name: f.display_name.value, email: f.email.value, public_name_ack: f.ack.checked, turnstile: tsToken(f), invite: inviteCode };
    try { await api('/register', body); sayNear(f, L().reg_sent(body.email.trim())); f.reset(); }
    catch (e) { sayNear(f, errText(e.message), true); }
    resetTurnstile(f);
  });

  // Menu tên người đăng nhập (Sư duyệt mẫu 04/12/2026): tên + vai trò + Đăng xuất; Esc hay bấm chỗ khác thì đóng.
  function userMenu(open) {
    $('user-menu').hidden = !open; $('user-btn').setAttribute('aria-expanded', open ? 'true' : 'false'); $('user-btn').classList.toggle('open', open);
  }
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
    applyLang();
    if (booted) render(); else paintBoot();
  });

  // ---- Bài thử rà soát (Sư duyệt mẫu 04/12/2026) ----
  // Cùng khung ba cột với việc thật; mỗi lần một hàng; chữ máy nghi (cột `prompt` của kho bài thử) gạch sóng đỏ ở cột 3.
  // Chỉ lựa chọn Đồng ý / Sửa được gửi đi chấm; chữ người thử đổi chỉ nằm trên trang, không gửi, không lưu.
  const Q = { items: [], i: 0, ans: {}, ed: {} };
  function qSegs(text, word) {
    const t = norm(text), w = String(word || '').normalize('NFC'), k = w ? t.toLowerCase().indexOf(w.toLowerCase()) : -1;
    return k < 0 ? [t] : [t.slice(0, k), { fq: t.slice(k, k + w.length), t: '' }, t.slice(k + w.length)];
  }
  const qEd = makeEditor({ col: () => $('q-c3'), box: () => $('q-editors'), quiz: true,
    pick: () => { if ($('f-quiz').decision.value !== 'change') qPick('change'); }, changed: () => {} });
  function qSave() {
    const it = Q.items[Q.i], f = $('f-quiz'); if (!it) return;
    const d = f.decision.value; if (d) Q.ans[it.id] = d;
  }
  function renderQuiz() {
    const C = L(), n = Q.items.length, it = Q.items[Q.i], f = $('f-quiz'), last = Q.i === n - 1;
    setText($('q-count'), C.q_row(Q.i + 1, n)); setText($('q-title'), C.q_title(Q.i + 1, n));
    setText($('q-pali'), it.pali || ''); setText($('q-vi'), it.vi || '');
    const segs = qSegs(it.vi, it.prompt);
    f.reset(); const d = Q.ans[it.id];
    // Mỗi hàng giữ riêng chữ đã đổi, để quay lại hàng trước vẫn còn.
    const st = Q.ed[it.id] || (Q.ed[it.id] = makeModel(it.pali || '', norm(it.vi), [{ label: '', segs }]));
    qEd.load(st, d === 'change');
    markCounts($('q-c3'), $('q-cnt'));
    setText($('q-note'), it.prompt || ''); show('q-why', !!(segs.length > 1 && it.prompt));
    if (d) f.querySelector(`input[name=decision][value=${d}]`).checked = true;
    show('q-prop-wrap', d === 'change');
    const send = $('q-send'); setText(send, last ? C.quiz_btn : C.q_next(Q.i + 2)); send.disabled = !d;
    const back = $('q-back'); setText(back, C.q_back(Q.i)); back.hidden = Q.i === 0;
    const ol = $('q-dots'); ol.replaceChildren();
    Q.items.forEach((x, i) => { const li = document.createElement('li'); li.className = Q.ans[x.id] && i !== Q.i ? 'done' : i === Q.i ? 'on' : ''; setText(li, (li.className === 'done' ? '✓ ' : '') + (i + 1)); ol.append(li); });
  }
  async function loadQuiz() {
    show('v-quiz');
    let d;
    try { d = await api('/quiz/start', {}); } catch (e) { say(errText(e.message), true); show('v-quiz', false); return; }
    Q.items = d.items || []; Q.i = 0; Q.ans = {}; Q.ed = {};
    if (!Q.items.length) { show('v-quiz', false); return; }
    renderQuiz();
  }
  function qPick(v) {
    const f = $('f-quiz'), it = Q.items[Q.i]; if (!it || $('v-quiz').hidden) return;
    f.querySelector(`input[name=decision][value=${v}]`).checked = true; $('q-send').disabled = false;
    show('q-prop-wrap', v === 'change');
    qEd.setMode(v === 'change');
  }
  $('f-quiz').addEventListener('change', (ev) => { if (ev.target.name === 'decision') qPick(ev.target.value); });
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
    if (Q.i < Q.items.length - 1) { Q.i++; renderQuiz(); $('v-quiz').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }   // chừa chỗ cho đầu trang dính (scroll-padding-top)
    const answers = {}; Q.items.forEach((x) => { if (Q.ans[x.id]) answers[x.id] = Q.ans[x.id]; });
    try {
      const d = await api('/quiz/finish', { answers });
      const again = !!(me && me.retake), C = L();
      const text = d.passed ? (again ? C.retake_pass : C.quiz_pass)(d.score, d.total) : (again ? C.retake_fail : C.quiz_fail)(d.score, d.total);
      if (d.passed) { const i = await api('/me'); me = i.user; markAuth(me); await render(); } else if (again) await loadQuiz(); else show('v-quiz', false);
      say(text, !d.passed && !again);
      $('msg').scrollIntoView({ block: 'center' });   // người đang ở cuối bài thử phải thấy ngay kết quả
    } catch (e) { say(errText(e.message), true); }
  });

  // ---- Làm việc ----
  function fillPair(prefix, t) {
    const a = $(prefix + '-link'); a.href = '/dpt/' + encodeURIComponent(t.sutta) + '/'; setText(a, t.sutta.toUpperCase().replace(/^([A-Z]+)/, '$1 '));
    setText($(prefix + '-row'), t.row); setText($(prefix + '-kind'), L().kind[t.kind] || t.kind);
    setText($(prefix + '-pali'), t.pali); setText($(prefix + '-vi'), t.vi);
  }
  // ---- Ba cột (Sư dặn 02/12/2026): cột 2 bản dịch đúng như nguồn, cột 3 bản máy đã rà soát (việc của người góp sức) ----
  // Đoạn có chữ máy sửa: { fx: 'chữ máy sửa', o: 'chữ gốc', t: 'bằng chứng', ma: true }; chữ máy nghi: { fq: 'chữ', t: 'bằng chứng' }.
  // Dựng lại bằng createElement/textContent; không chép HTML.
  const norm = (x) => W.clean(x);
  const segsText = (segs) => segs.map((g) => typeof g === 'string' ? g : g.fx != null ? g.fx : g.fq).join('');
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) setText(e, text); return e; };
  // Đoạn có chữ máy sửa: { fx: 'chữ máy sửa', o: 'chữ gốc', t: 'bằng chứng', ma: true }; chữ máy nghi: { fq: 'chữ', t: 'bằng chứng' }.
  // Dựng lại bằng createElement/textContent; không chép HTML.
  function segsFromNode(p) {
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
    if (p.nodeType === 1 && (p.classList.contains('fx') || p.classList.contains('fq'))) walk({ childNodes: [p] }); else walk(p);
    return out;
  }
  // Một hàng của trang kinh: { label, pali: [{ b, sg: [{ id, text }] }], vi: [{ b, segs }], hasVi }. Số câu lấy đúng span.sg[data-id].
  function rowFromParas(pi, vi) {
    const n = pi.querySelector('.n') || (vi && vi.querySelector('.n'));
    const pali = Array.from(pi.querySelectorAll('.s[data-b]')).map((s) => ({ b: Number(s.dataset.b),
      sg: Array.from(s.querySelectorAll('.sg[data-id]')).map((g) => ({ id: g.dataset.id, text: norm(g.textContent) })) }));
    const groups = [];
    for (const c of vi ? vi.childNodes : []) {
      if (c.nodeType === 1 && c.classList.contains('n')) continue;
      const b = c.nodeType === 1 && c.dataset.b != null ? Number(c.dataset.b) : null;
      const segs = c.nodeType === 3 ? [c.nodeValue] : segsFromNode(c);
      if (segsText(segs).trim()) groups.push({ b, segs });
    }
    return { label: n ? norm(n.textContent) : '—', pali, vi: groups, hasVi: groups.length > 0 };
  }
  const pageCache = new Map();
  async function pageRows(sutta) {
    if (!/^[a-z0-9.\-]+$/.test(sutta)) return null;
    if (pageCache.has(sutta)) return pageCache.get(sutta);
    try {
      const r = await fetch('/dpt/' + sutta + '/', { credentials: 'same-origin' });
      if (!r.ok) return null;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const rows = Array.from(doc.querySelectorAll('.cols > .para.pali')).map((pi) => {
        const vi = pi.nextElementSibling;
        return rowFromParas(pi, vi && vi.getAttribute('lang') === 'vi' ? vi : null);
      });
      pageCache.set(sutta, rows); return rows;
    } catch (e) { return null; }
  }
  // Trang của hàng việc: null khi không đọc được hay trang đã đổi (số hàng, chữ Pāli không còn khớp).
  async function loadPage(t) {
    const rows = await pageRows(t.sutta), row = rows && rows[t.row_no - 1];
    if (!row || (t.row && row.label !== '—' && row.label !== norm(t.row))) return null;
    const pali = norm(row.pali.flatMap((g) => g.sg.map((x) => x.text)).join(' '));
    if (t.pali && pali && norm(t.pali).slice(0, 40) !== pali.slice(0, 40)) return null;
    return { rows, at: t.row_no - 1 };
  }
  const labelOf = (row, b) => W.rangeLabel(row.pali.filter((g) => g.b === b).flatMap((g) => g.sg.map((x) => x.id)));

  // ---- Khoá câu cột 3 (05/12/2026) ----
  // Mô hình: `base` là câu bản máy của hàng việc (máy chủ so với đúng câu này); `groups` là chữ hiển thị theo nhóm câu có số.
  // Chữ trên trang chỉ thay chữ của hàng việc khi là cách viết khác của chính chữ ấy; trang lệch số chữ thì dùng câu của hàng việc.
  function makeModel(pali, base, pageGroups) {
    const parts = W.split(base), baseWords = parts.filter((x, i) => i % 2 === 1);
    const build = (list) => {
      let n = 0;
      return list.map((g) => {
        const text = segsText(g.segs), spans = [];
        let at = 0;
        for (const s of g.segs) { const len = segsText([s]).length; if (typeof s !== 'string') spans.push({ from: at, to: at + len, s }); at += len; }
        let pos = 0;
        const items = text.split(/([\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*)/u).map((x, i) => {
          const from = pos; pos += x.length;
          if (i % 2 === 0) return { sep: x };
          const m = spans.find((p) => p.from < pos && p.to > from);
          return { n: n++, text: x.normalize('NFC'), mark: m ? m.s : null };
        });
        return { label: g.label, b: g.b, items };
      });
    };
    let groups = pageGroups ? build(pageGroups) : [];
    let all = groups.flatMap((g) => g.items.filter((x) => x.n != null));
    if (all.length !== baseWords.length) { groups = build([{ label: '', segs: [base] }]); all = groups[0].items.filter((x) => x.n != null); }
    all.forEach((w, i) => {
      if (w.text !== baseWords[i] && !W.isVariant(baseWords[i], w.text)) { w.text = baseWords[i]; w.mark = null; }
    });
    // Chữ nước ngoài mà cột 1 viết khác, máy chưa nghi (bắt sót) hoặc máy sửa chưa trọn: gạch chấm để người rà xem.
    all.forEach((w) => { w.miss = !(w.mark && (w.mark.fq != null || w.mark.ma)) && W.looksOff(w.text, pali, !!w.mark); });
    return { pali, parts, baseWords, groups, words: all, edits: new Map(), open: new Set() };
  }
  const proposalOf = (m) => m.parts.map((x, i) => {
    if (i % 2 === 0) return x;
    const n = (i - 1) / 2;
    return m.edits.has(n) ? m.edits.get(n) : m.words[n].text;
  }).join('');
  // Cột 2: bản dịch đúng như nguồn; số câu theo bản Pāli.
  function viInto(el, groups) {
    el.replaceChildren();
    groups.forEach((g, i) => {
      if (i) el.append(' ');
      if (g.label) el.append(mk('span', 'tnv-num', g.label), ' ');
      for (const s of g.segs) {
        if (typeof s === 'string') el.append(s);
        else if (s.fq != null) el.append(s.fq);
        else if (s.ma) el.append(s.o);   // lỗi mã: máy sửa luôn, không đánh dấu, không hỏi (Sư dặn 02/12/2026)
        else { const sp = mk('span', 'orig', s.o); if (s.t) sp.title = s.t; el.append(sp); }
      }
    });
  }
  function paliInto(el, row, fallback) {
    el.replaceChildren();
    const list = row ? row.pali.flatMap((g) => g.sg) : [];
    if (!list.length) { setText(el, fallback); return; }
    list.forEach((x, i) => { if (i) el.append(' '); el.append(mk('span', 'tnv-num', x.id), ' ', x.text); });
  }

  // Khung sửa từng chữ, dùng chung cho việc thật, hàng tập và bài thử. Không có ô gõ cả câu.
  function makeEditor(o) {
    let m = null, active = false;
    const shown = (w) => m.edits.has(w.n) ? m.edits.get(w.n) : w.text;
    const marked = (w) => !!(w.mark && w.mark.fq != null);
    function renderCol() {
      const el = o.col(); el.replaceChildren();
      m.groups.forEach((g, i) => {
        if (i) el.append(' ');
        if (g.label) el.append(mk('span', 'tnv-num', g.label), ' ');
        for (const w of g.items) {
          if (w.n == null) { el.append(w.sep); continue; }
          let cls = 'tnv-w';
          if (m.edits.has(w.n)) cls += ' done';
          else if (w.mark && w.mark.fq != null) cls += ' fq';
          else if (w.mark) cls += w.mark.ma ? ' fx ma' : ' fx';
          if (w.miss && !m.edits.has(w.n)) cls += ' miss';
          if (active && (o.quiz ? m.open.has(w.n) : w.n === (m.sel != null ? m.sel : Math.min(...m.open)))) cls += ' open';
          const sp = mk('span', cls, shown(w));
          sp.dataset.w = String(w.n); if (w.mark && w.mark.fx != null) sp.dataset.o = w.mark.o; sp.tabIndex = 0; sp.setAttribute('role', 'button'); sp.setAttribute('aria-label', L().w_aria(shown(w)));
          if (w.mark && w.mark.t) sp.title = w.mark.t; else if (w.miss && !m.edits.has(w.n)) sp.title = L().ed_miss;
          el.append(sp);
        }
      });
    }
    function set(n, value) {
      if (value == null || value === m.words[n].text) m.edits.delete(n); else m.edits.set(n, value);
      render(); o.changed(m);
    }
    // Ghi chữ vào ô "Còn nghi ngờ" của hàng (không chặn việc gửi).
    function noteDoubt(text) {
      const f = $('f-task'); if (!f || !f.dbt_word) return false;
      f.dbt_word.checked = true;
      const t = f.dbt_text, have = t.value.split(/,\s*/).filter(Boolean);
      if (!have.includes(text)) t.value = have.concat(text).join(', ').slice(0, 400);
      const d = f.dbt_word.closest('details'); if (d) d.open = true;
      return true;
    }
    function panel(w) {
      const C = L(), box = mk('div', 'tnv-ed'); box.dataset.w = String(w.n);
      const base = m.baseWords[w.n];
      const h = mk('div', 'tnv-ed-h'); h.append(mk('b', '', C.ed_h(w.text)), infoBtn('ed_word'));
      if (m.edits.has(w.n)) h.append(mk('span', 'tnv-ed-now', '→ ' + m.edits.get(w.n)));
      box.append(h);
      const rev = mk('button', 'btn btn-2 btn-s', C.ed_revert); rev.type = 'button';
      rev.addEventListener('click', () => { if (!marked(w)) { m.open.delete(w.n); m.sel = null; } set(w.n, null); });
      const doubtBtn = (txt) => {
        const b = mk('button', 'btn btn-2 btn-s', C.ed_doubt), done = mk('span', 'tnv-small'); b.type = 'button'; done.hidden = true;
        b.addEventListener('click', () => { if (noteDoubt(txt)) { setText(done, C.ed_doubted); done.hidden = false; } });
        return [b, infoBtn('ed_doubt'), done];
      };
      // Chữ Việt thường: không có chỗ đổi (Sư duyệt mẫu 08/12/2026), chỉ ghi nghi ngờ.
      if (!W.isForeign(base)) {
        const lock = mk('p', 'tnv-ed-err tnv-ed-lock', C.ed_lock), r = mk('div', 'tnv-ed-row');
        lock.append(infoBtn('ed_lock')); r.append(...doubtBtn(base));
        box.append(lock, r);
        return box;
      }
      const cands = W.candidates(base, m.pali, marked(w));
      let pick = m.edits.has(w.n) ? m.edits.get(w.n) : null, typed = null;
      const use = mk('button', 'btn btn-s tnv-use', C.ed_use); use.type = 'button';
      const sync = () => {
        const v = typed || pick; use.disabled = !v;
        box.querySelectorAll('.tnv-cand').forEach((x) => x.setAttribute('aria-pressed', !typed && x.dataset.v === pick ? 'true' : 'false'));
      };
      const lab = mk('div', 'tnv-ed-row');
      lab.append(mk('span', '', cands.length ? C.ed_pick1 : C.ed_none), infoBtn(cands.length ? 'ed_pick' : 'ed_type'));
      box.append(lab);
      if (cands.length) {
        const row = mk('div', 'tnv-ed-row');
        for (const c of cands) {
          const b = mk('button', 'btn btn-2 tnv-cand'); b.type = 'button'; b.lang = 'pi'; b.dataset.v = c.word;
          b.append(mk('span', 'tnv-cand-w', c.word), mk('span', 'tnv-small', C.ed_ev(c.evidence.join(', '))));
          b.addEventListener('click', () => { pick = c.word; typed = null; input.value = ''; verdict.hidden = true; sync(); });
          row.append(b);
        }
        box.append(row);
      }
      // Gõ chữ khác: máy kiểm ngay với Pāli của hàng; hoa, thường theo bản dịch.
      const own = mk('div', 'tnv-ed-row'), label = mk('label', 'tnv-ed-own'), input = mk('input'), verdict = mk('p', 'tnv-ed-err');
      input.type = 'text'; input.maxLength = 60; input.autocomplete = 'off'; input.lang = 'pi'; input.spellcheck = false;
      label.append(mk('span', '', C.ed_type), input);
      verdict.hidden = true; verdict.setAttribute('role', 'status');
      const doubtRow = mk('div', 'tnv-ed-row'); doubtRow.hidden = true; doubtRow.append(...doubtBtn(base));
      const check = () => {
        const v = input.value.normalize('NFC').trim(); typed = null; verdict.hidden = !v; doubtRow.hidden = true;
        if (v) pick = null;   // đang gõ thì chữ gõ thay chữ đã chọn: nút chỉ sáng khi chữ gõ khớp cột 1
        if (v) {
          const r = W.checkTyped(base, v, m.pali);
          verdict.classList.toggle('ok', !r.code);
          if (r.code) { setText(verdict, r.code === 'word_one' ? C.ed_one : C.ed_noev); doubtRow.hidden = false; }
          else { typed = r.word; setText(verdict, C.ed_typed_ok(r.word) + (r.word !== v ? ' · ' + C.ed_nocase + ' ' + r.word : '')); }
        }
        sync();
      };
      input.addEventListener('input', check);
      input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); if (!use.disabled) use.click(); } });
      own.append(label, infoBtn('ed_type'));
      use.addEventListener('click', () => { const v = typed || pick; if (v) set(w.n, v); });
      const act = mk('div', 'tnv-ed-row'); act.append(use, rev, infoBtn('ed_own'));
      box.append(own, verdict, act, doubtRow);
      if (!cands.length) { const d = doubtBtn(base); const r = mk('div', 'tnv-ed-row'); r.append(...d); box.append(r); }
      sync();
      if (!o.quiz && window.dptTuDien && window.dptTuDien.canAdd()) {
        const g = mk('div', 'tnv-ed-row'), b = mk('button', 'tnv-link', C.ed_gop); b.type = 'button';
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const el = o.col().querySelector(`[data-w="${w.n}"]`); if (el) window.dptTuDien.openWord(el, w.text);
        });
        g.append(b, infoBtn('ed_gop')); box.append(g);
      }
      return box;
    }
    function render() {
      renderCol();
      const box = o.box(); box.replaceChildren();
      if (!active) return;
      if (!m.open.size) { box.append(mk('p', 'tnv-small', L().ed_pick)); return; }
      const list = [...m.open].sort((a, b) => a - b);
      (o.quiz ? list : [m.sel != null ? m.sel : list[0]]).forEach((n) => box.append(panel(m.words[n])));
    }
    function setMode(on) {
      active = on;
      if (!m) return;
      if (on) m.words.forEach((w) => { if (marked(w)) m.open.add(w.n); });   // chỉ chữ máy nghi được mở sẵn
      render();
    }
    function openWord(el) {
      if (!m || !el) return;
      const n = Number(el.dataset.w);
      if (o.quiz) o.pick();
      m.open.add(n); m.sel = n; render();
      const p = o.box().querySelector(`.tnv-ed[data-w="${n}"]`); if (p) p.scrollIntoView({ block: 'nearest' });
    }
    const colEl = o.col();
    colEl.addEventListener('click', (ev) => { if (String(window.getSelection()).trim()) return; openWord(ev.target.closest('.tnv-w')); });   // đang bôi đen thì để góp từ điển
    colEl.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList.contains('tnv-w') && !ev.ctrlKey) { ev.preventDefault(); openWord(ev.target); }
    });
    return { load(model, on) { m = model; setMode(on); if (!on) render(); }, setMode, model: () => m };
  }

  // Câu lệch chỗ: chọn câu Việt rồi bấm số câu Pāli (hàng trước, hàng này, hàng sau), hoặc "thiếu câu". Không gõ gì.
  const mis = { page: null, vb: null, ids: [], missing: null };
  function misReset(page) {
    mis.page = page; mis.ids = []; mis.missing = null;
    const row = page && page.rows[page.at];
    mis.vb = row && row.vi.length === 1 ? row.vi[0].b : null;
    misRender();
  }
  const misOwn = () => mis.page && mis.vb != null ? mis.page.rows[mis.page.at].pali.filter((g) => g.b === mis.vb).flatMap((g) => g.sg.map((x) => x.id)) : [];
  function misBody() {
    if (mis.missing) return { kieu: mis.missing };
    const own = misOwn();
    if (mis.vb == null || !mis.ids.length || (mis.ids.length === own.length && mis.ids.every((i) => own.includes(i)))) return null;
    return { kieu: 'so', vi_b: mis.vb, pali_ids: mis.ids.slice() };
  }
  function toggleBtn(cls, text, on, fn) {
    const b = mk('button', cls, text); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', () => { fn(); misRender(); misChanged(); }); return b;
  }
  function misRender() {
    const C = L(), sen = $('mis-sentences'), num = $('mis-numbers'), peek = $('mis-peek');
    sen.replaceChildren(); num.replaceChildren(); peek.replaceChildren(); peek.hidden = true;
    document.querySelectorAll('[data-missing]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.missing === mis.missing ? 'true' : 'false'));
    if (!mis.page) { num.append(mk('p', 'tnv-small', C.mis_none)); return; }
    const row = mis.page.rows[mis.page.at];
    sen.closest('fieldset').hidden = row.vi.filter((g) => g.b != null).length < 2;
    for (const g of row.vi) {
      if (g.b == null) continue;
      const text = norm(segsText(g.segs)).split(' ');
      sen.append(toggleBtn('tnv-num-btn', `${labelOf(row, g.b)} · ${text.slice(0, 6).join(' ')}${text.length > 6 ? '…' : ''}`, mis.vb === g.b,
        () => { mis.vb = g.b; mis.missing = null; }));
    }
    const seen = new Map();
    for (const nb of W.neighborRows(mis.page.rows, mis.page.at)) {
      const list = mis.page.rows[nb.at].pali.flatMap((g) => g.sg); if (!list.length) continue;
      if (!seen.has(nb.rel)) { const line = mk('div', 'tnv-num-row'); line.append(mk('span', 'tnv-small', C.rel[nb.rel])); seen.set(nb.rel, line); num.append(line); }
      for (const x of list) {
        const b = toggleBtn('tnv-num-btn', x.id, mis.ids.includes(x.id), () => {
          mis.ids = mis.ids.includes(x.id) ? mis.ids.filter((i) => i !== x.id) : mis.ids.concat(x.id).slice(-12); mis.missing = null;
        });
        b.title = x.text; seen.get(nb.rel).append(b);
        // Xem lại chữ Pāli của số đã chọn (điện thoại không rê chuột được)
        if (mis.ids.includes(x.id)) { peek.append(mk('span', 'tnv-num', x.id), ' ' + x.text + ' '); peek.hidden = false; }
      }
    }
  }
  document.querySelectorAll('[data-missing]').forEach((b) => b.addEventListener('click', () => {
    mis.missing = mis.missing === b.dataset.missing ? null : b.dataset.missing; if (mis.missing) mis.ids = [];
    misRender(); misChanged();
  }));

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
  // Điền ba cột; `page` có số câu theo trang kinh, không có thì hiện chữ của hàng việc.
  function fillCols(t, page, keepMode) {
    const row = page && page.rows[page.at];
    const groups = row && row.vi.length ? row.vi.map((g) => ({ b: g.b, segs: g.segs, label: g.b == null ? '' : labelOf(row, g.b) })) : null;
    paliInto($('t-pali'), row, t.pali);
    viInto($('t-vi'), groups || [{ label: '', segs: [norm(t.vi)] }]);
    const pali = row ? row.pali.flatMap((g) => g.sg.map((x) => x.text)).join(' ') : t.pali;
    ed.load(makeModel(pali, norm(t.vi), groups), !!keepMode);
    markCounts($('t-c3'), $('t-cnt'));
    misReset(page);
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
  // Mỗi hàng tập là một "trang" nhỏ cùng cấu trúc với trang kinh: số câu đúng như trang /dpt/mn10/.
  const pRow = (label, sg, segs, b) => ({ label, pali: [{ b, sg: sg.map(([id, text]) => ({ id, text })) }], vi: segs ? [{ b, segs }] : [], hasVi: !!segs });
  const P1 = pRow('1.2', [['1.2', 'ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo.']],
    ['Một thời Thế Tôn ở xứ Kuru (Câu-lâu), ', { fq: 'Kammasadhamma', t: 'Máy nghi chữ Pāli thiếu dấu. Đối chiếu cột 1 (kammāsadhammaṁ). Chưa sửa.' }, ' (kiềm-ma sắt đàm) là đô thị của xứ Kuru.'], 2);
  const P2 = pRow('8.1', [['8.1', 'Puna caparaṁ, bhikkhave, bhikkhu abhikkante paṭikkante sampajānakārī hoti, ālokite vilokite sampajānakārī hoti, samiñjite pasārite sampajānakārī hoti, saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti, asite pīte khāyite sāyite sampajānakārī hoti, uccārapassāvakamme sampajānakārī hoti, gate ṭhite nisinne sutte jāgarite bhāsite tuṇhībhāve sampajānakārī hoti.']],
    ['Lại nữa, này các Tỷ-kheo, Tỷ-kheo, khi bước tới bước lui, biết rõ việc mình đang làm; khi ngó tới ngó lui, biết rõ việc mình đang làm; khi co tay, khi duỗi tay, biết rõ việc mình đang làm; khi mang áo ', { fq: 'Sanghati', t: T_SG }, ' (Tăng già lê), mang bát, mang y, biết rõ việc mình đang làm; khi ăn, uống, nhai, nếm, biết rõ việc mình đang làm; khi đại tiện, tiểu tiện, biết rõ việc mình đang làm; khi đi, đứng, ngồi, ngủ, thức, nói, im lặng, biết rõ việc mình đang làm.'], 20);
  const P3_PREV = pRow('46.23–47.6', [['46.23', 'diṭṭheva dhamme aññā sati vā upādisese anāgāmitāti.'], ['47.1', '‘Ekāyano ayaṁ, bhikkhave, maggo …’ti.'], ['47.2', 'Iti yaṁ taṁ vuttaṁ, idametaṁ paṭicca vuttan”ti.'], ['47.3', 'Idamavoca bhagavā.'], ['47.4', 'Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.'], ['47.5', 'Satipaṭṭhānasuttaṁ niṭṭhitaṁ dasamaṁ.'], ['47.6', 'Mūlapariyāyavaggo niṭṭhito paṭhamo.']], ['…'], 128);
  const P3_TITLE = pRow('48.0', [['48.0', 'Tassuddānaṁ']], null, 129);
  const P3 = pRow('48.1–48.4', [['48.1', 'Mūlasusaṁvaradhammadāyādā,'], ['48.2', 'Bheravānaṅgaṇākaṅkheyyavatthaṁ;'], ['48.3', 'Sallekhasammādiṭṭhisatipaṭṭhaṁ,'], ['48.4', 'Vaggavaro asamo susamatto.']],
    ['Các Tỷ-kheo ấy hoan hỷ, tín thọ lời dạy của Thế Tôn.'], 130);
  const PRACTICE = [
    { sutta: 'mn10', row: '1.2', page: { rows: [P1], at: 0 },
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Kammāsadhamma/.test(x) && !/Kammasadhamma/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Tên Pāli trong bản dịch mất dấu; đối chiếu cột 1 (kammāsadhammaṁ) thì viết là "Kammāsadhamma". Chỉ đổi tên ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (kammāsadhammaṁ) thì "Kammasadhamma" viết là "Kammāsadhamma".',
              no_keep: 'Chưa đúng. Cột 3 còn chữ máy nghi mà chưa sửa (gạch sóng đỏ): "Kammasadhamma". Đối chiếu cột 1 (kammāsadhammaṁ), đổi chữ ấy ở khung bên dưới.',
              no_fix: 'Chữ "Kammasadhamma" chưa đổi: bấm gợi ý lấy từ cột 1, hoặc nhập "Kammāsadhamma" (có ā) rồi bấm "Dùng chữ này".' },
        en: { ok: 'Correct. The Pāli name lost its marks; column 1 (kammāsadhammaṁ) gives "Kammāsadhamma". Only that name changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (kammāsadhammaṁ) gives "Kammāsadhamma" for "Kammasadhamma".',
              no_keep: 'Not yet. Column 3 still has a word the machine doubts (red wavy line): "Kammasadhamma". Check column 1 (kammāsadhammaṁ), and change that word in the box below.',
              no_fix: '"Kammasadhamma" is not changed yet: tap the suggestion from column 1, or type "Kammāsadhamma" (with ā) and tap "Use".' } } },
    { sutta: 'mn10', row: '8.1', page: { rows: [P2], at: 0 },
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Saṅghāṭi/.test(x) && !/Sanghati/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Tên Pāli trong bản dịch thiếu dấu; đối chiếu cột 1 (saṅghāṭi…) thì viết là "Saṅghāṭi". Chỉ đổi tên ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (saṅghāṭi…) thì "Sanghati" viết là "Saṅghāṭi".',
              no_keep: 'Chưa đúng. Cột 3 còn chữ máy nghi mà chưa sửa (gạch sóng đỏ): "Sanghati". Đối chiếu cột 1 (saṅghāṭi…), đổi chữ ấy ở khung bên dưới.',
              no_fix: 'Chữ "Sanghati" chưa đổi: bấm gợi ý lấy từ cột 1, hoặc nhập "Saṅghāṭi" (có ṅ, ā, ṭ) rồi bấm "Dùng chữ này".' },
        en: { ok: 'Correct. The Pāli name lacks its diacritics; column 1 (saṅghāṭi…) gives "Saṅghāṭi". Only that name changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (saṅghāṭi…) gives "Saṅghāṭi" for "Sanghati".',
              no_keep: 'Not yet. Column 3 still has a word the machine doubts (red wavy line): "Sanghati". Check column 1 (saṅghāṭi…), and change that word in the box below.',
              no_fix: '"Sanghati" is not changed yet: tap the suggestion from column 1, or type "Saṅghāṭi" (with ṅ, ā, ṭ) and tap "Use".' } } },
    { sutta: 'mn10', row: '48.1–48.4', page: { rows: [P3_PREV, P3_TITLE, P3], at: 2 },
      check: (d, prop, m) => d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : d === 'lech' ? (m && m.pali_ids && m.pali_ids.includes('47.4') ? 'ok' : 'no_number') : 'no_change',
      fb: {
        vi: { ok: 'Đúng. Câu Việt này dịch câu số 47.4, "Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandun", ở hàng trên. Pāli hàng này là kệ tóm tắt cuối phẩm, bản dịch không có. Không đổi chữ nào của câu dịch.',
              ok_skip: 'Cũng đúng cách: không chắc thì để người khác xem. Ở đây câu Việt thuộc số 47.4; Pāli hàng này là kệ tóm tắt, bản dịch không có.',
              no_number: 'Giờ bấm số của câu Pāli mà câu Việt dịch: tìm câu "Attamanā te bhikkhū…" (các Tỷ-kheo hoan hỷ) ở hàng trước.',
              no_change: 'Chưa đúng. Câu Việt này thuộc hàng trên, nên bấm số ở mục "Câu lệch chỗ?". Không đổi chữ cột 3 cho việc ấy.',
              no_keep: 'Chưa đúng. Pāli hàng này là kệ tóm tắt tên các kinh (Mūlapariyāya, Sabbāsava…), còn câu Việt là "các Tỷ-kheo hoan hỷ…", thuộc hàng trên. Câu Việt lệch hàng.' },
        en: { ok: 'Correct. This Vietnamese translates number 47.4, "Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandun", on the row above. The Pāli here is the closing summary verse, which the translation leaves out. No word of the translation changes.',
              ok_skip: 'Also right: when unsure, leave it for someone else. The Vietnamese belongs to number 47.4; this Pāli is the summary verse.',
              no_number: 'Now tap the number of the Pāli sentence it translates: look for "Attamanā te bhikkhū…" (the monks rejoiced) in the previous row.',
              no_change: 'Not yet. This Vietnamese sentence belongs to the row above, so tap the number under "Misplaced sentence?". Do not change words in column 3 for that.',
              no_keep: 'Not yet. This Pāli is a verse listing sutta names (Mūlapariyāya, Sabbāsava…), but the Vietnamese says "the monks rejoiced…", which belongs to the row above.' } } },
  ];
  PRACTICE.forEach((r) => {
    const row = r.page.rows[r.page.at];
    r.pali = row.pali.flatMap((g) => g.sg.map((x) => x.text)).join(' ');
    r.vi = row.vi.map((g) => segsText(g.segs)).join(' ');
  });
  const practiceDone = () => { try { return localStorage.getItem('dpt-practice') === 'done'; } catch (e) { return true; } };
  let prIdx = practiceDone() ? -1 : 0, prPassed = false;
  function showPractice() {
    const P = L().pr, r = PRACTICE[prIdx];
    current = Object.assign({ practice: true, note: P.why[prIdx] }, r);
    fillPair('t', current); fillCols(current, r.page); setText($('t-kind'), P.tag); setText($('t-note'), current.note); show('t-why');
    setText($('pr-count'), P.count(prIdx + 1, PRACTICE.length)); setText($('pr-task'), P.task[prIdx]);
    const ol = $('pr-steps'); ol.replaceChildren();
    P.steps.forEach((t, i) => { const li = document.createElement('li'); li.className = i < prIdx ? 'done' : i === prIdx ? 'on' : ''; setText(li, (i < prIdx ? '✓ ' : '') + t); ol.append(li); });
    const f = $('f-task'); f.reset(); f.noValidate = true; ed.setMode(true); show('pr-fb', false); show('note-wrap', false); show('t-agree'); showSum();
    prPassed = false; setText($('t-send'), P.check); $('t-send').disabled = true; show('skip');
    show('practice'); show('practice-again', false); show('cur', false); $('guide').open = true; show('task');
  }
  function practiceAnswer(decision) {
    const r = PRACTICE[prIdx], f = $('f-task'), res = decision === 'lech' && prIdx < 2 ? 'no_lech' : r.check(decision, proposalOf(ed.model()), misBody()), lg = lang === 'en' ? 'en' : 'vi';
    const box = $('pr-fb'); prPassed = res.startsWith('ok');
    box.className = 'tnv-fb ' + (prPassed ? 'ok' : 'no'); setText(box, res === 'no_lech' ? L().lech_no : r.fb[lg][res]); show('pr-fb');
    if (prPassed) { const P = L().pr; setText($('t-send'), prIdx === PRACTICE.length - 1 ? P.go : P.next); $('t-send').disabled = false; show('skip', false); show('t-agree', false); }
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
  // Người chưa đăng nhập bấm từ trang kinh: nhớ mã bài trong thẻ trình duyệt này (đăng nhập qua hãng làm mất ?bai=),
  // áp một lần khi đã được rà kinh.
  const baiFromUrl = new URLSearchParams(location.search).get('bai');
  let askBai = baiFromUrl;
  try {
    if (baiFromUrl) sessionStorage.setItem('dpt-bai', baiFromUrl.slice(0, 20));
    else askBai = sessionStorage.getItem('dpt-bai');
  } catch (e) {}
  if (baiFromUrl) history.replaceState(null, '', location.pathname + location.hash);

  async function loadTask() {
    loadStats(); loadProgress();
    if (prIdx >= 0) return showPractice();
    show('practice-again', true); $('guide').open = false;
    show('task', false); show('task-empty', false);
    try {
      const d = await api('/tasks/next', { skip: skipped.slice(-50) });
      current = d.task;
      if (!current) return show('task-empty');
      fillPair('t', current); setText($('t-note'), current.note); show('t-why', !!current.note);
      // Chờ trang kinh rồi mới cho bấm chữ, để không mất chữ đã đổi.
      const t0 = current, page = await loadPage(t0);
      if (current !== t0) return;
      fillCols(t0, page);
      const f = $('f-task'); f.reset(); ed.setMode(true); show('t-agree'); sync(); show('task'); gyReset();
    } catch (e) {
      if (e.message === 'quiz_required') { const i = await api('/me'); me = i.user; markAuth(me); return render(); }
      say(errText(e.message), e.message !== 'daily_cap');
    }
  }
  // Chọn "Sửa bản máy": mở sẵn chữ máy nghi ở cột 3; câu còn lại khoá. Danh sách chữ đã đổi hiện bên dưới.
  const ed = makeEditor({ col: () => $('t-c3'), box: () => $('editors'), quiz: false, pick: () => {},
    changed: () => { if (ed.model().edits.size && (mis.ids.length || mis.missing)) { mis.ids = []; mis.missing = null; misRender(); } sync(); } });
  // Quyết định suy ra từ việc đã bấm (bản mẫu 05/12/2026): chọn số Pāli là "lệch", đổi chữ là "sửa".
  const decisionNow = () => misBody() ? 'lech' : ed.model() && ed.model().edits.size ? 'change' : '';
  function setDecision(v) { $('f-task').querySelectorAll('input[name=decision]').forEach((r) => { r.checked = r.value === v; }); }
  // Hỏi lại một lần trước khi gửi (Sư duyệt 05/12/2026): armed = {v, at} khi đang chờ bấm lần nữa
  let armed = null;
  function disarm() { armed = null; setText($('t-agree'), L().keep); $('t-sum').classList.remove('ask'); }
  function arm(v) {
    armed = { v, at: Date.now() };
    const C = L(), m = ed.model(), body = misBody(), box = $('t-sum');
    const doubt = m.words.filter((w) => w.mark && w.mark.fq != null).map((w) => w.text).join(', ');
    const rest = m.words.filter((w) => (w.miss || (w.mark && w.mark.fq != null)) && !m.edits.has(w.n)).map((w) => w.text).join(', ');
    const text = v === 'keep' ? C.ask_keep(doubt) + (m.words.some((w) => w.miss) ? C.ask_rest(m.words.filter((w) => w.miss).map((w) => w.text).join(', ')) : '')
      : v === 'lech' ? C.ask_mis(current.row, body.pali_ids ? body.pali_ids.join(', ') : C['kieu_' + body.kieu + '_l'])
      : C.ask_change([...m.edits].map(([n, to]) => m.words[n].text + ' → ' + to).join(', ')) + (rest ? C.ask_rest(rest) : '');
    setText(box, text); box.classList.add('ask'); setText($(v === 'keep' ? 't-agree' : 't-send'), C.again);
  }
  function sync() {
    if (!current || !ed.model()) return;
    disarm();
    const v = decisionNow(); setDecision(v);
    if (current.practice) { prPassed = false; show('pr-fb', false); setText($('t-send'), L().pr.check); show('skip'); show('t-agree'); }
    else setText($('t-send'), v === 'lech' ? L().lech_submit : L().submit);
    $('t-send').disabled = !v;
    show('note-wrap', !current.practice);
    showSum(); showDiff(); gyRender();
  }
  function showSum() {
    const m = ed.model(), body = misBody(), C = L(), parts = [];
    if (body) parts.push(current.row + ' → ' + (body.pali_ids ? body.pali_ids.join(', ') : C['kieu_' + body.kieu + '_l']));
    else if (m.edits.size) parts.push(current.row + ' · ' + C.changed + ' ' + [...m.edits].map(([n, to]) => m.words[n].text + ' → ' + to).join(', '));
    setText($('t-sum'), parts.join(' · ') || C.nothing);
  }
  function misChanged() {
    const m = ed.model();
    if ((mis.ids.length || mis.missing) && m.edits.size) { m.edits.clear(); ed.setMode(true); }
    sync();
  }
  function showDiff() { show('t-diff', false); }
  // "Đồng ý bản máy": gửi ngay, không đổi chữ nào
  $('t-agree').addEventListener('click', () => {
    if (!current) return;
    if (current.practice) { practiceAnswer('keep'); return; }
    if (ed.model().edits.size || mis.ids.length || mis.missing) { ed.model().edits.clear(); mis.ids = []; mis.missing = null; misRender(); ed.setMode(true); }
    setDecision('keep');
    if (!armed || armed.v !== 'keep') { sync(); setDecision('keep'); arm('keep'); return; }
    $('t-send').disabled = false; $('f-task').requestSubmit();
  });
  document.addEventListener('keydown', (ev) => {
    if ($('v-work').hidden || $('task').hidden) return;
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !$('t-send').disabled) { ev.preventDefault(); $('f-task').requestSubmit(); }
  });
  $('f-task').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (!current || $('t-send').disabled) return;
    if (current.practice) { if (prPassed) practiceNext(); else practiceAnswer(f.decision.value); return; }
    const v = f.decision.value;
    if (!armed || armed.v !== v) { arm(v); return; }
    if (Date.now() - armed.at < 600) return;   // bấm đúp không tính là xác nhận
    armed = null;
    try {
      if (f.decision.value === 'lech') {
        await api(`/tasks/${current.id}/ghep-loi`, misBody());
        say(L().lech_done); loadTask(); return;
      }
      // Ghi chú thừa chữ / thiếu ý đi cùng ô ghi chú sẵn có (không đổi máy chủ). Nhãn viết tiếng Việt để người kiểm đọc.
      const mm = [f.mm_thua.checked && 'Thừa chữ', f.mm_thieu.checked && 'Thiếu ý'].filter(Boolean).join(', '), mt = f.mm_text.value.trim();
      const note = [f.note.value.trim(), (mm || mt) && `[Chưa khớp Pāli${mm ? ': ' + mm : ''}] ${mt}`.trim()].filter(Boolean).join('\n');
      const why = ['word', 'split', 'source', 'other'].filter(k => f['dbt_' + k] && f['dbt_' + k].checked), dtxt = f.dbt_text ? f.dbt_text.value.trim() : '';
      await api(`/tasks/${current.id}/submit`, { decision: f.decision.value, proposal: f.decision.value === 'change' ? proposalOf(ed.model()) : null, note, doubt: (why.length || dtxt) ? { why, note: dtxt } : undefined });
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

  // ---- Góp ý cho máy (Sư duyệt mẫu 08/12/2026) ----
  // Gửi riêng, không đổi gì ở hàng đang làm; lưu kèm hàng và chữ đang xem khi người góp để dấu "kèm". Chỉ hàng việc thật (không phải hàng tập).
  function gyContext() {
    const m = ed.model(); if (!m) return { word: '', marked: [], edits: [] };
    const open = m.sel != null ? m.words[m.sel] : null;
    return { word: open ? open.text : '', marked: m.words.filter((w) => w.mark && w.mark.fq != null).map((w) => w.text),
      edits: [...m.edits].map(([n, to]) => ({ from: m.words[n].text, to })) };
  }
  function gyRender() {
    const box = $('gy'); if (!box) return;
    box.hidden = !current || !!current.practice;
    if (box.hidden) return;
    const C = L(), c = gyContext(), at = $('gy-att');
    const parts = [current.sutta.toUpperCase().replace(/^([A-Z]+)/, '$1 ') + ' · ' + current.row];
    if (c.word) parts.push(C.gy_att_word(c.word));
    if (c.marked.length) parts.push(C.gy_att_marked(c.marked.join(', ')));
    if (c.edits.length) parts.push(C.gy_att_edit(c.edits.map((e) => e.from + ' → ' + e.to).join(', ')));
    setText(at, C.gy_att_h + ' ' + parts.join(' · ')); at.hidden = !$('gy-attach').checked;
    $('gy-note').placeholder = C.gy_ph;
  }
  function gySync() {
    const k = document.querySelector('input[name=gy_kind]:checked');
    $('gy-send').disabled = !(k && $('gy-note').value.trim().length >= 3);
  }
  function gyReset() {
    $('gy-note').value = ''; document.querySelectorAll('input[name=gy_kind]').forEach((r) => { r.checked = false; });
    $('gy-attach').checked = true; show('gy-done', false); $('gy-body').hidden = true;
    $('gy-toggle').setAttribute('aria-expanded', 'false'); setText($('gy-toggle'), L().gy_open); gySync(); gyRender();
  }
  $('gy-toggle').addEventListener('click', () => {
    const open = $('gy-body').hidden; $('gy-body').hidden = !open;
    $('gy-toggle').setAttribute('aria-expanded', String(open)); setText($('gy-toggle'), open ? L().gy_close : L().gy_open); gyRender();
  });
  $('gy-attach').addEventListener('change', gyRender);
  $('gy-note').addEventListener('input', gySync);
  document.querySelectorAll('input[name=gy_kind]').forEach((r) => r.addEventListener('change', gySync));
  $('gy-note').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) ev.stopPropagation(); });   // Ctrl+Enter ở đây không gửi việc
  $('gy-send').addEventListener('click', async () => {
    const k = document.querySelector('input[name=gy_kind]:checked'); if (!current || !k) return;
    const attach = $('gy-attach').checked;
    try {
      await api('/gop-y', { task_id: current.id, kind: k.value, note: $('gy-note').value.trim(), attach, ctx: attach ? gyContext() : undefined });
      $('gy-note').value = ''; document.querySelectorAll('input[name=gy_kind]').forEach((r) => { r.checked = false; }); gySync();
      setText($('gy-done'), L().gy_done); show('gy-done');
    } catch (e) { say(errText(e.message), true); }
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
      show('r-proposal-wrap', !!currentReview.proposal); reviewProposal($('r-proposal'), currentReview.task.vi, currentReview.proposal, currentReview.task.pali);
      show('r-note-wrap', !!currentReview.note); setText($('r-note'), currentReview.note);
      $('f-review').reset(); show('rev');
    } catch (e) { say(errText(e.message), true); }
  }
  function reviewProposal(el, base, proposal, pali) {
    el.replaceChildren();
    if (!proposal) return;
    const c = W.checkProposal(base, proposal);
    if (!c.ok) { el.append(proposal); return; }
    c.changes.forEach((x, i) => {
      if (i) el.append('; ');
      el.append(mk('del', '', x.from), ' → ', mk('ins', '', x.to));
      // Chứng cứ cho người kiểm: dạng Pāli trong cột 1 mà chữ mới lấy từ đó.
      const ev = pali ? W.evidenceFor(x.to, pali) : [];
      el.append(mk('span', 'tnv-small tnv-ev', ev.length ? ' ← ' + ev.join(', ') + ' (cột 1)' : ' ← ?'));
    });
    el.append(mk('div', 'tnv-small', c.proposal));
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
  // ---- Đoạn ghép lệch do người góp sức báo (Sư duyệt mẫu 04/12/2026) ----
  async function loadGhep() {
    let d; try { d = await api('/admin/ghep-loi', {}); } catch (e) { return; }
    setText($('cnt-ghep'), d.cho ? String(d.cho) : '');
    const tb = $('adm-ghep'); tb.replaceChildren();
    if (!(d.items||[]).length) { const tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = 6; setText(td, L().none); tr.append(td); tb.append(tr); return; }
    for (const it of (d.items||[])) {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td'); setText(td1, code(it.sutta) + ' · ' + it.row);
      const r0 = it.reports[0], td2 = document.createElement('td'); setText(td2, (L().kieu || {})[r0.kieu] || r0.kieu);
      for (const r of it.reports) if (r.pali_ids) td2.append(mk('div', 'tnv-small', `${r.vi_ids || '—'} → ${r.pali_ids.replace(/,/g, ', ')}`));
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
  // Quản trị: góp ý cho máy (không tên người, không email). Chữ đưa vào trang bằng textContent; CSV chặn ô bắt đầu bằng = + - @.
  let gyItems = [];
  const gyWhere = (r) => [r.sutta ? r.sutta.toUpperCase().replace(/^([A-Z]+)/, '$1 ') + (r.row_label ? ' · ' + r.row_label : '') : '—',
    r.ctx && r.ctx.word ? '"' + r.ctx.word + '"' : '', r.ctx && r.ctx.edits && r.ctx.edits.length ? r.ctx.edits.map((e) => e.from + ' → ' + e.to).join(', ') : ''].filter(Boolean).join(' · ');
  function gyTable() {
    const k = $('adm-gy-kind').value, tb = $('adm-gy'); tb.replaceChildren();
    for (const r of gyItems.filter((x) => !k || x.kind === k)) {
      const tr = document.createElement('tr'), td = () => document.createElement('td');
      const a = td(), b = td(), c = td(), d = td();
      setText(a, L()['gy_k_' + r.kind] || r.kind); setText(b, gyWhere(r)); setText(c, r.note); setText(d, new Date(r.created_at).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB'));
      tr.append(a, b, c, d); tb.append(tr);
    }
  }
  async function loadGy() {
    let d; try { d = await api('/admin/algo-feedback', {}); } catch (e) { return; }
    gyItems = d.items || [];
    const sel = $('adm-gy-kind'), keep = sel.value; sel.replaceChildren();
    const o0 = document.createElement('option'); o0.value = ''; setText(o0, L().gy_all); sel.append(o0);
    for (const k of ['nghi_nham', 'bo_sot', 'goi_y_sai', 'kho_dung', 'khac']) { const o = document.createElement('option'); o.value = k; setText(o, `${L()['gy_k_' + k]} (${(d.by_kind || {})[k] || 0})`); sel.append(o); }
    sel.value = keep; gyTable();
  }
  $('adm-gy-kind').addEventListener('change', gyTable);
  $('adm-gy-csv').addEventListener('click', () => {
    const cell = (x) => { let v = String(x == null ? '' : x).replace(/\r?\n/g, ' '); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const rows = [['kind', 'sutta', 'row', 'open_word', 'marked', 'edits', 'note', 'date']].concat(gyItems.map((r) => [r.kind, r.sutta, r.row_label, r.ctx && r.ctx.word,
      r.ctx && r.ctx.marked && r.ctx.marked.join('; '), r.ctx && r.ctx.edits && r.ctx.edits.map((e) => e.from + '>' + e.to).join('; '), r.note, new Date(r.created_at).toISOString().slice(0, 10)]));
    const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gop-y-cho-may.csv'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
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
    loadGhep(); loadGy();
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
  window.dptTnv = { api, demo: DEMO, code, title: suttaTitle, me: () => me, current: () => current, lang: () => lang, say, errText, reloadAdmin: () => loadAdmin(),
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
    [['khach', vi ? 'Khách' : 'Guest'], ['tnv', vi ? 'Người góp sức' : 'Contributor'], ['quantri', vi ? 'Quản trị' : 'Admin']].forEach(([k, t], i) => {
      if (i) bar.append(' · ');
      const a = document.createElement('a'); a.href = '?xem=' + k; setText(a, t);
      if (demoState.who === k) a.setAttribute('aria-current', 'true');
      bar.append(a);
    });
    const h = document.querySelector('h1.title'); h.parentNode.insertBefore(bar, h);
  }
  start();
})();
