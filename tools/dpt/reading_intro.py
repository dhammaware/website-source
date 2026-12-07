# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Lời dẫn đầu trang đọc DhammaPāṭha (Sư duyệt mẫu 07/12/2026).

Thay cho ba ghi chú rời đầu trang (Bản đọc thử, Chữ ṁ và ṃ, Chữ đã rà).
Không import từ build_pages_v3.py vì tệp ấy đọc sys.argv khi nạp; tệp này không có tác dụng phụ.
"""

# Các đoạn văn cũ được thay bằng lời dẫn; dùng để tìm trong trang đã dựng.
OLD_NOTICE_START = '<div class="notice"><strong>Bản đọc thử.</strong>'
OLD_NIGG_START = '<p class="note-nigg"><strong>Chữ ṁ và ṃ.</strong>'

def _tip(vi, en):
    # Biểu tượng (i): rê chuột, chạm hoặc bấm để hiện; chữ đưa vào bằng textContent ở dpt.js không cần, đây là HTML tĩnh.
    return (f'<span class="dpt-i" tabindex="0" role="button" aria-label="Giải thích">i'
            f'<span class="dpt-tip"><span lang="vi">{vi}</span><span lang="en">{en}</span></span></span>')

INTRO = f'''<details class="intro" id="gioi-thieu-trang" open>
<summary><span lang="vi">Về trang này</span><span lang="en">About this page</span>{_tip("Lời dẫn nằm đầu mỗi trang đọc. Có thể thu gọn; trình duyệt nhớ lựa chọn của người đọc.", "The guide at the top of each reading page. You can collapse it; the browser remembers your choice.")}</summary>
<div class="intro-body">
<div class="intro-ui" role="group" aria-label="Ngôn ngữ · language"><button type="button" data-ui-set="vi" aria-pressed="true">Tiếng Việt</button><button type="button" data-ui-set="en" aria-pressed="false">English</button></div>
<p class="intro-lead" lang="vi">Trang này đặt <b>bản Pāli</b> cạnh <b>bản dịch của Hòa thượng Thích Minh Châu</b> để tìm những chỗ chữ viết chưa đúng. <b>Máy DhammaPāṭha làm phần đầu</b>: đọc, so với bản Pāli của chính bài, và đề nghị chữ sửa. <b>Phần còn lại là việc của con người</b>: xem lại từng đề nghị, xác nhận chỗ đúng, sửa chỗ chưa đúng. Lời dịch của Hòa thượng được giữ nguyên; chỉ rà cách viết chữ, tên riêng và dấu.</p>
<p class="intro-lead" lang="en">This page sets the <b>Pāli text</b> beside <b>Venerable Thích Minh Châu's Vietnamese translation</b>, to find places where the spelling is not yet right. <b>The DhammaPāṭha machine does the first pass</b>: it reads, compares with the Pāli of this same discourse, and suggests corrections. <b>The rest is human work</b>: reviewing each suggestion, confirming what is right, and fixing what is not. The translation itself is kept as it is; only spelling, proper names and diacritics are checked.</p>

<h2 class="intro-h"><span lang="vi">Ba cột</span><span lang="en">Three columns</span></h2>
<div class="intro-three">
<div class="intro-card"><span class="intro-n"><span lang="vi">Cột 1</span><span lang="en">Column 1</span></span><h3>Pāli{_tip("Bản Pāli (SuttaCentral). Dùng để đối chiếu, không sửa ở đây. Chữ ṁ và ṃ là cùng một chữ.", "The Pāli text (SuttaCentral). Used for comparison; not edited here. ṁ and ṃ are the same letter.")}</h3><p lang="vi">Bản gốc dùng làm chuẩn đối chiếu.</p><p lang="en">The original, used as the reference.</p></div>
<div class="intro-card"><span class="intro-n"><span lang="vi">Cột 2</span><span lang="en">Column 2</span></span><h3>Việt · Hòa thượng Thích Minh Châu{_tip("Bản dịch đúng như nguồn, giữ nguyên để người đọc thấy chữ trước khi máy rà. Không ai sửa lời dịch.", "The translation exactly as in the source, kept so readers can see the text before the machine's pass. No one edits the translation.")}</h3><p lang="vi">Bản dịch đúng như nguồn, chưa ai chạm vào.</p><p lang="en">The translation as published, untouched.</p></div>
<div class="intro-card intro-me"><span class="intro-n"><span lang="vi">Cột 3</span><span lang="en">Column 3</span></span><h3>Đã rà soát · DhammaPāṭha{_tip("Kết quả do máy rà soát. Đây là chỗ con người thẩm tra: xác nhận nếu máy đúng, sửa nếu máy chưa đúng.", "The machine's result. This is where people check: confirm if the machine is right, fix it if not.")}</h3><p lang="vi">Kết quả của máy. <b>Cần con người thẩm tra và xác nhận.</b></p><p lang="en">The machine's result. <b>Needs human review and confirmation.</b></p></div>
</div>

<h2 class="intro-h"><span lang="vi">Phân việc giữa máy và người</span><span lang="en">Who does what</span></h2>
<div class="intro-roles">
<div class="intro-role"><b lang="vi">Máy làm</b><b lang="en">The machine</b><span lang="vi">Đối chiếu chữ Việt với chữ Pāli trong cùng bài, đưa chữ về đúng dấu khi có bằng chứng, đánh dấu chỗ nghi mà chưa đủ bằng chứng để sửa.</span><span lang="en">The machine compares Vietnamese words with the Pāli of the same discourse, restores diacritics when there is evidence, and marks doubtful places that lack enough evidence to change.</span></div>
<div class="intro-role"><b lang="vi">Người làm</b><b lang="en">People</b><span lang="vi">Đọc cột 1 và cột 3 cạnh nhau, xác nhận chỗ máy đúng, sửa chỗ máy chưa đúng, ghi lại điều còn nghi ngờ.</span><span lang="en">Readers look at columns 1 and 3 side by side, confirm what the machine got right, fix what it got wrong, and note what remains doubtful.</span></div>
</div>

<h2 class="intro-h"><span lang="vi">Ba bước cho người rà</span><span lang="en">Three steps for reviewers</span>{_tip("Một lượt rà thường chỉ vài chữ. Không cần rà trọn một bài; làm đoạn nào xong, đoạn ấy được khóa.", "A pass usually covers only a few words. You do not need to review a whole discourse; each passage locks once it is done.")}</h2>
<ol class="intro-steps">
<li><span lang="vi">Đọc câu Pāli ở cột 1.</span><span lang="en">Read the Pāli sentence in column 1.</span></li>
<li><span lang="vi">So với chữ máy đã sửa hay đánh dấu ở cột 3.</span><span lang="en">Compare it with the word the machine changed or marked in column 3.</span></li>
<li><span lang="vi">Xác nhận hoặc sửa, rồi sang đoạn kế.</span><span lang="en">Confirm or fix, then move to the next passage.</span></li>
</ol>

<h2 class="intro-h"><span lang="vi">Chú giải màu</span><span lang="en">Colours</span>{_tip("Rê chuột vào một câu ở bất kỳ cột nào, câu tương ứng ở hai cột kia cùng sáng lên.", "Hover over a sentence in any column; the matching sentences in the other two columns light up.")}</h2>
<ul class="intro-legend">
<li><span class="intro-sw intro-y">câu</span><span lang="vi">Nền vàng: các câu tương ứng nhau ở ba cột (hiện khi rê chuột).</span></li>
<li><span class="intro-sw intro-r">chữ</span><span lang="vi">Cột 2, đỏ nhạt gạch chấm: chữ gốc của bản dịch mà máy đã đổi.</span></li>
<li><span class="intro-sw intro-g">chữ</span><span lang="vi">Cột 3, xanh gạch chân: chữ máy đã sửa, đưa về đúng dấu theo bản Pāli.</span></li>
<li><span class="intro-sw intro-q">chữ</span><span lang="vi">Gạch sóng đỏ: máy nghi chữ này sai nhưng chưa đủ bằng chứng để sửa. Cần người xem.</span></li>
<li><span><span class="intro-dot" style="background:#BF8700"></span>vàng</span><span lang="vi">Chấm cạnh số đoạn: đoạn còn cần xem.</span></li>
<li><span><span class="intro-dot" style="background:var(--ok)"></span>xanh</span><span lang="vi">Chấm cạnh số đoạn: đoạn đã rà xong.</span></li>
<li class="intro-wide"><span class="intro-sw intro-nigg">ṁ ṃ</span><span lang="vi">Chữ ṁ và ṃ: bản Pāli ở đây (SuttaCentral) viết niggahīta là ṁ, nhiều bản in viết ṃ. Hai cách viết là cùng một chữ: evaṁ = evaṃ.</span></li>
</ul>
<p class="intro-legend-en" lang="en">Colours: <b>yellow background</b> = matching sentences in all three columns (shown on hover). <b>Red dotted</b> in column 2 = the original wording the machine changed. <b>Green underline</b> in column 3 = the machine's corrected spelling, matched to the Pāli. <b>Red wavy underline</b> = the machine doubts this but lacks evidence to change it; a person should look. <b>Amber dot</b> beside a passage number = still to review; <b>green dot</b> = reviewed. Niggahīta: ṁ and ṃ are the same letter.</p>
</div>
</details>
'''

import re as _re

_PAIR = _re.compile(r'<div class="notice"><strong>Bản đọc thử\.</strong>.*?</div>\s*<p class="note-nigg">.*?</p>', _re.S)

def apply_intro(page):
    """Thay ba ghi chú đầu trang đọc (Bản đọc thử + Chữ ṁ và ṃ) bằng lời dẫn; trang đã có lời dẫn thì giữ nguyên.
    Chỉ áp cho trang đọc (có khung cột class="cols"); mục lục dùng apply_index_intro."""
    if 'class="intro"' in page or 'class="cols"' not in page:
        return page
    new, k = _PAIR.subn(lambda _m: INTRO, page, count=1)
    if k != 1:
        raise ValueError("không thấy cặp ghi chú đầu trang")
    return new

# ---- Lời dẫn trang Mục lục (Sư yêu cầu 07/12/2026, sau khi duyệt lời dẫn trang đọc) ----
INDEX_INTRO = f'''<details class="intro" id="gioi-thieu-muc-luc" open>
<summary><span lang="vi">Về mục lục này</span><span lang="en">About this index</span>{_tip("Trang Mục lục liệt kê các bài kinh có bản Pāli và bản dịch Việt đã được ghép đoạn. Có thể thu gọn; trình duyệt nhớ lựa chọn của người đọc.", "The index lists the discourses that have a Pāli text and a Vietnamese translation aligned by paragraph. You can collapse it; the browser remembers your choice.")}</summary>
<div class="intro-body">
<div class="intro-ui" role="group" aria-label="Ngôn ngữ · language"><button type="button" data-ui-set="vi" aria-pressed="true">Tiếng Việt</button><button type="button" data-ui-set="en" aria-pressed="false">English</button></div>
<p class="intro-lead" lang="vi">Mục lục này liệt kê các bài kinh đã có <b>bản Pāli</b> và <b>bản dịch của Hòa thượng Thích Minh Châu</b>, đã được ghép đoạn bằng máy. Chọn một bài để đọc hai bản cạnh nhau. Bản ghép bằng máy nên còn sai sót; người đọc có thể giúp rà soát trong trang của từng bài.</p>
<p class="intro-lead" lang="en">This index lists the discourses that have a <b>Pāli text</b> and <b>Venerable Thích Minh Châu's Vietnamese translation</b>, aligned by paragraph by machine. Choose a discourse to read the two texts side by side. Because the alignment is done by machine, it may contain errors; readers can help review them on each discourse's page.</p>

<h2 class="intro-h"><span lang="vi">Cách chọn bài</span><span lang="en">How to choose</span></h2>
<ol class="intro-steps">
<li><span lang="vi">Chọn một bộ kinh: Trường Bộ (DN), Trung Bộ (MN), Tương Ưng Bộ (SN), Tăng Chi Bộ (AN) hoặc Tiểu Bộ (KN).</span><span lang="en">Pick a collection: Dīgha (DN), Majjhima (MN), Saṃyutta (SN), Aṅguttara (AN) or Khuddaka (KN).</span></li>
<li><span lang="vi">Mở các chương hoặc phẩm trong bộ đó để tìm bài.</span><span lang="en">Open the chapters or sections of that collection to find a discourse.</span></li>
<li><span lang="vi">Bấm một bài để đọc song song Pāli và Việt.</span><span lang="en">Click a discourse to read the Pāli and the Vietnamese side by side.</span></li>
</ol>

<h2 class="intro-h"><span lang="vi">Bản đọc thử</span><span lang="en">Trial reading</span>{_tip("Các bài trong mục lục đều là bản đọc thử: máy đã ghép đoạn, nhưng chưa phải bài nào cũng được người rà soát xong. Trang của từng bài ghi rõ trạng thái từng đoạn.", "Every discourse here is a trial reading: the machine has aligned the paragraphs, but not every discourse has been fully reviewed by people. Each discourse page shows the state of each paragraph.")}</span></h2>
<p class="intro-lead" lang="vi">Các bài đều là bản đọc thử. Trang của từng bài ghi rõ đoạn nào đã rà, đoạn nào còn cần xem.</p>
<p class="intro-lead" lang="en">Every discourse is a trial reading. Each discourse page shows which paragraphs have been reviewed and which still need attention.</p>
</div>
</details>
'''

_NOTICE_ONE = _re.compile(r'<div class="notice"><strong>Bản đọc thử\.</strong>.*?</div>', _re.S)

def apply_index_intro(page):
    """Thay ghi chú Bản đọc thử trên trang Mục lục (không có h1 lang="pi") bằng lời dẫn mục lục."""
    if 'class="intro"' in page or 'class="title" lang="pi"' in page or '<h1 class="title">' not in page:
        return page
    new, k = _NOTICE_ONE.subn(lambda _m: INDEX_INTRO, page, count=1)
    if k != 1:
        raise ValueError("không thấy ghi chú Bản đọc thử trên Mục lục")
    return new
