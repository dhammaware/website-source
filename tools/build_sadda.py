#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Sinh trang tĩnh cho mục từ DhammaSadda: /sadda/<id>/ và /en/sadda/<id>/ (Khung kỹ thuật Web 1.4).
Dùng:  python3 tools/build_sadda.py <thư mục dữ liệu> [--draft] [--today YYYY-MM-DD]
 - Chỉ mục đã duyệt và có ngày đăng (publish_date, mặc định = approved_date) tới hạn (<= hôm nay, giờ Việt Nam) mới được sinh.
   GitHub Actions (.github/workflows/sadda-daily.yml) chạy lệnh này mỗi ngày với data/sadda; không dùng AI.
 - Mỗi tệp <id>.json là một mục từ. Chỉ mục có status "approved" mới sinh bản chính thức.
 - --draft: sinh cả mục chưa duyệt để Sư xem trước; trang có biểu ngữ "nháp" và noindex, KHÔNG vào sitemap.
Không dùng JavaScript; chữ có sẵn trong HTML."""
import sys, json, html, pathlib, datetime, re
from zoneinfo import ZoneInfo
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://dhammaware.org"
esc = lambda s: html.escape(s, quote=True)

L = {
 "vi": {"lang":"vi","wod_cap":"Từ của ngày","srch_label":"Tìm một từ Pāli","srch_ph":"Tìm từ Pāli — gõ không dấu cũng được, vd: panna hay paññā","srch_ph_s":"Tìm từ Pāli, vd: panna","srch_none":"Chưa thấy từ nào khớp trong các từ đã đăng.","srch_err":"Chưa tải được dữ liệu tìm kiếm; vẫn có thể chọn từ trong danh sách bên dưới.","srch_n":"{n} từ khớp","wod_sub":"Mỗi ngày một từ","wod_full":"Xem mục từ đầy đủ","wod_none":"Câu kinh của từ này chưa nối được tới một đoạn cụ thể trên DhammaPāṭha; xin đọc câu kinh trong mục từ đầy đủ.","wod_more":"Mở chi tiết và các từ liên quan","wod_less":"Thu gọn chi tiết","wod_h1":"Cấu tạo và phát âm","wod_h2":"Biến cách","wod_h3":"Các từ liên quan","wod_ipa":"IPA","wod_root":"Cấu tạo","tip_label":"Giải thích","tip_all":"Các từ đã đăng","home":"DhammaSadda","back":"Trang chủ","index":"Từ vựng","pos":"Loại từ","syl":"Âm tiết","read":"Đọc gợi ý",
  "mean":"Nghĩa",
  "idx_title":"DhammaSadda · Từ vựng Pāli","idx_desc":"DhammaSadda, ứng dụng web về từ vựng Pāli, mỗi ngày một từ, có nghĩa, ngữ pháp và câu kinh, ghi rõ nguồn. Không cần tài khoản.","idx_lead":"Mỗi từ Pāli một trang: nghĩa có nguồn, ngữ pháp và câu kinh.","idx_h":"Các từ đã đăng","idx_count":"mục từ","tp_all":"Tất cả","tp_tip":"Bấm một nhóm để xem các từ trong nhóm và mở các cụm nhỏ hơn. Bấm “Tất cả” để trở về danh sách đầy đủ. Số trên thẻ là số mục từ đã đăng; một từ có thể thuộc nhiều cụm.","az_label":"Nhảy tới chữ cái",
  "form":"Ngữ pháp","tn_nav":"Sáu phần của mục từ","tn1":"Chữ và từ loại","tn2":"Phát âm","tn3":"Cấu tạo","tn4":"Nghĩa","tn5":"Câu kinh","tn6":"Liên quan","h_t1":"Chữ Pāli và từ loại","h_t2":"Phát âm","h_t3":"Cấu tạo","h_t4":"Nét nghĩa","h_t6":"Từ đồng căn và từ liên quan","tip_t2":"Phiên âm IPA, gợi ý đọc theo chuẩn Pāli Sri Lanka và âm tiết. Không có gì được gửi đi khi xem.","tip_t5":"Câu kinh và chú giải có ghi nguồn. Liên kết sang DhammaPāṭha chỉ hiện khi tìm đúng câu; chưa chắc thì chỉ ghi chú, không nối đoán.","gcase":"Cách (Kaccāyana)","gfunc":"Chức năng","gsg":"Số ít","gpl":"Số nhiều","tip_gpat":"Những cách nào dùng chung một dạng chữ trong nhóm danh từ này, để khi đọc câu kinh không nhầm cách. Đối chiếu từ chính các bảng biến cách của mục từ (nguồn DPD).","fparts_h":"Các phần của chữ","fcomp":"Loại từ ghép","tip_fparts":"Chữ Pāli thường được ghép từ các phần: căn từ là gốc mang nghĩa chính, tiền tố đứng trước căn từ, hậu tố đứng sau để tạo loại từ, và từ ghép là hai chữ hay nhiều chữ nối lại. Bảng này tách chuỗi cấu tạo của DPD thành từng phần cho dễ đọc.","gx_to":"Tới câu kinh số","gx_note":"Dạng được tô sáng có mặt trong câu kinh minh hoạ; số nhỏ bên cạnh nối tới câu ấy.","tip_gx":"Chỉ là chữ có mặt trong câu. Một dạng dùng chung cho nhiều cách thì chưa nói được câu ấy đang dùng ở cách nào; xin xem ghi chú dưới câu kinh.","tip_gtab":"Mỗi hàng là một cách. Cột Chức năng nói cách ấy thường dùng để làm gì trong câu; bảng gồm bảy cách chính và Hô cách (ālapana). Tên cách theo Kaccāyana.","gnote":"Có chỗ hình thái trùng nhau giữa các cách. Mỗi cách vẫn giữ một dòng riêng, vì chức năng khác nhau.","gsrc":"Bảng biến cách, cấu tạo: DPD (CC BY-NC-SA 4.0). Tên các cách, câu sūtra và lời giải chức năng: Kaccāyana-vyākaraṇa, Kārakakappa; số sūtra (bản VRI/CST4, tipitaka.org) chỉ hiện khi mục có dữ liệu.","gk":"sūtra","rel":"Từ liên quan","ex":"Câu kinh","t1":"Chánh tạng","t2":"Chú giải","hintnote":"Nhấn âm đầu theo quy tắc nhấn của từ Pāli; khi tụng, chỗ nhấn có thể khác tùy truyền thống.","hintnote_at":"Nhấn ở âm “{s}” theo quy tắc nhấn của từ Pāli; khi tụng, chỗ nhấn có thể khác tùy truyền thống.","exnote":"","tip_ai":"Bản dịch Việt: bản nháp của AI, chờ người biên tập.","tip_mc":"Bản dịch Việt: Hòa thượng Thích Minh Châu (qua SuttaCentral).","contact":"Mọi đóng góp, chỉ dẫn xin gửi email về <a href=\"mailto:feedback@dhammaware.org\">feedback@dhammaware.org</a>.","excredit":"Bản Pāli: Tam Tạng Pāḷi theo bản Chaṭṭha Saṅgāyana (VRI), nguồn tipitaka.org (kho VipassanaTech/tipitaka-xml, Vipassana Research Institute); điều kiện của nguồn: dùng miễn phí, phi thương mại, có ghi nguồn VRI. Bản Anh của Bhikkhu Sujato (nếu có): CC0.","other":"Bản tiếng Anh","dptlink":"Đọc câu này trong bài kinh (DhammaPāṭha)","title":"{w} · nghĩa và câu kinh · DhammaSadda","title0":"{w} · nghĩa · DhammaSadda",
  "draft":"<b>Nháp chờ Tổng Biên tập duyệt.</b> Trang này chưa công khai: chưa đối chiếu PTS, chưa đối chiếu bốn từ điển Pāli–Việt; bản dịch Việt của câu kinh, cách đọc và IPA do AI viết, cần kiểm.",
  "credit_dpd":"Nghĩa gốc: Digital Pāḷi Dictionary (DPD), CC BY-NC-SA 4.0. Mục từ này phát hành theo CC BY-NC-SA 4.0.",
  "copy":"© 2026 Devamanussānaṃ","legal":"Bảo mật & Bản quyền",
  "sl_title":"Danh sách từ đã lưu","sl_tip_label":"Giải thích",
  "sl_tip_list":"Các từ đã lưu, giữ trong trình duyệt này. Có thể lọc theo trạng thái, theo chủ đề, và ôn lại bằng thẻ lật.",
  "sl_empty":"Chưa có từ nào được lưu. Ở trang của mỗi từ có nút “Lưu từ này”; từ đã lưu sẽ hiện ở đây.",
  "sl_status":"Trạng thái","sl_tip_status":"Trạng thái của mỗi từ do người học tự đặt, chỉ để sắp xếp việc học của mình.",
  "sl_topic":"Chủ đề","sl_tip_topic":"Các chủ đề do DhammaSadda gom sẵn. Một từ có thể thuộc nhiều chủ đề; từ chưa thuộc chủ đề nào chỉ hiện ở “Mọi chủ đề”.",
  "sl_all":"Tất cả","sl_review":"Cần xem lại","sl_known":"Đã quen","sl_alltopics":"Mọi chủ đề","sl_remove":"Bỏ lưu",
  "sl_nomatch":"Chưa có từ nào khớp với lựa chọn này. Xin chọn “Tất cả” hoặc “Mọi chủ đề”.",
  "sl_review_btn":"Ôn các từ này","sl_tip_review":"Mở từng thẻ cho các từ đang hiện trong danh sách. Không có điểm số hay xếp hạng; có thể dừng lúc nào cũng được.",
  "sl_flip":"Lật thẻ","sl_pos":"Thẻ {x} trong {y}","sl_tip_pos":"Chỉ cho biết đang ở thẻ nào trong lượt này. Không tính điểm và không lưu lại.",
  "sl_open":"Mở trang của từ này ›","sl_back":"Quay lại danh sách","sl_end":"Đã hết các thẻ trong lượt này.","sl_again":"Ôn lại từ đầu",
  "bk_more":"Mang danh sách sang máy khác","bk_tip_label":"Giải thích",
  "bk_more_intro":"Danh sách từ chỉ lưu ngay trên trình duyệt của máy này. Để giữ dự phòng hoặc mở trên điện thoại khác, xin sao chép đường dẫn bên dưới rồi tự gửi vào tin nhắn riêng (như Cloud của tôi trên Zalo) hoặc sổ ghi chú.",
  "bk_link_btn":"Sao chép liên kết giữ danh sách","bk_tip_link":"Đường dẫn này chứa sẵn danh sách từ ngay bên trong và được đọc ngay trên máy mở nó; DhammaWare không nhận hay lưu lại thông tin này. Mở đường dẫn trên máy mới sẽ gộp các từ vào danh sách hiện có mà không xoá mất từ cũ.",
  "bk_done_link":"Đã sao chép liên kết giữ danh sách.","bk_link_manual":"Trình duyệt chưa cho tự sao chép. Liên kết đã được chọn sẵn trong ô bên dưới; xin nhấn giữ và chọn Sao chép.",
  "bk_err_nolist":"Danh sách chưa có từ nào để tạo liên kết.",
  "bk_link_ok":"Đã gộp danh sách từ liên kết: thêm {added} từ, {existing} từ đã có sẵn, bỏ qua {skipped} mục không nhận ra.",
  "bk_link_err":"Liên kết này không đọc được nên chưa gộp. Danh sách hiện tại vẫn giữ nguyên.",
  "bk_file_sum":"Dùng tệp lưu trên máy",
  "bk_export_h":"Xuất danh sách","bk_export":"Xuất tệp","bk_tip_export":"Tạo một tệp trên máy này, gồm các từ đã lưu và trạng thái của từng từ. Nếu trình duyệt trong ứng dụng khác (ví dụ Zalo) không tải được tệp, xin mở trang này bằng trình duyệt thông thường, hoặc dùng nút “Sao chép nội dung”.",
  "bk_copy":"Sao chép nội dung","bk_tip_copy":"Sao chép toàn bộ nội dung danh sách để dán ở nơi khác, rồi dán vào ô bên dưới ở máy cần nhập. Dùng khi trình duyệt không tải được tệp.",
  "bk_import_h":"Nhập danh sách","bk_choose":"Chọn tệp","bk_tip_import":"Các từ trong tệp được thêm vào danh sách hiện có. Từ đã có thì giữ nguyên trạng thái đang có. Việc nhập diễn ra ngay trên máy này.",
  "bk_paste_label":"Hoặc dán nội dung đã sao chép","bk_paste_btn":"Nhập nội dung dán","bk_tip_paste":"Dán nội dung đã sao chép từ danh sách từ. Cách nhập giống như nhập tệp: từ đã có giữ nguyên trạng thái, việc nhập diễn ra ngay trên máy này.",
  "bk_file":"dhammasadda-danh-sach.json",
  "bk_done_export":"Đã tạo tệp dhammasadda-danh-sach.json.","bk_done_copy":"Đã sao chép nội dung danh sách.",
  "bk_copy_manual":"Trình duyệt chưa cho tự sao chép. Nội dung đã được chọn sẵn trong ô bên dưới; xin nhấn giữ và chọn Sao chép.",
  "bk_ok":"Đã nhập xong: thêm {added} từ, {existing} từ đã có sẵn, bỏ qua {skipped} mục không nhận ra.",
  "bk_err_format":"Tệp này không đúng dạng danh sách của DhammaSadda nên chưa nhập được. Danh sách hiện tại vẫn giữ nguyên.",
  "bk_err_size":"Tệp này quá lớn (giới hạn 256 KB và 2.000 mục) nên chưa nhập được. Danh sách hiện tại vẫn giữ nguyên.",
  "bk_err_empty":"Chưa có nội dung để nhập.","bk_err_read":"Chưa đọc được tệp này. Danh sách hiện tại vẫn giữ nguyên.",
  "sv_off":"Lưu từ này","sv_on":"Đã lưu","sv_list":"Xem danh sách đã lưu","sv_group":"Danh sách từ riêng",
  "sv_tip_off":"Từ đã lưu được giữ ngay trong trình duyệt này, không gửi đi đâu và không ai khác thấy. Có thể xuất danh sách thành tệp để tự giữ.",
  "sv_tip_on":"Bấm lại để bỏ lưu. Từ bỏ lưu chỉ mất khỏi danh sách trong trình duyệt này.",
  "sv_blocked":"Trình duyệt này đang không cho lưu dữ liệu của trang, nên danh sách chỉ giữ được đến khi đóng trang. Xin xuất tệp để giữ lại.",
  "ev":{"under_review":"đang đối chiếu","verified":"đã kiểm"},"srcname":{"dpd":"DPD"}},
 "en": {"lang":"en","wod_cap":"Word of the day","srch_label":"Find a Pāli word","srch_ph":"Find a Pāli word — diacritics optional, e.g. panna or paññā","srch_ph_s":"Find a Pāli word, e.g. panna","srch_none":"No published word matches.","srch_err":"The search data could not be loaded; you can still pick a word from the list below.","srch_n":"Matches: {n}","wod_sub":"One Pāli word a day","wod_full":"Open the full entry","wod_none":"This word's passage is not yet linked to a specific place in DhammaPāṭha; you can read the passage in the full entry.","wod_more":"Open details and related words","wod_less":"Collapse details","wod_h1":"Formation and pronunciation","wod_h2":"Declension","wod_h3":"Related words","wod_ipa":"IPA","wod_root":"Formation","tip_label":"Explanation","tip_all":"Published words","home":"DhammaSadda","back":"Home","index":"Vocabulary","pos":"Part of speech","syl":"Syllables","read":"Reading hint",
  "mean":"Meaning",
  "idx_title":"DhammaSadda · Pāli vocabulary","idx_desc":"One page per Pāli word: sourced meanings, grammar and passages.","idx_lead":"One page per Pāli word: sourced meanings, grammar and passages.","idx_h":"Published entries","idx_count":"words","tp_all":"All","tp_tip":"Choose a group to see its words and open its smaller topics. Choose “All” to return to the full list. Each number counts published entries; a word may belong to more than one topic.","az_label":"Jump to letter",
  "form":"Grammar","tn_nav":"The six parts of the entry","tn1":"Word","tn2":"Sound","tn3":"Formation","tn4":"Meanings","tn5":"Passages","tn6":"Related","h_t1":"Pāli word and part of speech","h_t2":"Pronunciation","h_t3":"Formation","h_t4":"Meanings","h_t6":"Cognates and related words","tip_t2":"IPA, a reading hint following Sri Lankan Pāli, and the syllables. Nothing is sent anywhere while you read.","tip_t5":"Passages from the canon and commentary with sources. The DhammaPāṭha link appears only when the exact passage is found; otherwise only a note is shown.","gcase":"Case (Kaccāyana)","gfunc":"Function","gsg":"Singular","gpl":"Plural","tip_gpat":"Which cases share one written form in this group of nouns, so you do not confuse the case when reading a passage. Compiled from the entry's own declension tables (source: DPD).","fparts_h":"Parts of the word","fcomp":"Compound type","tip_fparts":"A Pāli word is often built from parts: the root carries the core meaning, a prefix stands before the root, a suffix stands after it to form a type of word, and a compound joins two or more words. This list splits the DPD construction string into its parts for easier reading.","gx_to":"Go to passage number","gx_note":"A highlighted form occurs in an illustrative passage; the small number beside it links to that passage.","tip_gx":"This only shows that the word occurs in the passage. A form shared by several cases does not tell which case the passage uses; please see the note under the passage.","tip_gtab":"Each row is one case. The Function column says what that case is usually used for in a sentence; the table has the seven main cases and the vocative (ālapana). Case names follow Kaccāyana.","gnote":"In places the forms of different cases coincide. Each case still keeps its own row, because its function differs.","gsrc":"Declension tables and formation: DPD (CC BY-NC-SA 4.0). Case names, sūtra text and function lines: Kaccāyana-vyākaraṇa, Kārakakappa; sūtra numbers (VRI/CST4 edition, tipitaka.org) appear only where an entry has them.","gk":"sūtra","rel":"Related words","ex":"Passages","t1":"Canon","t2":"Commentary","hintnote":"Stress on the first syllable follows the Pāli word-stress rule; in chanting the emphasis may differ by tradition.","hintnote_at":"Stress on the syllable “{s}” follows the Pāli word-stress rule; in chanting the emphasis may differ by tradition.","exnote":"","contact":"Contributions and corrections are welcome by email: <a href=\"mailto:feedback@dhammaware.org\">feedback@dhammaware.org</a>.","en_sujato":"Translation: Bhikkhu Sujato, via SuttaCentral (bilara-data), public domain (CC0).","en_ai":"English wording: AI draft awaiting an editor (no published English translation of this commentary line was found).","excredit":"Pāli text: Tipiṭaka, Chaṭṭha Saṅgāyana edition (VRI), source tipitaka.org (repository VipassanaTech/tipitaka-xml, Vipassana Research Institute); terms of the source: free for non-commercial use with attribution to VRI. English by Bhikkhu Sujato (where given): CC0.","other":"Bản tiếng Việt","dptlink":"Read this passage in the sutta (DhammaPāṭha, Vietnamese)","title":"{w} · meaning and passages · DhammaSadda","title0":"{w} · meaning · DhammaSadda",
  "draft":"<b>Draft awaiting the Editor-in-Chief's approval.</b> Not public yet: not checked against PTS or the four Pāli–Vietnamese dictionaries; the Vietnamese rendering of the passages, the reading hint and the IPA are AI-written and need checking.",
  "credit_dpd":"Source of meaning: Digital Pāḷi Dictionary (DPD), CC BY-NC-SA 4.0. This entry is released under CC BY-NC-SA 4.0.",
  "copy":"© 2026 Devamanussānaṃ","legal":"Privacy & Copyright",
  "sl_title":"Saved words","sl_tip_label":"Explanation",
  "sl_tip_list":"The words you have saved, kept in this browser. You can filter by status and by topic, and review them with flip cards.",
  "sl_empty":"No words saved yet. Each entry page has a “Save this word” button; saved words appear here.",
  "sl_status":"Status","sl_tip_status":"You set the status of each word yourself. It is only a way to organise your own study.",
  "sl_topic":"Topic","sl_tip_topic":"Topics grouped by DhammaSadda. A word can belong to more than one; a word with no topic appears only under “All topics”.",
  "sl_all":"All","sl_review":"To review","sl_known":"Familiar","sl_alltopics":"All topics","sl_remove":"Remove",
  "sl_nomatch":"No saved word matches this choice. You can choose “All” or “All topics”.",
  "sl_review_btn":"Review these words","sl_tip_review":"Opens one card at a time for the words now shown. There are no scores or rankings; you can stop at any time.",
  "sl_flip":"Turn over","sl_pos":"Card {x} of {y}","sl_tip_pos":"Shows only which card you are on in this round. Nothing is scored or kept.",
  "sl_open":"Open this word’s page ›","sl_back":"Back to the list","sl_end":"There are no more cards in this round.","sl_again":"Start again",
  "bk_more":"Move list to another device","bk_tip_label":"Explanation",
  "bk_more_intro":"Your word list stays only in this browser. To keep a copy or open it on another device, copy the link below and save it in your personal notes or self-chat.",
  "bk_link_btn":"Copy link to keep list","bk_tip_link":"This link carries your word list inside itself and works only on your device; DhammaWare never receives or stores it. Opening the link on another device merges those words into your current list without erasing existing ones.",
  "bk_done_link":"The link that keeps your list has been copied.","bk_link_manual":"This browser would not copy automatically. The link is selected in the box below; press and hold, then choose Copy.",
  "bk_err_nolist":"There are no words in your list yet, so there is no link to make.",
  "bk_link_ok":"List merged from the link: {added} added, {existing} already in the list, {skipped} not recognised and skipped.",
  "bk_link_err":"This link could not be read, so nothing was merged. Your current list is unchanged.",
  "bk_file_sum":"Use a saved file instead",
  "bk_export_h":"Export","bk_export":"Export file","bk_tip_export":"Creates a file on your device with the saved words and the status of each. If a browser built into another app (for example Zalo) cannot download the file, open this page in an ordinary browser, or use the “Copy text” button.",
  "bk_copy":"Copy text","bk_tip_copy":"Copies the whole content of your list so you can paste it elsewhere, then paste it into the box below on the device where you want it. Use this when the browser cannot download a file.",
  "bk_import_h":"Import","bk_choose":"Choose file","bk_tip_import":"Words in the file are added to your current list. A word already there keeps its current status. Importing happens on your device.",
  "bk_paste_label":"Or paste copied text","bk_paste_btn":"Import pasted text","bk_tip_paste":"Paste the text you copied from your list. It is imported the same way as a file: a word already in the list keeps its status, and importing happens on your device.",
  "bk_file":"dhammasadda-danh-sach.json",
  "bk_done_export":"The file dhammasadda-danh-sach.json has been created.","bk_done_copy":"The content of your list has been copied.",
  "bk_copy_manual":"This browser would not copy automatically. The text is selected in the box below; press and hold, then choose Copy.",
  "bk_ok":"Import finished: {added} added, {existing} already in the list, {skipped} not recognised and skipped.",
  "bk_err_format":"This file is not in the DhammaSadda list format, so it could not be imported. Your current list is unchanged.",
  "bk_err_size":"This file is too large (limit 256 KB and 2,000 entries), so it could not be imported. Your current list is unchanged.",
  "bk_err_empty":"There is no text to import.","bk_err_read":"This file could not be read. Your current list is unchanged.",
  "sv_off":"Save this word","sv_on":"Saved","sv_list":"View saved list","sv_group":"Your word list",
  "sv_tip_off":"Words you save are kept in this browser only, are not sent anywhere and cannot be seen by anyone else. You can export the list as a file to keep yourself.",
  "sv_tip_on":"Press again to remove it. A removed word is deleted only from the list in this browser.",
  "sv_blocked":"This browser is not allowing the site to store data, so the list lasts only until you close the page. You can export a file to keep it.",
  "ev":{"under_review":"under review","verified":"checked"},"srcname":{"dpd":"DPD"}},
}

# Trang chủ theo ngôn ngữ: trang Anh phải tới ?lang=en, nếu không máy để tiếng Việt sẽ mở bản Việt
def home(lang): return "/?lang=en" if lang == "en" else "/"
def idx(lang): return "/sadda/" if lang=="vi" else "/en/sadda/"
def lang_pair(lang, other, href):
    # Nút ngôn ngữ gọn VI | EN (Sư duyệt 23/12/2026): ngôn ngữ đang xem là chữ đứng yên, ngôn ngữ kia là liên kết
    cells = {lang: f'<span class="lp-cur" aria-current="true" lang="{lang}">{lang.upper()}</span>', other: f'<a class="lang" href="{href}" hreflang="{other}" lang="{other}">{other.upper()}</a>'}
    return f'<span class="lang-pair" role="group">{cells["vi"]}{cells["en"]}</span>'
def url(lang, eid): return f"/sadda/{eid}/" if lang=="vi" else f"/en/sadda/{eid}/"


# ---- Liên kết sang DhammaPāṭha (Sư cho phép 09/12/2026) ----
_WORD = re.compile(r"[^\W\d_]+")
def pwords(s):
    """Tách chữ Pāli, chuẩn hoá ṁ thành ṃ để khớp bản Mahāsaṅgīti (DhammaPāṭha) với bản VRI (mục từ)."""
    return _WORD.findall(re.sub(r"<[^>]+>", " ", s).lower().replace("ṁ", "ṃ"))
_DPT_CACHE = {}
def dpt_slug(code):
    """Mã SuttaCentral (DN 2, MN 99, SN 46.37, AN 4.61) -> thư mục dpt/ đang có trong kho (kể cả bài gộp dạng an1.11-20)."""
    m = re.fullmatch(r"(DN|MN|SN|AN)\s?(\d+)(?:\.(\d+))?", code.strip())
    if not m: return None
    nk, a, b = m.group(1).lower(), m.group(2), m.group(3)
    slug = nk + a + ("." + b if b else "")
    if (ROOT/"dpt"/slug/"index.html").exists(): return slug
    if b:
        for d in (ROOT/"dpt").glob(f"{nk}{a}.*-*"):
            r = re.fullmatch(rf"{nk}{a}\.(\d+)-(\d+)", d.name)
            if r and int(r.group(1)) <= int(b) <= int(r.group(2)) and (d/"index.html").exists(): return d.name
    return None
def dpt_sentences(slug):
    """[(mã câu, chữ Pāli, số data-b, chữ Việt cùng cặp)] của một bài, đọc từ trang đã dựng.
    Duyệt theo vị trí: mỗi câu thuộc cặp (data-b) đứng ngay trước nó; chữ Việt của cặp gom từ các span.sn sau cùng data-b."""
    if slug not in _DPT_CACHE:
        h = (ROOT/"dpt"/slug/"index.html").read_text("utf-8")
        marks = [(m.start(), m.group(1)) for m in re.finditer(r'<span class="s[^"]*" data-b="(\d+)">', h)]
        def bof(pos):
            cur = None
            for st, bb in marks:
                if st > pos: break
                cur = bb
            return cur
        vi = {}
        for m in re.finditer(r'<span class="sn">(.*?)</span>(?=\s*(?:</span>|<span class="s))', h, flags=re.S):
            vi[bof(m.start())] = vi.get(bof(m.start()), "") + " " + m.group(1)
        out = []
        for m in re.finditer(r'<span class="sg" data-id="([^"]+)">(.*?)</span>', h, flags=re.S):
            bb = bof(m.start()); out.append((m.group(1), pwords(m.group(2)), bb, pwords(vi.get(bb, ""))))
        _DPT_CACHE[slug] = out
    return _DPT_CACHE[slug]
def _find(seq, key):
    return any(seq[k:k+len(key)] == key for k in range(len(seq)-len(key)+1))
def dpt_anchor(x):
    """Từ một câu kinh của mục từ (tầng canon) trả về '/dpt/<bài>/#<mã câu>' nếu bài và câu có thật trong kho, không thì None. Không đoán.
    Cách 1 (chữ Pāli): bản SuttaCentral hay tách câu ở dấu '…', nên chia câu mẫu theo '…' rồi đòi các đoạn khớp liên tiếp từng câu.
    Chỉ khớp theo chữ Pāli (mục từ không gắn với bản dịch của HT Minh Châu, Sư dặn 14/12/2026)."""
    if x.get("tier") != "canon": return None
    m = re.search(r"\b(DN|MN|SN|AN)\s?\d+(?:\.\d+)?", x.get("ref_vi", ""))
    slug = dpt_slug(m.group(0)) if m else None
    if not slug: return None
    sents = dpt_sentences(slug)
    chunks = [c for c in (pwords(c) for c in x["pali"].split("…")) if c]
    if chunks:
        # thử khoá 6, rồi 5, rồi 4 chữ đầu (câu của bản SuttaCentral có thể ngắn hơn câu mẫu); chỉ nhận khi chỉ có MỘT chỗ khớp
        for n in (6, 5, 4, 2):
            k0 = chunks[0][:n]
            if len(k0) < n or (n == 2 and len(chunks) < 2): continue
            hits = [j for j, (i, ws, _b, _v) in enumerate(sents) if _find(ws, k0) and (len(chunks) < 2 or all(
                    j+m < len(sents) and sents[j+m][1][:min(8, len(c))] == c[:min(8, len(c))] for m, c in enumerate(chunks[1:], 1)))]
            if len(hits) == 1: return f"/dpt/{slug}/#{sents[hits[0]][0]}"
            if hits and n >= 5: return f"/dpt/{slug}/#{sents[hits[0]][0]}"
    return None

def entry_forms(e):
    """Mọi dạng chữ (chữ thường) của một mục: lemma và các dạng trong bảng biến cách. Dùng chung cho liên kết và chỉ mục tìm."""
    forms = {e["lemma"].lower()}
    for tb in e.get("grammar",{}).get("tables",[]):
        for r in tb["rows"]:
            for c in (r[3], r[4]):
                for f in c.split(","):
                    if f.strip(): forms.add(f.strip().lower())
    return forms

def build_search_indexes(ents):
    """Hai chỉ mục tìm không dấu (S1d-2): khoá là chữ đã chuẩn hoá bằng search_normalize.fold_key, giá trị là danh sách mã mục (đã xếp).
    lemma: chữ Pāli chính của mục. forms: mọi dạng biến cách, một dạng có thể trỏ tới nhiều mục (không gộp nghĩa)."""
    from search_normalize import fold_key
    lem, frm = {}, {}
    for e in ents:
        lem.setdefault(fold_key(e["lemma"]), set()).add(e["id"])
        for f in entry_forms(e): frm.setdefault(fold_key(f), set()).add(e["id"])
    pack = lambda d: {"version": 1, "keys": {k: sorted(v) for k, v in sorted(d.items()) if k}}
    return pack(lem), pack(frm)

def render_related(e, lang):
    """Danh sách từ liên quan; chỉ nối tới mục đã đăng (LINKS), từ khác ghi chữ thường."""
    def relw(r):
        tid = LINKS.get(r["pali"].lower())
        return f'<a class="xl" href="{url(lang, tid)}">{esc(r["pali"])}</a>' if tid and tid != e["id"] else esc(r["pali"])
    return "".join(f'<li>{relw(r)} <span>{esc(r["vi"] if lang=="vi" else r["en"])}</span></li>' for r in e["related"])

# Tám cách: tên Việt, lời giải chức năng song ngữ và câu sūtra Pāli (Kaccāyana-vyākaraṇa, Kārakakappa; Sư và Gemini chốt 15/12/2026).
# Khoá là tên cách như lưu trong data/sadda (cột đầu của bảng biến cách); không ghi số sūtra.
CASE_INFO = {
 "paṭhamā": ("Chủ cách", "Chỉ nghĩa danh từ gốc; thường làm chủ ngữ trong câu.", "Nominal base meaning; typically the subject of a sentence.", "Liṅgatthe paṭhamā."),
 "dutiyā": ("Đối cách", "Chỉ đối tượng trực tiếp của hành động (kamma).", "Direct object of an action (kamma).", "Kammatthe dutiyā."),
 "tatiyā": ("Sử dụng cách", "Chỉ phương tiện, công cụ (karaṇa), tác nhân hoặc sự đi cùng (bằng, bởi, với).", "Means, instrument (karaṇa), agent, or accompaniment (by, with).", "Karaṇe tatiyā."),
 "catutthī": ("Chỉ định cách", "Chỉ người nhận hoặc mục đích hướng tới (sampadāna: cho, đến, vì).", "Recipient or purpose (sampadāna: to, for).", "Sampadāne catutthī."),
 "pañcamī": ("Xuất xứ cách", "Chỉ điểm xuất phát, sự tách rời hoặc nguyên nhân (apādāna: từ, do).", "Point of departure, separation, or cause (apādāna: from).", "Apādāne pañcamī."),
 "chaṭṭhī": ("Sở hữu cách", "Chỉ sự sở hữu hoặc mối quan hệ thuộc về (sāmī: của).", "Possession or relation (sāmī: of).", "Sāmismiṃ chaṭṭhī."),
 "sattamī": ("Định sở cách", "Chỉ nơi chốn, vị trí hoặc thời điểm (okāsa: ở, trong, tại, khi).", "Place, location, or time (okāsa: in, on, at).", "Okāse sattamī."),
 "ālapana": ("Hô cách", "Dùng khi gọi hoặc xưng hô trực tiếp (này…).", "Direct address (vocative).", "Ālapane ca."),
}

_PUNCT = ".,;:!?\"“”‘’()[]…—–-'"

def example_forms(examples):
    """Dạng chữ (chữ thường) có mặt trong các câu kinh minh hoạ: {dạng: [số thứ tự câu, từ 1]}.
    Chỉ so khớp chính xác từng chữ; chữ trùng ở nhiều cách thì chưa nói được đang ở cách nào (xem ghi chú dưới câu)."""
    out = {}
    for n, x in enumerate(examples, 1):
        for w in x["pali"].replace("ṁ", "ṃ").split():
            w = w.strip(_PUNCT).lower()
            if w and n not in out.setdefault(w, []): out[w].append(n)
    return out

def pattern_of(tb):
    """Tên mẫu biến cách của một bảng: chữ trong dấu “ ” ở tiêu đề (ví dụ “āpatti”); không có thì None."""
    m = re.search(r"“([^”]+)”", tb["vi"])
    return m.group(1) if m else None

def _load_patterns():
    f = ROOT / "data" / "declension-patterns.json"
    return json.loads(f.read_text("utf-8"))["patterns"] if f.exists() else {}
PATTERNS = _load_patterns()

def _load_formation():
    f = ROOT / "data" / "sadda-formation.json"
    return json.loads(f.read_text("utf-8")) if f.exists() else {"entries": {}}
FORMATION = _load_formation()
ROLE_LABEL = {"vi": {"root": "căn từ", "prefix": "tiền tố", "suffix": "hậu tố", "word": "từ thành phần"},
              "en": {"root": "root", "prefix": "prefix", "suffix": "suffix", "word": "component word"}}

def render_formation_parts(eid, lang, t):
    """Cấu tạo có cấu trúc (data/sadda-formation.json): từng phần kèm vai trò và nghĩa, rồi một câu giải thích ngắn.
    Chuỗi DPD gốc của mục vẫn hiện ở trên; không có dữ liệu cho mục này thì bỏ trống."""
    f = FORMATION["entries"].get(eid)
    if not f: return ""
    lab = ROLE_LABEL[lang]
    items = "".join(f'<li><b lang="pi">{keep_endings(p["text"])}</b> <small>{lab[p["role"]]}</small>: {keep_endings(p["gloss"][lang])}</li>' for p in f["parts"])
    comp = f'<p class="fcomp"><small>{esc(t["fcomp"])}: <span lang="pi">{keep_endings(f["compound"][lang])}</span></small></p>' if f.get("compound") else ""
    return (f'<h3 class="fh">{esc(t["fparts_h"])} {tip_i(t["tip_fparts"], t["tip_label"])}</h3>'
            f'<ul class="fparts">{items}</ul>{comp}<p class="fx">{soft_breaks(keep_endings(f["explain"][lang]))}</p>')

def keep_endings(text):
    """Giữ dấu gạch liền với đuôi chữ (-uyo, -assa) khi xuống dòng: bọc bằng span không ngắt dòng, chữ giữ nguyên nên sao chép vẫn đúng.
    Chỉ nhận dấu gạch đứng đầu chữ (kể cả ngay sau dấu ngoặc), không đụng dấu gạch nằm giữa hai chữ.
    Dùng ở mọi lời giải: quy luật biến cách, cấu tạo, ngữ pháp, chú câu kinh."""
    return re.sub(r"(?<![\w-])-\w+", lambda m: f'<span class="nb">{m.group(0)}</span>', esc(text))

PALI_SYLLABLE = re.compile(r"(?<=[aāiīuūeoṃṁ])(?=(?:[kgcjṭḍtdpb]h|[^\W\d_aāiīuūeoṃṁ])[aāiīuūeo])|"      # một phụ âm đứng trước nguyên âm: ca-ra
                           r"(?<=[^\W\d_aāiīuūeoṃṁ])(?=(?:[kgcjṭḍtdpb]h|[^\W\d_aāiīuūeohṃṁ])[aāiīuūeo])", re.I)  # hai phụ âm: ngắt ở giữa, pac-cu, paṭ-ṭhā
LONG_WORD = 14   # dài từ ngần này chữ mới có thể rộng hơn khung ở màn 320px, cỡ chữ Rất lớn

def soft_breaks(markup, pali=False, long=LONG_WORD):
    """Chữ Pāli rất dài: khi rộng hơn cả khung thì xuống dòng ở ranh giới âm tiết và hiện dấu gạch nối (tadavacchādana-/paccupaṭṭhāno).
    Dấu gạch do CSS vẽ (.sy::before), không nằm trong chữ, nên sao chép và tìm vẫn ra chữ nguyên. pali=False: chỉ nhận chữ có dấu Pāli.
    long: số chữ cái tối thiểu; tên mục từ cỡ chữ lớn nên lấy 9."""
    def word(m):
        w = m.group(0)
        if not pali and not re.search("[āīūṅñṭḍṇḷṃṁ]", w, re.I): return w
        cuts = [c.start() for c in PALI_SYLLABLE.finditer(w) if 3 <= c.start() <= len(w) - 3]
        return "".join(w[i:j] + ('<i class="sy"></i>' if j < len(w) else "") for i, j in zip([0] + cuts, cuts + [len(w)]))
    def token(m):
        t = re.sub(r"[^\W\d_]{%d,}" % long, word, m.group(0))
        return f'<span class="lw">{t}</span>' if t != m.group(0) else t
    return "".join(x if x.startswith("<") else re.sub(r"[^\s-]+-?", token, x) for x in re.split(r"(<[^>]+>)", markup))

def render_pattern(tb, lang, t):
    """Ghi chú quy luật của nhóm danh từ (data/declension-patterns.json) dưới bảng; không có mẫu thì bỏ trống."""
    p = PATTERNS.get(pattern_of(tb))
    if not p: return ""
    items = "".join(f"<li>{keep_endings(n[lang])}</li>" for n in p["notes"])
    return (f'<div class="gpat"><p class="gpat-h">{keep_endings(p["title"][lang])} {tip_i(t["tip_gpat"], t["tip_label"])}</p><ul>{items}</ul></div>')

def mark_forms(cell, ex_forms, t):
    """Một ô của bảng: dạng nào có mặt trong câu kinh minh hoạ thì tô sáng và nối tới câu ấy; không có thì chữ thường."""
    parts = []
    for f in [x.strip() for x in cell.split(",")]:
        ns = (ex_forms or {}).get(f.lower())
        if f and ns:
            links = "".join(f'<a class="gxl" href="#ex{n}" aria-label="{esc(t["gx_to"])} {n}">{n}</a>' for n in ns)
            parts.append(f'<mark class="gform">{esc(f)}</mark><sup class="gxs">{links}</sup>')
        else:
            parts.append(esc(f))
    return ", ".join(parts)

def render_decl(tb, lang, t, fold=False, ex_forms=None):
    """Một bảng biến cách có cột Chức năng (dùng ở trang mục từ và ở khối chi tiết của trang chỉ mục).
    Nhãn data-l lấy từ bảng nhãn của đúng ngôn ngữ để thẻ ở màn hình hẹp không lẫn tiếng Việt vào trang Anh."""
    rows = ""
    for r in tb["rows"]:
        info = CASE_INFO.get(r[0])
        vi_name = f"{info[0]} · " if info and lang == "vi" else ""
        sut = f' · {t["gk"]} {esc(r[5])}' if r[5] else ""
        func = ""
        if info:
            func = f'{esc(info[1] if lang == "vi" else info[2])}<br><small lang="pi"><i>“{esc(info[3])}”</i></small>'
        rows += (f'<tr><th scope="row"><span lang="pi">{esc(r[0])}</span> <small>{vi_name}{r[1]} · {esc(r[2])}{sut}</small></th>'
                 f'<td data-l="{esc(t["gfunc"])}">{func}</td>'
                 f'<td lang="pi" data-l="{esc(t["gsg"])}">{mark_forms(r[3], ex_forms, t)}</td><td lang="pi" data-l="{esc(t["gpl"])}">{mark_forms(r[4], ex_forms, t)}</td></tr>')
    # Có hai hàng trùng hình thái ở cùng một cột thì thêm câu giải thích ngắn cho người mới.
    dup = any(len({r[c] for r in tb["rows"]}) < len(tb["rows"]) for c in (3, 4))
    note = f'<p class="gnote">{esc(t["gnote"])}</p>' if dup else ""
    if ex_forms and any(f.strip().lower() in ex_forms for r in tb["rows"] for c in (3, 4) for f in r[c].split(",")):
        note += f'<p class="gnote">{esc(t["gx_note"])} {tip_i(t["tip_gx"], t["tip_label"])}</p>'
    head = (f'<th scope="col">{t["gcase"]}</th>'
            f'<th scope="col">{t["gfunc"]}</th>'
            f'<th scope="col">{t["gsg"]}</th><th scope="col">{t["gpl"]}</th>')
    table = f'<table class="decl fn"><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>{note}'
    if fold:
        # Trang mục từ: mỗi bảng nằm trong <details> mở sẵn; assets/sadda.js thu lại khi màn hình hẹp (≤640px). Tắt JavaScript thì vẫn mở.
        return (f'<details class="gdecl" open><summary>{esc(tb[lang])}</summary>'
                f'<p class="gtip">{tip_i(t["tip_gtab"], t["tip_label"])}</p>{table}{render_pattern(tb, lang, t)}</details>')
    return f'<h3>{esc(tb[lang])} {tip_i(t["tip_gtab"], t["tip_label"])}</h3>{table}'

def tip_i(text, label, extra=""):
    """Dấu (i) tĩnh: rê chuột hoặc chạm thì hiện lời giải; không cần JavaScript (Esc đóng thêm ở assets/sadda.js)."""
    return f'<span class="sd-i{extra}"><span class="sd-b" tabindex="0" role="button" aria-label="{esc(label)}">i</span><span class="sd-tip" role="tooltip">{esc(text)}</span></span>'

def search_box(t):
    """Ô tìm không dấu (S1e-2): ẩn khi không có JavaScript; chữ gõ chỉ xử lý trên máy, không gửi đi."""
    return f'''<section class="sd-search" aria-label="{esc(t["srch_label"])}" data-none="{esc(t["srch_none"])}" data-err="{esc(t["srch_err"])}" data-count="{esc(t["srch_n"])}">
<label class="sd-slabel" for="sd-q">{esc(t["srch_label"])}</label>
<div class="sd-field"><svg class="sd-mag" viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
<input id="sd-q" class="sd-q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="{esc(t["srch_ph"])}" data-ph-short="{esc(t["srch_ph_s"])}" aria-keyshortcuts="/">
<kbd class="sd-k" aria-hidden="true">/</kbd>
<div class="sd-pop"><p class="sd-status sd-note" role="status" aria-live="polite"></p>
<ul class="sd-results"></ul></div></div>
</section>'''

def save_block(eid, lang, t, small=False):
    """Nút 'Lưu từ này' (S2a). Chỉ hiện khi có JavaScript (CSS .js .sv); chữ hai trạng thái nằm trong data-* để assets/sadda-saved.js đổi."""
    icon = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
    cls = "sv sv-sm" if small else "sv"
    tip = "" if small else " " + tip_i(t["sv_tip_off"], t["tip_label"])
    link = "" if small else f' <a class="sv-list" href="{idx(lang)}#saved-list" hidden>{esc(t["sv_list"])}</a>'
    return (f'<div class="{cls}" data-sv="{esc(eid)}" data-t-off="{esc(t["sv_off"])}" data-t-on="{esc(t["sv_on"])}"'
            f' data-tip-off="{esc(t["sv_tip_off"])}" data-tip-on="{esc(t["sv_tip_on"])}" role="group" aria-label="{esc(t["sv_group"])}">'
            f'<button class="sv-btn" type="button" aria-pressed="false">{icon}<span class="sv-lbl">{esc(t["sv_off"])}</span></button>'
            f'{link}{tip}<p class="sv-msg sd-note" role="status" hidden>{esc(t["sv_blocked"])}</p></div>')

def saved_list_shell(lang, t):
    """Khung rỗng của khối 'Danh sách từ của quý vị' (S2b); assets/sadda-list.js điền và hiện. Không có JavaScript thì ẩn."""
    i18n = {k[3:]: v for k, v in t.items() if k.startswith("sl_")}
    return (f'<section class="sl" id="saved-list" data-lang="{lang}" data-i18n="{esc(json.dumps(i18n, ensure_ascii=False))}" '
            f'aria-labelledby="sl-h" hidden></section>')

def backup_shell(lang, t):
    """Khung rỗng của hộp 'Sao lưu danh sách' (S2d); assets/sadda-backup.js điền và hiện. Không có JavaScript thì ẩn."""
    i18n = {k[3:]: v for k, v in t.items() if k.startswith("bk_")}
    return (f'<section class="sl sl-bk" id="saved-backup" data-lang="{lang}" data-i18n="{esc(json.dumps(i18n, ensure_ascii=False))}" '
            f'hidden></section>')

def build_clusters_json(ents, topics):
    """Cụm chủ đề công khai (S2b): chỉ mã mục đã đăng; cụm rỗng sau khi lọc thì bỏ. Không để trình duyệt đọc thẳng data/topic-clusters.json."""
    pub = {e["id"] for e in ents}
    out = []
    for c in sorted(topics.get("clusters", []), key=lambda c: c.get("order", 0)):
        es = [i for i in c["entries"] if i in pub]
        if es: out.append({"id": c["id"], "title": {"vi": c["title"]["vi"], "en": c["title"]["en"]}, "entries": es})
    return {"version": 1, "clusters": out}

# Khu "Các từ đã đăng": thẻ lọc hai tầng (nhóm lớn, rồi cụm con; Sư chốt khung 28/12/2026). Lọc bằng CSS nên số thẻ có giới hạn:
# assets/sadda-index.css chỉ viết sẵn dòng cho 8 nhóm (.wg1 đến .wg8) và 60 cụm (.wf1 đến .wf60), đủ cho khung 365 từ.
MAX_TOPIC_CHIPS = 60
MAX_TOPIC_GROUPS = 8
MIN_TOPIC_ENTRIES = 3   # cụm có từ 3 từ đã đăng mới hiện thẻ

def check_topic_limit(topics):
    """Dừng trước khi ghi tệp nào nếu số nhóm hay số cụm vượt số dòng CSS: thẻ thừa vẫn hiện nhưng bấm vào không lọc."""
    for key, name, limit, const in (("clusters", "cụm", MAX_TOPIC_CHIPS, "MAX_TOPIC_CHIPS"), ("groups", "nhóm", MAX_TOPIC_GROUPS, "MAX_TOPIC_GROUPS")):
        n = len(topics.get(key, []))
        if n > limit:
            raise SystemExit(f"LỖI: data/topic-clusters.json có {n} {name}, vượt giới hạn {limit} của assets/sadda-index.css. "
                             f"Viết thêm dòng cho {name} mới trong tệp CSS ấy rồi tăng {const}.")

def topic_groups(entries, topics):
    """Các nhóm lớn có ít nhất một cụm đủ từ để hiện: [(nhóm, [cụm], {mã mục})]. Mỗi từ chỉ đếm một lần trong nhóm."""
    group_of = {c["id"]: c.get("group") for c in topics.get("clusters", [])}
    shown = [c for c in build_clusters_json(entries, topics)["clusters"] if len(c["entries"]) >= MIN_TOPIC_ENTRIES]
    out = []
    for g in sorted(topics.get("groups", []), key=lambda g: g.get("order", 0)):
        cs = [c for c in shown if group_of[c["id"]] == g["id"]]
        if cs: out.append((g, cs, {i for c in cs for i in c["entries"]}))
    return out

def word_index(entries, lang, t, topics=None):
    """Tiêu đề kèm số mục, hàng thẻ nhóm, khay cụm con, hàng chữ cái và lưới từ. Chạy không cần JavaScript.
    Mọi nút chọn cùng một bộ (name="topic"): .wf0 là "Tất cả", .wgN là nhóm N, .wfN là cụm N, .sN là cụm thuộc nhóm N."""
    from search_normalize import fold_key
    groups = topic_groups(entries, topics or {})
    radio = lambda cls, tid, on="": f'<input class="wf {cls}" type="radio" name="topic" id="topic-{tid}" autocomplete="off"{on}>'
    label = lambda cls, tid, title, count: f'<label class="{cls}" for="topic-{tid}">{esc(title)} <b>{count}</b></label>'
    radios = radio("wf0", "all", " checked"); top = label("g0", "all", t["tp_all"], len(entries)); trays = ""; marks = {}; n = 0
    for k, (g, cs, ids) in enumerate(groups, 1):
        radios += radio(f"wg{k}", f'group-{g["id"]}'); top += label(f"g{k}", f'group-{g["id"]}', g["title"][lang], len(ids))
        for i in ids: marks.setdefault(i, []).append(f"g{k}")
        chips = ""
        for c in cs:
            n += 1; radios += radio(f"wf{n} s{k}", c["id"]); chips += label(f"l{n}", c["id"], c["title"][lang], len(c["entries"]))
            for i in c["entries"]: marks[i].append(f"c{n}")
        trays += f'<div class="wtray t{k}" role="group" aria-label="{esc(g["title"][lang])}">{chips}</div>'
    items = ""; letters = []
    for e in entries:
        letter = fold_key(e["lemma"])[0]; anchor = ""
        if letter not in letters: letters.append(letter); anchor = f' id="{letter}"'
        cls_attr = f' class="{" ".join(marks[e["id"]])}"' if e["id"] in marks else ""
        items += (f'<li{anchor}{cls_attr} data-ipa="{esc(e.get("ipa", ""))}">'
                  f'<a href="{url(lang, e["id"])}" lang="pi">{esc(e["lemma"])}</a> <span>{esc(e["meanings"][0][lang])}</span></li>')
    az = "".join(f'<a href="#{x}">{x.upper()}</a>' for x in sorted(letters))
    return f'''<div class="whead"><h2 id="words">{t["idx_h"]} <span class="wcount">· {len(entries)} {t["idx_count"]}</span></h2>{tip_i(t["tp_tip"], t["tip_label"])}</div>
<div class="windex" role="group" aria-labelledby="words">{radios}
<div class="wchips">{top}</div>
{trays}
<nav class="waz" aria-label="{t["az_label"]}">{az}</nav>
<ul class="wordlist">{items}</ul></div>'''

def word_of_day(e, lang, t):
    """Khung 'Từ của ngày' ở trang chỉ mục (S1e-1): từ, phiên âm, nghĩa chính, liên kết sang DhammaPāṭha khi khớp rõ, chi tiết thu gọn."""
    vi = lang == "vi"; m0 = e["meanings"][0]
    anchor = next((a for a in (dpt_anchor(x) for x in e["examples"] if x.get("tier") == "canon") if a), None)
    has_canon = any(x.get("tier") == "canon" for x in e["examples"])
    if anchor: kinh = f'<a class="xl dptl" href="{anchor}">{esc(t["dptlink"])}</a>'
    elif has_canon: kinh = f'<span class="sd-note">{esc(t["wod_none"])}</span>'
    else: kinh = ""
    mean = f'<p class="sd-mean">{esc(m0["vi"])}</p><p class="sd-mean2" lang="en">{esc(m0["en"])}</p>' if vi else f'<p class="sd-mean">{esc(m0["en"])}</p>'
    hint = f' · {t["read"]}: {esc(e["hint_vi"])}' if vi and (e.get("hint_vi") or "").strip() else ""
    form = e.get("formation", {}).get(lang, "")
    tables = "".join(render_decl(tb, lang, t) for tb in e["grammar"].get("tables", []))
    return f'''<section class="sd-wod" aria-labelledby="wod-h">
<p class="sd-cap" id="wod-h">{esc(t["wod_cap"])}</p>
<p class="sd-lemma"><a href="{url(lang, e["id"])}" lang="pi">{esc(e["lemma"])}</a> <span class="sd-ipa">{esc(e["ipa"])}</span> <span class="pos">{esc(e["pos"][lang])}</span></p>
{mean}
<p class="sd-row">{kinh}</p>
<p class="sd-row"><a class="sd-full" href="{url(lang, e["id"])}">{esc(t["wod_full"])} ›</a></p>
{save_block(e["id"], lang, t, small=True)}
<div class="sd-morewrap"><details class="sd-more">
<summary><span class="sd-o">{esc(t["wod_more"])}</span><span class="sd-c">{esc(t["wod_less"])}</span></summary>
<h3>{esc(t["wod_h1"])}</h3>
<ul class="sd-facts"><li>{esc(t["wod_root"])}: {esc(form) or "–"}</li><li>{esc(t["wod_ipa"])}: {esc(e["ipa"])} · {esc(t["syl"])}: {esc(e["syllables"])}{hint}</li></ul>
<details class="sd-decl"><summary>{esc(t["wod_h2"])}</summary>{tables}</details>
<h3>{esc(t["wod_h3"])}</h3>
<ul class="chips">{render_related(e, lang)}</ul>
</details></div>
</section>'''

LINKS = {}
def build_links(ents, lang_unused=None):
    """Liên kết nội bộ có chủ đích: chỉ trỏ tới mục ĐÃ đăng; khớp đúng chữ (lemma và dạng biến cách của chính mục); dạng trùng cho hai mục thì bỏ."""
    LINKS.clear(); seen = {}
    for e in ents:
        for f in entry_forms(e):
            if f and seen.setdefault(f, e["id"]) != e["id"]: seen[f] = None
    LINKS.update({f:i for f,i in seen.items() if i})
_TOK = re.compile(r"[A-Za-zĀāĪīŪūṀṃṂṁṅñṭḍṇḷḹṛṝṣśĀ]+")
def linkify(text, self_id, lang, used):
    out = []; pos = 0
    for m in _TOK.finditer(text):
        w = m.group(0).lower(); tid = LINKS.get(w)
        out.append(esc(text[pos:m.start()])); pos = m.end()
        if tid and tid != self_id and tid not in used:
            used.add(tid); out.append(f'<a class="xl" href="{url(lang, tid)}">{esc(m.group(0))}</a>')
        else: out.append(esc(m.group(0)))
    out.append(esc(text[pos:])); return "".join(out)

# ---- Chỗ nhấn của từ (Sư và Gemini duyệt 25/12/2026) ----
# PHẢI KHỚP với assets/pali-phonetics.js: is_heavy_syllable = isHeavy, stress_index = stressIndex. Đổi quy tắc thì đổi cả hai nơi;
# tools/test_stress_note.py so hai bản trên mọi mục từ và báo hỏng khi lệch.
# Tính từ `syllables` đã lưu trong mục từ, không ghi thêm gì vào dữ liệu. Từ ghép cũng chỉ nêu MỘT chỗ nhấn chính, tính trên cả từ.
# Độ chắc: từ bốn âm tiết trở lên mà hai âm trước âm cuối đều nhẹ thì có cách hiểu lùi nhấn thêm một âm; ở đây theo đúng mô-đun phát âm.
_HEAVY_VOWEL = re.compile(r"[āīūeo]")
def is_heavy_syllable(syllable):
    """Âm tiết nặng (garu): nguyên âm dài, e, o, hoặc khép bằng phụ âm hay ṃ. Còn lại là nhẹ (lahu)."""
    return bool(_HEAVY_VOWEL.search(syllable)) or syllable[-1:] not in ("a", "i", "u")
def stress_index(syllables):
    """Thứ tự âm tiết được nhấn, đếm từ 0. Từ một hoặc hai âm tiết: âm đầu; dài hơn: âm áp chót nếu nặng, không thì âm kế trước nó."""
    parts = syllables.split("·")
    if len(parts) < 3: return 0
    return len(parts) - 2 if is_heavy_syllable(parts[-2]) else len(parts) - 3
def stress_note(e, t):
    """Dòng chú thích chỗ nhấn ở tầng Phát âm: nhấn âm đầu thì dùng câu chung, không thì nêu đúng âm tiết."""
    i = stress_index(e["syllables"])
    return t["hintnote"] if i == 0 else t["hintnote_at"].format(s=e["syllables"].split("·")[i])

def og_image_tags(eid, lang):
    """Ảnh xem trước riêng của từ (do build_og_images.mjs vẽ); chưa có thì dùng ảnh chung."""
    f = ROOT/"sadda"/"og-images.json"
    key = f"{eid}/og-{lang}.png"
    ver = json.loads(f.read_text("utf-8")).get(key) if f.exists() else None
    if not ver or not (ROOT/"sadda"/key).exists():
        return f'<meta property="og:image" content="{SITE}/og-image.png">'
    return (f'<meta property="og:image" content="{SITE}/sadda/{key}?v={ver}">\n'
            '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            '<meta name="twitter:card" content="summary_large_image">')

def page(e, lang, draft):
    t = L[lang]; w = e["lemma"]; other = "en" if lang=="vi" else "vi"
    ttl = t["title" if e["examples"] else "title0"].format(w=w)
    first = e["meanings"][0]["vi" if lang=="vi" else "en"]
    desc = first if len(first)<=200 else first[:197].rstrip()+"…"
    canon = SITE+url(lang, e["id"])
    approved = e["status"]=="approved"
    robots = '<meta name="robots" content="noindex, nofollow">' if (draft and not approved) else '<meta name="robots" content="index, follow">'
    mean = "".join(
      f'<li>{esc(m["vi"])}'
      + (f'<span class="src">{esc(m["en"])} · {esc(t["srcname"][m["src"]])} {esc(m["tag"])} · {esc(t["ev"][m["evidence"]])}</span>' if lang=="vi" else '')
      for m in e["meanings"] for _ in [0]) if lang=="vi" else "".join(
      f'<li>{esc(m["en"])}<span class="src">{esc(t["srcname"][m["src"]])} {esc(m["tag"])} · {esc(t["ev"][m["evidence"]])}</span></li>' for m in e["meanings"])
    if lang=="vi":
        mean = "".join(f'<li>{esc(m["vi"])}<span class="src">{esc(m["en"])} · {esc(t["srcname"][m["src"]])} {esc(m["tag"])} · {esc(t["ev"][m["evidence"]])}</span></li>' for m in e["meanings"])
    def exsrc(x):
        if lang=="vi": return t["tip_mc"] if x.get("vi_src")=="mc" else t["tip_ai"]
        return t["en_sujato"] if x["en_src"]=="sujato" else t["en_ai"]
    used_links = set()
    def dptref(x, t):
        a = dpt_anchor(x)
        return f' · <a class="xl dptl" href="{a}">{esc(t["dptlink"])}</a>' if a else ""
    def exblock():
        if not e["examples"]: return ""
        out = ""
        for tier,lab in (("canon","t1"),("commentary","t2")):
            xs=[x for x in e["examples"] if x["tier"]==tier]
            if not xs: continue
            out += f'<h3>{t[lab]}</h3>'
            for x in xs:
                gn = e["grammar"]["ex_notes"][e["examples"].index(x)][lang]
                out += f'<blockquote id="ex{e["examples"].index(x)+1}" lang="pi"><p>{soft_breaks(linkify(x["pali"], e["id"], lang, used_links), pali=True, long=9)}</p><footer>{soft_breaks(esc(x["ref_vi"] if lang=="vi" else x["ref_en"]), pali=True)}{dptref(x, t)}</footer></blockquote><p class="vi tipx" tabindex="0">{soft_breaks(esc(x["vi"] if lang=="vi" else x["en"]))}<span class="src">{exsrc(x)}</span></p><p class="gnote">{soft_breaks(keep_endings(gn))}</p>'
        if t["exnote"]: out += f'<p class="exnote">{t["exnote"]}</p>'
        return out
    rel = render_related(e, lang)
    g = e["grammar"]
    gtable = lambda tb: render_decl(tb, lang, t, fold=True, ex_forms=example_forms(e["examples"]))
    gram_html = "<ul class=\"gram\">" + "".join(f"<li>{soft_breaks(keep_endings(x))}</li>" for x in g["points"][lang]) + "</ul>" + "".join(gtable(tb) for tb in g["tables"]) + f'<p class="gsrc">{t["gsrc"]}</p>'
    cites = []
    for x in e["examples"]:
        c = re.split(r",? ?VRI/CST4|; (?:trang )?PTS", x["ref_en"])[0].strip()
        if c and c not in cites: cites.append(c)
    cites += ["Digital Pāḷi Dictionary (DPD), CC BY-NC-SA 4.0"]
    if any(x.get("en_src")=="sujato" for x in e["examples"]): cites.append("Bhikkhu Sujato, translation via SuttaCentral (CC0)")
    jsonld = {"@context":"https://schema.org","@graph":[
      {"@type":"DefinedTerm","@id":canon+"#term","name":w,"inLanguage":"pi","description":first,
       "inDefinedTermSet":{"@type":"DefinedTermSet","name":"DhammaSadda","url":SITE+idx(lang)},"url":canon,
       "citation":cites},
      {"@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":1,"name":"DhammaWare","item":SITE+home(lang)},
        {"@type":"ListItem","position":2,"name":t["home"],"item":SITE+idx(lang)},
        {"@type":"ListItem","position":3,"name":w,"item":canon}]}]}
    hl = (f'<link rel="alternate" hreflang="vi" href="{SITE}{url("vi",e["id"])}">\n'
          f'<link rel="alternate" hreflang="en" href="{SITE}{url("en",e["id"])}">\n'
          f'<link rel="alternate" hreflang="x-default" href="{SITE}{url("vi",e["id"])}">')
    ipa_html = (f'<p class="ipa"><b>{esc(e["ipa"])}</b> · {t["syl"]}: {esc(e["syllables"])}</p>\n'
                f'<p class="hint">{(t["read"]+": "+esc(e["hint_vi"])+"<br>") if lang=="vi" and (e.get("hint_vi") or "").strip() else ""}<small>{esc(stress_note(e, t))}</small></p>')
    formation = (e.get("formation") or {}).get(lang, "").strip()
    def tier(n, title, tip, body):
        """Một trong sáu tầng của mục từ; (i) chỉ ở tầng cần lời giải dài (tip khác rỗng); tầng không có nội dung thì bỏ (không để khung rỗng)."""
        if not body: return ""
        return (f'<section class="tier" id="t{n}"><h2><span class="tn" aria-hidden="true">{n}</span>{esc(title)}'
                f'{" " + tip_i(tip, t["tip_label"]) if tip else ""}</h2>\n{body}</section>')
    present = [n for n, ok in ((1, True), (2, True), (3, bool(formation)), (4, True), (5, bool(e["examples"])), (6, bool(rel))) if ok]
    tier_nav = (f'<nav class="tiernav" aria-label="{esc(t["tn_nav"])}">'
                + "".join(f'<a href="#t{n}"><span class="tn" aria-hidden="true">{n}</span>{esc(t["tn%d" % n])}</a>' for n in present) + '</nav>')
    banner = f'<p class="draft">{t["draft"]}</p>' if (draft and not approved) else ''
    return f'''<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Trang do tools/build_sadda.py sinh từ dữ liệu mục từ; không sửa tay. Nội dung mục từ này: CC BY-NC-SA 4.0 (nghĩa gốc DPD).
-->
<html lang="{t["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(ttl)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
{hl}
{robots}
<meta property="og:type" content="article">
<meta property="og:site_name" content="DhammaSadda · DhammaWare">
<meta property="og:locale" content="{'vi_VN' if lang=='vi' else 'en_US'}">
<meta property="og:title" content="{esc(ttl)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
{og_image_tags(e["id"], lang)}
<meta name="theme-color" content="#4B1E3F">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<script src="/assets/skin.js?v=20261230a"></script>
<link rel="stylesheet" href="/assets/sadda.css?v=20261226a">
<script src="/assets/sadda.js?v=20261216b"></script>
<script src="/assets/sadda-saved.js?v=20261215b" defer></script>
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
</head>
<body>
<header class="top"><div class="wrap">
<a class="homebtn ic" href="{home(lang)}" aria-label="{t["back"]}" title="{t["back"]}"><svg class="hi" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></a>
<a href="{idx(lang)}" aria-label="DhammaSadda"><img class="only-light" src="/assets/dhammasadda-wordmark-static.svg" alt="DhammaSadda"><img class="only-dark" src="/assets/dhammasadda-wordmark-dark-static.svg" alt="DhammaSadda"></a>
<nav class="crumb" aria-label="Breadcrumb"><a href="{home(lang)}">DhammaWare</a><span>›</span><a href="{idx(lang)}">{t["home"]}</a><span>›</span>{esc(w)}</nav>
{lang_pair(lang, other, url(other, e["id"]))}
</div></header>
<main><div class="wrap"><article>
{banner}
<h1 lang="pi">{soft_breaks(esc(w), pali=True, long=9)}</h1>
{tier_nav}
{tier(1, t["h_t1"], "", f'<span class="pos">{esc(e["pos"][lang])}</span>' + save_block(e["id"], lang, t))}
{tier(2, t["h_t2"], t["tip_t2"], ipa_html)}
{tier(3, t["h_t3"], "", (f'<p>{soft_breaks(keep_endings(formation))}</p>' + render_formation_parts(e["id"], lang, t)) if formation else '')}
{tier(4, t["h_t4"], "", f'<ol class="mean">{mean}</ol>')}
{tier(5, t["ex"], t["tip_t5"], exblock())}
{tier(6, t["h_t6"], "", f'<ul class="chips">{rel}</ul>')}
<h2>{t["form"]}</h2>
{gram_html}
<div class="credit">
<p>{t["credit_dpd"]}</p>
{('<p>'+t["excredit"]+'</p>') if e["examples"] else ''}
</div>
</article></div></main>
<footer class="foot"><div class="wrap">
<p><a href="{home(lang)}">DhammaWare</a><span class="sep">•</span><a href="{home(lang)}#privacy">{t["legal"]}</a></p>
<p>{t["contact"]}</p>
<p>{t["copy"]}</p>
</div></footer>
</body>
</html>
'''

def index_page(entries, lang, wod=None, topics=None):
    t = L[lang]; other = "en" if lang=="vi" else "vi"
    canon = SITE+idx(lang)
    jsonld = {"@context":"https://schema.org","@graph":[
      {"@type":"CollectionPage","name":t["idx_title"],"url":canon,"inLanguage":lang,"description":t["idx_desc"]},
      {"@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":1,"name":"DhammaWare","item":SITE+home(lang)},
        {"@type":"ListItem","position":2,"name":t["home"],"item":canon}]}]}
    return f'''<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Trang do tools/build_sadda.py sinh; không sửa tay.
-->
<html lang="{t["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(t["idx_title"])}</title>
<meta name="description" content="{esc(t["idx_desc"])}">
<link rel="canonical" href="{canon}">
<link rel="alternate" hreflang="vi" href="{SITE}/sadda/">
<link rel="alternate" hreflang="en" href="{SITE}/en/sadda/">
<link rel="alternate" hreflang="x-default" href="{SITE}/sadda/">
<meta name="robots" content="index, follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DhammaSadda · DhammaWare">
<meta property="og:locale" content="{'vi_VN' if lang=='vi' else 'en_US'}">
<meta property="og:title" content="{esc(t["idx_title"])}">
<meta property="og:description" content="{esc(t["idx_desc"])}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}/og-image.png">
<meta name="theme-color" content="#4B1E3F">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<script src="/assets/skin.js?v=20261230a"></script>
<link rel="stylesheet" href="/assets/sadda.css?v=20261226a">
<link rel="stylesheet" href="/assets/sadda-search.css?v=20261226a">
<link rel="stylesheet" href="/assets/sadda-index.css?v=20261228a">
<script src="/assets/sadda.js?v=20261216b"></script>
<script src="/assets/sadda-saved.js?v=20261215b" defer></script>
<script src="/assets/search-normalize.js?v=20261215a" defer></script>
<script src="/assets/sadda-search.js?v=20261226a" defer></script>
<script src="/assets/edge-glow.js?v=20261226a" defer></script>
<script src="/assets/sadda-list.js?v=20261215b" defer></script>
<script src="/assets/sadda-backup.js?v=20261216a" defer></script>
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
</head>
<body>
<header class="top"><div class="wrap">
<a class="homebtn ic" href="{home(lang)}" aria-label="{t["back"]}" title="{t["back"]}"><svg class="hi" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></a>
<a href="{idx(lang)}" aria-label="DhammaSadda"><img class="only-light" src="/assets/dhammasadda-wordmark-static.svg" alt="DhammaSadda"><img class="only-dark" src="/assets/dhammasadda-wordmark-dark-static.svg" alt="DhammaSadda"></a>
<nav class="crumb" aria-label="Breadcrumb"><a href="{home(lang)}">DhammaWare</a><span>›</span>{t["home"]}</nav>
{lang_pair(lang, other, idx(other))}
</div></header>
<main><div class="wrap"><article>
<h1 class="sd-h1"><img class="only-light" src="/assets/dhammasadda-logo-static.svg" alt="DhammaSadda" height="56"><img class="only-dark" src="/assets/dhammasadda-logo-dark-static.svg" alt="DhammaSadda" height="56"></h1>
<p class="lead sd-sub">{t["wod_sub"]}</p>
{search_box(t)}
{word_of_day(wod, lang, t) if wod else ""}
{saved_list_shell(lang, t) if wod else ""}
{backup_shell(lang, t) if wod else ""}
<p class="lead">{t["idx_lead"]}</p>
{word_index(entries, lang, t, topics)}
</article></div></main>
<footer class="foot"><div class="wrap">
<p><a href="{home(lang)}">DhammaWare</a><span class="sep">•</span><a href="{home(lang)}#privacy">{t["legal"]}</a></p>
<p>{t["contact"]}</p>
<p>{t["copy"]}</p>
</div></footer>
</body>
</html>
'''

def sitemap_block(ents):
    def u(path, last, alts):
        return ("  <url>\n    <loc>%s%s</loc>\n    <lastmod>%s</lastmod>\n" % (SITE, path, last)
                + "".join('    <xhtml:link rel="alternate" hreflang="%s" href="%s%s"/>\n' % (h, SITE, p) for h, p in alts) + "  </url>\n")
    out = ""
    for e in ents:
        v, en = url("vi", e["id"]), url("en", e["id"]); alts = [("vi", v), ("en", en), ("x-default", v)]
        last = e["approved_date"]
        out += u(v, last, alts) + u(en, last, alts)
    last = max(e["approved_date"] for e in ents)
    alts = [("vi", idx("vi")), ("en", idx("en")), ("x-default", idx("vi"))]
    return out + u(idx("vi"), last, alts) + u(idx("en"), last, alts)

def main():
    src = pathlib.Path(sys.argv[1]); draft = "--draft" in sys.argv
    today = (sys.argv[sys.argv.index("--today")+1] if "--today" in sys.argv
             else datetime.datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%Y-%m-%d"))
    tc = ROOT/"data"/"topic-clusters.json"
    topics = json.loads(tc.read_text("utf-8")) if tc.exists() else {}
    check_topic_limit(topics)
    made = []; ents = []; upcoming = []
    for f in sorted(src.glob("*.json")):
        e = json.loads(f.read_text("utf-8"))
        if not draft:
            if e["status"]!="approved": continue
            if (e.get("publish_date") or e["approved_date"]) > today:
                # Từ sắp tới (đã duyệt, chưa tới ngày): chỉ lộ chữ Pāli và ngày, dùng cho dòng "nhá hàng" ở trang chủ
                upcoming.append({"lemma":e["lemma"],"date":e.get("publish_date") or e["approved_date"]}); continue
        ents.append(e)
    build_links(ents)
    for e in ents:
        for lang in ("vi","en"):
            d = ROOT / url(lang, e["id"]).strip("/"); d.mkdir(parents=True, exist_ok=True)
            (d/"index.html").write_text(page(e, lang, draft), "utf-8"); made.append(str(d/"index.html"))
    if ents and not draft:
        # Từ của ngày (khớp app.js sadWod): mục có ngày đăng đúng hôm nay, chưa có thì mục mới nhất đã tới ngày
        by_date = sorted(ents, key=lambda e: ((e.get("publish_date") or e["approved_date"]), e["id"]))
        wod = next((e for e in by_date if (e.get("publish_date") or e["approved_date"]) == today), by_date[-1])
        for lang in ("vi","en"):
            d = ROOT / idx(lang).strip("/"); (d/"index.html").write_text(index_page(ents, lang, wod, topics), "utf-8"); made.append(str(d/"index.html"))
        words = sorted(({"id":e["id"],"lemma":e["lemma"],"ipa":e.get("ipa",""),"date":e.get("publish_date") or e["approved_date"]} for e in ents), key=lambda w:(w["date"],w["id"]))
        (ROOT/"sadda"/"words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1)+"\n", "utf-8"); made.append("sadda/words.json")
        # Bảng chữ -> mục từ cho trang kinh DhammaPāṭha (assets/dpt-sadda.js): chỉ mục đã đăng, dạng chữ nào thuộc hai mục thì bỏ (như build_links)
        short = lambda t: t if len(t) <= 110 else t[:107].rstrip() + "…"
        # Chữ Việt -> mục từ (chiều ngược: từ cột Việt của bài kinh sang trang từ). Lấy từ mục "Từ liên quan" của chính các mục đã đăng
        # (ví dụ trong mục jhāna: pali "vicāra", vi "tứ"), không tự nghĩ thêm. Chữ Việt trùng cho hai mục thì bỏ; chỉ nhận cụm ngắn, không dấu phẩy/chấm phẩy/ngoặc.
        vt = {}
        for e in ents:
            for r in e.get("related", []):
                tid = LINKS.get(r["pali"].strip().lower()); term = r["vi"].strip().lower()
                if not tid or tid == e["id"] or not (2 <= len(term) <= 30) or len(term.split()) > 3 or re.search(r"[;,()]", term): continue
                vt.setdefault(term, set()).add(tid)
        vi_terms = {t: next(iter(ids)) for t, ids in sorted(vt.items()) if len(ids) == 1}
        forms = {"forms": dict(sorted(LINKS.items())), "vi": vi_terms,
                 "words": {e["id"]: {"l": e["lemma"], "vi": short(e["meanings"][0]["vi"]), "en": short(e["meanings"][0]["en"])} for e in ents}}
        (ROOT/"sadda"/"forms.json").write_text(json.dumps(forms, ensure_ascii=False, indent=1)+"\n", "utf-8"); made.append("sadda/forms.json")
        lem_idx, frm_idx = build_search_indexes(ents)
        for name, data in (("index-lemma.json", lem_idx), ("index-forms.json", frm_idx)):
            (ROOT/"sadda"/name).write_text(json.dumps(data, ensure_ascii=False, separators=(",",":"))+"\n", "utf-8"); made.append("sadda/"+name)
        if topics:
            (ROOT/"sadda"/"clusters.json").write_text(json.dumps(build_clusters_json(ents, topics), ensure_ascii=False, separators=(",",":"))+"\n", "utf-8"); made.append("sadda/clusters.json")
        nxt = sorted(upcoming, key=lambda w:(w["date"],w["lemma"]))[:7]
        (ROOT/"sadda"/"next.json").write_text(json.dumps(nxt, ensure_ascii=False, indent=1)+"\n", "utf-8"); made.append("sadda/next.json")
        sm = ROOT/"sitemap.xml"; x = sm.read_text("utf-8")
        x = re.sub(r"(<!-- sadda:begin[^>]*-->\n).*?(  <!-- sadda:end -->)", lambda m: m.group(1)+sitemap_block(ents)+m.group(2), x, flags=re.S)
        sm.write_text(x, "utf-8"); made.append("sitemap.xml")
    print("\n".join(made))
if __name__ == "__main__":
    main()
