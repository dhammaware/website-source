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
      page_title: 'Góp sức rà soát · DhammaPāṭha',
      page_desc: 'Cùng rà soát chữ trong bản dịch kinh của Hòa thượng Thích Minh Châu. Đăng nhập một chạm, làm quen ba hàng mẫu rồi nhận từng việc nhỏ.',
      guide: 'Cách tham gia rà soát, từng bước', back: 'Mục lục', logout: 'Đăng xuất', signed_out: 'Đã đăng xuất khỏi máy này.', title: 'Người rà soát DhammaPāṭha', policy: 'Bảo mật & Điều khoản',
      entry_h: 'Tham gia hoặc đăng nhập', entry_p: 'Xin mời chọn một nút dưới đây. Không cần mật khẩu.',
      consent_a: 'Khi tiếp tục đăng nhập, quý vị đồng ý với', consent_link: 'Điều khoản & Chính sách', consent_name: 'Khi bấm Bắt đầu, quý vị đồng ý với', consent_name_b: 'và đồng ý tên trên hiện công khai.',
      entry_new: 'Với người mới, sau khi vào có ba hàng mẫu để làm quen, không chấm điểm, rồi đến hàng thật.',
      email_door: 'Không dùng các tài khoản trên? Vào bằng Email', email_remind: 'Nếu trước đây quý vị đã vào bằng Google, Yahoo hay Facebook, xin bấm lại đúng nút ấy, để công việc đã làm vẫn ở cùng một tài khoản.',
      name_h: 'Quý vị muốn dùng tên (hoặc pháp danh) nào để ghi nhận chỗ sửa?', name_public: 'Tên này sẽ hiện công khai cùng những chỗ sửa được chấp nhận. Quý vị giữ tên gợi ý cũng được.',
      name_suggest: (n) => `Thiện hữu ${n}`, name_expired: 'Màn chọn tên đã để hơi lâu nên đã hết hạn. Xin quý vị bấm lại nút đăng nhập giúp.',
      inapp_h: 'Trang đang mở bên trong một ứng dụng (Zalo, Facebook, Messenger) nên có thể chưa đăng nhập được, không phải do quý vị. Xin làm hai bước sau:', inapp_1: 'Bấm dấu ba chấm ⋯ ở góc trên.', inapp_2: 'Rồi chọn “Mở bằng trình duyệt” (Chrome hoặc Safari).',
      loading: 'Trang đang tải, xin quý vị chờ một chút…', retry: 'Thử lại', boot_fail: (why, code, again) => `${['Trang chưa tải xong.', why, again ? 'Xin bấm “Thử lại” giúp.' : ''].filter(Boolean).join(' ')} (mã: ${code})`, boot_slow: 'Máy chủ đang trả lời chậm hoặc đường truyền chưa ổn.', boot_net: 'Chưa nối được tới máy chủ, có thể do đường truyền.', boot_server: 'Máy chủ đang gặp trục trặc, không phải do quý vị.',
      or_email: 'hoặc dùng email', with_p: (p) => `Tiếp tục với ${p}`,
      email: 'Email', send_link: 'Gửi liên kết qua email',
      no_invite: 'Chưa có lời mời? Hiện DhammaPāṭha nhận người góp sức qua lời mời. Khi mở đăng ký, trang này sẽ có ô đăng ký.',
      reg_h: 'Nhận lời mời', reg_h_self: 'Vào việc',
      name: 'Tên hiển thị',
      name_hint: 'Pháp danh hoặc biệt danh đều được. Không dùng email hay số điện thoại.',
      email_hint: 'Email chỉ dùng để gửi link đăng nhập, không hiện ở đâu.',
      ack: 'Tôi biết tên hiển thị sẽ hiện công khai cùng các bản sửa được giữ lại.',
      reg_btn: 'Nhận lời mời', reg_btn_self: 'Đăng ký', invited_by: 'Lời mời của: ',
      welcome_h: 'Làm quen', work_h: 'Việc cần làm', no_task: 'Hiện chưa có việc nào cho quý vị. Xin cảm ơn.', row: 'hàng',
      viet: 'Việt · bản dịch Hòa thượng Thích Minh Châu', decide: 'Bản máy ở cột 3 đã đúng chưa?', keep_s: 'Cột 3 không còn lỗi chữ, đúng hàng', change_s: 'Chỉ đổi từng chữ trong câu cột 3',
      c1_h: 'Cột 1 · Pāli', c2_h: 'Cột 2 · bản dịch HT Thích Minh Châu', c3_h: 'Cột 3 · bản máy',
      tg1: 'Đối chiếu · chỉ đọc', tg2: 'Bản gốc · chỉ đọc', tg3: '✎ Việc cần làm', noedit: 'Không sửa',
      lg_h: 'Chú giải màu', lg_r: '⚠ gạch sóng đỏ', lg_r_s: 'nghi lỗi, cần xem', lg_y: 'nền vàng', lg_y_s: 'lưu ý, giữ nguyên', lg_g: '✓ nền xanh', lg_g_s: 'máy đã sửa',
      cnt_r: 'nghi lỗi', cnt_y: 'lưu ý', cnt_g: 'máy đã sửa', cnt_none: 'Máy không đánh dấu chữ nào',
      guide_h: 'Cách làm', pr_again: 'Làm lại hàng tập', pr_note: 'Hàng tập không gửi lên kho, không tính vào số liệu.', guide_sub: 'Mỗi cột có màu riêng; chú giải màu ở ngay trên khung việc', g_scope: 'Không đổi lời dịch của Hòa thượng. Cột 1 chỉ để đối chiếu; việc của quý vị ở cột 3.', g1_h: 'Xem chữ máy nghi', g2_h: 'Đối chiếu cột 1', g3_h: 'Đổi chữ, hoặc đồng ý',
      g1: 'Cột 3 là bản máy đã rà soát, câu đã khoá. Chữ máy nghi gạch sóng đỏ. Máy bỏ sót thì bấm vào chữ ấy.',
      g2: 'Khung dưới hai cột để sẵn chữ lấy từ cột 1. Chưa đúng thì quý vị gõ vào ô "Gõ chữ khác", rồi bấm "Dùng chữ này".',
      g3: 'Đổi chữ rồi bấm gửi; cột 3 đã đúng thì bấm "Đồng ý bản máy". Câu lệch chỗ thì bấm số Pāli. Không chắc thì bấm "Để người khác xem".',
      pr: {
        again: 'Làm lại hàng tập', count: (i, n) => `Hàng tập ${i}/${n}.`, note: 'Hàng tập không gửi lên kho, không tính vào số liệu.',
        steps: ['Chữ máy đã sửa', 'Một tên thiếu dấu', 'Thêm một chữ Pāli'], tag: 'Tập', check: 'Kiểm tra', next: 'Sang hàng tập sau', go: 'Vào việc thật',
        done: 'Ba hàng làm quen đã xong, xin cảm ơn quý vị. Từ hàng sau là việc thật; bản gửi đi sẽ có người kiểm xem lại.',
        task: ['Ở cột 3, chữ tô xanh "Jīvaka" là chỗ máy đã sửa. Xin đối chiếu với cột 1 (jīvaka); thấy đúng thì bấm "Đồng ý bản máy".', 'Cột 3 có một chữ máy còn nghi (gạch sóng đỏ). Khung ngay dưới đã để sẵn chữ lấy từ cột 1: xin bấm chữ ấy, bấm "Dùng chữ này", rồi bấm "Kiểm tra".', 'Thêm một chữ máy nghi nữa. Xin đối chiếu cột 1, đổi chữ ở khung bên dưới rồi bấm "Kiểm tra".'],
        why: ['Hàng tập: máy đã sửa một tên Pāli.', 'Hàng tập: máy nghi một tên Pāli thiếu dấu.', 'Hàng tập: máy nghi một chữ Pāli viết sai.'],
            },
      cur_h: 'Bài đang làm', cur_none: 'Chưa chọn bài. Máy đang đưa hàng cần xem theo thứ tự chung.', cur_change: 'Đổi bài',
      cur_go: (r) => `Tiếp tục từ hàng ${r}`, cur_done: 'Các hàng của bài này đã có người làm. Quý vị bấm "Đổi bài" để chọn bài khác.', cur_leg: (d, p, r, n, m) => [`Đã giữ ${d}`, `Chờ kiểm ${p}`, `Còn lại ${r}`, `Tổng ${n} hàng`, `Quý vị đã làm ${m}`],
      focus_l: 'Mã bài', focus_ph: 'ví dụ: mn10, dn1', focus_go: 'Làm bài này', focus_auto: 'Để máy chọn hàng cần xem',
      mine_h: 'Các bài quý vị đã làm', mine_go: 'Làm tiếp', mine_now: 'đang làm',
      adm_prog_p: 'Tiến độ theo người', adm_prog_s: 'Tiến độ theo bài', ap_focus: 'Bài đang làm', ap_last: 'Gửi tới hàng', ap_at: 'Lần cuối', ap_sent: 'Đã gửi / được giữ',
      ap_sutta: 'Bài', ap_done: 'Đã giữ / tổng số hàng', ap_pending: 'Chờ kiểm', ap_auto: '(máy chọn)',
      contact_h: 'Chưa có lời mời', contact_p: 'Hiện DhammaPāṭha nhận người góp sức qua lời mời. Quý vị muốn tham gia thì bấm Góp sức rà soát, ghi tên hiển thị muốn dùng và email; Quản trị sẽ gửi liên kết mời về địa chỉ ấy.',
      contact_btn: 'Góp sức rà soát', letter: 'Đọc thư mời', mail_subj: 'Tham gia rà soát DhammaPāṭha', mail_body: 'Tên hiển thị muốn dùng: ', info: 'Hướng dẫn',
      tips: {
        nd: 'Đánh dấu điều quý vị muốn ghi, rồi viết vài chữ ở ô dưới nếu cần. Chữ chưa chắc, nghi tách đoạn, nghi nguồn đến Quản trị; thừa chữ, thiếu ý và "Khác" đi cùng ghi chú để người kiểm đọc. Chọn cả hai nhóm thì lời ghi được chép vào cả hai nơi. Không chặn việc gửi.',
        rc: 'Mở để đọc hai hàng trước và hai hàng sau của hàng đang kiểm, hàng đang kiểm được tô nhẹ. Chỉ để đối chiếu, không sửa được và không gọi máy chủ: chữ lấy từ trang kinh sẵn có. Liên kết bên dưới mở đúng hàng này trên trang đọc đầy đủ, ở thẻ mới.',
        nb: 'Mở để đọc hàng liền trước và hai hàng liền sau, chỉ để đối chiếu. Không sửa được ở đây và không đổi gì ở hàng đang làm.',
        ed_orig: 'Chữ ở cột 2 đúng như bản dịch gốc, trước khi máy sửa. Rê chuột lên chữ trong cột 3 cũng thấy bằng chứng.',
        dbt: 'Ghi điều quý vị còn nghi, dù đã gửi. Nghi tách đoạn hay nghi nguồn không làm hàng quay lại cho người khác; Quản trị đọc và xử lý riêng. Không chặn việc gửi.', why_keep: 'Ghi ngắn vì sao quý vị đồng ý hoặc sửa. Người kiểm lượt hai đọc được.', rsn: 'Chọn một nhóm cho lý do sửa chữ này. Chỉ người kiểm thấy và dùng cho thống kê chung; không công khai. Cần chọn thì nút Gửi mới sáng.', mm: 'Ghi chỗ bản dịch thừa chữ hoặc thiếu ý so với cột Pāli. Chỉ ghi chú, không sửa lời dịch.', 
        send: 'Nút "Gửi" sáng khi đã đổi chữ hoặc đã bấm số Pāli; chỉ gửi đúng phần ấy. Cột 3 đã đúng thì bấm "Đồng ý bản máy". Máy hỏi lại một lần; bấm lần nữa mới gửi.',
        lech: 'Chọn khi cột 1 và cột 3 không nói cùng một ý: câu Việt thuộc số Pāli khác, hoặc một bên thiếu câu. Quý vị chỉ bấm chọn số; hàng chuyển sang Quản trị xem, quý vị sang hàng sau. Lời dịch không bị đổi.',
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
      ed_doubt: 'Ghi chữ này vào khung "Ghi chú và nghi ngờ" của hàng; không chặn việc gửi và không đổi chữ nào.',
      tab_ghep: 'Người góp sức báo hàng có câu Việt không ứng với câu Pāli. Nhận thì hàng được ghi để ghép lại; "Không lệch" thì hàng về hàng việc.',
        tab_vol: 'Việc rà soát của người góp sức: số liệu trong tuần, người đủ điều kiện lên kiểm duyệt, điều cần xem, tiến độ theo người và theo bài, danh sách người góp sức.',
        tab_dev: 'Số máy đang dùng DhammaKey theo hệ điều hành, chip, đời máy và phiên bản, cùng lượt tải bộ cài. Chỉ có số đếm, không có tên, địa chỉ IP hay mã máy. Trang nhớ tab đã chọn lần trước.',
        f_oauth: 'Quý vị vào bằng tài khoản Google, Yahoo hoặc Facebook sẵn có, không cần đặt mật khẩu. Email, tên và ảnh ở hãng không được lưu lại. Lần đầu, đăng nhập xong trang sẽ xin một tên hiển thị.',
        consent: 'Trang Điều khoản & Chính sách mở ở thẻ mới, đọc xong quý vị quay lại thẻ này. Tài khoản chỉ được tạo sau khi quý vị chọn tên và bấm Bắt đầu.',
        email_door: 'Nếu không dùng Google, Yahoo hay Facebook, quý vị mở ô này để vào bằng email.',
        f_email: 'Xin ghi địa chỉ để nhận thư có liên kết vào. Email không hiện công khai.',
        f_send: 'Một thư sẽ được gửi tới email ở trên. Với người mới, thư có nút vào làm quen, dùng một lần trong 7 ngày; người đã có tài khoản thì nhận liên kết đăng nhập.',
        name_rules: 'Pháp danh, biệt danh hoặc tên thường gọi đều được, từ 2 đến 40 chữ. Vì tên hiện công khai, xin không ghi email, số điện thoại hay địa chỉ web, và không lấy tên người khác, tên tổ chức hay phẩm vị mình không có.',
        start_go: 'Tài khoản được tạo với tên này, rồi ba hàng làm quen mở ra. Không chấm điểm; làm xong là đến hàng thật.',
        retry: 'Nút này hỏi máy chủ thêm một lần. Nếu vẫn chưa được, xin quý vị chụp màn hình có dòng mã và gửi về contact@dhammaware.org giúp.',
        lg: 'Máy rà soát cột 3 và đánh dấu bằng màu. Đỏ gạch sóng kèm ⚠: máy nghi chữ này sai, cần quý vị xem. Vàng: lưu ý, giữ nguyên. Xanh kèm ✓: máy đã sửa, quý vị chỉ cần xem lại. Màu luôn đi kèm ký hiệu và chữ.',
        c1: 'Bản Pāli gốc (SuttaCentral), chỉ để đối chiếu tên riêng, chữ Pāli và nghĩa của hàng. Mỗi câu có số riêng; cột 2 và cột 3 mang cùng số ấy. Không sửa.',
        c2: 'Bản dịch của HT Thích Minh Châu, đúng như nguồn. Đây là bản được rà soát. Không sửa.',
        c3: 'Bản máy đã rà soát từ bản dịch HT Thích Minh Châu, câu đã khoá. Chữ tô xanh là chỗ máy đã sửa; chữ gạch sóng đỏ là chỗ máy nghi mà chưa sửa, mở sẵn ngay bên dưới; xin bấm một chữ gợi ý từ cột 1, rồi bấm "Dùng chữ này". Máy bỏ sót thì bấm vào chữ ấy để mở. Số đầu câu là số câu Pāli.',
        why: 'Lý do máy chọn hàng này cho quý vị: chưa ai rà, máy nghi một chữ, hoặc máy nghi ghép đoạn (câu Việt có thể thuộc hàng khác).',
        decide: 'Chỉ xét lỗi chữ (chính tả, tên Pāli viết sai theo cột 1) và đúng hàng. Không đổi lời dịch của Hòa thượng. Lỗi mã như Ð thành Đ máy đã sửa sẵn. Phím 1: đồng ý; phím 2: sửa chữ; phím 3: đoạn ghép lệch.',
        skip: 'Không chắc thì quý vị để hàng này lại cho người khác. Không bị tính là sai.',
        wait: 'Khi người kiểm xem xong, trang lại đưa hàng mới. Quý vị không cần làm gì thêm; lúc khác ghé lại cũng được.',
        newc: 'Người này đang ở giai đoạn mới. Số đầu là số hàng được giữ trong 10 hàng được xem gần nhất; giữ từ 8 thì máy tự kết thúc giai đoạn này. Chưa đạt thì không khoá, Quản trị được báo một lần để quyết. Trong giai đoạn này chưa trao được quyền kiểm bài hay duyệt từ điển.',
        recheck: 'Bản này đã được một người kiểm nhận. Một số bản được chọn ngẫu nhiên để người kiểm thứ hai xem lại trước khi vào bản kinh công khai. Xét như mọi bản khác.',
        newrev: 'Người gửi mới tham gia, nên máy đưa bản này lên trước để họ đỡ phải chờ. Xét như mọi bản khác.',
        cur: 'Chọn một bài thì máy đưa lần lượt từng hàng của bài ấy, từ trên xuống. Máy chủ nhớ bài đang làm: hôm sau hay đổi máy, vào lại vẫn tiếp tục đúng chỗ. Thanh tiến độ tính cả hàng người khác đã làm trong bài.',
        today: 'Số hàng quý vị gửi hôm nay. Người mới có mức trần mỗi ngày.', kept: 'Số bản đã được người kiểm giữ lại.', pending: 'Số bản đang chờ người kiểm lượt hai.',
      },
      why: 'Vì sao máy đưa hàng này:', keys: 'Ctrl+Enter để gửi', again: 'Bấm lần nữa để gửi', ask_change: (x) => `${x}. Quý vị đã đối chiếu cột 1 chưa? Bấm lần nữa thì gửi.`, ask_mis: (r, x) => `${r} → ${x}. Đúng số chưa?`, ask_keep: (d) => d ? `Giữ nguyên cả "${d}"? Quý vị đã đối chiếu cột 1 chưa? Bấm lần nữa thì gửi.` : 'Không đổi chữ nào. Quý vị đã đối chiếu cột 1 chưa? Bấm lần nữa thì gửi.', mis_h: 'Câu lệch chỗ?', more: 'Ghi chú (không bắt buộc)', changed: 'Đã đổi:', nothing: 'Chưa đổi chữ nào.', diff_h: 'Chỗ quý vị sửa so với cột 3:',
      keep: 'Đồng ý bản máy', change: 'Sửa bản máy',
      lech: 'Đoạn ghép lệch', lech_s: 'Câu Việt không ứng với câu Pāli của hàng này', lech_submit: 'Báo và sang hàng sau', kieu_h: 'Lệch kiểu nào?',
      kieu: { tren: 'Câu Việt thuộc hàng trên', duoi: 'Câu Việt thuộc hàng dưới', thieu_viet: 'Hàng này thiếu câu Việt', thieu_pali: 'Hàng này thiếu câu Pāli', cat_sai: 'Cắt đoạn sai chỗ', khac: 'Khác' },
      kieu_thieu_viet_l: 'Hàng này thiếu câu Việt', kieu_thieu_pali_l: 'Hàng này thiếu câu Pāli', lech_done: 'Đã báo đoạn ghép lệch. Hàng chuyển sang Quản trị xem; mời quý vị làm hàng sau.',
      tab_ghep: 'Đoạn ghép lỗi', ghep_p: 'Hàng người góp sức báo đoạn ghép lệch. Nhận thì hàng vào danh sách ghép lại; trả thì hàng về hàng việc.',
      ghep_what: 'Bài · hàng', ghep_kind: 'Kiểu lệch', ghep_pair: 'Cột 1 / cột 2 (đầu câu)', ghep_who: 'Số người báo', ghep_note: 'Ghi chú', ghep_act: 'Việc',
      ghep_accept: 'Nhận, ghi để ghép lại', ghep_return: 'Không lệch, trả về', ghep_nhan: 'Đã ghi để ghép lại', ghep_done: 'Đã ghi nhận.',
      why_keep: 'Vì sao đồng ý với máy? (không bắt buộc)', nd_h: 'Ghi chú và nghi ngờ (không bắt buộc)', nd_kind: 'Điều quý vị muốn ghi:', nd_text: 'Ghi vài chữ (không bắt buộc)', rc_h: 'Xem ngữ cảnh kinh', rc_full: 'Đọc cả bài ở thẻ mới', rc_wait: 'Đang nạp…', rc_none: 'Chưa nạp được ngữ cảnh. Xin mở cả bài ở thẻ mới.', nb_h: 'Xem hàng kế cận (chỉ đọc)', nb_none: 'Không có hàng kế cận.', nb_prev: 'Hàng trước', nb_next: 'Hàng sau', ed_orig: (x) => `Chữ gốc ở cột 2: "${x}"`, ed_fixed: 'Máy đã sửa chữ này theo bản Pāli của hàng. Nếu quý vị thấy chưa đúng, chọn hoặc gõ chữ khác ở dưới.', ed_keep_fx: (x) => `"Giữ như cũ" giữ chữ máy đã sửa: ${x}`, ed_keep_tr: (x) => `"Giữ như cũ" giữ chữ trong bản dịch: ${x}`, rsn_h: 'Vì sao quý vị sửa chữ này?', rsn_diacritic: 'Dấu chưa đúng', rsn_typo: 'Gõ sai chữ', rsn_pali: 'Cho khớp bản Pāli', rsn_other: 'Lý do khác', rsn_need: 'Xin chọn một lý do ngắn để gửi.', mm_h: 'Bản dịch chưa khớp Pāli? (không bắt buộc)', mm_thua: 'Thừa chữ', mm_thieu: 'Thiếu ý', mm_note: 'Chữ Pāli nào, chữ Việt nào', dbt_h: 'Còn nghi ngờ? (không bắt buộc)', dbt_word: 'Chữ chưa chắc', dbt_split: 'Nghi tách đoạn', dbt_source: 'Nghi nguồn', dbt_other: 'Khác', dbt_note: 'Ghi vài chữ về điều còn nghi', note: 'Lý do, bằng chứng (không bắt buộc)',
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
      ed_lock: 'Chữ Việt thường. DhammaPāṭha chỉ rà tên riêng và chữ Pāli viết sai dấu, không sửa lời dịch.', ed_doubt: 'Ghi nghi ngờ', ed_doubted: 'Đã ghi vào khung "Ghi chú và nghi ngờ" của hàng.', ed_miss: 'Chữ này khác cột 1 mà máy chưa nghi. Bấm để xem.', ask_rest: (x) => ` Còn chữ khác khác cột 1, chưa xử lý: ${x}.`,
      ed_h: (w) => `Đang đổi chữ "${w}"`, ed_from: 'Từ cột 1, đã trả về gốc:', ed_ev: (x) => `trong hàng này: ${x}`, ed_nosug: 'Chưa có gợi ý cho chữ này.', ed_own: 'Từ đề xuất của quý vị', ed_use: 'Dùng chữ này', ed_revert: 'Giữ như cũ', ed_gop: 'Góp vào từ điển',
      ed_one: 'Chỉ nhập một chữ.', ed_other: 'Chỉ nhận cách viết khác của chính chữ ấy.', ed_pick: 'Bấm chữ cần đổi ở cột 3.', w_aria: (w) => `Mở chữ ${w} để đổi`,
      submit: 'Gửi và sang hàng sau', skip: 'Để người khác xem', rev_h: 'Kiểm lượt hai', no_rev: 'Không còn bản nào chờ kiểm.',
      their: 'Người rà soát chọn:', proposal_s: 'Đề xuất:', note_s: 'Lý do:', rev_note: 'Ghi chú của người kiểm (không bắt buộc)',
      accept: 'Giữ', return: 'Hoàn lại', inv_h: 'Mời người cùng làm', inv_p: 'Mỗi liên kết dùng một lần, hết hạn sau 7 ngày. Người quý vị mời làm quen ba hàng mẫu rồi rà hàng thật.',
      inv_btn: 'Tạo liên kết mời', copy: 'Chép', copied: 'Đã chép.', dict_grant: 'Giao duyệt từ điển', dict_revoke: 'Thôi duyệt từ điển', gop_unpause: 'Mở lại nút góp', adm_h: 'Quản trị', tab_vol: 'Người góp sức', adm_elig: 'Đủ điều kiện xét lên kiểm duyệt (K16)',
      adm_flags: 'Điều cần xem', adm_vols: 'Người góp sức', role: 'Vai trò', status: 'Trạng thái', kept: 'Giữ', acc: 'Chính xác',
      none: '(chưa có)', resolve: 'Đã xem', promote: 'Nâng lên kiểm duyệt', demote: 'Về rà soát', pause: 'Tạm dừng', unpause: 'Cho làm lại',
      lock: 'Khoá', lock_ask: 'Lý do khoá: gõ 1 = người ấy yêu cầu, 2 = làm hỏng có chủ ý, 3 = khác', lock_sure: 'Khoá tài khoản này? Email sẽ bị xoá, tên trong lịch sử giữ nguyên.',
      stop_invite: 'Dừng quyền mời', allow_invite: 'Cho mời lại',
      kind: { chinh_ta: 'chữ máy nghi viết chưa đúng', ghep_doan: 'máy nghi ngờ ghép đoạn', thieu_viet: 'Pāli chưa có câu Việt', thieu_pali: 'câu Việt chưa có đoạn Pāli', ra_soat: 'chưa rà soát' },
      roles: { ra_soat: 'rà soát', kiem_duyet: 'kiểm duyệt', quan_tri: 'quản trị' },
      states: { active: 'đang làm', paused: 'tạm dừng', locked: 'đã khoá', trial: 'đang làm quen' },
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
      reg_sent: (e) => `Đã gửi thư tới ${e}. Xin mở thư và bấm nút "Vào làm quen". Nếu chưa thấy thư, quý vị xem giúp mục thư rác.`,
      start_btn: 'Bắt đầu', logged_start: 'Quý vị đã vào. Xin mời làm quen với ba hàng mẫu trước.',
      welcome_msg: 'Mời quý vị làm quen với ba hàng mẫu dưới đây. Không chấm điểm, không giới hạn số lần; bấm nhầm thì máy chỉ lại đúng chỗ.',
      wait_again: 'Quý vị đang có {n} hàng chờ xem. Người kiểm sẽ xem qua để cùng giữ nhịp rà soát rồi máy mở tiếp hàng mới; xin cảm ơn quý vị đã dành thời gian.',
      wait_more: 'Trong lúc chờ, quý vị có thể đọc kinh trong Mục lục.',
      wait_msg: 'Quý vị đã gửi {n} hàng đầu tiên. Người kiểm sẽ xem qua để cùng giữ nhịp rà soát rồi máy mở tiếp hàng mới; xin cảm ơn quý vị đã dành thời gian.',
      newc: (k, n) => `mới: ${k}/10 (đã xem ${n})`, newc_tag: 'người mới', recheck_tag: 'xem lại lượt hai',
      logged: 'Đã đăng nhập.', thanks: 'Đã gửi. Xin cảm ơn.',
      err: {
        token_expired: 'Liên kết này đã dùng hoặc đã hết hạn. Xin quý vị yêu cầu một liên kết mới.', invite_invalid: 'Lời mời này đã dùng hoặc đã hết hạn. Quý vị có thể tự đăng ký ngay ở trang này.',
        invite_required: 'Hiện chỉ nhận người góp sức qua lời mời.', name_phone: 'Tên hiển thị trông như số điện thoại. Xin chọn tên khác.',
        name_email: 'Tên hiển thị trông như email. Xin chọn tên khác.', name_link: 'Tên hiển thị không dùng địa chỉ trang web.',
        name_short: 'Tên hiển thị cần ít nhất 2 chữ.', name_long: 'Tên hiển thị tối đa 40 chữ.', name_chars: 'Tên hiển thị có ký tự không dùng được.',
        email_invalid: 'Địa chỉ email chưa đúng dạng, xin quý vị xem lại giúp.', ack_required: 'Xin đánh dấu ô đã đọc về tên hiển thị.', too_many: 'Thử nhiều lần quá. Xin chờ một lúc.', note_required: 'Xin ghi vài chữ góp ý.', bad_kind: 'Xin chọn một loại góp ý.',
        turnstile_failed: 'Chưa qua bước kiểm tra chống máy. Xin thử lại.', turnstile_required: 'Xin chờ ô kiểm tra chống máy hiện xong.',
        daily_cap: 'Hôm nay quý vị đã làm đủ số việc trong ngày. Mai làm tiếp được. Xin cảm ơn.', paused: 'Tài khoản đang tạm dừng nhận việc. Quản trị sẽ xem lại.',
        bad_kieu: 'Chọn số câu Pāli, hoặc chọn hàng thiếu câu, trước khi báo.', bad_sentence: 'Chọn câu Việt bị lệch trước khi báo.', bad_number: 'Số câu chưa đúng. Chỉ chọn số của hàng trước, hàng này, hàng sau.', same_number: 'Câu ấy đang mang đúng những số này rồi. Xin chọn số khác.', page_unavailable: 'Chưa đọc được trang kinh. Xin thử lại sau.', page_changed: 'Trang kinh đã đổi so với hàng việc. Xin bấm "Để người khác xem".', ghep_loi_daily_cap: 'Hôm nay đã báo đủ 30 đoạn. Mai báo tiếp.',
        proposal_required: 'Chọn "Sửa bản máy" thì xin đổi ít nhất một chữ.', proposal_unchanged: 'Chưa đổi chữ nào. Đổi ít nhất một chữ, hoặc chọn "Đồng ý bản máy".', proposal_locked: 'Câu đã khoá: chỉ đổi được từng chữ nước ngoài. Xin tải lại trang.', word_locked: 'Chữ Việt thường không đổi được. DhammaPāṭha chỉ rà tên riêng và chữ Pāli.', word_case: 'Chữ hoa, chữ thường phải giữ như bản dịch.', word_no_evidence: 'Có chữ đổi không thấy trong Pāli của hàng (cột 1) hoặc quá khác chữ gốc. Bấm "Ghi nghi ngờ" thay vì đổi.', not_claimed: 'Việc này đã quá giờ giữ. Xin nhận việc mới.', reason_required: 'Xin chọn một lý do ngắn cho chữ đã sửa.',
        already_decided: 'Bản này đã có người kiểm.', invite_quota: 'Quý vị đã dùng đủ 3 suất mời. Suất mời được trả lại khi người quý vị mời có 30 việc được giữ.',
        invite_paused: 'Quyền mời đang tạm dừng. Quản trị sẽ xem lại.', invite_not_allowed: 'Giai đoạn này chỉ Quản trị mời được.',
        welcome_required: 'Xin làm xong ba hàng làm quen trước đã.', newcomer_wait: 'Quý vị đã gửi 10 hàng đầu tiên. Người kiểm sẽ xem qua để cùng giữ nhịp rà soát rồi máy mở tiếp hàng mới; xin cảm ơn quý vị đã dành thời gian.', still_newcomer: 'Người này còn ở giai đoạn mới nên chưa trao được quyền ấy.',
        db_daily_limit: 'Hôm nay hệ thống đã hết lượt ghi dữ liệu. Xin thử lại sau 07:00 (giờ Việt Nam).',
        login_required: 'Xin đăng nhập lại.', mail_not_configured: 'Máy chủ chưa sẵn sàng, không phải do quý vị. Xin thử lại sau.', turnstile_not_configured: 'Máy chủ chưa sẵn sàng, không phải do quý vị. Xin thử lại sau.',
        unknown_sutta: 'Không có bài này trong hàng việc. Xin xem lại mã bài (ví dụ mn10).', network: 'Chưa nối được tới máy chủ, có thể do đường truyền. Xin quý vị thử lại.', _: 'Việc này chưa làm được, xin quý vị thử lại sau ít phút.',
        chua_co_tai_khoan: 'Tài khoản này chưa tham gia. Xin điền tên hiển thị, đánh dấu ô đồng ý rồi bấm lại nút đăng nhập.', huy: 'Đã huỷ đăng nhập.',
        state_expired: 'Phiên đăng nhập đã hết hạn. Xin bấm lại.', state_mismatch: 'Lượt đăng nhập này không bắt đầu từ trình duyệt đang dùng. Xin bấm đăng nhập lại ngay từ trang này; nếu trình duyệt đang chặn cookie, xin cho phép cookie với dhammaware.org.', locked: 'Tài khoản này đã khoá. Nếu quý vị thấy có nhầm lẫn, xin viết tới feedback@dhammaware.org.', provider_unavailable: 'Cách đăng nhập này chưa sẵn sàng.',
        token_exchange_failed: 'Không xác nhận được với hãng. Xin thử lại.', bad_nonce: 'Không xác nhận được với hãng. Xin thử lại.', bad_signature: 'Không xác nhận được với hãng. Xin thử lại.',
      },
    },
    en: {
      page_title: 'Contribute · DhammaPāṭha',
      page_desc: 'Help review the words in the Vietnamese translation of the suttas by Venerable Thích Minh Châu. Sign in with one tap, try three sample rows, then take small tasks one at a time.',
      guide: 'Step-by-step guide (in Vietnamese)', back: 'Contents', logout: 'Sign out', signed_out: 'Signed out on this device.', title: 'DhammaPāṭha reviewers', policy: 'Privacy & Terms',
      entry_h: 'Join or sign in', entry_p: 'Please choose one of the buttons below. No password is needed.',
      consent_a: 'By continuing to sign in, you agree to the', consent_link: 'Terms & Privacy Policy', consent_name: 'When you press Start, you agree to the', consent_name_b: 'and to the name above being shown publicly.',
      entry_new: 'If you are new, three sample rows come after signing in, to help you settle in; there is no score, and real rows follow.',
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
      welcome_h: 'Getting started', work_h: 'Your task', no_task: 'There is no task for you at the moment. Thank you.', row: 'row',
      viet: 'Vietnamese · translation by Most Ven. Thích Minh Châu', decide: 'Is the machine version in column 3 right?', keep_s: 'Column 3 has no letter errors and is on the right row', change_s: 'Change single words in column 3 only',
      c1_h: 'Column 1 · Pāli', c2_h: 'Column 2 · translation by Most Ven. Thích Minh Châu', c3_h: 'Column 3 · machine version',
      tg1: 'For checking · read only', tg2: 'Original · read only', tg3: '✎ Your task', noedit: 'Not edited',
      lg_h: 'Colour key', lg_r: '⚠ red wavy line', lg_r_s: 'doubted, please check', lg_y: 'yellow', lg_y_s: 'note, keep as is', lg_g: '✓ green', lg_g_s: 'fixed by the machine',
      cnt_r: 'doubted', cnt_y: 'notes', cnt_g: 'fixed by machine', cnt_none: 'The machine marked no word',
      guide_h: 'How it works', pr_again: 'Practice again', pr_note: 'Practice rows are not sent or counted.', guide_sub: 'Each column has its own colour; the colour key sits right above the panel', g_scope: 'The translation stays as it is. Column 1 is for checking only; your task is column 3.', g1_h: 'Look at doubted words', g2_h: 'Check column 1', g3_h: 'Change a word, or agree',
      g1: 'Column 3 is the machine-checked version, locked. Doubted words have a red wavy line. If the machine missed one, tap it.',
      g2: 'The box below the columns offers the spelling from column 1. If it is wrong, type your own.',
      g3: 'Change the word and send; if column 3 is right, tap "Agree with the machine". For a misplaced sentence, tap its Pāli number. Not sure? Choose "Leave for someone else".',
      pr: {
        again: 'Practice again', count: (i, n) => `Practice row ${i}/${n}.`, note: 'Practice rows are not sent or counted.',
        steps: ['A word the machine fixed', 'A name missing its marks', 'One more Pāli word'], tag: 'Practice', check: 'Check', next: 'Next practice row', go: 'Start real work',
        done: 'The three practice rows are done, thank you. From the next row on it is real work, and a reviewer will look over what you send.',
        task: ['In column 3 the green word "Jīvaka" is one the machine has fixed. Please compare column 1 (jīvaka); if it looks right, tap "Agree with the machine".', 'Column 3 has a word the machine still doubts (red wavy line). The box below already offers the spelling from column 1: tap it, tap "Use", then "Check".', 'One more doubted word. Please compare column 1, change it in the box below, then tap "Check".'],
        why: ['Practice: the machine has fixed a Pāli name.', 'Practice: the machine suspects a Pāli name that lost its marks.', 'Practice: the machine suspects a misspelt Pāli word.'],
            },
      cur_h: 'Current sutta', cur_none: 'No sutta chosen. The machine is giving rows that need checking, in the general order.', cur_change: 'Change sutta',
      cur_go: (r) => `Continue from row ${r}`, cur_done: 'Every row of this sutta has been taken. You can press "Change sutta" to pick another.', cur_leg: (d, p, r, n, m) => [`Kept ${d}`, `Awaiting check ${p}`, `Left ${r}`, `${n} rows`, `You did ${m}`],
      focus_l: 'Sutta code', focus_ph: 'e.g. mn10, dn1', focus_go: 'Work on this sutta', focus_auto: 'Let the machine choose rows',
      mine_h: 'Suttas you have worked on', mine_go: 'Continue', mine_now: 'current',
      adm_prog_p: 'Progress by person', adm_prog_s: 'Progress by sutta', ap_focus: 'Current sutta', ap_last: 'Last row sent', ap_at: 'Last time', ap_sent: 'Sent / kept',
      ap_sutta: 'Sutta', ap_done: 'Kept / rows', ap_pending: 'Awaiting check', ap_auto: '(machine)',
      contact_h: 'No invitation yet', contact_p: 'DhammaPāṭha currently takes contributors by invitation. To join, choose Help with the review and give the display name you would like and your email; an admin will send an invitation link to that address.',
      contact_btn: 'Help with the review', letter: 'Read the invitation (in Vietnamese)', mail_subj: 'Joining the DhammaPāṭha review', mail_body: 'Display name I would like: ', info: 'Help',
      tips: {
        nd: 'Tick what you would like to note, then write a few words below if you wish. Unsure word, paragraph split and source go to administrators; extra words, missing sense and "Other" go with the note for the checker. If you tick both kinds, your words are copied to both. It does not block sending.',
        rc: 'Open to read the two rows before and the two rows after the row being checked; the row being checked is lightly shaded. For reference only: nothing can be edited, and no server is called, since the text comes from the existing sutta page. The link below opens this exact row on the full reading page, in a new tab.',
        nb: 'Open to read the row before and the two rows after, for reference only. Nothing can be edited here and nothing changes in the row you are working on.',
        ed_orig: 'The word in column 2 exactly as in the original translation, before the machine changed it. Hovering a word in column 3 also shows the evidence.',
        dbt: 'Note what you still doubt, even after sending. Doubts about the paragraph split or the source do not send the row back to others; administrators read them separately. It never blocks sending.', why_keep: 'Briefly say why you agree or edit. The second checker can read it.', rsn: 'Choose a group for the reason you are changing this word. Only reviewers see it, for overall counts; it is not public. The Send button lights up once one is chosen.', mm: 'Note where the translation adds words or misses sense against the Pāli column. A note only; the translation is not edited.', 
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
        ed_doubt: 'Writes this word into the "Notes and doubts" box of the row. It does not block sending and changes no word.',
        lech: 'Choose this when columns 1 and 3 do not say the same thing: the Vietnamese belongs to another Pāli number, or one side is missing. You only tap numbers; the row goes to an administrator and you move on. The translation is not changed.',
        tab_ghep: 'Contributors reported rows whose Vietnamese does not match the Pāli. Accept marks the row for re-alignment; "Not misaligned" returns it to the work queue.',
        tab_vol: 'Contributor review work: this week\'s figures, people eligible to become checkers, things to look at, progress by person and by text, and the list of contributors.',
        tab_dev: 'Computers using DhammaKey by operating system, chip, system release and version, plus installer downloads. Counts only: no names, IP addresses or machine IDs. The page remembers the tab chosen last time.',
        f_oauth: 'You can come in with the Google, Yahoo or Facebook account you already have, with no new password. The email, name and picture held there are not stored. The first time, the page will ask for a display name once you have signed in.',
        consent: 'The Terms & Privacy page opens in a new tab; come back to this one when you have read it. An account is only created after you choose a name and press Start.',
        email_door: 'If you do not use Google, Yahoo or Facebook, open this to come in by email.',
        f_email: 'Please enter the address for the message with your link. The email is never public.',
        f_send: 'A message will be sent to the address above. If you are new, it has a button for getting started, to be used once within 7 days; if you have joined, it has a sign-in link.',
        name_rules: 'A Dhamma name, a nickname or the name people call you, 2 to 40 characters. As the name is public, please leave out email addresses, phone numbers and web addresses, another person\'s or an organisation\'s name, and titles you do not hold.',
        start_go: 'The account is created with this name and three practice rows open. There is no score; real rows follow.',
        retry: 'This asks the server once more. If it still does not work, please send a screenshot showing the code to contact@dhammaware.org.',
        lg: 'The machine checks column 3 and marks it with colour. Red wavy line with ⚠: the machine doubts this word, please check. Yellow: a note, keep as is. Green with ✓: fixed by the machine, just look it over. Colour always comes with a symbol and words.',
        send: '"Send" lights up after you change a word or tap a Pāli number; only that is sent. If column 3 is already right, tap "Agree with the machine". You are asked once more; the second tap sends.',
        c1: 'The Pāli source (SuttaCentral), only for checking proper names, Pāli words and the meaning of the row. Each sentence has its own number; columns 2 and 3 carry the same numbers. Not edited.',
        c2: 'The translation by Most Ven. Thích Minh Châu, as in the source. This is what is being reviewed. Not edited.',
        c3: 'The machine-checked version of the translation by Most Ven. Thích Minh Châu, locked. Green: words the machine fixed; red wavy line: words the machine doubts, already open below; tap a suggestion from column 1, then "Use". If the machine missed one, tap it. The number before a sentence is its Pāli number.',
        why: 'Why the machine chose this row: not yet reviewed, a doubted word, or doubted pairing (the Vietnamese may belong to another row).',
        decide: 'Only letter errors (typos, Pāli names misspelt against column 1) and the right row. The translation stays as it is. Encoding errors such as Ð to Đ are already fixed. Key 1: agree; key 2: fix words; key 3: misaligned join.',
        skip: 'Not sure? Leave this row for someone else. It does not count as wrong.',
        wait: 'Once a reviewer has looked, the page offers new rows again. There is nothing else to do; you are welcome to come back later.',
        newc: 'This person is still new. The first number is how many of the latest 10 reviewed rows were kept; from 8 the machine ends this stage by itself. Below that nobody is locked; the administrators are told once and decide. Checking or dictionary rights cannot be given during this stage.',
        recheck: 'Another reviewer has accepted this one. A few are chosen at random for a second reviewer before they reach the public text. Judge it like any other.',
        newrev: 'The sender has joined recently, so the machine shows this first to shorten their wait. Judge it like any other.',
        cur: 'Choose a sutta and the machine gives you its rows one by one, from the top. The server remembers it: tomorrow or on another device you continue from the same place. The bar counts rows done by others too.',
        today: 'Rows you sent today. New contributors have a daily limit.', kept: 'Rows a checker has kept.', pending: 'Rows waiting for a second check.',
      },
      why: 'Why the machine picked this row:', keys: 'Ctrl+Enter to send', again: 'Tap again to send', ask_change: (x) => `${x}. Checked against column 1?`, ask_mis: (r, x) => `${r} → ${x}. Is the number right?`, ask_keep: (d) => d ? `Keep "${d}" as it is? Checked against column 1?` : 'No word changed. Checked against column 1?', mis_h: 'Misplaced sentence?', more: 'Note (optional)', changed: 'Changed:', nothing: 'Nothing changed yet.', diff_h: 'Your changes against column 3:',
      keep: 'Agree with the machine', change: 'Edit the machine version',
      lech: 'Misaligned join', lech_s: 'The Vietnamese sentence does not match the Pāli sentence of this row', lech_submit: 'Report and go to the next row', 
      kieu: { tren: 'Vietnamese belongs to the row above', duoi: 'Vietnamese belongs to the row below', thieu_viet: 'This row lacks Vietnamese', thieu_pali: 'This row lacks Pāli', cat_sai: 'Wrong cut point', khac: 'Other' },
      kieu_thieu_viet_l: 'This row lacks Vietnamese', kieu_thieu_pali_l: 'This row lacks Pāli', lech_done: 'Misaligned join reported. The row goes to an administrator; you can move on to another row.',
      tab_ghep: 'Misaligned joins', ghep_p: 'Rows where contributors reported a misaligned join. Accept puts the row on the re-alignment list; return sends it back to the work queue.',
      ghep_what: 'Text · row', ghep_kind: 'Kind', ghep_pair: 'Column 1 / column 2 (start)', ghep_who: 'Reporters', ghep_note: 'Note', ghep_act: 'Action',
      ghep_accept: 'Accept, mark for re-alignment', ghep_return: 'Not misaligned, return', ghep_nhan: 'Marked for re-alignment', ghep_done: 'Recorded.',
      why_keep: 'Why do you agree with the machine? (optional)', nd_h: 'Notes and doubts (optional)', nd_kind: 'What you would like to note:', nd_text: 'A few words (optional)', rc_h: 'See the sutta around this row', rc_full: 'Read the whole sutta in a new tab', rc_wait: 'Loading…', rc_none: 'The context could not be loaded. Please open the whole sutta in a new tab.', nb_h: 'See nearby rows (read only)', nb_none: 'No nearby rows.', nb_prev: 'Previous row', nb_next: 'Next row', ed_orig: (x) => `Original word in column 2: "${x}"`, ed_fixed: 'The machine already changed this word to match the Pāli of the row. If it still looks wrong, choose or type another word below.', ed_keep_fx: (x) => `"Keep as it was" keeps the machine-corrected word: ${x}`, ed_keep_tr: (x) => `"Keep as it was" keeps the word in the translation: ${x}`, rsn_h: 'Why are you changing this word?', rsn_diacritic: 'Diacritic not right', rsn_typo: 'Typing slip', rsn_pali: 'To match the Pāli', rsn_other: 'Another reason', rsn_need: 'Please choose one short reason to send.', mm_h: 'Translation not matching the Pāli? (optional)', mm_thua: 'Extra words', mm_thieu: 'Missing sense', mm_note: 'Which Pāli words, which Vietnamese words', dbt_h: 'Still in doubt? (optional)', dbt_word: 'Unsure of a word', dbt_split: 'Doubt the paragraph split', dbt_source: 'Doubt the source', dbt_other: 'Other', dbt_note: 'A few words on what is in doubt', note: 'Reason, evidence (optional)',
      scope: 'The sentence is locked: tap the word to change in column 3. Only the spelling of that same word can change; the translation stays as it is.',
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
      ed_lock: 'An ordinary Vietnamese word. DhammaPāṭha only reviews proper names and Pāli words with wrong diacritics, not the translation.', ed_doubt: 'Note a doubt', ed_doubted: 'Noted in the "Notes and doubts" box of the row.', ed_miss: 'This word differs from column 1 and the machine did not flag it. Tap to look.', ask_rest: (x) => ` Other words still differ from column 1 and are untouched: ${x}.`,
      ed_h: (w) => `Changing "${w}"`, ed_from: 'From column 1, base form:', ed_ev: (x) => `in this row: ${x}`, ed_nosug: 'No suggestion for this word.', ed_own: 'Your suggestion', ed_use: 'Use', ed_revert: 'Keep as it was', ed_gop: 'Add to dictionary',
      ed_one: 'Type one word only.', ed_other: 'Only another spelling of the same word is accepted.', ed_pick: 'Tap the word to change in column 3.', w_aria: (w) => `Open the word ${w} to change it`,
      submit: 'Send and go to the next row', skip: 'Leave for someone else', rev_h: 'Second check', no_rev: 'Nothing is waiting to be checked.',
      their: 'The reviewer chose:', proposal_s: 'Proposal:', note_s: 'Reason:', rev_note: 'Checker\'s note (optional)',
      accept: 'Keep', return: 'Send back', inv_h: 'Invite someone', inv_p: 'Each link works once and expires after 7 days. The person you invite begins with three practice rows, then real rows.',
      inv_btn: 'Create invitation link', copy: 'Copy', copied: 'Copied.', dict_grant: 'Allow dictionary review', dict_revoke: 'Stop dictionary review', gop_unpause: 'Re-enable suggestions', adm_h: 'Administration', tab_vol: 'Contributors', adm_elig: 'Eligible to become checkers (K16)',
      adm_flags: 'To look at', adm_vols: 'Contributors', role: 'Role', status: 'Status', kept: 'Kept', acc: 'Accuracy',
      none: '(none)', resolve: 'Seen', promote: 'Make checker', demote: 'Back to reviewer', pause: 'Pause', unpause: 'Resume',
      lock: 'Lock', lock_ask: 'Reason: type 1 = they asked, 2 = deliberate damage, 3 = other', lock_sure: 'Lock this account? The email is deleted; the name in the history stays.',
      stop_invite: 'Stop invitations', allow_invite: 'Allow invitations',
      kind: { chinh_ta: 'machine suspects a misspelling', ghep_doan: 'machine suspects pairing', thieu_viet: 'Pāli without Vietnamese', thieu_pali: 'Vietnamese without Pāli', ra_soat: 'not reviewed yet' },
      roles: { ra_soat: 'reviewer', kiem_duyet: 'checker', quan_tri: 'admin' },
      states: { active: 'active', paused: 'paused', locked: 'locked', trial: 'getting started' },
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
      reg_sent: (e) => `A message has been sent to ${e}. Please open it and press "Get started". If it is not there, kindly check the spam folder.`,
      start_btn: 'Start', logged_start: 'You are in. Three sample rows come first, to help you settle in.',
      welcome_msg: 'Here are three sample rows to help you settle in. There is no score and no limit; if a tap misses, the machine points to the place.',
      wait_again: 'You have {n} rows waiting to be looked over. A reviewer will look them over, to keep a steady rhythm together, and then new rows will open. Thank you for the time you have given.',
      wait_more: 'While you wait, you are welcome to read the suttas in the Index.',
      wait_msg: 'You have sent your first {n} rows. A reviewer will look them over, to keep a steady rhythm together, and then new rows will open. Thank you for the time you have given.',
      newc: (k, n) => `new: ${k}/10 (${n} seen)`, newc_tag: 'new contributor', recheck_tag: 'second look',
      logged: 'Signed in.', thanks: 'Sent. Thank you.',
      err: {
        token_expired: 'This link was used or has expired. Please request a new one.', invite_invalid: 'This invitation was used or has expired. You can sign up on this page.',
        invite_required: 'Contributors are currently accepted by invitation only.', name_phone: 'The display name looks like a phone number. Please choose another.',
        name_email: 'The display name looks like an email address. Please choose another.', name_link: 'The display name cannot be a web address.',
        name_short: 'The display name needs at least 2 characters.', name_long: 'The display name can have at most 40 characters.', name_chars: 'The display name has characters that cannot be used.',
        email_invalid: 'The email address does not look right; kindly check it.', ack_required: 'Please tick the box about the display name.', too_many: 'Too many tries. Please wait a while.', note_required: 'Please write a few words.', bad_kind: 'Please pick a kind.',
        turnstile_failed: 'The anti-bot check did not pass. Please try again.', turnstile_required: 'Please wait for the anti-bot check to finish.',
        daily_cap: 'You have done today\'s number of tasks. You can continue tomorrow. Thank you.', paused: 'This account is paused. An admin will look at it.',
        bad_kieu: 'Pick a Pāli number, or a missing sentence, before reporting.', bad_sentence: 'Pick the misplaced Vietnamese sentence first.', bad_number: 'That number is not valid. Only numbers of the previous, this and next rows.', same_number: 'The sentence already carries exactly these numbers. Pick other ones.', page_unavailable: 'The sutta page could not be read. Please try again later.', page_changed: 'The sutta page no longer matches this task. Please choose "Leave for someone else".', ghep_loi_daily_cap: 'You have reported 30 rows today. Please report more tomorrow.',
        proposal_required: 'If you choose to edit, change at least one word.', proposal_unchanged: 'No word was changed. Change at least one, or choose "Agree".', proposal_locked: 'The sentence is locked: only single foreign words can change. Please reload the page.', word_locked: 'An ordinary Vietnamese word cannot be changed. DhammaPāṭha only reviews names and Pāli words.', word_case: 'Capitals must stay as in the translation.', word_no_evidence: 'A changed word is not in the Pāli of the row (column 1) or is too far from the original. Use "Note a doubt" instead.', not_claimed: 'Your hold on this task has expired. Please take a new one.', reason_required: 'Please choose one short reason for the changed word.',
        already_decided: 'Someone has already checked this.', invite_quota: 'You have used all 3 invitations. One comes back when a person you invited has 30 kept tasks.',
        invite_paused: 'Invitations are paused for you. An admin will look at it.', invite_not_allowed: 'At this stage only admins can invite.',
        welcome_required: 'Please finish the three practice rows first.', newcomer_wait: 'You have sent your first 10 rows. A reviewer will look them over, to keep a steady rhythm together, and then new rows will open. Thank you for the time you have given.', still_newcomer: 'This person is still new, so that permission cannot be given yet.',
        db_daily_limit: 'The system has used up its data writes for today. Please try again after 00:00 UTC.',
        login_required: 'Please sign in again.', mail_not_configured: 'The server is not ready yet; this is not caused by anything you did. Please try again later.', turnstile_not_configured: 'The server is not ready yet; this is not caused by anything you did. Please try again later.',
        unknown_sutta: 'This sutta is not in the work queue. Please check the code (e.g. mn10).', network: 'The server could not be reached, possibly because of the connection. Please try again.', _: 'That did not go through. Please try again in a few minutes.',
        chua_co_tai_khoan: 'This account has not joined yet. Please fill in a display name, tick the agreement box and try again.', huy: 'Sign-in cancelled.',
        state_expired: 'The sign-in session expired. Please try again.', state_mismatch: 'This sign-in did not start in the browser you are using. Please start it again from this page; if the browser blocks cookies, please allow them for dhammaware.org.', locked: 'This account is locked. If this seems mistaken, please write to feedback@dhammaware.org.', provider_unavailable: 'This sign-in option is not ready yet.',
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
    // Tiêu đề và mô tả theo ngôn ngữ đang chọn (bản tĩnh trong HTML là tiếng Việt cho khung xem trước khi chia sẻ).
    document.title = L().page_title;
    [['meta[name="description"]', 'page_desc'], ['meta[property="og:title"]', 'page_title'], ['meta[property="og:description"]', 'page_desc']]
      .forEach(([q, k]) => { const m = document.querySelector(q); if (m) m.setAttribute('content', L()[k]); });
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
      if (!r.ok || d.ok === false) { const er = new Error(d.error || 'http_' + r.status); er.data = d; throw er; }
      return d;
    } finally { clearTimeout(timer); }
  }

  // ---- Bản xem thử (địa chỉ *.pages.dev): máy chủ /api/dpt chỉ chạy ở dhammaware.org, nên ở đây trang dùng số liệu giả
  // trong máy, KHÔNG gọi máy chủ, không gửi gì đi. ?xem=khach | tnv | quantri để xem từng vai. Không có ở dhammaware.org.
  function demoApi(path, b) {
    const D = demoState, ok = (x) => Promise.resolve(Object.assign({ ok: true }, x));
    const now = Date.now(), H = 3600e3;
    if (path === '/me') {
      const users = { trial: { name: 'Maggadassana', status: 'trial', role: 'ra_soat' }, cho: { name: 'Maggadassana', status: 'active', role: 'ra_soat' },
        tnv: { name: 'Tịnh Minh', status: 'active', role: 'ra_soat' }, quantri: { name: 'Quản trị', status: 'active', role: 'quan_tri', can_review: true, can_invite: true } };
      return ok({ user: users[D.who] || null, phase: 'D', passkey_open: true, signup_open: true, providers: D.who === 'khach' ? ['google', 'yahoo', 'facebook'] : [] });
    }
    if (path === '/passkey/list') {
      D.pk = D.pk || (new URLSearchParams(location.search).get('pk') === '0' ? [] : [{ id: 1, transports: ['internal'], created_at: now - 9 * 24 * H, last_used_at: now - 2 * H }, { id: 2, transports: ['usb'], created_at: now - 3 * 24 * H, last_used_at: null }]);
      return ok({ passkeys: D.pk });
    }
    if (path === '/passkey/remove') { D.pk = (D.pk || []).filter((x) => x.id !== b.id); return ok({}); }
    if (path === '/welcome/done') { D.who = 'tnv'; return ok({}); }
    if (path === '/email-check') return ok({ nhan_thu: !/khong-co|\.invalid$/.test(b.domain) });
    if (path === '/stats') return ok({ today: D.sent, cap: 20, kept: 12, pending: 2 });
    if (path === '/signup') { if (b.display_name == null) return ok({ need_name: true, name: '' }); D.who = 'trial'; return ok({}); }
    if (path === '/oauth/start') { const q = new URLSearchParams(location.search); q.set('xem', 'khach'); q.set('buoc', 'ten'); return ok({ url: location.pathname + '?' + q + '#s=xem-thu' }); }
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
    if (path === '/tasks/next') return D.who === 'cho' ? Promise.reject(new Error('newcomer_wait')) : demoTask(D.focus || 'mn10');
    if (/^\/tasks\/\d+\/(submit|release|ghep-loi)$/.test(path)) {
      const f = D.focus || 'mn10'; D.rows[f] = (D.rows[f] || 11) + 1; if (path.endsWith('submit')) D.sent++; return ok({});
    }
    if (path === '/reviews/next') {
      if (D.reviewed) return ok({ review: null });
      const vi = 'khi mang áo Sanghati (Tăng già lê), mang bát, mang y, biết rõ việc mình đang làm.';
      return ok({ review: { id: 1, newcomer: true, decision: 'change', proposal: vi.replace('Sanghati', 'Saṅghāṭi'), note: '',
        task: { sutta: 'mn10', row_no: 11, row: '8.1', kind: 'chinh_ta', pali: 'saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti,', vi } } });
    }
    if (/^\/reviews\/\d+$/.test(path)) { D.reviewed = true; return ok({}); }
    if (path === '/admin/overview') return ok({
      stats: { volunteers_active: 2, new_this_week: 1, accepted_week: 29, returned_week: 1, pending_reviews: 6, tasks_done: 45, tasks_open: 14589, tu_dien_cho: 3 }, eligible: [], flags: [], volunteers: [
        { id: 3, display_name: 'Thiện hữu 4821', role: 'ra_soat', status: 'active', can_invite: 1, newcomer: 1, newc: { kept: 6, seen: 8 }, k16: { kept: 6, decided: 8, accuracy: 0.75 } },
        { id: 1, display_name: 'Tịnh Minh', role: 'ra_soat', status: 'active', can_invite: 1, newcomer: 0, k16: { kept: 20, decided: 22, accuracy: 0.91 } },
        { id: 4, display_name: 'Diệu Hạnh', role: 'ra_soat', status: 'active', can_invite: 1, newcomer: 0, k16: { kept: 0, decided: 0, accuracy: 0 } },
        { id: 5, display_name: 'Thiện hữu 2290', role: 'ra_soat', status: 'active', can_invite: 1, newcomer: 0, k16: { kept: 5, decided: 10, accuracy: 0.5 } }],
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
  const demoState = { who: ({ khach: 'khach', quantri: 'quantri', thu: 'trial', cho: 'cho' })[new URLSearchParams(location.search).get('xem')] || 'tnv', focus: 'mn10', rows: {}, sent: 3 };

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
  let me = null, phase = 'A', passkeyOpen = false, signupOpen = false, current = null, currentReview = null, providers = [];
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
      me = info.user; phase = info.phase; passkeyOpen = !!info.passkey_open; signupOpen = info.signup_open; siteKey = info.turnstile_site_key || '';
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
      ['v-login', 'v-name', 'v-register', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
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
    ['v-boot', 'v-login', 'v-name', 'v-register', 'v-work', 'v-review', 'v-invite', 'v-admin'].forEach((id) => show(id, false));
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
    if (me.status === 'paused') { say(errText('paused'), true); return; }
    setText($('work-h'), me.status === 'trial' ? L().welcome_h : L().work_h);
    show('v-work');
    if (me.status === 'trial') {   // người mới: ba hàng làm quen trước, chưa gọi việc hay số liệu
      say(L().welcome_msg); $('stats').replaceChildren();
      if (prIdx < 0) prIdx = 0;
      return showPractice();
    }
    if (askBai && !window.__baiDone) {
      window.__baiDone = true;
      try { sessionStorage.removeItem('dpt-bai'); } catch (e) {}
      try { await api('/focus', { sutta: askBai }); } catch (e) { if (baiFromUrl) say(errText(e.message), true); }
    }
    loadTask();
    if (me.can_review) { show('v-review'); loadReview(); }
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
      const i = await api('/me'); me = i.user; passkeyOpen = !!i.passkey_open; markAuth(me); await render();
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

  // Khung sửa từng chữ, dùng chung cho việc thật và hàng tập. Không có ô gõ cả câu.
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
          if (active && w.n === (m.sel != null ? m.sel : Math.min(...m.open))) cls += ' open';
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
    // Ghi chữ vào ô ghi chú duy nhất của hàng và đánh dấu "Chữ chưa chắc" (không chặn việc gửi).
    function noteDoubt(text) {
      const f = $('f-task'); if (!f || !f.dbt_word) return false;
      f.dbt_word.checked = true;
      const t = f.note, have = t.value.split(/,\s*/).filter(Boolean);
      if (!have.includes(text)) t.value = have.concat(text).join(', ').slice(0, 600);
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
      const doubtBtn = (txt) => dptFix.doubtButton({ C, record: () => noteDoubt(txt), info: () => infoBtn('ed_doubt') });   // lõi dùng chung: assets/dpt-fix.js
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
      // Chữ gốc ở cột 2 và bằng chứng của máy (nếu máy đã sửa hoặc đã nghi)
      const mk0 = w.mark, fixed = !!(mk0 && mk0.fx != null);
      if (mk0 && (mk0.o != null || mk0.t)) {
        const ev = mk('div', 'tnv-ed-row tnv-ed-evid');
        if (mk0.o != null) ev.append(mk('span', '', C.ed_orig(mk0.o)), infoBtn('ed_orig'));
        if (mk0.t) ev.append(mk('span', 'tnv-small', mk0.t));
        box.append(ev);
      }
      const lab = mk('div', 'tnv-ed-row');
      lab.append(mk('span', '', cands.length ? C.ed_pick1 : fixed ? C.ed_fixed : C.ed_none), infoBtn(cands.length ? 'ed_pick' : 'ed_type'));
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
      // Gõ chữ khác: máy kiểm ngay với Pāli của hàng; hoa, thường theo bản dịch (assets/dpt-fix.js).
      const ow = dptFix.ownWord({ C, base, pali: m.pali, onEnter: () => { if (!use.disabled) use.click(); },
        onChange: (t, has) => { typed = t; if (has) pick = null; sync(); } });   // đang gõ thì chữ gõ thay chữ đã chọn: nút chỉ sáng khi chữ gõ khớp cột 1
      const own = ow.row, input = ow.input, verdict = ow.verdict;
      const doubtRow = mk('div', 'tnv-ed-row'); doubtRow.append(...doubtBtn(base));
      own.append(infoBtn('ed_type'));
      use.addEventListener('click', () => { const v = typed || pick; if (v) set(w.n, v); });
      const act = mk('div', 'tnv-ed-row'); act.append(use, rev, infoBtn('ed_own'));
      const keepNote = mk('p', 'tnv-small tnv-ed-keep', fixed ? C.ed_keep_fx(w.text) : C.ed_keep_tr(w.text));
      box.append(own, verdict, act, keepNote, doubtRow);
      sync();
      if (window.dptTuDien && window.dptTuDien.canAdd()) {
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
      box.append(panel(m.words[m.sel != null ? m.sel : list[0]]));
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
    misReset(page); nbReset(page);
  }
  // Xem hàng kế cận (chỉ đọc): ít nhất một hàng trước và hai hàng sau, nếu có. Không đổi gì ở hàng đang làm.
  let nbPage = null;
  function nbReset(page) { nbPage = page; const d = $('nb-wrap'); if (d) { d.open = false; $('nb-body').replaceChildren(); } }
  function nbRender() {
    const C = L(), body = $('nb-body'); body.replaceChildren();
    const rows = nbPage && nbPage.rows, at = nbPage && nbPage.at;
    if (!rows) { body.append(mk('p', 'tnv-small', C.nb_none)); return; }
    const pick = [];
    for (const i of [at - 2, at - 1]) if (rows[i] && (i === at - 1 || !rows[at - 1].hasVi)) pick.push([i, C.nb_prev]);
    for (const i of [at + 1, at + 2]) if (rows[i]) pick.push([i, C.nb_next]);
    if (!pick.length) { body.append(mk('p', 'tnv-small', C.nb_none)); return; }
    for (const [i, rel] of pick) {
      const r = rows[i], div = mk('div', 'tnv-nb-row');
      div.append(mk('span', 'tnv-small', `${rel} · ${r.label}`));
      const pa = mk('p', 'tnv-nb-p'), vi = mk('p', 'tnv-nb-v');
      pa.lang = 'pi'; setText(pa, r.pali.flatMap((g) => g.sg.map((x) => x.text)).join(' '));
      vi.lang = 'vi'; setText(vi, r.vi.map((g) => norm(segsText(g.segs))).join(' '));
      div.append(pa, vi); body.append(div);
    }
  }
  document.addEventListener('toggle', (ev) => { if (ev.target && ev.target.id === 'nb-wrap' && ev.target.open) nbRender(); }, true);

  // Ngữ cảnh kinh cho người kiểm lượt hai (Sư dặn 17/12/2026): hai hàng trước, hàng đang xét (tô nhẹ), hai hàng sau, đọc từ trang tĩnh /dpt/<bài>/
  // sẵn có (dùng lại pageRows, không gọi Worker hay D1); mặc định gập, chỉ nạp khi người kiểm mở.
  let rcTask = null;
  function rcReset(t) {
    rcTask = t; const d = $('rc-wrap'); if (!d) return;
    d.open = false; $('rc-body').replaceChildren();
    const first = String(t.row || '').split(/[–-]/)[0].trim();
    $('rc-full').href = '/dpt/' + encodeURIComponent(t.sutta) + '/' + (first ? '#' + encodeURIComponent(first) : '');
  }
  async function rcRender() {
    const C = L(), body = $('rc-body'), t = rcTask; if (!t) return;
    body.replaceChildren(mk('p', 'tnv-small', C.rc_wait));
    const rows = await pageRows(t.sutta), at = t.row_no - 1, cur = rows && rows[at];
    if (rcTask !== t) return;   // người kiểm đã sang ca khác
    body.replaceChildren();
    // Chỉ cần đúng số hàng và nhãn hàng (không đòi khớp chữ Pāli như hàng việc: đây chỉ để đọc ngữ cảnh)
    const page = cur && (cur.label === '—' || cur.label === norm(t.row)) ? { rows, at } : null;
    if (!page) { body.append(mk('p', 'tnv-small', C.rc_none)); return; }
    for (let i = page.at - 2; i <= page.at + 2; i++) {
      const r = page.rows[i]; if (!r) continue;
      const div = mk('div', 'tnv-nb-row' + (i === page.at ? ' cur' : ''));
      div.append(mk('span', 'tnv-small', `${C.rel[Math.sign(i - page.at)]} · ${r.label}`));
      const pa = mk('p', 'tnv-nb-p'), vi = mk('p', 'tnv-nb-v');
      pa.lang = 'pi'; setText(pa, r.pali.flatMap((g) => g.sg.map((x) => x.text)).join(' '));
      vi.lang = 'vi'; setText(vi, r.vi.map((g) => norm(segsText(g.segs))).join(' '));
      div.append(pa, vi); body.append(div);
    }
  }
  document.addEventListener('toggle', (ev) => { if (ev.target && ev.target.id === 'rc-wrap' && ev.target.open) rcRender(); }, true);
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
  // Ba hàng thật (DN 2 một hàng, MN 10 hai hàng), đúng chữ trên trang kinh; làm ngay trên khung việc thật,
  // KHÔNG gọi máy chủ, không tính số liệu. Việc là xử lý cột 3 (bản máy đã rà soát); cột 1, cột 2 không sửa.
    const T_SG = 'Máy nghi chữ Pāli viết sai. Có thể là: Saṅghāṭi / Saṅghāti (theo bản Pāli của chính bài này: saṅghāṭiṁ, saṅghāṭipi, saṅghāṭiyā). Chưa sửa.';
  // Mỗi hàng tập là một "trang" nhỏ cùng cấu trúc với trang kinh: số câu đúng như trang /dpt/mn10/.
  const pRow = (label, sg, segs, b) => ({ label, pali: [{ b, sg: sg.map(([id, text]) => ({ id, text })) }], vi: segs ? [{ b, segs }] : [], hasVi: !!segs });
  const P0 = pRow('8.3', [['8.3', '“tvaṁ pana, samma jīvaka, kiṁ tuṇhī”ti?']],
    ['—Này khanh ', { fx: 'Jīvaka', o: 'Jìvaka', t: 'Chữ gốc: Jìvaka · Sửa theo bản Pāli của chính bài này: jīvaka, jīvako, jīvakaṁ' }, ', sao ngươi lại yên lặng như vậy?'], 38);
  const P1 = pRow('1.2', [['1.2', 'ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo.']],
    ['Một thời Thế Tôn ở xứ Kuru (Câu-lâu), ', { fq: 'Kammasadhamma', t: 'Máy nghi chữ Pāli thiếu dấu. Đối chiếu cột 1 (kammāsadhammaṁ). Chưa sửa.' }, ' (kiềm-ma sắt đàm) là đô thị của xứ Kuru.'], 2);
  const P2 = pRow('8.1', [['8.1', 'Puna caparaṁ, bhikkhave, bhikkhu abhikkante paṭikkante sampajānakārī hoti, ālokite vilokite sampajānakārī hoti, samiñjite pasārite sampajānakārī hoti, saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti, asite pīte khāyite sāyite sampajānakārī hoti, uccārapassāvakamme sampajānakārī hoti, gate ṭhite nisinne sutte jāgarite bhāsite tuṇhībhāve sampajānakārī hoti.']],
    ['Lại nữa, này các Tỷ-kheo, Tỷ-kheo, khi bước tới bước lui, biết rõ việc mình đang làm; khi ngó tới ngó lui, biết rõ việc mình đang làm; khi co tay, khi duỗi tay, biết rõ việc mình đang làm; khi mang áo ', { fq: 'Sanghati', t: T_SG }, ' (Tăng già lê), mang bát, mang y, biết rõ việc mình đang làm; khi ăn, uống, nhai, nếm, biết rõ việc mình đang làm; khi đại tiện, tiểu tiện, biết rõ việc mình đang làm; khi đi, đứng, ngồi, ngủ, thức, nói, im lặng, biết rõ việc mình đang làm.'], 20);
  const PRACTICE = [
    // `hot`: chữ ở cột 3 được viền lên khi bấm nhầm.
    { sutta: 'dn2', row: '8.3', hot: 'Jīvaka', page: { rows: [P0], at: 0 },
      check: (d) => d === 'keep' ? 'ok' : d === 'skip' ? 'ok_skip' : 'no_agree',
      fb: {
        vi: { ok: 'Đúng. Bản dịch viết "Jìvaka", máy đã sửa thành "Jīvaka" theo cột 1 (jīvaka). Cột 3 không còn gì phải sửa.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở hàng này, cột 3 đã đúng theo cột 1 (jīvaka).',
              no_agree: 'Quý vị xem lại chữ "Jīvaka" ở cột 3 giúp: máy đã sửa đúng theo cột 1, không cần đổi gì. Xin bấm "Đồng ý bản máy"; thử bao nhiêu lần cũng được.' },
        en: { ok: 'Correct. The translation had "Jìvaka"; the machine changed it to "Jīvaka" following column 1 (jīvaka). Nothing else needs fixing in column 3.',
              ok_skip: 'When unsure, leaving it for someone else is right. On this row column 3 already matches column 1 (jīvaka).',
              no_agree: 'Please look again at "Jīvaka" in column 3: the machine has fixed it in line with column 1, so nothing needs changing. Tap "Agree with the machine"; you may try as often as you like.' } } },
    { sutta: 'mn10', row: '1.2', hot: 'Kammasadhamma', page: { rows: [P1], at: 0 },
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Kammāsadhamma/.test(x) && !/Kammasadhamma/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Tên Pāli trong bản dịch mất dấu; đối chiếu cột 1 (kammāsadhammaṁ) thì viết là "Kammāsadhamma". Chỉ đổi tên ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (kammāsadhammaṁ) thì "Kammasadhamma" viết là "Kammāsadhamma".',
              no_keep: 'Quý vị xem lại chữ được gạch ở cột 3 giúp: "Kammasadhamma". Đối chiếu cột 1 (kammāsadhammaṁ), đổi chữ ấy ở khung sửa chữ rồi bấm lại; thử bao nhiêu lần cũng được.',
              no_fix: 'Chữ "Kammasadhamma" còn chưa đổi. Xin bấm gợi ý lấy từ cột 1, hoặc nhập "Kammāsadhamma" (có ā) rồi bấm "Dùng chữ này".' },
        en: { ok: 'Correct. The Pāli name lost its marks; column 1 (kammāsadhammaṁ) gives "Kammāsadhamma". Only that name changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (kammāsadhammaṁ) gives "Kammāsadhamma" for "Kammasadhamma".',
              no_keep: 'Please look again at the underlined word in column 3: "Kammasadhamma". Compare column 1 (kammāsadhammaṁ), change it in the editing box and tap again; you may try as often as you like.',
              no_fix: '"Kammasadhamma" is not changed yet: tap the suggestion from column 1, or type "Kammāsadhamma" (with ā) and tap "Use".' } } },
    { sutta: 'mn10', row: '8.1', hot: 'Sanghati', page: { rows: [P2], at: 0 },
      check: (d, prop) => { const x = norm(prop); return d === 'keep' ? 'no_keep' : d === 'skip' ? 'ok_skip' : (/Saṅghāṭi/.test(x) && !/Sanghati/.test(x)) ? 'ok' : 'no_fix'; },
      fb: {
        vi: { ok: 'Đúng. Chữ Pāli trong bản dịch thiếu dấu; đối chiếu cột 1 (saṅghāṭi…) thì viết là "Saṅghāṭi". Chỉ đổi chữ ấy, lời dịch còn lại giữ nguyên.',
              ok_skip: 'Không chắc thì để người khác xem là đúng cách. Ở đây theo cột 1 (saṅghāṭi…) thì "Sanghati" viết là "Saṅghāṭi".',
              no_keep: 'Quý vị xem lại chữ được gạch ở cột 3 giúp: "Sanghati". Đối chiếu cột 1 (saṅghāṭi…), đổi chữ ấy ở khung sửa chữ rồi bấm lại; thử bao nhiêu lần cũng được.',
              no_fix: 'Chữ "Sanghati" còn chưa đổi. Xin bấm gợi ý lấy từ cột 1, hoặc nhập "Saṅghāṭi" (có ṅ, ā, ṭ) rồi bấm "Dùng chữ này".' },
        en: { ok: 'Correct. The Pāli word lacks its diacritics; column 1 (saṅghāṭi…) gives "Saṅghāṭi". Only that word changes; the rest of the translation stays.',
              ok_skip: 'When unsure, leaving it for someone else is right. Here column 1 (saṅghāṭi…) gives "Saṅghāṭi" for "Sanghati".',
              no_keep: 'Please look again at the underlined word in column 3: "Sanghati". Compare column 1 (saṅghāṭi…), change it in the editing box and tap again; you may try as often as you like.',
              no_fix: '"Sanghati" is not changed yet: tap the suggestion from column 1, or type "Saṅghāṭi" (with ṅ, ā, ṭ) and tap "Use".' } } },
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
    show('practice'); show('practice-again', false); show('cur', false); show('task-empty', false); waiting(false); show('lech-wrap', false);
    $('guide').open = true; show('task'); gyRender();
  }
  function practiceAnswer(decision) {
    const r = PRACTICE[prIdx], res = r.check(decision, proposalOf(ed.model())), lg = lang === 'en' ? 'en' : 'vi';
    const box = $('pr-fb'); prPassed = res.startsWith('ok');
    box.className = 'tnv-fb ' + (prPassed ? 'ok' : 'no'); setText(box, r.fb[lg][res]); show('pr-fb');
    // Bấm nhầm: viền đúng chữ cần xem ở cột 3.
    $('t-c3').querySelectorAll('.tnv-w.hint').forEach((x) => x.classList.remove('hint'));
    if (!prPassed) {
      const n = ed.model().words.findIndex((w) => w.text === r.hot), el = n < 0 ? null : $('t-c3').querySelector(`[data-w="${n}"]`);
      if (el) el.classList.add('hint');
    }
    if (prPassed) { const P = L().pr; setText($('t-send'), prIdx === PRACTICE.length - 1 ? P.go : P.next); $('t-send').disabled = false; show('skip', false); show('t-agree', false); }
  }
  async function practiceNext() {
    if (prIdx + 1 < PRACTICE.length) { prIdx++; showPractice(); $('practice').scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    // Người mới: báo máy chủ là đã làm quen xong (hàng tập không gửi gì). Chưa báo được thì ở lại hàng này để bấm lại.
    const first = !!(me && me.status === 'trial');
    if (first) {
      $('t-send').disabled = true;
      try { await api('/welcome/done', {}); const i = await api('/me'); me = i.user; markAuth(me); }
      catch (e) { $('t-send').disabled = false; say(errText(e.message), true); return; }
    }
    try { localStorage.setItem('dpt-practice', 'done'); } catch (e) {}
    prIdx = -1; current = null; $('f-task').noValidate = false; show('practice', false); show('pr-fb', false); show('skip');
    setText($('t-send'), L().submit); $('guide').open = false; show('practice-again');
    say(L().pr.done);
    if (first) await render(); else loadTask();
    $('msg').scrollIntoView({ block: 'center' });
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

  // Đang chờ người kiểm: hiện lời nhắn ở đầu khung, ẩn nút "Tiếp tục từ hàng" (chưa có hàng để tới).
  function waiting(on) { show('task-wait', on); $('v-work').classList.toggle('waiting', on); }
  async function loadTask() {
    loadStats(); loadProgress();
    if (prIdx >= 0) return showPractice();
    show('practice-again', true); $('guide').open = false;
    show('task', false); show('task-empty', false); waiting(false); show('lech-wrap');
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
      if (e.message === 'welcome_required') { const i = await api('/me'); me = i.user; markAuth(me); return render(); }
      // Người mới đã gửi đủ 10 hàng đang chờ xem: hiện lời nhắn ở đúng chỗ của việc, không phải báo lỗi.
      if (e.message === 'newcomer_wait') {
        current = null;
        // Lần đầu: "10 hàng đầu tiên"; đã từng có hàng được xem thì dùng câu cho các lần sau.
        let again = false;
        try { again = (await api('/stats')).reviewed > 0; } catch (err) { /* không đọc được thì giữ câu đầu */ }
        // Số hàng chờ do máy chủ báo (trần có thể thấp hơn 10); thiếu thì dùng 10.
        const n = e.data && Number.isInteger(e.data.waiting) ? e.data.waiting : 10;
        setText($('wait-text'), (again ? L().wait_again : L().wait_msg).replace('{n}', String(n)) + ' ' + L().wait_more); return waiting(true);
      }
      say(errText(e.message), e.message !== 'daily_cap');
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && booted && me && !$('task-wait').hidden) loadTask(); });
  // Chọn "Sửa bản máy": mở sẵn chữ máy nghi ở cột 3; câu còn lại khoá. Danh sách chữ đã đổi hiện bên dưới.
  const ed = makeEditor({ col: () => $('t-c3'), box: () => $('editors'),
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
    const needRsn = v === 'change' && !current.practice;
    show('why-wrap', needRsn);
    $('t-send').disabled = !v || (needRsn && !$('f-task').rsn.value);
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
      // Một ô ghi chú duy nhất. Nhóm đi cùng ghi chú: thừa chữ, thiếu ý, khác. Nhóm cho Quản trị: chữ chưa chắc, nghi tách đoạn, nghi nguồn.
      // Chọn cả hai nhóm thì chép lời ghi vào cả hai nơi.
      const txt = f.note.value.trim(), tags = [f.mm_thua.checked && 'Thừa chữ', f.mm_thieu.checked && 'Thiếu ý', f.nd_other.checked && 'Khác'].filter(Boolean);
      const note = [tags.length ? `[${tags.join(', ')}]` : '', tags.length || !f.dbt_word.checked && !f.dbt_split.checked && !f.dbt_source.checked ? txt : ''].filter(Boolean).join(' ').slice(0, 600);
      const why = ['word', 'split', 'source'].filter(k => f['dbt_' + k].checked), dtxt = why.length ? txt.slice(0, 400) : '';
      await api(`/tasks/${current.id}/submit`, { decision: f.decision.value, proposal: f.decision.value === 'change' ? proposalOf(ed.model()) : null, note, reason: f.decision.value === 'change' ? (f.rsn.value || undefined) : undefined, doubt: (why.length || dtxt) ? { why, note: dtxt } : undefined });
      say(L().thanks); loadTask();
    } catch (e) {
      if (e.message === 'newcomer_wait') return loadTask();
      say(errText(e.message), true); if (e.message === 'not_claimed') loadTask();
    }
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
  // Chọn nhóm lý do thì nút Gửi mới sáng (khi đang sửa chữ)
  document.querySelectorAll('input[name=rsn]').forEach((r) => r.addEventListener('change', () => { if (current && ed.model()) sync(); }));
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
      fillPair('r', currentReview.task); rcReset(currentReview.task);
      show('r-new', !!currentReview.newcomer);
      show('r-re', !!currentReview.recheck);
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
  // Số có dấu phân cách hàng nghìn theo ngôn ngữ trang (14.589 hoặc 14,589); chuỗi như "75%" hay "—" giữ nguyên.
  function fmtNum(n) { return typeof n === 'number' && isFinite(n) ? n.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB') : String(n); }
  async function loadAdmin() {
    let d;
    try { d = await api('/admin/overview', {}); } catch (e) { say(errText(e.message), true); return; }
    const st = $('adm-stats'); st.replaceChildren();
    // Ô số tổng quan: số có dấu phân cách hàng nghìn, màu dịu theo ý nghĩa (chỉ là CSS; dữ liệu giữ nguyên).
    const TONE = { pending_reviews: 'warn', tu_dien_cho: 'warn', accepted_week: 'good', tasks_done: 'good', returned_week: 'bad' };
    for (const [k, label] of Object.entries(L().st)) {
      const v = d.stats[k], li = document.createElement('li');
      li.className = 'nv-tile ' + (v == null || Number(v) === 0 ? 'nv-mute' : (TONE[k] ? 'nv-' + TONE[k] : ''));
      li.append(mk('span', 'nv-n', v == null ? '—' : fmtNum(v)), mk('span', 'nv-l', label)); st.append(li);
    }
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
    // Ô số có nền dịu theo ý nghĩa (nv-warn, nv-good, nv-bad, nv-mute); số thẳng hàng nhờ tabular-nums ở CSS.
    const cellTone = (tr, v, tone) => { const td = document.createElement('td'); td.append(mk('span', 'nv-pill nv-' + tone, fmtNum(v))); tr.append(td); };
    const pp = $('adm-prog-p'); pp.replaceChildren();
    for (const x of P.people) {
      const tr = document.createElement('tr');
      cell(tr, x.name); cell(tr, x.focus ? code(x.focus) : L().ap_auto); cell(tr, x.last_sutta ? `${code(x.last_sutta)} · ${x.last_row}` : '—');
      cell(tr, x.last_at ? dayText(x.last_at) : '—'); cell(tr, `${fmtNum(x.sent)} / ${fmtNum(x.kept)}`); pp.append(tr);
    }
    const ps = $('adm-prog-s'); ps.replaceChildren();
    for (const x of P.suttas) { const tr = document.createElement('tr'); cell(tr, code(x.sutta)); cell(tr, `${fmtNum(x.done)} / ${fmtNum(x.total)}`); cellTone(tr, x.pending, x.pending > 0 ? 'warn' : 'mute'); ps.append(tr); }
    const tb = $('adm-vols'); tb.replaceChildren();
    for (const v of d.volunteers) {
      const tr = document.createElement('tr');
      const pct = v.k16.decided ? Math.round(v.k16.accuracy * 100) : null;
      for (const c of [v.display_name, L().roles[v.role], L().states[v.status] + (v.can_invite ? '' : ' · ✕✉')]) { const td = document.createElement('td'); setText(td, c); tr.append(td); }
      cellTone(tr, v.k16.kept, v.k16.kept > 0 ? '' : 'mute');
      cellTone(tr, pct == null ? '—' : pct + '%', pct == null ? 'mute' : (pct >= 80 ? 'good' : (pct < 60 ? 'bad' : '')));
      if (v.newc) {   // đang ở giai đoạn mới
        const sp = mk('span', 'tnv-newc', L().newc(v.newc.kept, v.newc.seen));
        tr.children[2].append(' ', sp, infoBtn('newc'));
      }
      const td = document.createElement('td'); td.className = 'tnv-acts';
      if (v.status !== 'locked' && v.id !== me.id) {
        if (v.role === 'ra_soat' && !v.newcomer) td.append(button(L().promote, () => act(v.id, 'promote')));
        if (v.role === 'kiem_duyet') td.append(button(L().demote, () => act(v.id, 'demote')));
        if (v.status === 'paused') td.append(button(L().unpause, () => act(v.id, 'unpause')));
        else td.append(button(L().pause, () => act(v.id, 'pause')));
        td.append(button(v.can_invite ? L().stop_invite : L().allow_invite, () => act(v.id, v.can_invite ? 'stop_invite' : 'allow_invite')));
        // Góp từ điển (assets/dpt-tu-dien.js): giao hoặc thôi quyền duyệt; mở lại nút góp khi bị tạm khoá.
        if (v.status === 'active' && !v.newcomer) td.append(button(v.duyet_tu_dien ? L().dict_revoke : L().dict_grant, () => act(v.id, v.duyet_tu_dien ? 'revoke_dict' : 'grant_dict')), infoBtn('dict_grant'));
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
  window.dptTnv = { api, demo: DEMO, code, title: suttaTitle, me: () => me, passkeyOpen: () => passkeyOpen, current: () => current, lang: () => lang, say, errText, reloadAdmin: () => loadAdmin(),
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
    if (demoState.who === 'cho') prIdx = -1;   // xem ngay lời nhắn lúc chờ, không qua hàng tập
    const vi = lang === 'vi', bar = document.createElement('div'); bar.className = 'tnv-demo'; bar.setAttribute('role', 'note');
    const b = document.createElement('b'); setText(b, vi ? 'Bản xem thử' : 'Preview'); bar.append(b);
    bar.append(vi ? ': số liệu giả, không gửi gì lên máy chủ. Xem với vai: ' : ': sample data, nothing is sent. View as: ');
    [['khach', vi ? 'Khách' : 'Guest'], ['tnv', vi ? 'Người góp sức' : 'Contributor'], ['quantri', vi ? 'Quản trị' : 'Admin'], ['thu', vi ? 'Người mới' : 'Newcomer'], ['cho', vi ? 'Người mới đang chờ xem' : 'Newcomer waiting']].forEach(([k, t], i) => {
      if (i) bar.append(' · ');
      const a = document.createElement('a'); a.href = '?xem=' + k; setText(a, t);
      if (demoState.who === (k === 'thu' ? 'trial' : k)) a.setAttribute('aria-current', 'true');
      bar.append(a);
    });
    const h = document.querySelector('h1.title'); h.parentNode.insertBefore(bar, h);
  }
  start();
})();
