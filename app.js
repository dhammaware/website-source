/*
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 DhammaWare website - a DhammaWare project. Homepage: https://dhammaware.org
 Copyright (C) 2026 Devamanussānaṃ. Licensed under PolyForm Noncommercial 1.0.0; see LICENSE.
*/
/* DhammaWare website — nội dung song ngữ Việt/Anh và điều hướng.
   Quy tắc nội dung: không nhắc tên thương hiệu khác; tách rõ "Đang có" / "Đang phát triển";
    ở lần nhắc đầu trên trang; không dùng ®. */
(function(){
const S = window.SITE || {};
const DK = S.dhammakey || {};
// Gõ tiếng Hoa (Beta) có từ bản Windows đầu tiên sau 0.4.1.23; chưa đăng bản ấy thì web không nhắc như đã có.
const HAN_FIRST = "0.4.1.24";
const hanOut = () => !!DK.version && verGe(DK.version, HAN_FIRST);
const $ = s => document.querySelector(s);
// Bản xem trước (xem-truoc.*) không cho công cụ tìm kiếm lập chỉ mục
if (location.hostname.startsWith("xem-truoc.")) { const rm = document.createElement("meta"); rm.name = "robots"; rm.content = "noindex, nofollow"; document.head.appendChild(rm); }
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

const SVGI = d => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TK_URL = "https://tipitaka.dhammaware.org";
const TK_HOME = () => `${TK_URL}/${EXTRA_LANGS[lang] ? lang : lang === "en" ? "en" : "vi"}/`;
const MI = {
  tipitaka: SVGI('<rect x="3" y="4.5" width="18" height="3.6" rx="1.2"/><rect x="3" y="10.2" width="18" height="3.6" rx="1.2"/><rect x="3" y="15.9" width="18" height="3.6" rx="1.2"/><path d="M12 2.5v19"/>'),
  home: SVGI('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>'),
  dpt: SVGI('<path d="M3 6.2c3-1.4 6-1.4 9 .6 3-2 6-2 9-.6v11.6c-3-1.4-6-1.4-9 .6-3-2-6-2-9-.6z"/><path d="M12 6.8v11.6"/>'),
  sadda: SVGI('<circle cx="9.5" cy="15" r="4.5"/><path d="M14 8v11.5"/><path d="M14 8c1.5-3.5 5.5-3.8 6.5-.8"/>'),
  calendar: SVGI('<path d="M11 3a9 9 0 1 0 10 10.5A7.5 7.5 0 0 1 11 3z"/><circle cx="18" cy="6" r="3"/>'),
  dict: SVGI('<path d="M2.5 4.5h6a3.5 3.5 0 0 1 3.5 3.5v12a2.8 2.8 0 0 0-2.8-2.8H2.5z"/><path d="M21.5 4.5h-6A3.5 3.5 0 0 0 12 8v12a2.8 2.8 0 0 1 2.8-2.8h6.7z"/>'),
  lookup: SVGI('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  about: SVGI('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6h.01"/>'),
  dhammakey: SVGI('<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>'),
  "whats-new": SVGI('<path d="M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'),
  "roadmap": SVGI('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>'),
  "usage": SVGI('<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M8 14h8"/>'),
  "help": SVGI('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17.2h.01"/>'),
  faq: SVGI('<path d="M4 5.5A2 2 0 0 1 6 3.5h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6.5L7 20.5v-4H6a2 2 0 0 1-2-2z"/><path d="M9.8 8.4a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.2"/><path d="M12 14.4h.01"/>'),
  privacy: SVGI('<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
  search: SVGI('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  "feedback": SVGI('<path d="M20.5 15a2 2 0 0 1-2 2H8l-4.5 3.5V5.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/>'),
  palette: SVGI('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.8-1.7h2.1A4.3 4.3 0 0 0 21 11c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/><circle cx="17" cy="11" r="1"/>'),
  download: SVGI('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'),
  speak: SVGI('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
  check: SVGI('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  sacWhat: SVGI('<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  sacCheck: SVGI('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/><path d="m8.5 11 1.8 1.8 3.2-3.4"/>'),
  sacOff: SVGI('<rect x="3" y="7.5" width="18" height="9" rx="4.5"/><circle cx="7.5" cy="12" r="2"/>'),
  gWin: SVGI('<rect x="3.5" y="4" width="17" height="13" rx="2"/><path d="M3.5 9h17M12 9v8M8 20.5h8"/>'),
  gMac: SVGI('<rect x="4" y="4.5" width="16" height="11" rx="1.8"/><path d="M2.5 19.5h19l-1.6-4H4.1z"/>'),
  gLinux: SVGI('<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="m7 9.5 3 2.5-3 2.5M12.5 14.5h4"/>'),
  gSteps: SVGI('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.2 6.5h.01M4.2 12h.01M4.2 17.5h.01"/>'),
  gHash: SVGI('<path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9h16M3.5 15h16"/>'),
  gTerm: SVGI('<path d="m5 8 4 4-4 4"/><path d="M12 17h7"/>'),
  gSign: SVGI('<path d="M5 20h14"/><path d="M6 16.5 15.5 7l2.5 2.5L8.5 19H6z"/><path d="m14 8.5 2.5 2.5"/>'),
  sacCare: SVGI('<path d="M12 3.5 21 19H3z"/><path d="M12 10v4"/><path d="M12 16.6h.01"/>')
};
// Tiêu đề kèm symbol tròn nét mảnh (hướng dẫn cài)
const sh = (tag, ic, text, id, cls) => `<${tag}${id ? ` id="${id}"` : ""} class="sh${cls ? " " + cls : ""}"><span class="sac-sym">${MI[ic]}</span><span>${esc(text)}</span></${tag}>`;
const ICON = {
  down:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10m0 0-4-4m4 4 4-4M4 16h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12m0 0-4-4m4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4v12h12v-4M11 3h6v6m0-6-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mac:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4.5h12v8H4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 14.5h16l-1 1.5H3z" fill="currentColor"/></svg>',
  linux:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4" width="15" height="12" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 8l2.6 2-2.6 2M9.5 12.2h4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  win:'<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5 9 3.7v5.8H3zM10 3.6 17 2.6v6.9h-7zM3 10.5h6v5.8L3 15.5zM10 10.5h7v6.9l-7-1z" fill="currentColor"/></svg>'
};

/* ============ NỘI DUNG ============ */
const T = {
vi:{
  skipT:"Bỏ qua tới nội dung",
  skinT:"Giao diện", skinInfo:"Chọn màu nền cho trang. Tự động theo máy; OLED là nền đen thuần, hợp màn hình OLED; Chạng vạng là nền chàm dịu. Lựa chọn chỉ lưu trong trình duyệt này.", skinInfoL:"Giải thích các giao diện", skins:{auto:"Tự động (theo máy)", light:"Sáng", dark:"Tối", oled:"OLED", dusk:"Chạng vạng", mangosteen:"Măng cụt", classic:"Cổ kính"},
  nav:{home:"Trang chủ", apps:"Ứng dụng", calendar:"Lịch", download:"Tải về", about:"Giới thiệu", faq:"Hỏi đáp", privacy:"Bảo mật & Bản quyền"},
  contribLogin:"Người góp sức đăng nhập", navSearch:"Tìm kiếm", dptJoin:"Tham gia", dptJoinGo:"Vào việc", dptJoinTest:"Làm quen", dptJoinTip:"Đăng nhập rồi rà soát ngay trên trang kinh, không cần mật khẩu.", dptJoinTipGo:"Vào thẳng việc rà soát.", dptJoinTipTest:"Đã đăng nhập, mời vào rà soát ngay trên trang kinh.",
  pt:{
    lead:"Công cụ học tiếng Pāli và tra cứu kinh điển.",
    homeStat:"{n} bài kinh · bộ gõ cho Windows, macOS và Linux",
    calT:"Lịch Bố-tát và An cư", calD:"Lịch Bố-tát theo bốn truyền thống, mùa An cư, Tự tứ, Kaṭhina; âm lịch Việt Nam tùy\u00a0chọn.", calGo:"Mở lịch",
    searchBtn:"Tìm trong kinh và mục từ, gõ không dấu cũng được", searchBtnS:"Tìm kinh, từ Pāli…",
    dptD:"Kinh Nikāya bản Việt của Hòa thượng Thích Minh Châu, đặt song song với bản Pāli.",
    tkT:"Tàng kinh các Trưởng\u00a0lão\u00a0bộ", tkS:"Theravāda Pāli Tipiṭaka", tkD:"Nơi lưu giữ và đọc Tam tạng Pāli của truyền thống Theravāda Tích Lan, Miến Điện..., cùng bản dịch tiếng Việt.", tkGo:"Vào thư viện Tipiṭaka",
    readDpt:"Đọc kinh", dptGuideL:"Hướng dẫn", total:"Tổng cộng", suttas:"bài",
    nk:{dn:["Trường Bộ","Dīgha Nikāya"], mn:["Trung Bộ","Majjhima Nikāya"], sn:["Tương Ưng Bộ","Saṃyutta Nikāya"], an:["Tăng Chi Bộ","Aṅguttara Nikāya"], kn:["Tiểu Bộ","Khuddaka Nikāya"]},
    saddaD:"Mỗi ngày một từ Pāli.", wodToday:"Từ của ngày hôm nay là", wodLatest:"Từ mới nhất là", wodGo:"Xem nghĩa và câu kinh", saddaAll:"Tất cả mục từ",
    softH:"Phần mềm cho máy tính", softLine:"DhammaKey là bộ gõ tiếng Việt, Pāli và Sanskrit; Sampajañña giúp theo dõi tình trạng máy tính.", softGo:"Tải về", softLead:"Bản Beta đã dùng được nhưng còn đang được thử trên nhiều loại máy.",
    dkD:"Bộ gõ tiếng Việt, Pāli và Sanskrit liền mạch trong mọi ứng dụng.", sjD:"Giám sát và tối ưu hệ thống: cho biết máy đang thế nào, chăm sóc pin, nhắc khi máy nóng. Phần tối ưu còn đang phát triển.",
    stable:"Ổn định", betaL:"Beta", dlL:"Tải về", shaT:"Mã SHA-256", shaTip:"Dùng để kiểm tệp đã tải có nguyên vẹn không: so mã in ra bằng lệnh kiểm với mã ở đây; khác nhau thì đừng cài. Cách kiểm xem ở hướng dẫn cài đặt.",
    dkPage:"Giới thiệu DhammaKey", sjPage:"Giới thiệu Sampajañña", useL:"Cách dùng",
    princH:"Nguyên tắc làm việc", princ:["Đúng nguồn: văn bản và dữ liệu trình bày đúng như nguồn, ghi rõ lấy từ đâu, không thêm lời bình.","Nhẹ và có người kiểm: trang web tĩnh, công nghệ đơn giản; mọi nội dung có người kiểm trước khi đăng.","Theo tinh thần dāna."], princMore:"Đọc toàn văn ở trang Giới thiệu",
    recT:"Bản phù hợp với máy này", recFor:"Tải DhammaKey cho", recMacWait:"Bản macOS tạm gỡ xuống trong lúc chờ ký số với Apple; sẽ đưa lên lại khi xong.", recGuess:"(đoán theo trình duyệt; nếu sai, chọn bản khác ở dưới)", platSub:{win:"Windows · Intel, AMD", winarm:"Windows · chip ARM", macx:"macOS · chip Intel", macarm:"macOS · Apple Silicon", linx:"Linux · Intel, AMD", linarm:"Linux · chip ARM"},
    sj:{sub:"Sampajañña giám sát và tối ưu hệ thống", p1:"Sampajañña Monitor & Optimize – “như nó đang là” – là ứng dụng giám sát và tối ưu hệ thống, lấy cảm hứng từ khái niệm năm uẩn trong Phật học. Ứng dụng không chỉ bày ra những chỉ số rời rạc: nó gom và diễn giải tình trạng của máy thành các nhóm có quan hệ với nhau, để thấy được bức tranh chung, hiểu được máy đang thế nào và nhận ra khi có điều bất thường.",
      whyH:"Vì sao lại là Sampajañña?", whyLead:"", why:[["sam-","trọn vẹn, đúng đắn"],["pa-","làm rõ, cụ thể"],["ñā / jānāti","biết, nhận biết, hiểu"]],
      whyEnd:"Ghép lại, sampajañña không chỉ là “biết”, mà là biết một cách trọn vẹn và rõ ràng, hiểu đúng bản chất của điều đang diễn ra.", p2:"Bản 0.1.0 là bản Beta: đã dùng được, nhưng còn đang được thử trên nhiều loại máy. Phần giám sát và chẩn đoán đã có; phần tối ưu còn đang phát triển. Chạy trên Windows 10 trở lên (64 bit) và macOS 10.13 trở lên (máy chip Intel); chưa có bản riêng cho chip Apple.", dlH:"Tải về", recFor:"Tải Sampajañña cho", dlWin:"Tải cho Windows", dlMac:"Tải cho macOS (Intel)", dlNote:"Bản Beta chưa ký số: Windows và macOS sẽ hiện cảnh báo khi cài lần đầu. Xem hướng dẫn cài bên dưới, và chỉ tải tệp từ dhammaware.org.", dlWinNote:"Nhiệt độ bộ xử lý chính xác trên Windows cần thêm trình điều khiển PawnIO; bộ cài hỏi riêng, mặc định tắt.", instLink:"Hướng dẫn cài Sampajañña", ig:{h:"Cài Sampajañña (Beta)", intro:"Bộ cài bản Beta chưa được ký số với Microsoft và Apple, nên lần đầu cài, hệ điều hành sẽ hiện cảnh báo vì bộ cài chưa có chữ ký số. Chỉ cài tệp tải từ dhammaware.org và đối chiếu mã SHA-256 ở bước cuối.",
        winT:"Windows 10 trở lên (64 bit)", win:["Tải tệp .msi ở nút “Tải cho Windows”.","Bấm đúp tệp để cài. Nếu Windows hiện “Windows protected your PC” (SmartScreen; nghĩa: Windows đã bảo vệ máy tính): bấm “More info” (Thông tin thêm), rồi “Run anyway” (Vẫn chạy).","Làm theo các bước của bộ cài. Câu hỏi về trình điều khiển PawnIO (để đo nhiệt độ bộ xử lý chính xác) mặc định tắt; chỉ bật khi cần.","Nếu Windows 11 bật Smart App Control và chặn hẳn, xem phần Windows của Hướng dẫn cài đặt DhammaKey ở trên (cùng cách xử lý)."],
        macT:"macOS 10.13 trở lên (máy chip Intel)", mac:["Tải tệp .pkg ở nút “Tải cho macOS (Intel)”.","Bấm chuột phải (hoặc giữ Control rồi bấm) vào tệp .pkg, chọn “Mở”, rồi bấm “Mở” ở hộp thoại cảnh báo.","Nếu macOS 15 trở lên vẫn không cho mở: mở Cài đặt hệ thống → Quyền riêng tư & Bảo mật, kéo xuống, bấm “Vẫn mở” cạnh tên tệp, nhập mật khẩu máy rồi mở lại tệp.","Máy chip Apple (M1 trở lên) chưa có bản riêng; hiện chưa nên cài bản Intel lên máy ấy."],
        hashT:"Kiểm tra mã SHA-256", hash:"So mã in ra với mã ghi ở trang Tải về; khác nhau thì đừng cài.", hashWin:"certutil -hashfile Sampajanna-0.1.0-windows-x64.msi SHA256", hashMac:"shasum -a 256 Sampajanna-0.1.0-macos-intel.pkg"},
      now:[["cpu","b","Cho biết máy đang thế nào: bộ xử lý, bộ nhớ, ổ đĩa và nhiệt độ"],["battery","g","Chăm sóc pin: độ chai, lịch sử sức chứa, hướng dẫn hiệu chuẩn và mẹo giữ pin bền"],["apps","b","Chỉ ra ứng dụng nào đang làm máy nặng và nóng"],["bell","o","Nhắc đúng lúc khi máy nóng, pin chai, ổ gần đầy hay RAM đầy"],["mic","b","Đo độ ồn của môi trường để chọn giờ hành thiền, chỉ khi được bật; không ghi âm"],["shield","g","Số liệu ở lại trên máy"]],
      nowH:"Ứng dụng làm được gì", statH:"Tình trạng", devH:"Đang phát triển",
      dev:[["five","p","Tổng quan tình trạng máy theo năm nhóm"],["broom","o","Dọn tệp tạm, có liệt kê rõ và cho hoàn tác"]]},
    
    readT:"Cỡ chữ và phông chữ", sizeT:"Cỡ chữ", sizes:["Nhỏ","Vừa","Lớn","Rất lớn"], fontT:"Phông chữ", fonts:{serif:"Có chân · kiểu báo", sans:"Không chân · Inter", system:"Phông của máy"}
  },
  sub:{dhammakey:"Tổng quan", "download":"Tải về", "usage":"Cách dùng", "whats-new":"Có gì mới", "roadmap":"Lộ trình", "help":"Hướng dẫn", "feedback":"Góp ý"},
  st:{ok:"Đang có", dev:"Đang phát triển", plan:"Dự kiến", done:"Xong", doing:"Đang làm", avail:"Đã có", betaAvail:"Đã có bản thử", partial:"Đã có một phần", soon:"Sắp tới", current:"Bản hiện tại", next:"Tiếp theo"},
  slogan:"Breaking barriers – typing beyond",
  introShort:[
    "DhammaKey là bộ gõ đa ngôn ngữ, trao tặng theo tinh thần dāna.",
    "Gõ tiếng Việt, tiếng Pāli và Sanskrit (chữ La-tinh) liền mạch, không xung đột; từng bước mở rộng sang Sanskrit chữ Devanāgarī, Miến Điện, Thái, Hàn, Trung, Nhật và Hán Nôm.",
    "Viết mỗi ngôn ngữ theo đúng cách người bản địa vẫn viết, để lời Pháp và tri thức đến với mọi người không còn rào cản."
  ],
  dlWin:"Tải về cho Windows", dlSoon:"Liên kết tải sắp có",
  heroMeta:"Dāna · Windows 7 trở lên",
  seeFeatures:"Xem tính năng",
  demoLabel:"Đang gõ: Tiếng Việt + Pāli",
  demoText:"Hôm nay tụng kinh Mettā Sutta, quán tâm từ: <mark>mettā</mark>, <mark>karuṇā</mark>, <mark>muditā</mark>, <mark>upekkhā</mark>.",
  demoKeys:"Pāli ngay trong lúc gõ tiếng Việt:",
  homeStore:"Kho DhammaWare",
  homeStoreLead:"Ứng dụng, từ điển và công cụ tra cứu phục vụ việc học và nghiên cứu Phật Pháp, trao tặng theo tinh thần dāna.",
  dpt:{
    tag:"Giữ cho chữ trong kinh được đúng",
    short:"Rà soát chữ trong kinh Nikāya tiếng Việt: chữ Pāli, lỗi mã chữ, lỗi chính tả. Trên web, không cần cài đặt. Đang phát triển.",
    web:"Trên web",
    lead:[
      "Kinh điển Nikāya bằng tiếng Việt, qua bản dịch của Hòa thượng Thích Minh Châu, được nhiều thế hệ Phật tử sử dụng học tập, nghiên cứu. Trải qua nhiều lần sao chép, ấn loát, nhiều phông chữ và nhiều trang, văn bản mang theo những lỗi nhỏ: chữ Pāli viết sai, tên người và địa danh viết mỗi nơi một cách, kỹ thuật gõ Pāli trong xuất bản còn nhiều hạn chế, nên các ký tự đặc biệt của Pāli phải tạm viết bằng ký tự Việt. Ví dụ, chữ “Nikayà” được dùng thay cho “Nikāya” (chữ a có gạch ngang). Một ví dụ khác là “Pùrana” viết thay cho “Pūraṇa”. Trong các ấn bản điện tử, đoạn lặp lời nói của Phật hoặc thánh tăng nhiều lúc được thể hiện bằng “như trên” hoặc “dấu ba chấm”. Người đọc có thể bắt gặp các lỗi phổ biến này ở cả năm bộ của Kinh Tạng.",
      "Từng lỗi thì nhỏ; góp lại, người học khó lòng biết chữ nào là của kinh, chữ nào là lỗi do “tam sao thất bổn”.",
      "Như vậy lời kinh chưa giữ trọn nguyên tắc “ly kinh nhất tự” vốn được gìn giữ lâu nay.",
      "DhammaPāṭha là một phần của DhammaWare, làm một việc hẹp: rà soát những lỗi ấy và trả chữ về đúng, để người đọc có một nơi tham khảo đáng tin. Dự án hy vọng giúp người học Phật ở nhiều nơi đọc kinh trên cùng một bản chữ đúng."
    ],
    statusT:"Hiện trạng",
    statusNote:"Chưa có bài nào được đăng và chưa mở đăng ký người góp sức. Mọi mục dưới đây đều đang phát triển; khi có mục nào dùng được, trang này sẽ chuyển mục ấy sang “Đang có”.",
    steps:[
      ["Công cụ rà soát chạy ngay trong trình duyệt","Đưa văn bản vào, công cụ chỉ ra và sửa chữ sai, ghi từng chỗ đã sửa kèm lý do. Văn bản không rời khỏi máy."],
      ["Kho nhỏ và trang đọc song song","Một số bài kinh đã rà soát, đọc song song Pāli và Việt, có đường dẫn cố định đến từng đoạn."],
      ["Cùng góp sức rà soát kinh","Mỗi người một ít thời gian, mỗi việc nhỏ."],
      ["Mở rộng dần","Dự kiến theo thứ tự Trường Bộ, Trung Bộ, Tăng Chi, Tương Ưng, Tiểu Bộ."]
    ],
    forT:"Dành cho ai",
    forL:[
      "Người đọc và học kinh Nikāya bằng tiếng Việt, muốn chắc chữ mình đang đọc là chữ đúng.",
      "Người học Pāli, muốn đối chiếu bản Việt với bản Pāli trên cùng một trang.",
      "Các nhóm học kinh và người dạy, cần dẫn một đoạn kinh bằng đường dẫn cố định để mọi người cùng mở ra đúng đoạn ấy.",
      "Người biên tập, người làm sách và người gõ lại kinh, muốn kiểm tra chữ trong văn bản của mình.",
      "Người muốn làm công đức bằng cách rà soát chữ, dù mỗi lần chỉ vài phút."
    ],
    doT:"Việc được làm",
    doL:[
      "Chỉnh chữ Pāli viết sai, lỗi mã chữ và lỗi chính tả.",
      "Mỗi chỗ đã sửa đều giữ chữ gốc và lý do; rê chuột (hoặc chạm) vào chỗ ấy là thấy.",
      "Mở các đoạn lược bằng dấu chấm để người đọc thấy đủ lời kinh; dấu lược của bản dịch vẫn được giữ.",
      "Xếp bài kinh đúng cấu trúc, đọc song song Pāli và Việt.",
      "Mỗi bài ghi nguồn, người dịch và phạm vi đã sửa."
    ],
    notT:"Việc không làm",
    notL:[
      "Không dịch lại và không đổi cách dùng từ của người dịch. Những cách viết như Tỷ-kheo, Sa-môn được giữ đúng như cũ.",
      "Không bình giải thay cho người học, và không thay thế những trang đã có công giữ gìn kinh điển."
    ],
    togetherT:"Cùng làm (dự kiến)",
    together:[
      "Rà soát cần nhiều người, mỗi người một ít thời gian. Đó cũng là một cách làm pháp thí: “Sabbadānaṃ dhammadānaṃ jināti” (Pháp thí thắng mọi thí).",
      "Công cụ tự tìm những chỗ nghi sai và lập thành danh sách việc. Người góp sức nhận một việc, xem chỗ ấy và quyết định sửa hay giữ nguyên. Mỗi việc chỉ có một người nhận tại một thời điểm nên không ai làm trùng; chỗ đã sửa được một người khác xem lại.",
      "Văn bản không rời máy nếu quý vị không chọn gửi. Khi chọn gửi, trang sẽ nói rõ việc gửi ấy góp được gì. Người tham gia chỉ để lại tên hiển thị và một cách liên lạc; mọi sửa đổi có lịch sử và hoàn lại được. Không xếp hạng, không thưởng."
    ],
    srcT:"Nguồn",
    src:"Văn bản Pāli và bản dịch tiếng Việt của Hòa thượng Thích Minh Châu lấy từ SuttaCentral. Mỗi bài sẽ ghi nguồn kèm liên kết. DhammaPāṭha không sửa lời dịch, chỉ trả chữ về đúng và giữ lại bản gốc cùng bằng chứng.",
    srcLink:"suttacentral.net",
    whyT:"Vì sao nằm trong DhammaWare",
    why:"DhammaKey giúp gõ đúng chữ Pāli và chữ Việt. DhammaPāṭha mang cùng sự cẩn thận ấy đến văn bản kinh: để người học dùng đúng chữ, đúng dấu.",
    contact:"Thắc mắc, góp ý xin gửi qua trang Góp ý."
  },
  tiles:[
    ["apps","Ứng dụng","Phần mềm tải về cho Windows, macOS, Linux, iOS, Android, và công cụ trên web.","1 đang có, 1 đang phát triển"],
    ["dict","Từ điển","Từ điển Pāli và thuật ngữ Phật học.","Đang chuẩn bị"],
    ["lookup","Tra cứu","Công cụ tra Tam Tạng, Abhidhamma, Giới luật.","Đang chuẩn bị"]
  ],
  highlights:"Điểm nổi bật của DhammaKey",
  hlVP:["Gõ Việt và Pāli không xung đột","Đang gõ tiếng Việt, giữ phím Alt phải để ra ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ. Các từ như buddha, majjhima, vipassanā được giữ nguyên, không bị biến thành chữ Việt."],
  hlPW:["Bảo vệ ô mật khẩu","Khi gõ vào ô mật khẩu, thanh địa chỉ trình duyệt hay cửa sổ dòng lệnh, DhammaKey tự tắt gõ dấu: phím nào ra chữ nấy, mật khẩu được giữ nguyên."],

  /* Tổng quan DhammaKey */
  prodTag:"Bộ gõ đa ngôn ngữ · do DhammaWare phát triển",
  long:[
    "DhammaKey là bộ gõ tiếng Việt, Pāli và Sanskrit, làm cho việc học, nghiên cứu và thực hành. DhammaWare phát triển DhammaKey và trao tặng theo tinh thần dāna.",
    "Đang có: gõ tiếng Việt theo Telex, VNI và VIQR; gõ Pāli và Sanskrit bằng Unicode, có bảng Velthuis và phím tắt; chuyển linh hoạt giữa tiếng Việt, tiếng Anh và Pāli; chọn ṃ (VRI) hoặc ṁ (PTS); khôi phục phím gốc khi từ không phải tiếng Việt; cảnh báo khi bộ gõ tiếng Việt khác đang chạy cùng lúc.",
    "Đang phát triển: ô “Thử gõ ngay” trong cài đặt; hướng dẫn chọn kiểu gõ ở lần chạy đầu; chú thích cho các thuật ngữ như niggahīta, Velthuis, VRI; bảng phím tắt tóm tắt.",
    "DhammaKey không thay thế các bộ gõ tiếng Việt khác. Mọi tính năng mới chỉ phục vụ việc nhập liệu."
  ],
  philosophy:"Viết đúng ngôn ngữ theo cách người bản địa vẫn viết.",
  hasNow:"Đang có", inDev:"Đang phát triển",
  colLang:"Ngôn ngữ", colPlat:"Nền tảng", colFeat:"Tính năng",
  nowLang:[
    "<b>Tiếng Việt</b>: các kiểu gõ quen thuộc (Telex, VNI…), tự đặt dấu đúng chỗ, xuất chữ Unicode chuẩn.",
    "<b>Tiếng Pāli</b>: gõ ngay trong lúc gõ tiếng Việt bằng phím Alt phải (ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ). Có thêm chế độ Pāli riêng theo kiểu Velthuis (aa → ā, .t → ṭ…). Các từ như <i>buddha</i>, <i>majjhima</i>, <i>vipassanā</i> không bị biến thành chữ Việt. Tuỳ chọn viết ṃ hoặc ṁ."
  ],
  nowPlat:["Windows 7 trở lên (32 và 64 bit). macOS và Linux đang thử nghiệm (Beta)."],
  nowFeat:[
    "Chuyển nhanh giữa các ngôn ngữ bằng phím tắt hoặc bằng biểu tượng ở khay hệ thống.",
    "Bảng điều khiển gọn gàng: đổi là lưu ngay, có ba giao diện Sáng, Tối và Cổ kính.",
    "Tự nhận ra bộ gõ tiếng Việt khác đang chạy và giúp tắt chúng, tránh gõ ra chữ sai.",
    "Tự bật DhammaKey khi mở máy (có thể tắt).",
    "Bảo vệ ô mật khẩu: tự tắt gõ dấu ở ô mật khẩu, thanh địa chỉ trình duyệt, cửa sổ dòng lệnh, ô email và ô số.",
    "Nhiều bảng mã tiếng Việt: ngoài Unicode còn có TCVN3 (ABC), VNI Windows, VPS, VISCII, VIQR, Windows CP 1258, NCR, Unicode tổ hợp, để soạn tiếp các văn bản cũ; đổi ngay ở menu khay.",
    "Công cụ chuyển mã văn bản: đổi một đoạn văn giữa 10 bảng mã (Unicode, TCVN3, VNI, VPS, VISCII, VIQR…), mở từ menu khay.",
    "Tự kiểm tra bản mới. Bản cập nhật tải qua HTTPS và được kiểm mã SHA-256 trước khi chạy.",
    "Gửi góp ý ngay trong ứng dụng.",
    "Bộ cài có trình hướng dẫn từng bước.",
    "Cài và gỡ gọn gàng, không để lại dấu vết."
  ],
  devLang:[
    "Sanskrit chữ Devanāgarī, Pāli viết bằng nhiều văn tự.",
    "Tiếng Miến Điện (Myanmar), tiếng Thái, tiếng Hàn.",
    "Tiếng Trung, tiếng Nhật, chữ Hán Nôm.",
    "Mỗi ngôn ngữ đi kèm các kiểu gõ truyền thống của nước đó."
  ],
  devPlat:["iOS, Android."],
  devFeat:[
    "Giao diện bằng mỗi ngôn ngữ mới.",
    "Gõ tắt và thay thế văn bản."
  ],
  vpTitle:"Gõ Việt và Pāli không xung đột",
  vpText:"Không phải chuyển qua lại giữa hai bộ gõ. Đang gõ tiếng Việt, giữ phím Alt phải để thêm chữ Pāli (ví dụ Alt phải + a ra ā, Alt phải + k ra ṅ); thêm Shift để ra chữ hoa. Muốn gõ cả đoạn Pāli, bật chế độ Velthuis bằng Ctrl+Shift+P.",
  keysHead:["Phím","Ra chữ"],
  keysRows:[
    ["<b>Chuyển Việt ↔ Anh</b>: <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Cách</kbd> (macOS: <kbd>⌃</kbd> <kbd>⇧</kbd> <kbd>Cách</kbd>); <kbd>Ctrl</kbd>+<kbd>`</kbd> cũng được","bật hoặc tắt gõ tiếng Việt",""],
    ["<b>Telex</b>: <kbd>s</kbd> <kbd>f</kbd> <kbd>r</kbd> <kbd>x</kbd> <kbd>j</kbd> <kbd>z</kbd>","sắc huyền hỏi ngã nặng, xoá dấu",""],
    ["Telex: <kbd>aa</kbd> <kbd>ee</kbd> <kbd>oo</kbd> <kbd>aw</kbd> <kbd>ow</kbd> <kbd>uw</kbd> <kbd>dd</kbd>","â ê ô ă ơ ư đ",""],
    ["<b>VNI</b>: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> <kbd>5</kbd> · <kbd>6</kbd> <kbd>7</kbd> <kbd>8</kbd> <kbd>9</kbd>","sắc huyền hỏi ngã nặng · â ơ ă đ (6 cho â ê ô, 7 cho ơ ư)",""],
    ["<b>VIQR</b>: <kbd>'</kbd> <kbd>`</kbd> <kbd>?</kbd> <kbd>~</kbd> <kbd>.</kbd> · <kbd>^</kbd> <kbd>+</kbd> <kbd>(</kbd> <kbd>dd</kbd>","sắc huyền hỏi ngã nặng · â ơ ă đ",""],    ["<kbd>Alt phải</kbd> + <kbd>a</kbd> <kbd>i</kbd> <kbd>u</kbd>","ā ī ū",""],
    ["<kbd>Alt phải</kbd> + <kbd>m</kbd>","ṃ",""],
    ["<kbd>Alt phải</kbd> + <kbd>n</kbd> <kbd>k</kbd> <kbd>j</kbd>","ṇ ṅ ñ",""],
    ["<kbd>Alt phải</kbd> + <kbd>t</kbd> <kbd>d</kbd> <kbd>l</kbd>","ṭ ḍ ḷ",""],
    ["Sanskrit: <kbd>Alt phải</kbd> + <kbd>s</kbd> <kbd>c</kbd> <kbd>r</kbd> <kbd>h</kbd>","ṣ ś ṛ ḥ",""],
    ["Velthuis (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>): <kbd>aa</kbd> <kbd>ii</kbd> <kbd>uu</kbd> <kbd>.m</kbd> <kbd>.n</kbd> <kbd>\"n</kbd> <kbd>~n</kbd>","ā ī ū ṃ ṇ ṅ ñ",""],
    ["Velthuis: <kbd>.t</kbd> <kbd>.d</kbd> <kbd>.l</kbd>","ṭ ḍ ḷ",""],
    ["Velthuis, Sanskrit: <kbd>.s</kbd> <kbd>\"s</kbd> <kbd>.r</kbd> <kbd>.rr</kbd> <kbd>.ll</kbd> <kbd>.h</kbd>","ṣ ś ṛ ṝ ḹ ḥ",""]
  ],
  soonShort:"sắp có",
  pwTitle:"Bảo vệ ô mật khẩu",
  pwText:"Khi gõ vào ô mật khẩu, DhammaKey tự tắt gõ dấu, phím nào ra chữ nấy, mật khẩu được giữ nguyên. Rời ô là tự gõ dấu lại. Thanh địa chỉ của trình duyệt, cửa sổ dòng lệnh (Command Prompt, PowerShell, Windows Terminal…), ô email và ô số cũng được bảo vệ như vậy. Mỗi nơi tắt được riêng trong Cài đặt, trang “Tự tắt gõ dấu” (ví dụ tắt ở thanh địa chỉ nếu quen gõ từ khoá tiếng Việt ở đó).",
  pwFields:[["Ô văn bản","Tiếng Việt có dấu","bật gõ dấu"],["Ô mật khẩu","Tieengs Vieetj 2026","phím nào ra chữ nấy"],["Ô email","ten.ban@example.org","phím nào ra chữ nấy"]],
  trayTitle:"Biểu tượng ở khay hệ thống",
  trayText:"Phím màu măng cụt cho biết đang gõ ngôn ngữ nào. Bấm trái để bật/tắt, bấm phải để chọn kiểu gõ. Có thể chọn hiện chữ La-tinh hoặc chữ bản địa.",
  trayItems:[["V","Vi","Tiếng Việt",1],["P","Pā","Pāli",1],["E","EN","Gõ tiếng Anh",1],["V-conflict","Vi","Xung đột với bộ gõ khác",1],["S","अ","Sanskrit",0],["M","က","Miến Điện",0],["T","ก","Thái",0],["K","한","Hàn",0],["H","中","Trung (Hán)",0],["J","あ","Nhật",0],["N","喃","Hán Nôm",0]],
  panelTitle:"Bảng điều khiển: 7 mục",
  panelItems:["Kiểu gõ","Pāli và Sanskrit","Phím tắt","Bộ gõ khác","Giao diện","Cập nhật","Góp ý"],
  missionT:"Sứ mệnh",
  mission:"DhammaKey ra đời với mong muốn xoá bỏ rào cản nhập liệu giữa các ngôn ngữ và hệ chữ, nhất là trong học thuật, văn hoá, tôn giáo và nghiên cứu Đông phương. Tri thức nên đến với mọi người một cách dễ dàng, và công cụ để viết ra tri thức cũng nên như vậy.",
  freeT:"Trao tặng cho tất cả mọi người",
  free:"Theo tinh thần dāna của DhammaWare, DhammaKey được trao tặng cho tất cả mọi người. Ai cũng có thể tải về, sử dụng và góp ý để DhammaKey ngày càng hoàn thiện.",

  /* Tải về */
  dlTitle:"Tải DhammaKey",
  dlLead:"Chọn bản phù hợp với máy này.",
  instT:"Hướng dẫn cài đặt",
  instPick:"Chọn hệ điều hành đang dùng, phần hướng dẫn tương ứng sẽ mở ra.",
  instLink:"Hướng dẫn cài đặt và kiểm tra tệp",
  useLink:"Cách dùng, từng phím",
  vtLink:"Kết quả quét VirusTotal",
  instIntro:[
    "Bộ cài DhammaKey chưa có chữ ký số. DhammaKey là phần mềm trao tặng theo tinh thần dāna, nên chưa dùng chứng thư số phải trả phí hằng năm.",
    "Vì vậy khi mở bộ cài, Windows có thể hiện cảnh báo \"Windows protected your PC\" (nghĩa: Windows đã bảo vệ máy tính) và ghi nhà phát hành là \"Không rõ\". Windows hiện cảnh báo này với mọi phần mềm chưa ký số."
  ],
  instWhyT:"Về chữ ký số",
  instWhy:[
    "Chữ ký số là dấu xác nhận của nơi phát hành, kèm việc kiểm tra tệp có bị sửa sau khi phát hành hay không. Bộ gõ nhận mọi phím người dùng gõ, nên việc biết chắc tệp đến từ đâu là điều cần thiết.",
    "Khi có chữ ký, Windows hiện ít cảnh báo hơn, phần mềm diệt virus ít báo nhầm hơn, và những máy chỉ cho chạy phần mềm đã ký (cơ quan, nhà trường) cài được.",
    "Các hệ điều hành khác cũng đặt điều kiện tương tự. macOS chặn ứng dụng chưa ký và chưa công chứng. iPhone và iPad chủ yếu cài ứng dụng qua App Store; Android có Google Play; Windows có Microsoft Store. Các cửa hàng này đều yêu cầu chữ ký, và có sẵn cách cập nhật tự động.",
    "Hiện nay DhammaKey chưa có chữ ký số. Để người dùng tự kiểm tra, DhammaWare làm ba việc: chỉ phát tệp từ dhammaware.org qua HTTPS; ghi mã SHA-256 cạnh nút tải; và ứng dụng so mã SHA-256 trước khi chạy bản cập nhật. Khi có điều kiện phù hợp sẽ xem xét việc ký số. Phần mềm vẫn được trao tặng theo tinh thần dāna."
  ],
  instCheckT:"Kiểm tra tệp trước khi cài (nên làm)",
  instCheck:[
    "Mở thư mục chứa tệp vừa tải, bấm vào thanh địa chỉ của thư mục, gõ cmd rồi nhấn Enter để mở cửa sổ lệnh.",
    "Gõ lệnh dưới đây rồi nhấn Enter:",
    "So dãy ký tự hiện ra với mã SHA-256 ghi trên trang Tải về. Hai dãy khớp nhau là tệp nguyên vẹn, đúng bản do DhammaWare phát hành."
  ],
  instStepsT:"Các bước cài",
  instSteps:[
    "Mở tệp cài vừa tải về.",
    "Nếu hiện khung xanh \"Windows protected your PC\" (Windows đã bảo vệ máy tính), bấm dòng chữ \"More info\" (Thông tin thêm).",
    "Bấm nút \"Run anyway\" (Vẫn chạy) vừa hiện ra.",
    "Trên Windows 7 không có khung xanh này mà hiện hộp \"Cảnh báo bảo mật\": bấm \"Chạy\". Để ứng dụng tự tải được bản mới, máy Windows 7 cần có bản cập nhật KB3140245 của Microsoft (cho phép kết nối TLS 1.2).",
    "Làm theo các bước trên màn hình (bộ cài ghi chữ tiếng Anh): Welcome và License, Install, Finish. Cài xong, ở khay hệ thống góc dưới bên phải có phím ṃ của DhammaKey (mang chữ Vi, Pā hoặc EN)."
  ],
  instSacStep:"Xem từng bước có hình",
  instSacT:"Nếu Windows 11 không cho mở bộ cài và không có nút \"Run anyway\"",
  instSac:[
    "Trên một số máy Windows 11, tính năng Smart App Control có thể đang bật. Tính năng này chặn phần mềm chưa có chữ ký số hợp lệ, và theo Microsoft hiện chưa có cách cho phép riêng từng ứng dụng. Khi đó khung cảnh báo không có \"More info\" hay \"Run anyway\". Đây không phải lỗi của tệp tải về.",
    "Để biết có đúng Smart App Control đã chặn không: mở Bảo mật Windows (Windows Security) > Virus & threat protection > Protection history, xem có mục ghi Smart App Control hoặc Blocked app vào đúng lúc vừa mở bộ cài. Cũng có thể mở Bảo mật Windows > App & browser control > Smart App Control settings để xem tính năng đang ở chế độ On, Evaluation hay Off.",
    "DhammaKey hiện chưa có chữ ký số, nên theo mô tả của Microsoft sẽ chưa cài được khi Smart App Control còn bật. Nếu chọn tắt nó để cài, các bước là: mở Bảo mật Windows > App & browser control > Smart App Control settings, chọn Off. Khi tắt, Windows vẫn có thể hiện cảnh báo SmartScreen; lúc ấy chọn \"More info\" rồi \"Run anyway\" như phần trên.",
    "Smart App Control bảo vệ cả máy chứ không riêng DhammaKey; việc tắt do quý vị quyết định. Chỉ tải bộ cài từ dhammaware.org và kiểm tra SHA-256 như hướng dẫn trên. Theo Microsoft, trên các bản Windows 11 gần đây có thể bật lại Smart App Control mà không cần cài lại Windows, còn bản cũ hơn thì không; xin kiểm tra mục Smart App Control settings của máy trước khi tắt. DhammaKey sẽ có chữ ký số khi có điều kiện; đến lúc đó không cần tắt gì nữa. Nếu gặp khó khăn, xin cho biết qua feedback@dhammaware.org."
  ],
  instSafe:"Chỉ làm như trên với tệp tải từ dhammaware.org. Tệp DhammaKey từ nơi khác có thể đã bị sửa đổi.",
  instWinT:"Windows (Intel, AMD và chip ARM)",
  instWinArm:"Máy Windows chạy chip ARM (ví dụ Surface Pro X, máy Copilot+ PC dùng chip Snapdragon) tải tệp có chữ win-arm64 (bản Beta); các bước cài giống hệt.",
  instMacT:"macOS (Intel và Apple Silicon) · Beta",
  instMacIntro:[
    "Bộ cài macOS đã được Apple ký số và công chứng, nên mở bằng cách bấm đúp như mọi ứng dụng khác. Bản macOS vẫn đang thử nghiệm (Beta).",
    "Chọn đúng tệp theo chip của máy: menu Apple → Giới thiệu về máy Mac này (About This Mac). Dòng \"Chip\" ghi Apple M1, M2… thì tải bản Apple Silicon; dòng \"Bộ xử lý\" (Processor) ghi Intel thì tải bản Intel."
  ],
  instMacKey:"Trong tệp .dmg có hai mục: bộ cài DhammaKey (tệp .pkg) và bộ gỡ \"Go cai dat DhammaKey\". Cài thì bấm đúp vào bộ cài .pkg.",
  instMacStepsT:"Các bước cài (macOS 10.13 trở lên)",
  instMacSteps:[
    "Mở tệp .dmg vừa tải. Cửa sổ hiện ra có bộ cài, ví dụ \"DhammaKey 0.4.1 (Intel).pkg\" hoặc \"DhammaKey 0.4.1 (Apple Silicon).pkg\".",
    "Bấm đúp vào bộ cài .pkg. Trình cài hiện màn chào, giấy phép và nơi cài: bấm \"Tiếp tục\" (Continue), đồng ý giấy phép, rồi bấm \"Cài đặt\" (Install).",
    "Nhập mật khẩu đăng nhập máy khi được hỏi.",
    "Cài xong, DhammaKey tự thêm vào nguồn nhập và mở Bảng điều khiển. Biểu tượng bánh xe Pháp màu cam hiện trên thanh menu, phía trên bên phải. Bấm vào đó để chọn Telex, VNI, VIQR hoặc Pāli. Chuyển qua lại Việt ↔ Anh bằng Control + Shift + Cách. Nếu chưa thấy, đăng xuất rồi đăng nhập lại.",
    "Đã cài bản thử nghiệm trước đây: cứ cài đè, bộ cài tự bỏ bản cũ.",
    "Muốn gỡ: mở lại tệp .dmg, bấm đúp vào \"Go cai dat DhammaKey\" và nhập mật khẩu khi được hỏi."
  ],
  instMacLineT:"Cách nhanh: một dòng lệnh trong Terminal",
  instMacLine:"Mở Terminal (Spotlight, gõ Terminal), dán dòng dưới đây rồi nhấn Enter. Lệnh tải đúng bộ cài cho chip của máy từ dhammaware.org, kiểm mã SHA-256 (không khớp thì dừng, không cài gì), kiểm chữ ký của Apple trên bộ cài, rồi cài; khi cài sẽ hỏi mật khẩu đăng nhập máy. Muốn xem trước, mở https://dhammaware.org/install-mac.sh bằng trình duyệt và đọc rồi mới chạy.",
  instMacCheck:"Kiểm tra tệp: mở Terminal, gõ lệnh dưới đây kèm dấu cách, kéo tệp .dmg vào cửa sổ Terminal rồi nhấn Enter. So dãy ký tự hiện ra với mã SHA-256 trên trang Tải về.",
  instMacUpd:"Bản cập nhật tải về qua ứng dụng cũng là tệp .dmg như trên: mở ra rồi bấm đúp vào bộ cài .pkg.",
  fVersion:"Phiên bản", fDate:"Ngày phát hành", fFile:"Tệp cài đặt", fSize:"Dung lượng", fReq:"Yêu cầu", fSha:"Mã SHA-256",
  dlStore:"Tải từ Microsoft Store", dlDirect:"Tải trực tiếp (mọi bản Windows, kể cả Windows 7/8.1)",
  reqWin:"Windows 7 SP1 trở lên, 32 và 64 bit",
  tbd:"sẽ cập nhật",
  dlNote040:"Tệp cài là .msi. Máy Windows chạy chip ARM dùng tệp riêng.",
  otherPlat:"Nền tảng khác",
  dlWinX64:"Windows (Intel, AMD)", dlWinArm:"Windows trên chip ARM",
  dlMacIntel:"macOS · chip Intel", dlMacArm:"macOS · Apple Silicon (M1 trở lên)",
  reqMac:"macOS 10.13 trở lên (Intel); macOS 11 trở lên (Apple Silicon)",
  macTest:"Bản thử nghiệm (Beta)",
  macNote:"Bộ cài macOS đã được Apple ký số và công chứng: mở tệp .dmg rồi bấm đúp vào bộ cài .pkg. Không rõ máy dùng chip nào: menu Apple → Giới thiệu về máy Mac, dòng Chip hoặc Bộ xử lý. Bản macOS mới đang chờ ký số nên chưa đăng; bản đang hiện ở đây vẫn dùng bình thường.",
  dlLinuxX64:"Linux · Intel, AMD (x64)", dlLinuxArm:"Linux · chip ARM (arm64)",
  reqLinux:"IBus và Qt 5 (ví dụ Ubuntu 22.04 trở lên, Fedora)",
  linuxNote:"Bản Linux, chưa ký số: kiểm mã SHA-256 trước khi cài. Gõ qua IBus.",
  instLinuxT:"Linux (IBus)",
  instLinuxIntro:"DhammaKey cho Linux gõ qua IBus, cùng lõi và cùng phím tắt với Windows và macOS. Cần có IBus và Qt 5 (Ubuntu/Debian: sudo apt install ibus libqt5widgets5; Fedora: sudo dnf install ibus qt5-qtbase-gui).",
  instLinuxSteps:[
    "Tải tệp .tar.gz ở trang Tải về và giải nén.",
    "Mở thư mục DhammaKey vừa giải nén, bấm đúp cai-dat.sh (hoặc chạy lệnh dưới đây). Trình cài hỏi mật khẩu quản trị một lần, chỉ để đặt hai tệp nhỏ cho IBus.",
    "Đăng xuất rồi đăng nhập lại. Nếu chưa thấy DhammaKey: Cài đặt → Bàn phím → Nguồn nhập → Thêm → Tiếng Việt → DhammaKey.",
    "Chuyển Việt ↔ Anh: Ctrl+Shift+Cách. Pāli: Ctrl+Shift+P. Bảng điều khiển: chạy dhammakey-settings."
  ],
  instLinuxRm:"Gỡ cài đặt: chạy bash uninstall.sh trong thư mục DhammaKey (phần cài đặt ở ~/.config/dhammakey được giữ lại).",
  g:{"t": "Hướng dẫn sử dụng DhammaKey", "lead": "Từng bước, từng phím. Chọn hệ điều hành của máy: mỗi hệ có phím riêng. Trong hướng dẫn, dấu + nghĩa là giữ phím trước rồi bấm phím sau.", "pick": "Hệ điều hành", "plats": {"windows": "Windows", "macos": "macOS", "linux": "Linux"}, "beta": "Beta", "h": ["Cài đặt", "Bắt đầu gõ tiếng Việt", "Gõ Pāli, cách 1: giữ phím {ALTT} rồi bấm chữ", "Gõ Pāli, cách 2: chế độ Velthuis", "Việc nên biết"], "seeInst": "Cảnh báo khi mở bộ cài, kiểm mã SHA-256 và cách gỡ lỗi: xem Hướng dẫn cài đặt", "see": "Xem bảng", "typeT": "Cách bấm", "wordT": "Từ cần gõ", "resT": "Kết quả", "w1Lead": "Cách này hợp khi đang gõ tiếng Việt mà thỉnh thoảng cần một chữ Pāli. Không phải chuyển kiểu gõ. Các từ như buddha, majjhima không bị biến thành chữ Việt.", "w1Steps": ["Kiểm biểu tượng DhammaKey: đang ở kiểu gõ tiếng Việt (chữ Vi).", "Gõ phần đầu của từ như bình thường. Ví dụ muốn gõ nibbāna thì gõ {k:n i b b}.", "Giữ phím {ALT}, bấm {k:a}, rồi thả cả hai. Màn hình ra ā: nibbā.", "Gõ tiếp {k:n a}. Được nibbāna."], "w1Cap": "Thêm {SHIFT} để ra chữ hoa: {ALT}+{SHIFT}+{k:a} ra Ā.", "w1KeysT": "Phím nào ra chữ nào (giữ {ALT} rồi bấm)", "w1Ex": [["nibbāna", "{k:n i b b} · {ALT}+{k:a} · {k:n a}"], ["Saṅgha", "{k:S a} · {ALT}+{k:k} · {k:g h a}"], ["paṭicca", "{k:p a} · {ALT}+{k:t} · {k:i c c a}"], ["Tathāgata", "{k:T a t h} · {ALT}+{k:a} · {k:g a t a}"], ["ñāṇa", "{ALT}+{k:j} · {ALT}+{k:a} · {ALT}+{k:n} · {k:a}"], ["Ānanda", "{ALT}+{SHIFT}+{k:a} · {k:n a n d a}"]], "w1Note": "ṅ ra bằng {ALT}+{k:k}, không phải g.", "w2Lead": "Cách này hợp khi gõ cả đoạn Pāli. Bật chế độ rồi gõ liền, không phải giữ phím nào. Chế độ này theo cách viết Velthuis, kiểu quen dùng để gõ Pāli bằng chữ thường.", "w2Steps": ["Bấm {C}+{SHIFT}+{k:P}. Biểu tượng đổi sang chữ Pā: đang ở chế độ Pāli.", "Gõ theo bảng dưới đây. Nguyên âm dài gõ đôi: aa ra ā, ii ra ī, uu ra ū. Dấu chấm đứng trước chữ cho chữ có chấm dưới: .t ra ṭ, .d ra ḍ, .n ra ṇ, .m ra ṃ.", "Gõ cả đoạn như bình thường.", "Xong thì bấm {C}+{SHIFT}+{k:P} một lần nữa để về kiểu gõ cũ."], "w2KeysT": "Bảng gõ Velthuis", "w2Ex": [["nibbāna", "{k:n i b b a a n a}"], ["Saṅgha", "{k:s a \" n g h a}"], ["paṭicca", "{k:p a . t i c c a}"], ["ñāṇa", "{k:~ n a a . n a}"], ["evaṃ me sutaṃ", "{k:e v a . m} {k:m e} {k:s u t a . m}"], ["ṭhāna", "{k:. t h a a n a}"]], "w2Note": "Muốn viết ṁ thay cho ṃ: mục “Pāli và Sanskrit” của Bảng điều khiển.", "vi": {"telex": "Telex", "vni": "VNI"}, "startT": "Ví dụ gõ “Việt Nam”", "startEx": [["Telex", "{k:V i e e t j} {k:N a m}"], ["VNI", "{k:V i e 6 t 5} {k:N a m}"]], "common": ["Muốn bật hoặc tắt gõ tiếng Việt: {C}+{SHIFT}+{k:Cách}. Bấm lần nữa để trở lại.", "Khi gõ vào ô mật khẩu, DhammaKey tự tắt gõ dấu: phím nào ra chữ nấy."], "tbl": ["Phím", "Ra chữ"], "plat": {"windows": {"alt": "Alt phải", "C": "Ctrl", "setup": ["Vào trang Tải về, bấm nút tải cho Windows.", "Mở tệp cài vừa tải. Nếu hiện khung xanh “Windows protected your PC” (Windows đã bảo vệ máy tính), bấm “More info” (Thông tin thêm), rồi bấm “Run anyway” (Vẫn chạy).", "Làm theo các bước trên màn hình: Welcome và License, Install, Finish.", "Cài xong, ở khay hệ thống (góc dưới bên phải) có phím ṃ của DhammaKey, mang chữ Vi."], "start": ["Bấm vào nơi muốn gõ, ví dụ Notepad hoặc Word.", "Nhìn biểu tượng DhammaKey ở khay hệ thống: chữ Vi là đang gõ tiếng Việt, EN là gõ tiếng Anh, Pā là chế độ Pāli.", "Bấm trái vào biểu tượng để bật hoặc tắt. Bấm phải để chọn kiểu gõ Telex, VNI hoặc VIQR.", "Gõ thử theo ví dụ dưới đây."], "more": ["Cũng có thể tắt nhanh bằng {C}+{k:`} (phím nằm trên phím Tab).", "Gỡ cài đặt: mở Cài đặt (Settings) của Windows → Ứng dụng (Apps), chọn DhammaKey → Gỡ cài đặt (Uninstall)."], "w1Extra": "Nếu máy không có phím Alt phải, dùng cách 2."}, "macos": {"alt": "Option ⌥", "C": "Control", "setup": ["Vào trang Tải về, tải tệp .dmg đúng với chip của máy (menu Apple → Giới thiệu về máy Mac này).", "Mở tệp .dmg, bấm đúp vào bộ cài .pkg. Bấm “Tiếp tục”, đồng ý giấy phép, bấm “Cài đặt”.", "Nhập mật khẩu đăng nhập máy khi được hỏi.", "Cài xong, DhammaKey tự thêm vào nguồn nhập. Biểu tượng hiện trên thanh menu, phía trên bên phải. Nếu chưa thấy, đăng xuất rồi đăng nhập lại."], "start": ["Bấm vào nơi muốn gõ, ví dụ Ghi chú (Notes) hoặc Pages.", "Bấm vào biểu tượng DhammaKey trên thanh menu để chọn Telex, VNI, VIQR hoặc Pāli.", "Bật hoặc tắt gõ tiếng Việt bằng {C}+{SHIFT}+{k:Cách} (⌃ ⇧ Cách). Bàn phím Mỹ cũng dùng được {C}+{k:`}.", "Gõ thử theo ví dụ dưới đây."], "more": ["Bàn phím Nhật (JIS) không có Option phải. DhammaKey nhận cả Option trái và Option phải, nên bàn phím nào cũng dùng được cách 1.", "Option + n, i, u là phím đặc biệt của macOS (gõ chữ có dấu). DhammaKey đã tự xử lý nên vẫn ra đúng ṇ ī ū.", "Cửa sổ dòng lệnh (Terminal, iTerm…) và ô mật khẩu tự tắt gõ dấu.", "Gỡ cài đặt: mở lại tệp .dmg, bấm đúp “Go cai dat DhammaKey” và nhập mật khẩu."], "w1Extra": "Dùng Option trái hoặc Option phải đều được."}, "linux": {"alt": "Alt phải (AltGr)", "C": "Ctrl", "setup": ["Vào trang Tải về, tải tệp .tar.gz rồi giải nén. Máy cần có IBus và Qt 5.", "Mở thư mục DhammaKey, bấm đúp cai-dat.sh. Trình cài hỏi mật khẩu quản trị một lần, chỉ để đặt hai tệp nhỏ cho IBus.", "Đăng xuất rồi đăng nhập lại.", "Nếu chưa thấy DhammaKey: Cài đặt → Bàn phím → Nguồn nhập → Thêm → Tiếng Việt → DhammaKey."], "start": ["Chọn DhammaKey làm nguồn nhập đang dùng (như bước cuối ở mục Cài đặt).", "Bấm vào nơi muốn gõ, ví dụ một trình soạn thảo văn bản.", "Bật hoặc tắt gõ tiếng Việt bằng {C}+{SHIFT}+{k:Cách}. {C}+{k:`} cũng được.", "Gõ thử theo ví dụ dưới đây. Mở Bảng điều khiển: chạy dhammakey-settings."], "more": ["IBus không phân biệt Alt trái và Alt phải, nên DhammaKey theo dõi phím Alt phải (AltGr). Nếu bàn phím không có phím này, hoặc phím ấy đã được gán việc khác, hãy dùng cách 2.", "Ô mật khẩu, PIN, địa chỉ web, email, số, điện thoại và cửa sổ dòng lệnh tự tắt gõ dấu theo loại ô mà IBus báo.", "Gỡ cài đặt: chạy bash uninstall.sh trong thư mục DhammaKey (cài đặt ở ~/.config/dhammakey được giữ lại)."], "w1Extra": "Dùng phím Alt bên phải (AltGr)."}}},
  dlFor:"Tải về",
  platSoon:"Đang phát triển",
  stage:"Giai đoạn",
  updNote:"Ứng dụng tự kiểm tra bản mới tại địa chỉ /update/latest.json trên website này.",
  dlCount:n => `Đã tải ${n} lượt`, fDl:"Lượt tải",

  /* Có gì mới */
  homeTitle:"DhammaWare – kinh điển và từ vựng Pāli",
  logTitle:"Có gì mới",
  logLead:"Nhật ký phiên bản. Nội dung khớp với mục “Có gì mới” trong trang Cập nhật của ứng dụng.",
  log:[
    {v:"cur", items:[
      "Phím tắt Control + Shift + Cách chuyển qua lại giữa gõ tiếng Việt và gõ tiếng Anh, dùng giống nhau trên Windows, macOS và Linux (Control + ` vẫn dùng được). Tên phím tắt ghi ở phần “Kiểu gõ tiếng Việt” và trang “Phím tắt”. Menu khay bỏ mục “Tắt – gõ tiếng Anh”.",
      "Windows: bộ cài từng bước (Chào và Giấy phép, Đang cài, Xong).",
      "Windows: công cụ chuyển mã văn bản (mục “Chuyển mã văn bản…” ở menu khay): chọn bảng mã nguồn và đích trong 10 bảng mã (Unicode, TCVN3, VNI, VPS, VISCII, VIQR, CP 1258, NCR…), bấm Chuyển rồi chép kết quả. Chữ Pāli giữ nguyên.",
      "Windows: biểu tượng khay là phím ṃ mang chữ của bộ gõ đang dùng: Vi (tiếng Việt), Pā (Pāli), EN (gõ tiếng Anh), Vi nền đỏ khi có bộ gõ khác xung đột.",
      "Windows: chữ trong Bảng điều khiển to hơn (12pt), cửa sổ rộng hơn cho vừa. Thông báo “Kiểm tra cập nhật” có dòng “Bấm để cập nhật” khi có bản mới.",
      "Popup báo đổi kiểu gõ và thông báo “Kiểm tra cập nhật” cùng một vị trí, một kiểu: kính mờ tím, bo bốn góc.",
      "Hộp “Về DhammaKey”: logo nhỏ lại; dòng nhãn hiệu thêm DhammaSadda; dòng Copyright canh giữa, nằm riêng bên dưới.",
      "macOS: Bảng điều khiển chỉ mở một cửa sổ; mở lần nữa thì đưa cửa sổ đang có lên trước. Trình cài 6 trang; lệnh cài một dòng trong Terminal.",
      "Linux: bản đầu tiên (0.4.0), gõ qua IBus, cùng lõi và cùng phím tắt; có trình cài với hộp thoại.",
      "Giao diện có hai ngôn ngữ, Tiếng Việt và Tiếng Anh: chọn ở trang Giao diện, có hiệu lực ngay. Menu khay theo cùng lựa chọn. Thư mục cài và mục Start chuyển về DhammaWare; cài đặt cũ được chép sang vị trí mới.",
      "Tinh chỉnh giao diện."
    ]},
    {v:"0.3.34", items:[
      "Sửa lỗi ở danh sách Bảng mã trên menu khay: hai mục NCR bị mất dấu \"&\" ở đầu mã (hiện \"#7879;\" thay vì \"&#7879;\"). Nay hiển thị đúng.",
      "Danh sách Bảng mã có thêm biểu tượng và nhãn nhóm để dễ phân biệt: Unicode, phông cũ (TCVN3, VNI, VPS, VISCII, CP 1258), chữ thường (VIQR, NCR).",
      "Thêm chế độ ghi lại thông tin dò lỗi cho thanh địa chỉ của Chrome ở cửa sổ ẩn danh (chỉ ghi khi bật dò lỗi, không đổi cách gõ), để các bản sau tự tắt gõ dấu ở đó được chính xác hơn.",
      "Tinh chỉnh giao diện."
    ]},
    {v:"0.3.32", items:[
      "Trang mới \"Tự tắt gõ dấu\" trong Cài đặt: bật hoặc tắt riêng từng nơi — ô mật khẩu, thanh địa chỉ web, cửa sổ dòng lệnh, ô email và ô số. Ai quen gõ từ khoá tiếng Việt trên thanh địa chỉ có thể tắt mục đó để gõ dấu lại.",
      "Tinh chỉnh giao diện."
    ]},
    {v:"0.3.31", items:[
      "Gõ ṅ bằng Alt phải + k (thay cho Alt phải + g, vì Alt + g trùng phím tắt gọi Gemini của Google). Các chữ còn lại giữ nguyên.",
      "Có dấu ⓘ ở các mục trong Cài đặt: rê chuột vào để xem hướng dẫn gõ (Telex, VNI, VIQR, bảng mã, Pāli).",
      "Trang Pāli và Sanskrit có thêm bảng gõ Velthuis đầy đủ.",
      "Tinh chỉnh giao diện."
    ]},
    {v:"0.3.30", items:[
      "Sửa lỗi gõ Pāli và Sanskrit bằng Alt phải + chữ (ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ ṣ ś ṛ ḥ), kể cả khi đang gõ dở một từ.",
      "Chế độ Pāli (Velthuis): gõ được dấu chấm ngay đầu từ (.t → ṭ, .thaana → ṭhāna)."
    ]},
    {v:"0.3.29", items:[
      "Tự tắt gõ dấu ở ô mật khẩu, thanh địa chỉ của trình duyệt, cửa sổ dòng lệnh (Command Prompt, PowerShell, Windows Terminal…), ô email và ô số: phím nào ra chữ nấy. Rời ô là gõ dấu lại như cũ; biểu tượng ở khay tạm hiện trạng thái tắt."
    ]},
    {v:"0.3.22", items:["Sửa lỗi bảng mã TCVN3: chữ ã không còn hiện thành dấu chấm trong Word."]},
    {v:"0.3.21", items:["Sau khi cài hoặc cập nhật, bộ cài nhắc khởi động lại máy để bộ gõ mới có hiệu lực trong mọi ứng dụng.","Cài đè lên bản cũ gọn gàng hơn: bản cũ được gỡ hẳn trước khi cài bản mới.","Tinh chỉnh giao diện."]},
    {v:"0.3.20", items:["Chọn được bảng mã khi gõ (trang Kiểu gõ, mục Bảng mã): Unicode dựng sẵn, Unicode tổ hợp, TCVN3 (ABC), VNI Windows, VPS, VISCII, VIQR, Windows CP 1258, NCR — để soạn tiếp văn bản cũ dùng phông .VnTime, VNI-Times… Chữ Pāli vẫn ra Unicode.","Đổi bảng mã ngay ở menu chuột phải của biểu tượng DhammaKey ở khay hệ thống.","Tinh chỉnh giao diện."]},
    {v:"0.3.19", items:["Khi không kiểm tra được bản mới, DhammaKey báo rõ lý do: không có mạng, máy chủ chưa có bản mới, hoặc thông tin trên máy chủ bị sai.","Tinh chỉnh giao diện."]},
    {v:"0.3.18", items:["Cập nhật an toàn hơn: tải bộ cài qua HTTPS và luôn kiểm tra mã SHA-256 trước khi chạy.","Tinh chỉnh giao diện."]},
    {v:"0.3.12 – 0.3.16", items:["Tinh chỉnh giao diện."]},
    {v:"0.3.11", items:["Sửa lỗi Bảng điều khiển của bản 0.3.9 và 0.3.10 không dựng được."]},
    {v:"0.3.7 – 0.3.10", items:["Tinh chỉnh giao diện."]},
    {v:"0.3.6", items:["Công tắc mới Bật DhammaKey khi mở máy (trang Kiểu gõ, mặc định bật): DhammaKey luôn là bộ gõ mặc định sau khi khởi động lại máy. Tắt công tắc thì trở về bộ gõ cũ.","Gỡ DhammaKey thì Windows trở về bộ gõ mặc định trước đó."]},
    {v:"0.3.3 – 0.3.5", items:["Tinh chỉnh giao diện."]},
    {v:"0.3.2", items:["Chữ trên biểu tượng ở khay hệ thống chọn được kiểu Latinh (V, P) hoặc chữ bản địa (Vi, Pā).","Tinh chỉnh giao diện."]},
    {v:"0.3.0 – 0.3.1", items:["Bảng điều khiển: chọn kiểu gõ, phím tắt, giao diện Vừa, Tối, Cổ kính.","Tự kiểm tra và cài bản mới; gửi góp ý.","Nhận ra bộ gõ tiếng Việt khác đang chạy cùng lúc và đề nghị tắt để khỏi gõ ra chữ hai lần."]},
    {v:"0.2.0", items:["Gõ tiếng Việt (Telex, VNI, VIQR) và Pāli, Sanskrit (phím Alt phải, chế độ Velthuis) trong mọi ứng dụng Windows."]},
    {v:"0.1", t:"Lõi bộ gõ.", items:[]}
  ],

  /* Lộ trình */
  roadTitle:"Lộ trình phát triển",
  roadLead:"Mỗi khi một tính năng ra mắt, nó được chuyển từ “Đang phát triển” sang “Đang có”.",
  road:[
    {g:"0", s:"done", t:"Lõi bộ gõ", d:"Xong (0.1)."},
    {g:"1", s:"doing", t:"Windows", list:["Việt + Pāli, Bảng điều khiển, cập nhật, góp ý (0.2 – 0.3)","Giao diện Anh – Việt, bộ cài có trình hướng dẫn (0.4.0)","Bảo vệ ô mật khẩu (0.3.29)","Bảng mã cũ TCVN3, VNI, VIQR (0.3.20)","Công cụ chuyển mã văn bản (0.4.1)","Gõ tắt (0.5.x)"]},
    {g:"2", s:"doing", t:"macOS, Linux", list:["macOS: bản thử nghiệm (Beta), bộ cài đã ký số và công chứng với Apple (0.4.1)","Linux (IBus): bản đầu thử nghiệm (Beta) (0.4.0)"]},
    {g:"3", s:"soon", t:"Sanskrit chữ Devanāgarī, Pāli đa văn tự, Miến Điện, Thái, Hàn", d:"Kèm giao diện Miến, Thái, Hàn.", vision:"Người học Pāli ở Myanmar, Thái Lan, Sri Lanka, Ấn Độ sẽ dùng chung một bộ gõ để chép Tam Tạng bằng chính thứ chữ của mình."},
    {g:"4", s:"soon", t:"Trung, Nhật, Hán Nôm", d:"Kèm giao diện Trung giản thể, phồn thể và Nhật.", list:["Gõ tiếng Hoa bằng pinyin, Giản thể và Phồn thể (Windows)","Gõ tiếng Nhật","Gõ chữ Hán Nôm"]},
    {g:"5", s:"soon", t:"Android, iOS"},
    {g:"6", s:"soon", t:"Hoàn thiện, phát hành bản 1.0"}
  ],
  minOsT:"Yêu cầu hệ điều hành tối thiểu (khi có)",

  /* Hướng dẫn */
  // {dptNow} trong Hỏi đáp: điền tự động từ /dpt/stats.json (dùng chung với tools/build_dw_pages.mjs). Số "chờ sửa", "đã xong" không đưa ra công khai.
  dptNow: st => `${st.total.toLocaleString("vi")} bài kinh bản dịch Hòa thượng Thích Minh Châu (${st.groups.map(g => `${g.vi} ${g.n.toLocaleString("vi")}`).join(", ")})`,
  saddaNow: w => `${w.length} mục từ (${w.map(x => x.lemma).join(", ")})`,
  dwFaqT:"Hỏi đáp",
  dwFaqNav:"Hỏi đáp về DhammaWare",
  // Trang tĩnh /faq/, /about/ (tools/build_dw_pages.mjs; Sư duyệt mẫu 02/12/2026, 12:39). Số bài và trạng thái DhammaKey điền từ dữ liệu.
  dwUi:{find:"Tìm trong Hỏi đáp", count:(q, s) => `${q} câu hỏi · ${s} chủ đề`, topics:"Chủ đề", qs:"câu hỏi", link:"Liên kết tới câu này",
    none:"Không có câu hỏi nào khớp. Thử từ khác, hoặc gửi câu hỏi qua email.",
    helpT:"Chưa thấy câu trả lời?", helpP:"Câu hỏi gửi về sẽ được trả lời và, nếu nhiều người cùng hỏi, thêm vào trang này."},
  ab:{h:"Về DhammaWare",
    lead:"DhammaWare gồm các công cụ học tiếng Pāli và tra cứu kinh điển.",
    appsH:"Các ứng dụng", appsSub:"Mỗi ứng dụng làm một việc riêng, cùng theo một cách làm.", now:"Đang có", dev:"Đang phát triển", open:"Mở",
    dpt:{d:"Rà soát chữ Pāli trong kinh Nikāya bản Việt", now:[st => `${st.total.toLocaleString("vi")} bài, bản dịch HT Thích Minh Châu`, "Pāli và Việt đặt song song từng đoạn", "Rà soát cùng người góp sức: tự đăng ký rồi làm quen ngay trên hàng kinh thật"], dev:["Công cụ rà lỗi đầy đủ"]},
    sadda:{d:"Mỗi ngày một từ Pāli", now:["Cách đọc, nghĩa và câu kinh có từ ấy", "Một mục từ mới mỗi ngày", "Mở đúng đoạn kinh trong DhammaPāṭha"], dev:["Danh sách từ riêng và ôn tập"]},
    sj:{d:"Giám sát và tối ưu hệ thống", now:["Bản Beta cho Windows và macOS (chip Intel)","Giám sát và chẩn đoán tình trạng máy"], dev:["Phần tối ưu hệ thống","Bản riêng cho chip Apple"]},
    dk:{d:"Bộ gõ tiếng Việt, Pāli và Sanskrit", dev:["Các nền tảng khác"]}, beta:"Beta", and:" và ",
    prinH:"Cách làm",
    prin:[["Đúng với nguồn","Văn bản, tri thức và dữ liệu được trình bày đúng như nguồn, ghi rõ lấy từ đâu. Chỗ chưa chắc, hoặc các nguồn ghi khác nhau, thì ghi rõ ra, không chọn thay người đọc."],
      ["Không thêm lời riêng","Chỉ trình bày nguồn, không thêm nội dung riêng, không bình giải hay khuyên tu tập. Việc hiểu và thực hành là của mỗi người."],
      ["Giản dị, lâu dài","Trang web tĩnh, công nghệ đơn giản, ít tốn kém để dùng được lâu. Trí tuệ nhân tạo chỉ giúp việc kỹ thuật; mọi nội dung có người kiểm trước khi đăng."]],
    roadH:"Lộ trình", roadSub:"Những việc đang xây dựng. Chưa có ngày hẹn; việc nào xong sẽ được đưa vào ứng dụng ấy.",
    freeH:"Giấy phép",
    dl:[["Tinh thần","Mọi thứ được trao tặng theo tinh thần dāna."],["Phần mềm","Mọi người đều được dùng, theo giấy phép của từng phần mềm."],["Mã nguồn","Công khai theo giấy phép PolyForm Noncommercial 1.0.0."],["Nội dung","CC BY-NC-ND 4.0; một số mục từ DhammaSadda ghi giấy phép riêng của nguồn."]],
    nextH:"Tiếp theo", next:[["Hỏi đáp","Những câu hỏi thường gặp"],["Chính sách & Điều khoản","Thông tin được xử lý thế nào"],["Liên hệ","contact@dhammaware.org"]]},
  dwFaqLead:"Những câu hỏi thường gặp về DhammaWare và các phần của nó.",
  dptRead:"Mục lục Trường Bộ",
  dptGuide:"Hướng dẫn sử dụng DhammaPāṭha, từng bước",
  dwFaq:[["Về DhammaWare", [["DhammaWare là gì?", "Một hệ sinh thái các công cụ hỗ trợ việc học và giữ gìn kinh điển Phật giáo Theravāda: DhammaPāṭha (rà soát chữ, đọc kinh), DhammaSadda (học từ vựng Pāli), DhammaKey (bộ gõ), Sampajañña (theo dõi tình trạng máy tính, bản Beta). dhammaware.org là cổng thông tin chung, không phải một sản phẩm riêng."], ["Tôi cần đóng góp gì để dùng không?", "Không cần. Mọi phần mềm và nội dung được trao tặng theo tinh thần dāna, và DhammaWare không kêu gọi quyên góp."], ["DhammaWare có phải một tổ chức hợp pháp không?", "Hiện DhammaWare chưa có tư cách pháp nhân. Đây là một dự án vận hành giản dị, không gọi vốn và không theo mô hình công ty."], ["Vì sao các dự án này ra đời?", "Vì kinh Nikāya bản tiếng Việt, qua nhiều lần sao chép và nhiều ấn bản, đã mang theo một số lỗi nhỏ (chữ Pāli viết sai, tên riêng viết chưa thống nhất). Và vì người học Pāli cần một nơi học từ vựng có nguồn rõ ràng, gắn với câu kinh thật."], ["Dữ liệu của tôi có an toàn không? DhammaWare có theo dõi tôi không?", "Khi quý vị chỉ đọc, không ai theo dõi quý vị. Thống kê lượt xem không dùng cookie và không nhận ra từng người. Dữ liệu không được bán. Chi tiết xin xem trang <a href=\"#privacy\">Chính sách bảo mật & Điều khoản sử dụng</a>."], ["Tôi muốn góp ý hay báo lỗi thì làm sao?", "Có thể gửi qua trang <a href=\"#feedback\">Góp ý</a>, hoặc viết thư tới feedback@dhammaware.org."]]], ["DhammaPāṭha (rà soát chữ, đọc kinh)", [["Dùng DhammaPāṭha và tham gia rà soát thế nào?", "Mời quý vị xem <a href='/dpt/guide/'>Hướng dẫn sử dụng DhammaPāṭha</a>: có từng bước, từ đăng ký, làm quen đến rà một hàng."], ["DhammaPāṭha đã chạy chưa? Tôi xem được kinh nào?", "Đang có: {dptNow}, vào từ thẻ DhammaPāṭha ở trang chủ hoặc trang <a href=\"/dpt/\">Mục lục</a>. Bản Pāli và bản Việt được ghép đoạn bằng máy. Phần việc của người góp sức đã mở, có thể tự đăng ký. Đang phát triển: công cụ rà lỗi đầy đủ."], ["DhammaPāṭha là gì, và nó giúp được gì?", "Một cỗ máy rà soát chữ: đọc bản dịch Việt ngữ của kinh Nikāya (Hòa thượng Thích Minh Châu), đối chiếu với bản Pāli gốc, tìm ra chữ Pāli viết sai, lỗi mã hoá, lỗi chính tả, rồi trả chữ về đúng, luôn kèm bằng chứng. Người đọc có một bản kinh đáng tin cậy, không phải tự dò xem chữ nào là của kinh, chữ nào là lỗi \"tam sao thất bổn\"; người học Pāli đọc song song Pāli – Việt trên cùng một trang; người dạy dẫn một đoạn kinh bằng đường dẫn cố định. (Đây là mục tiêu, hiện vẫn đang được phát triển.)"], ["Cỗ máy rà lỗi hoạt động thế nào? Vì sao đáng tin?", "Phần đang chạy là rà chữ theo quy tắc, không dùng trí tuệ nhân tạo và không đoán nghĩa; công cụ rà lỗi đầy đủ còn đang phát triển. Có ba mức: tự sửa (lỗi bảng mã; chữ Pāli và tên riêng viết thiếu dấu, sai dấu hay gõ nhầm, khi có căn cứ từ bản Pāli trong kho, trước hết là bản Pāli của chính bài, hoặc từ từ điển tên riêng, địa danh); chỉ đánh dấu (chưa đủ chắc thì giữ nguyên chữ, gạch sóng để người xem); người xem lại (người góp sức xem chữ máy nghi và chữ máy đã sửa, rồi người kiểm xem lượt hai). Chữ máy sửa được gạch chân, rê chuột hoặc chạm vào thì thấy chữ gốc và căn cứ; riêng lỗi mã chữ thì không gạch, để trang đỡ rối. Lời tiếng Việt và cách dùng từ của người dịch không bị đổi, ví dụ \"Tỷ-kheo\", \"Sa-môn\" được giữ nguyên."], ["Tôi có thể làm công đức bằng cách rà soát không? Đăng ký thế nào?", "Ai cũng tự đăng ký được ở trang “Việc cần làm”: đăng nhập rồi rà soát ngay trên trang kinh, không phải chờ ai duyệt. Lúc đầu, mỗi người có tối đa 10 hàng chờ người kiểm xem, để cùng giữ nhịp rà soát. Khi tham gia chỉ cần tên hiển thị (pháp danh hoặc biệt danh) và tài khoản Google, Yahoo, Facebook hoặc một địa chỉ email; không cần số điện thoại, không mật khẩu. Tên hiển thị hiện công khai cùng những chỗ sửa đã được chấp nhận. Để tác động tới nội dung, kể cả chỉ báo một lỗi nhỏ, cần có tên hiển thị; DhammaWare không có cách làm vô danh."], ["Vì sao không cho vô danh, trong khi DhammaWare nói không theo dõi người dùng?", "Hai điều này không mâu thuẫn với nhau. \"Không theo dõi\" là lời hứa với người ĐỌC: không ai bị lần theo khi chỉ đọc kinh. Còn người GÓP PHẦN sửa chữ: việc sửa của họ trở thành một phần của bản kinh công khai, nên tên hiển thị được gắn với lịch sử sửa đổi ấy, để ai cũng có thể xem chữ này do ai sửa, dựa trên bằng chứng gì. Email không hiển thị công khai, quản trị cũng không xem được, và chỉ dùng để gửi liên kết đăng nhập và, từ ngày 20/12/2026, thư thông báo về việc quý vị đã làm (tắt được bằng một liên kết trong thư). Khi quý vị xin rút lui, email sẽ được xoá; tên hiển thị trong những chỗ sửa đã được chấp nhận vẫn giữ nguyên."], ["Người rà soát và người kiểm duyệt khác nhau thế nào?", "Ai tham gia cũng bắt đầu là người rà soát: chọn việc, xem bằng chứng, đề xuất sửa. Khi đã làm một khối lượng công việc nhất định, với độ chính xác và sự gắn bó phù hợp, quản trị có thể xét lên người kiểm duyệt: thêm việc xem lại lượt hai cho bài người khác đã sửa. Đây không phải bảng xếp hạng hay phần thưởng công khai, chỉ là thêm phần việc phù hợp với kinh nghiệm."], ["Tôi có cần biết lập trình để tham gia không?", "Không cần. Việc rà soát làm ngay trên trang; công cụ chạy trước và chỉ đưa ra những chỗ cần một người quyết định."], ["DhammaPāṭha lấy bản Pāli và bản Việt từ đâu?", "Cả hai được máy lấy tự động từ kho dữ liệu của SuttaCentral. Pāli: bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana). Việt: bản dịch Hòa thượng Thích Minh Châu. Mỗi bài kinh ghi nguồn và liên kết tới đúng chỗ đã lấy. DhammaPāṭha không dịch lại và không đổi cách dùng từ của người dịch."]]], ["DhammaSadda (học từ vựng Pāli)", [["DhammaSadda là gì?", "Mỗi ngày giới thiệu một từ Pāli: cách đọc gợi ý, loại từ, nghĩa (từ điển PTS, đối chiếu các từ điển Pāli–Việt quen dùng), kèm câu kinh có từ ấy. Đã đăng {saddaNow}; các mục khác đang được soạn và duyệt, mỗi ngày đăng một mục. Nhiều câu kinh đã có liên kết tới đúng chỗ trong DhammaPāṭha. Danh sách từ riêng và ôn tập đang phát triển."], ["Tôi có cần biết Pāli trước mới học được không?", "Không cần. DhammaSadda dành cho người mới bắt đầu học Pāli, mỗi ngày học một ít."]]], ["DhammaKey (bộ gõ)", [["DhammaKey là gì?", "Bộ gõ tiếng Việt và Pāli/Sanskrit. Gõ được chữ Pāli có dấu (ā, ṭ, ṃ…) song song với gõ tiếng Việt kiểu Telex, VNI hoặc VIQR. Hiện có bản cho Windows (Intel, AMD và chip ARM) và bản thử nghiệm (Beta) cho macOS (Intel và Apple Silicon) và Linux. Các nền tảng khác đang phát triển.{hanNow}"], ["DhammaKey có ghi lại những gì tôi gõ không?", "Không. DhammaKey không ghi, không lưu và không gửi đi bất cứ phím gõ nào; chỉ kết nối mạng để kiểm tra bản cập nhật mới."], ["Tải DhammaKey ở đâu, có an toàn không?", "Bộ cài có ở mục <a href=\"#download\">Tải về</a> trên dhammaware.org. Mỗi bản phát hành có mã băm SHA-256 công bố công khai để tự đối chiếu; xem thêm trang <a href=\"#install-guide\">Hướng dẫn cài</a>."]]], ["Câu hỏi chung khác", [["Tôi có thể dùng lại nội dung, mã nguồn của DhammaWare không?", "Phần mềm: mọi người đều được dùng; mã nguồn công khai theo giấy phép PolyForm Noncommercial 1.0.0. Nội dung (bài viết, mục từ…): CC BY-NC-ND 4.0; một số mục từ DhammaSadda dùng thêm nguồn CC BY-NC-SA 4.0, ghi rõ tại chỗ. Chi tiết ở trang <a href=\"#privacy\">Chính sách bảo mật & Điều khoản sử dụng</a>, mục 4."], ["Tôi muốn liên hệ thì gửi đi đâu?", "Xin viết tới contact@dhammaware.org (chung), feedback@dhammaware.org (góp ý, báo lỗi) hoặc security@dhammaware.org (lỗ hổng bảo mật)."], ["Có bản tiếng Anh không?", "Có. Website và các tài liệu công khai đều có bản song ngữ Việt – Anh. Trang đọc kinh hiện chỉ có bản tiếng Việt."]]]],
  helpTitle:"Hướng dẫn và hỏi đáp",
  faq:[
    ["Cài đặt DhammaKey thế nào?",["Vào trang <a href=\"#download\">Tải về</a>, tải tệp cài cho Windows.","Mở tệp vừa tải và làm theo các bước trên màn hình. Nếu Windows hiện cảnh báo, xem <a href=\"#install-guide\">Hướng dẫn cài đặt</a>.","Cài xong, biểu tượng phím màu măng cụt hiện ở khay hệ thống (góc dưới bên phải). DhammaKey tự bật mỗi khi mở máy; có thể tắt việc này trong Bảng điều khiển."]],
    ["Chuyển giữa tiếng Việt và Pāli thế nào?",["Không cần chuyển: đang gõ tiếng Việt, giữ <kbd>Alt phải</kbd> và bấm phím để ra chữ Pāli, ví dụ <kbd>Alt phải</kbd>+<kbd>a</kbd> ra ā, <kbd>Alt phải</kbd>+<kbd>k</kbd> ra ṅ. Thêm <kbd>Shift</kbd> để ra chữ hoa.","Muốn gõ cả đoạn Pāli theo kiểu Velthuis (aa → ā, .t → ṭ), bấm <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>. Bấm lần nữa để trở lại.","Từng phím, theo từng hệ điều hành: xem <a href=\"#usage\">Cách dùng</a>.","Bấm trái biểu tượng ở khay hệ thống để bật/tắt; bấm phải để chọn kiểu gõ. <kbd>Ctrl</kbd>+<kbd>`</kbd> tắt nhanh để gõ tiếng Anh."]],
    ["Chuyển giữa gõ tiếng Việt và gõ tiếng Anh thế nào?",["Bấm <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Cách</kbd> (trên macOS là <kbd>⌃</kbd> <kbd>⇧</kbd> <kbd>Cách</kbd>); bấm lại để về tiếng Việt. <kbd>Ctrl</kbd>+<kbd>`</kbd> cũng được.","Biểu tượng ở khay hoặc thanh menu đổi chữ V thành E để báo đang gõ tiếng Anh."]],
    ["Gõ ra chữ sai, dấu bị lặp hai lần?",["Thường là do một bộ gõ tiếng Việt khác cũng đang chạy. Khi gặp trường hợp này, biểu tượng DhammaKey chuyển sang màu đỏ và DhammaKey đề nghị tắt bộ gõ kia.","Có thể đồng ý tắt, hoặc tự thoát bộ gõ kia. Mục “Bộ gõ khác” trong Bảng điều khiển cũng giúp việc này."]],
    ["Gõ “buddha” có bị biến thành chữ có dấu không?",["Không. DhammaKey kiểm tra chính tả: từ không phải tiếng Việt được giữ nguyên các phím đã gõ, nên buddha, majjhima, vipassanā vẫn đúng."]],
    ["Viết ṃ hay ṁ?",["Tuỳ chọn trong mục “Pāli và Sanskrit” của Bảng điều khiển: ṃ hoặc ṁ."]],
    ["Gỡ DhammaKey thế nào?",["Mở Cài đặt (Settings) của Windows → Ứng dụng (Apps), chọn DhammaKey → Gỡ cài đặt (Uninstall).","Sau khi gỡ, Windows trở về bộ gõ cũ, không để lại dấu vết."]]
  ],

  /* Góp ý */
  fbTitle:"Góp ý",
  fbText:"Mọi góp ý, báo lỗi hay đề xuất đều được đón nhận. Biểu mẫu góp ý giống với trong ứng dụng.",
  fbBtn:"Mở biểu mẫu góp ý", fbSoon:"Biểu mẫu sắp có",
  fbInApp:"Trong ứng dụng: Bảng điều khiển → mục Góp ý.",
  fbEmailLabel:"Hoặc gửi email:",
  shotsTitle:"Ảnh màn hình",
  shotAltsNew:["Ảnh chụp mục Tiếng Hoa (Beta) trong Bảng điều khiển DhammaKey","Ảnh chụp menu DhammaKey ở khay hệ thống, có mục Hán (Pinyin) · Beta"],
  shotAlts:["Ảnh chụp mục Giao diện trong Cài đặt","Ảnh chụp mục Cập nhật, có phiên bản 0.3.34 và mục Có gì mới","Ảnh chụp mục Kiểu gõ tiếng Việt, giao diện sáng","Ảnh chụp mục Pāli và Sanskrit, giao diện sáng","Ảnh chụp mục Tự tắt gõ dấu, giao diện sáng","Ảnh chụp mục Kiểu gõ tiếng Việt, giao diện tối","Ảnh chụp mục Pāli và Sanskrit, giao diện tối"],
  homeProducts:"Sản phẩm",

  /* Kho */
  storeTitle:"Ứng dụng",
  storeLead:"Chọn nền tảng để xem ứng dụng có bản cho máy của mình.",
  all:"Tất cả", thisPc:"máy này",
  han:{"title": "Gõ tiếng Hoa (Beta)", "line": "Gõ pinyin ra chữ Hán, Giản thể hoặc Phồn thể, ngay trên máy Windows. Tính năng đang được thử, mong nhận được phản hồi ở mục Góp ý.", "how": "Cách bật và gõ", "linuxStart": "Chạy dhammakey-settings, mở mục “Tiếng Hoa”, bật “Gõ tiếng Hoa (Beta)” và chọn Giản thể hoặc Phồn thể. Sau đó bấm {C}+{SHIFT}+{k:Cách} để chuyển sang Hoa, hoặc chọn “Hán (Pinyin) · Beta” ở menu bộ gõ trên thanh hệ thống.", "steps": ["Mở Bảng điều khiển, mục “Tiếng Hoa”, bật “Gõ tiếng Hoa (Beta)”. Ở ô “Chữ Hán”, chọn Giản thể hoặc Phồn thể.", "Bấm {C}+{SHIFT}+{k:Cách} hoặc bấm trái biểu tượng DhammaKey ở khay hệ thống để đổi theo vòng Việt → Pāli → Hoa → Anh; bấm phải cũng chọn được “Hán (Pinyin) · Beta”.", "Gõ pinyin không dấu thanh, chữ ü gõ là {k:v}. Bảng chọn chữ hiện ngay dưới chỗ gõ.", "Bấm {k:Space} hoặc số từ {k:1} đến {k:9} để chọn chữ, {k:Enter} để giữ chữ la-tinh, {k:Esc} để bỏ.", "Lật trang bằng {k:PgUp PgDn} hoặc {k:- =}. Dấu {k:'} tách âm tiết, ví dụ xi'an."], "log": "Windows: gõ tiếng Hoa (Beta), gõ pinyin ra chữ Hán, chọn Giản thể hoặc Phồn thể, xử lý ngay trên máy. Mặc định đang tắt, bật ở Bảng điều khiển, mục “Tiếng Hoa”.", "prevT": "Các bản trước", "prevNote": "Dành cho khi cần quay lại một bản cũ hơn. Nên dùng bản hiện hành ở trên nếu không có trở ngại."},
  dkShort:"Bộ gõ đa ngôn ngữ: tiếng Việt, Pāli và Sanskrit liền mạch, không xung đột; đang mở rộng sang Sanskrit chữ Devanāgarī, Miến Điện, Thái, Hàn, Trung, Nhật và Hán Nôm.",
  detail:"Chi tiết",
  noApp:"Chưa có ứng dụng cho nền tảng này. DhammaKey sẽ có bản theo lộ trình.",
  dictTitle:"Từ điển", lookupTitle:"Tra cứu",
  prepLead:"Mục này đang được chuẩn bị. Các công cụ dưới đây là dự kiến, chưa phát hành.",
  dictItems:[["Từ điển Pāli – Việt","Tra từ Pāli, từ loại, biến cách và câu kinh ví dụ."],["Từ điển Pāli – Anh","Đối chiếu nghĩa tiếng Anh khi đọc sách nghiên cứu."],["Thuật ngữ Abhidhamma","Thuật ngữ Pāli – Việt, ghi các cách dịch đang dùng."],["Danh từ riêng Pāli","Tên người, địa danh trong Tam Tạng và Chú giải."]],
  lookupItems:[["Tâm và Tâm sở","Tra 89 (121) tâm và 52 tâm sở, cách phối hợp."],["24 Duyên","Tra 24 duyên trong bộ Paṭṭhāna."],["Giới bổn Tỳ-khưu","Tra 227 điều học theo nhóm."],["Tìm nguồn trích dẫn","Tìm đoạn Pāli theo mã kinh hoặc nội dung."]],

  /* Giới thiệu */
  aboutTitle:"Về DhammaWare",
  aboutP:[
    "DhammaWare là nơi phát triển và trao tặng ứng dụng, từ điển và công cụ tra cứu phục vụ việc học và nghiên cứu Phật Pháp.",
    "Mọi phần mềm của DhammaWare đều phát hành theo tinh thần dāna (bố thí). DhammaKey là sản phẩm đầu tiên."
  ],
  wheelT:"Bánh xe Pháp tám văn tự",
  wheelP:"Logo DhammaWare là bánh xe Pháp tám nan. Quanh vành là tám chữ “dha / Pháp” viết bằng tám văn tự, nói lên mong muốn đưa lời Pháp đến với người học ở mọi xứ, bằng chính thứ chữ của họ.",
  scripts:[["ā","La-tinh (Pāli)"],["ध","Devanāgarī"],["ဓ","Miến Điện"],["ธ","Thái"],["ධ","Sinhala"],["法","Hán"],["법","Hàn"],["ダ","Nhật"]],

  legalT:"Chính sách bảo mật & Điều khoản sử dụng",
  legalShort:"Chính sách & Điều khoản",
  legalScope:"Áp dụng cho website www.dhammaware.org và các phần mềm do DhammaWare phát hành.",
  legalFrom:"Phiên bản 3 · Hiệu lực từ ngày 24/12/2026",
  legalHistH:"Lịch sử văn bản",
  legalHist:["Bổ sung ngày 01/01/2027: in và xuất lịch ở trang Lịch, logo và thông tin trú xứ xử lý trên thiết bị.","Bổ sung ngày 01/01/2027: trang Lịch và các ngày An cư tự chỉnh, lưu trong trình duyệt.","Bổ sung ngày 01/01/2027: danh sách chùa Theravāda trong khung \"Hôm nay\" và nguồn của danh sách.","Bổ sung ngày 01/01/2027: cao độ trong khung \"Hôm nay\" và nguồn Copernicus.","Bổ sung ngày 01/01/2027: mục thời tiết trong khung \"Hôm nay\", chỉ hỏi Open-Meteo khi được bấm chọn; toạ độ làm tròn còn khoảng 11 km.","Bổ sung ngày 01/01/2027: khung \"Hôm nay\" lưu thêm chế độ người xuất gia hay cư sĩ ngay trong trình duyệt.","Bổ sung ngày 31/12/2026: nói về bản in logo và thông tin trú xứ từ khung \"Hôm nay\".","Bổ sung ngày 31/12/2026: nói về khung \"Hôm nay\" ở trang chủ, tính giờ ngay trên máy và chỉ đọc vị trí một lần khi được bấm.","Bổ sung ngày 28/12/2026: nói thêm về gõ tiếng Hoa (Beta) của DhammaKey và nguồn bảng chữ Hán.","Bản 3 (24/12/2026): sắp xếp lại thành 6 mục và viết lại bằng lời giản dị hơn; thêm phần giới thiệu Tàng kinh các. Không đổi cách xử lý thông tin.","Bản 2 (01/12/2026): viết lại; thêm phần người góp sức DhammaPāṭha, ứng dụng Sampajañña, đăng nhập không mật khẩu và các bổ sung về cách xử lý thông tin sau đó.","Bản 1 (16/11/2026): bản đầu, gộp Chính sách bảo mật và Điều khoản sử dụng."],
  tk:{
    // Đoạn văn ngắn nằm thẳng trong mạch chữ; hai chỗ có liên kết là a1 (địa chỉ) và a2 (Chính sách riêng)
    a0:"Tàng kinh các Trưởng lão bộ (", a1:"tipitaka.dhammaware.org", a1b:") là thư viện lưu giữ Tam tạng Pāli của truyền thống Theravāda. Trang hoạt động độc lập, có ", a2:"Chính sách & Điều khoản riêng", a2b:" (giấy phép nội dung ở mục 4 của văn bản này không áp dụng cho văn bản tại đó).",
    policyUrl:"https://tipitaka.dhammaware.org/vi/privacy.html"
  },
  legal:[
    ["", ["Văn bản này cho người đọc biết thông tin nào được xử lý, vì sao, ai thấy được và giữ trong bao lâu; cùng những điều kiện khi dùng phần mềm và nội dung của DhammaWare."]],
    ["1. Nguyên tắc chung và phạm vi", [["Đọc không cần tài khoản:", "Đọc kinh, học từ và tải phần mềm đều không cần đăng ký, cũng không cần cho biết tên hay email."], ["Thu thập tối thiểu:", "Chỉ thu những gì một việc cụ thể cần, và việc ấy được nêu rõ ở các mục dưới đây. Dữ liệu không được bán và không được chia sẻ vì lợi ích tài chính."], ["Hai điều tách bạch:", "Người đọc không bị theo dõi (mục 2). Người góp phần sửa chữ trong kinh thì được ghi tên, vì chỗ sửa trở thành một phần của bản kinh công khai (mục 3)."], "@tk"]],
    ["2. Khi đọc kinh, học từ và dùng phần mềm", [{"h3": "Đọc trên website"}, ["Thống kê:", "Trang không đặt cookie và không nhận ra từng người đọc. Trang chỉ xem số lượt đọc gộp không định danh: số lượt xem, trang được xem, trang dẫn tới, quốc gia, loại thiết bị, trình duyệt và tốc độ tải trang, do công cụ thống kê của nhà cung cấp máy chủ đếm."], ["Nút \"Có giúp ích không?\":", "Ở cuối bài kinh và mục từ. Mỗi lần bấm chỉ cộng một con số cho trang đó trong ngày; người bấm không được ghi lại. Để tránh bấm lặp quá 30 lần trong một giờ, máy chủ tạm nhớ một dấu vết không đọc ngược được của máy bấm cùng giờ bấm, không lưu trang hay lựa chọn; dấu vết tự xoá sau 2 ngày."], ["Máy tìm kiếm:", "Công cụ dành cho chủ trang của Google và Bing cho biết những từ khoá đưa người tìm tới trang. Các công cụ này không đặt mã theo dõi hay dấu nhớ nào trên dhammaware.org."], ["Việc gửi trang tới máy đang đọc:", "Như mọi máy chủ web, nhà cung cấp máy chủ xử lý thông tin cần để gửi trang và tệp tới máy đang đọc (ví dụ địa chỉ mạng của máy đang đọc). Phông chữ và tài nguyên của trang đều nằm trên dhammaware.org; khi quý vị chỉ đọc, trang không tải gì từ bên thứ ba. Có hai ngoại lệ, đều chỉ khi người đọc chủ động: phần đăng nhập của Google ở mục 3, nạp khi mở khung xác nhận để lưu chữ sửa; và mục thời tiết trong khung \"Hôm nay\", nói ở mục này."], {"h3": "Những gì lưu ngay trong trình duyệt"}, ["Lựa chọn lưu trong trình duyệt:", "Ngôn ngữ, giao diện, cỡ chữ, phông chữ, cách xem trang đọc kinh (Chỉ Việt, Pāli – Việt hoặc Rà soát), việc hiện hay ẩn số đoạn, việc ghim Mục lục ở trang đọc kinh, việc ẩn dấu nghi lỗi khi đọc (ở trình đơn Aa) và những trang đã bấm nút \"Có giúp ích không?\" được lưu ngay trong trình duyệt, không gửi đi đâu. Xoá được bằng cách xoá dữ liệu trang web trong trình duyệt. Riêng các hàng vừa gửi rà soát được nhớ tạm trong thẻ trình duyệt đang mở (để hiện \"Đã gửi · chờ kiểm\"), và mất khi đóng thẻ."], ["Danh sách từ riêng của DhammaSadda:", "Khi dùng tính năng này, các từ đã lưu cùng trạng thái từng từ (cần xem lại hoặc đã quen) được giữ ngay trong trình duyệt, không gửi lên máy chủ và không ai khác thấy được. Danh sách có thể xuất thành tệp để tự giữ hoặc nhập lại từ tệp ấy; việc đọc tệp diễn ra ngay trên thiết bị này và DhammaWare không giữ bản sao. Cũng có thể sao chép một liên kết mang sẵn danh sách trong phần sau dấu # của địa chỉ; trình duyệt không gửi phần này tới máy chủ, DhammaWare không nhận và không lưu lại, và trang gỡ phần này khỏi thanh địa chỉ sau khi đọc. Mở liên kết trên máy khác thì danh sách được gộp vào danh sách sẵn có của máy ấy. Ai có liên kết đều đọc được danh sách, nên chỉ gửi vào nơi riêng của mình. Một số trình duyệt tự xoá dữ liệu trang web khi lâu không mở trang, và trình duyệt bên trong ứng dụng khác (ví dụ Zalo) có thể lưu tách riêng; nên xuất tệp nếu muốn giữ lâu."], ["Khung \"Hôm nay\" ở đầu trang chủ (Rạng đông, Đứng bóng, Bố-tát):", "Giờ và ngày được tính ngay trong trình duyệt, theo nơi ở và lịch đã chọn. Nơi ở, cách tính Rạng đông, mức an toàn, lịch Bố-tát, chế độ người xuất gia hay cư sĩ và việc bật hay tắt mục thời tiết được lưu ngay trong trình duyệt. Những lựa chọn này không gửi đi đâu; riêng mục thời tiết nói ở đoạn dưới. Vị trí của máy chỉ được đọc khi bấm \"Dùng vị trí hiện tại\": trình duyệt hỏi trước, đồng ý thì đọc đúng một lần, không theo dõi về sau. Toạ độ được làm tròn còn khoảng 1 km rồi giữ trong trình duyệt để tính giờ; DhammaWare không nhận và không lưu toạ độ này. Chọn một thành phố thì toạ độ đã giữ được xoá. Để tìm ra vị trí, trình duyệt hoặc hệ điều hành có thể dùng dịch vụ của chính nhà sản xuất, theo chính sách của họ. Không muốn dùng vị trí thì chỉ cần chọn thành phố trong danh sách."], ["Thời tiết trong khung \"Hôm nay\":", "Thời tiết trong khung “Hôm nay” chỉ được hỏi sau khi bấm chọn “Xem thời tiết”. Khi đó, trình duyệt gửi toạ độ của nơi đang chọn, làm tròn còn khoảng 11 km, thẳng tới Open-Meteo. Như mọi kết nối mạng, Open-Meteo thấy địa chỉ IP và cho biết xoá nhật ký máy chủ sau 90 ngày. Mục thời tiết này có thể tắt lại bất cứ lúc nào."], ["Cao độ trong khung \"Hôm nay\":", "Cao độ các nơi trong danh sách được tính sẵn và lưu cùng trang, nên khi xem không phát sinh lượt gọi nào. Với vị trí của máy, số ước lượng chỉ có khi mục thời tiết đang bật, lấy từ cùng câu trả lời của Open-Meteo. Nguồn số tính sẵn (Copernicus DEM GLO-30): produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved."], ["Trang Lịch:", "Lịch Bố-tát và mốc An cư được tính và hiện ngay trên máy đang đọc. Ngày nhập Hạ, Tự tứ tự chỉnh theo trú xứ và các tuỳ chọn của trang (như ngày ghi nhãn Māgha) chỉ lưu trong trình duyệt, không gửi đi đâu, và xoá được bất cứ lúc nào. Khi in hoặc xuất tệp, logo, tên, địa chỉ và ghi chú của chùa, thiền viện chỉ nằm trên máy của người đang dùng trang; website không nhận và không giữ những thông tin này. Nếu bấm nút Lưu trên máy này, trình duyệt của máy ấy giữ lại để lần sau khỏi nhập lại; bấm Xoá bản lưu thì xoá."], ["Danh sách chùa Theravāda trong khung \"Hôm nay\":", "Danh sách được soạn sẵn và lưu cùng trang, chỉ tải khi mở mục chọn nơi ở. Tìm và chọn chùa không gửi gì ra ngoài; chùa đã chọn được ghi nhớ ngay trong trình duyệt. Nguồn tên và vị trí: Overture Maps Foundation và © OpenStreetMap contributors (openstreetmap.org/copyright); cao độ lấy từ Copernicus."], ["Bản in từ khung \"Hôm nay\":", "Logo và thông tin trú xứ nhập để in chỉ được xử lý trong trình duyệt, không gửi lên máy chủ. Chỉ khi chọn “Ghi nhớ trên máy này” thì các mục ấy mới được lưu trong trình duyệt (localStorage); bỏ dấu chọn là xóa."], {"h3": "Bộ gõ DhammaKey"}, ["Không ghi lại nội dung gõ:", "DhammaKey xử lý phím gõ ngay trên máy. Ứng dụng không ghi, không lưu và không gửi đi bất cứ nội dung nào được gõ."], ["Kết nối mạng:", "Ứng dụng chỉ kết nối mạng để kiểm tra bản mới (đọc tệp thông tin bản mới trên dhammaware.org, kèm tệp chữ ký xác nhận nếu có) và tải bộ cài của bản mới. Ứng dụng tự kiểm tra bản mới 7 ngày một lần."], ["Thống kê:", "Lượt tải bộ cài và lượt kiểm tra bản mới được đếm theo loại máy, hệ điều hành và số phiên bản, để cải thiện hiệu năng về sau. Việc đếm không ghi lại người dùng và không lưu địa chỉ mạng."], ["Góp ý:", "Góp ý trong ứng dụng được gửi qua Google Forms và chỉ gồm những gì người góp ý tự điền."], ["Gõ tiếng Hoa (Beta):", "Khi bật chế độ này, pinyin được đổi sang chữ Hán ngay trên máy, bằng bảng chữ có sẵn trong ứng dụng."], {"h3": "Sampajañña (ứng dụng xem sức khoẻ máy)"}, "Phần này áp dụng cho Sampajañña từ bản Beta 0.1.0 (phát hành 09/12/2026).", ["Số đo ở lại trên máy:", "Sampajañña xem nhiệt độ, RAM, CPU, pin, ổ đĩa và độ ồn ngay trên máy của người dùng. Các số đo này không được gửi đi đâu và DhammaWare không nhận được chúng."], ["Micro chỉ để đo độ ồn:", "Việc đo độ ồn bằng micro mặc định tắt; người dùng tự bật trong Cài đặt của ứng dụng và hệ điều hành sẽ hỏi quyền. Sau đó micro chỉ mở khi người dùng bấm. \"Đo ngay\" mở micro khoảng 10 giây rồi tắt. \"Nghe trực tiếp\" mở micro liên tục để hiện mức ồn theo thời gian thực, có chấm báo \"Micro đang mở\" trên màn hình, và tự tắt khi người dùng rời tab Độ ồn, thu nhỏ hoặc ẩn cửa sổ, hoặc hết thời gian đã chọn (1, 5 hoặc 15 phút, mặc định 5). Ứng dụng không ghi âm, không lưu tiếng nói hay âm thanh, và không gửi gì ra ngoài. Khi nghe trực tiếp, chỉ 30 giây mức ồn gần nhất được giữ trong bộ nhớ và mất khi tắt. Con số của mỗi lần Đo ngay được giữ trên máy để vẽ biểu đồ và xoá được trong Cài đặt; tắt công tắc hoặc gỡ quyền micro trong hệ điều hành thì ứng dụng không còn nghe được gì."], ["Kết nối mạng:", "Sampajañña chỉ kết nối mạng để kiểm tra bản mới (đọc tệp thông tin bản mới trên dhammaware.org, kèm tệp chữ ký xác nhận), tải bộ cài của bản mới và đo tốc độ mạng khi người dùng bấm và đã đồng ý (xem đoạn dưới); ở bản Beta 0.1.0, việc kiểm tra bản mới còn tắt và sẽ chỉ bật ở bản sau. Mỗi lần kiểm tra chỉ kèm nhãn gồm tên ứng dụng, số phiên bản và cách kiểm (tự động hay do người dùng bấm). Ngoài phép đo tốc độ nói dưới đây, ứng dụng không gửi số đo, nội dung gõ hay thông tin cá nhân nào lên mạng. Người dùng tắt được việc tự kiểm tra bản mới trong Cài đặt."], ["Đo tốc độ mạng:", "Chỉ chạy khi quý vị bấm và đã đồng ý. Phép đo dùng máy chủ công cộng của Measurement Lab (M-Lab), không phải của DhammaWare. M-Lab nhận địa chỉ mạng công cộng của quý vị, thời điểm đo, kết quả và số liệu kỹ thuật của đường truyền, tên và số phiên bản ứng dụng; rồi công bố thành dữ liệu mở và giữ vô thời hạn. DhammaWare không nhận và không lưu kết quả. Máy chỉ lưu việc đã đồng ý và thời điểm các lần đo trong 24 giờ. Có thể rút lại đồng ý ngay trong ứng dụng; dữ liệu đã công bố thì liên hệ M-Lab (privacy@measurementlab.net). Chính sách của M-Lab: https://www.measurementlab.net/privacy/ Bản Beta 0.1.0 chưa có phần đo này."], {"h3": "Nhà cung cấp dịch vụ"}, "Cloudflare (máy chủ, thống kê lượt đọc, nơi giữ dữ liệu người góp sức), Brevo (gửi thư đăng nhập và thư thông báo) và Google, Yahoo, Facebook (khi người góp sức chọn đăng nhập bằng tài khoản của hãng ấy). Không bên nào nhận dữ liệu cho mục đích quảng cáo."]],
    ["3. Khi góp sức rà soát kinh (DhammaPāṭha)", [{"h3": "Vì sao cần tài khoản"}, "Đọc kinh không cần tài khoản. Muốn gửi một chỗ sửa, dù chỉ một chữ, cần có tài khoản người góp sức; chỗ sửa vô danh không được nhận. Lý do: chỗ sửa được chấp nhận sẽ trở thành một phần của bản kinh công khai, nên cần biết ai đã sửa và dựa trên điều gì.", {"h3": "Lưu những gì"}, ["Khi đăng ký:", "Tên hiển thị (pháp danh hoặc biệt danh; không nhận tên trông như email, số điện thoại hay địa chỉ trang web), và một trong hai: tài khoản Google, Yahoo, Facebook hoặc một địa chỉ email. Không cần số điện thoại. Lúc đầu, mỗi người có tối đa 10 hàng chờ người kiểm xem; máy chủ ghi trạng thái người mới để làm việc ấy. Một số bản sửa được chọn ngẫu nhiên để người kiểm thứ hai xem lại trước khi vào bản kinh công khai."], ["Đăng nhập không mật khẩu:", "Có ba cách. Một là \"Tiếp tục với Google\" (hoặc Yahoo, Facebook): người dùng chọn tài khoản ở trang của hãng. Hãng ấy biết việc đăng nhập vào DhammaWare; DhammaWare chỉ giữ một dấu vết không đọc ngược được, tạo từ mã nhận dạng do hãng cấp, không giữ email, tên hay ảnh. Hai là nhập địa chỉ email rồi bấm liên kết trong thư (dùng một lần; hết hạn sau 15 phút; người chưa lập tài khoản dùng được 7 ngày), hoặc nhập mã 6 chữ số gửi qua email (hết hạn sau 10 phút, khoá sau 5 lần nhập sai; mã được lưu ở dạng không đọc ngược được). Ba là Passkey (vân tay hoặc khuôn mặt): máy của người dùng giữ khoá riêng; DhammaPāṭha chỉ giữ phần công khai và thông tin nhận diện của khoá (không phải khoá riêng), ngày tạo, lần dùng gần nhất và loại kết nối do trình duyệt gợi ý (ví dụ trong máy hay qua USB); không lưu tên máy. Vân tay, khuôn mặt và khoá riêng không rời khỏi máy. Mỗi lần đăng ký hay đăng nhập bằng Passkey, máy chủ tạo một mã thử ngắn dùng một lần, hết hạn sau 5 phút và được dọn sạch sau chừng một ngày. Có thể xoá Passkey bất cứ lúc nào khi tài khoản đang hoạt động; đăng nhập bằng mã gửi qua email luôn dùng được. Nếu một tài khoản bị khoá, Passkey của tài khoản ấy được giữ lại để không ai đăng ký lại cùng khoá đó.", ["Không có mật khẩu của DhammaWare nên không có gì để quên hay để lộ; xin giữ an toàn tài khoản Google, Yahoo, Facebook hoặc hộp thư của mình. Mất quyền vào tài khoản thì liên hệ feedback@dhammaware.org.", "Sau khi đăng nhập, trình duyệt giữ trạng thái đăng nhập 30 ngày bằng một dấu nhớ (cookie), chỉ dùng cho việc này, không dùng để theo dõi.", "Khi bấm đăng nhập bằng hãng, trình duyệt nhận thêm một dấu nhớ tạm để xác nhận chính trình duyệt ấy đã bắt đầu việc đăng nhập. Dấu nhớ này không chứa thông tin cá nhân, tự xoá sau 10 phút hoặc ngay khi đăng nhập xong.", "Số thư mã và số lần thử được giới hạn theo địa chỉ email và theo một dấu vết tạm của địa chỉ mạng (tự xoá sau 2 ngày)."]], ["Làm quen và xác nhận ngay trên trang:", "Người mới làm quen ngay trên các hàng thật của bài đang đọc. Chạm vào chữ nghi lỗi để xem gợi ý mà chưa cần đăng nhập. Chỉ khi đã đăng nhập và bắt đầu sửa, hoặc khi chọn lưu chữ sửa, hàng ấy mới được giữ cho người sửa trong 30 phút; khi lưu, trang hỏi xác nhận một lần. Khung xác nhận có thể nạp phần đăng nhập của Google, và chỉ nạp khi khung ấy mở; Google nhận thông tin theo chính sách của Google. Chữ đã được giữ trên hàng thật tính vào mười hàng đầu của giai đoạn làm quen; người kiểm lượt hai vẫn xem lại các hàng ấy."], ["Khung \"Liên hệ\":", "Người gửi ghi tên hiển thị muốn dùng, email và đôi lời (không bắt buộc) ngay trên trang. Những gì ghi ở đây được chuyển thành một thư tới contact@dhammaware.org, chỉ dùng để trả lời, không công khai; máy không tự gửi thư mời tới địa chỉ này. Bản lưu trên máy chủ tự xoá sau 90 ngày."], ["Đề xuất cho từ điển tên riêng:", "Có thể đề xuất cách viết đúng của một tên riêng hay địa danh ngay trên khung việc. Máy chủ lưu chữ đề xuất, bài, hàng và lời bằng chứng (nếu có) cùng tài khoản người góp; người duyệt thấy tên hiển thị, không thấy email. Mục được nhận vào tệp từ điển trong kho mã nguồn công khai, không kèm tên người góp. Mục đang chờ hoặc không được nhận thì không công khai."], ["Góp ý cho máy:", "Có thể ghi vài dòng về chỗ máy rà chữ chưa đúng. Máy chủ lưu loại góp ý và lời góp ý; nếu để dấu \"kèm hàng và chữ đang xem\" thì ghi thêm bài, hàng, chữ đang xem và chữ đã đổi, để hiểu chỗ máy chưa đúng. Không lưu email, địa chỉ mạng, tên hay mã tài khoản cùng góp ý (số lần góp mỗi ngày được đếm bằng một dấu vết tạm, tự xoá sau 2 ngày)."], ["Thư thông báo:", "Chỉ gửi tới tài khoản đăng ký bằng email, và chỉ cho những việc được duyệt từ ngày 20/12/2026; trước ngày ấy không gửi thư nào. Tối đa một thư mỗi ngày, báo số hàng đã được xem, được giữ, được trả lại (nếu có) và, với người mới, tiến độ làm quen; kèm đường dẫn tới trang \"Việc đã làm\" và một liên kết tắt thông báo (bấm rồi xác nhận một lần là không nhận thêm). Người kiểm và Quản trị có thể nhận một thư mỗi ngày khi có hàng mới chờ xem; thư ấy chỉ ghi số hàng, không nêu tên hay email người gửi. Tài khoản đăng nhập bằng Google, Yahoo hay Facebook không có địa chỉ email ở máy chủ nên không nhận thư thông báo."], ["Chống lạm dụng:", "Trang đăng ký và đăng nhập có bước kiểm tra để phân biệt người với máy; số lần thử được giới hạn. Khi có nhiều tài khoản mới từ cùng một mạng trong một ngày, tài khoản mới tạm dừng để xem lại; khi tỷ lệ việc được giữ quá thấp, tài khoản trở lại giai đoạn người mới. Dữ liệu dùng cho việc này chỉ là dấu vết không đọc ngược được, tự xoá sau 2 ngày."], {"h3": "Dùng làm gì, ai thấy, giữ bao lâu"}, ["Phần công khai:", "Tên hiển thị đi kèm mỗi chỗ sửa đã được chấp nhận (bài, dòng, chữ cũ, chữ đề xuất, lý do, ngày), trong lịch sử của đoạn kinh và trong kho mã nguồn công khai. Khi tham gia, người góp sức đồng ý với việc này. Tên người kiểm lượt hai không công khai."], ["Phần không công khai:", "Email; đề xuất đang chờ hoặc bị hoàn lại; kết quả bài thử trước đây; trạng thái người mới; số liệu công việc; người giới thiệu; lý do tạm dừng hay khoá. Trang quản trị cũng không hiển thị email. Bản sao lưu dữ liệu, khi có, được mã hoá trước khi rời máy chủ. Nhóm lý do chọn nhanh khi sửa một chữ chỉ hiển thị cho người kiểm và dùng cho thống kê chung. Góp ý cho máy chỉ Quản trị đọc, dùng để cải tiến cách máy rà chữ, không công khai và tự xoá sau 365 ngày."], {"h3": "Quyền rút lui"}, "Xin gửi yêu cầu tới feedback@dhammaware.org. Tài khoản sẽ được khoá: mọi phiên đăng nhập bị huỷ, email và cách đăng nhập bằng hãng bị xoá, việc đang giữ được nhả ra. Tên hiển thị trong những chỗ sửa đã được chấp nhận giữ nguyên, vì đã là một phần lịch sử công khai của bản kinh; xin cân nhắc điều này khi chọn tên hiển thị.", ["Khoá vì làm hỏng có chủ ý:", "Email cũng bị xoá, nhưng máy chủ chỉ giữ một dấu vết không đọc ngược ra được email (và của cách đăng nhập bằng hãng), chỉ để tài khoản ấy không đăng ký lại. Nếu thấy mình bị khoá nhầm, xin cứ viết tới feedback@dhammaware.org."]]],
    ["4. Nguồn kinh điển, bản quyền và giấy phép", [["DhammaPāṭha:", "Văn bản Pāli và bản dịch tiếng Việt của Hòa thượng Thích Minh Châu lấy từ SuttaCentral; mỗi bài ghi rõ nguồn kèm liên kết và tên người dịch. DhammaWare không dịch lại và không sửa ý dịch; việc rà soát chỉ sửa chữ Pāli viết sai, lỗi mã chữ và lỗi chính tả."], ["DhammaSadda:", "Mỗi mục từ ghi nguồn ngay tại mục từ. Nguồn được dùng: từ điển PTS, Digital Pāḷi Dictionary (DPD), Tam Tạng Pāḷi bản Chaṭṭha Saṅgāyana (VRI, tipitaka.org), SuttaCentral (bản Anh của Bhikkhu Sujato, CC0) và Kaccāyana-vyākaraṇa (ngữ pháp). Mục từ nào dùng nghĩa từ DPD thì phát hành theo CC BY-NC-SA 4.0 như DPD, và ghi rõ tại mục từ ấy."], ["Phần mềm:", "Mọi người được tự do tải về, cài đặt và sử dụng phần mềm của DhammaWare, kể cả trong học tập, giảng dạy và công việc."], ["Mã nguồn:", "Mã nguồn công khai của DhammaWare được cấp phép theo PolyForm Noncommercial License 1.0.0: được xem, nghiên cứu, sửa đổi và chia sẻ cho mục đích phi thương mại, giữ nguyên thông báo bản quyền. Giấy phép của từng phần mềm ghi trong tệp LICENSE tại kho mã nguồn chính thức."], ["Thành phần của bên thứ ba:", "DhammaKey dùng thư viện Qt 5.15.2 theo giấy phép LGPL, ở dạng tệp rời, có thể thay thế. Danh sách thành phần và giấy phép nằm trong tệp THIRD-PARTY-NOTICES.txt đi kèm bộ cài. Mã nguồn Qt tương ứng được cung cấp khi có yêu cầu gửi tới feedback@dhammaware.org, trong ít nhất 3 năm. Bảng pinyin và bảng chuyển Giản thể sang Phồn thể của phần gõ tiếng Hoa lấy từ rime-pinyin-simp và OpenCC, theo giấy phép Apache 2.0."], ["Nội dung và tài liệu:", "Tài liệu, bài viết và tài nguyên ngôn ngữ trên website được cấp phép theo Creative Commons BY-NC-ND 4.0: được chia sẻ lại cho mục đích học tập và hoằng pháp, ghi rõ nguồn www.dhammaware.org, giữ nguyên nội dung, không dùng vào mục đích thương mại. Nội dung trích dẫn của tác giả khác giữ nguyên giấy phép và quyền của tác giả đó. Giấy phép này không áp dụng cho kinh điển và bản dịch đăng ở Tàng kinh các (xem mục 1)."], ["Tên và logo:", "DhammaWare, DhammaPāṭha, DhammaSadda, DhammaKey và Sampajañña là thành viên thuộc DhammaWare. Các giấy phép trên không cho phép dùng tên, logo này cho sản phẩm khác, hoặc theo cách khiến người khác hiểu nhầm là sản phẩm chính thức của DhammaWare."], ["Liên kết tới nguồn bên ngoài:", "Website có đường dẫn tới các nguồn bên ngoài (ví dụ SuttaCentral, tipitaka.org). Nội dung, chính sách bảo mật và điều khoản của các trang ấy do chính các trang ấy quy định."]]],
    ["5. Điều kiện sử dụng", [["Dāna:", "Các công cụ, ứng dụng và tài nguyên tại www.dhammaware.org được trao tặng cho việc học tập, nghiên cứu và hoằng pháp, theo tinh thần dāna. Không yêu cầu thông tin thẻ hay tài khoản thanh toán. Dữ liệu không dùng cho quảng cáo, tiếp thị liên kết, và không chia sẻ với bên thứ ba vì lợi ích tài chính."], ["Không bán lại:", "Không được bán, cho thuê, thu phí phân phối lại, hoặc đóng gói phần mềm, mã nguồn hay nội dung của DhammaWare kèm sản phẩm, dịch vụ có thu phí, dưới bất kỳ hình thức trực tiếp hay gián tiếp nào."], ["Nguyên trạng:", "Phần mềm và tài nguyên được cung cấp theo nguyên trạng (\"AS-IS\"), không kèm bảo đảm nào. Trong phạm vi pháp luật cho phép, tác giả và nhóm phát triển không chịu trách nhiệm pháp lý cho lỗi kỹ thuật hay sự cố phát sinh trong quá trình sử dụng."]]],
    ["6. Liên hệ và thay đổi", [["Chung:", "contact@dhammaware.org"], ["Góp ý, báo lỗi, rút khỏi người góp sức, yêu cầu mã nguồn Qt:", "feedback@dhammaware.org"], ["Báo lỗ hổng bảo mật:", "security@dhammaware.org"], ["Thay đổi văn bản:", "Khi cách xử lý thông tin thay đổi, văn bản này sẽ được cập nhật trước khi thay đổi ấy có hiệu lực. Mỗi bản mới được đăng tại trang này, kèm số phiên bản và ngày hiệu lực."]]]
  ],
  foot:{tag:"Ứng dụng nhỏ, đơn giản cho người học tiếng Pāli và kinh điển.", dana:"Mọi phần mềm phát hành theo tinh thần dāna."}
},

en:{
  skipT:"Skip to content",
  skinT:"Appearance", skinInfo:"Choose the page colours. Auto follows your device; OLED is pure black, suited to OLED screens; Dusk is a soft indigo. The choice is kept only in your browser.", skinInfoL:"About these appearances", skins:{auto:"Auto (match device)", light:"Light", dark:"Dark", oled:"OLED", dusk:"Dusk", mangosteen:"Mangosteen", classic:"Classic"},
  nav:{home:"Home", apps:"Apps", calendar:"Calendar", download:"Download", about:"About", faq:"FAQ", privacy:"Privacy & Copyright"},
  contribLogin:"Contributor sign in", navSearch:"Search", dptJoin:"Join", dptJoinGo:"Start reviewing", dptJoinTest:"Get started", dptJoinTip:"Sign in and review right on the reading page, no password needed.", dptJoinTipGo:"Go straight to the review work.", dptJoinTipTest:"You are signed in and can start reviewing right on the reading page.",
  pt:{
    lead:"Tools for studying Pāli and the Buddhist texts.",
    homeStat:"{n} suttas · a keyboard for Windows, macOS and Linux",
    calT:"Uposatha and rains calendar", calD:"Uposatha in four traditions, the rains retreat, Pavāraṇā and Kaṭhina; Vietnamese lunar dates\u00a0optional.", calGo:"Open the calendar",
    searchBtn:"Search suttas and entries, diacritics optional", searchBtnS:"Suttas, Pāli words…",
    dptD:"The Nikāya suttas with the Vietnamese translation by Ven. Thích Minh Châu, set beside the Pāli.",
    tkT:"Theravāda Pāli Tipiṭaka", tkS:"", tkD:"A place to keep and read the Pāli Tipiṭaka of the Theravāda tradition of Sri Lanka, Myanmar and elsewhere, together with the Vietnamese translation.", tkGo:"Open the Tipiṭaka library",
    readDpt:"Read the suttas", dptGuideL:"Guide", total:"Total", suttas:"suttas",
    nk:{dn:["Dīgha Nikāya","Long Discourses"], mn:["Majjhima Nikāya","Middle-length Discourses"], sn:["Saṃyutta Nikāya","Connected Discourses"], an:["Aṅguttara Nikāya","Numerical Discourses"], kn:["Khuddaka Nikāya","Minor Collection"]},
    saddaD:"One Pāli word a day.", wodToday:"Today's word is", wodLatest:"The latest word is", wodGo:"See meaning and sutta lines", saddaAll:"All entries",
    softH:"Software for your computer", softLine:"DhammaKey is a typing tool for Vietnamese, Pāli and Sanskrit; Sampajañña helps you keep an eye on your computer.", softGo:"Download", softLead:"A Beta works already but is still being tested on many kinds of computer.",
    dkD:"A keyboard that types Vietnamese, Pāli and Sanskrit smoothly in every app.", sjD:"System monitoring and optimisation: shows how the computer is doing, looks after the battery, warns when it runs hot. The optimising part is still in development.",
    stable:"Stable", betaL:"Beta", dlL:"Download", shaT:"SHA-256 checksum", shaTip:"Lets you check that a downloaded file is intact: compare the code printed by the check command with the one here; if they differ, do not install. The installation guide shows how to check.",
    dkPage:"About DhammaKey", sjPage:"About Sampajañña", useL:"How to use",
    princH:"How we work", princ:["True to the source: texts and data are shown as the source has them, with where they came from, and no commentary added.","Light, and checked by people: a static website with simple technology; every piece of content is checked by a person before it is published.","In the spirit of dāna."], princMore:"Read the full text on the About page",
    recT:"The version for your device", recFor:"Download DhammaKey for", recMacWait:"The macOS version has been taken down for now while it is being signed with Apple; it will be back when that is done.", recGuess:"(guessed from the browser; if wrong, choose another version below)", platSub:{win:"Windows · Intel, AMD", winarm:"Windows · ARM chip", macx:"macOS · Intel chip", macarm:"macOS · Apple Silicon", linx:"Linux · Intel, AMD", linarm:"Linux · ARM chip"},
    sj:{sub:"Sampajañña monitors and optimizes the system", p1:"Sampajañña Monitor & Optimize – “as it is” – is an app that monitors and optimizes the system, inspired by the five aggregates in Buddhist teaching. It does not just show loose figures: it gathers and interprets the machine’s condition as groups that relate to one another, so you can see the whole picture, understand how the computer is doing, and notice when something is off.",
      whyH:"Why Sampajañña?", whyLead:"", why:[["sam-","complete, right"],["pa-","making clear and specific"],["ñā / jānāti","to know, to be aware, to understand"]],
      whyEnd:"Together, sampajañña is not only “knowing” but knowing completely and clearly, rightly understanding the nature of what is happening.", p2:"Version 0.1.0 is a Beta: it already works, but is still being tried on more kinds of computers. Monitoring and diagnosis are in place; optimization is still in development. It runs on Windows 10 or later (64-bit) and macOS 10.13 or later (Intel-chip Macs); there is no separate version for Apple-chip Macs yet.", dlH:"Download", recFor:"Download Sampajañña for", dlWin:"Download for Windows", dlMac:"Download for macOS (Intel)", dlNote:"The Beta is not code-signed: Windows and macOS will show a warning on the first install. See the install guide below, and only download files from dhammaware.org.", dlWinNote:"Exact processor temperature on Windows needs the PawnIO driver; the installer asks separately and it is off by default.", instLink:"Sampajañña install guide", ig:{h:"Installing Sampajañña (Beta)", intro:"The Beta installers are not yet code-signed with Microsoft or Apple, so the operating system will show a warning the first time, because the installer is not yet signed. Install only files downloaded from dhammaware.org and check the SHA-256 in the last step.",
        winT:"Windows 10 or later (64-bit)", win:["Download the .msi file with the “Download for Windows” button.","Double-click it to install. If Windows shows “Windows protected your PC” (SmartScreen): click “More info”, then “Run anyway”.","Follow the installer. The question about the PawnIO driver (for exact processor temperature) is off by default; turn it on only if you need it.","If Windows 11 has Smart App Control on and blocks it outright, see the Windows part of the DhammaKey installation guide above (same remedy)."],
        macT:"macOS 10.13 or later (Intel-chip Macs)", mac:["Download the .pkg file with the “Download for macOS (Intel)” button.","Right-click (or Control-click) the .pkg file, choose “Open”, then click “Open” in the warning dialog.","If macOS 15 or later still will not open it: open System Settings → Privacy & Security, scroll down, click “Open Anyway” next to the file name, enter the computer’s password, then open the file again.","Apple-chip Macs (M1 and later) have no separate version yet; do not install the Intel version on them for now."],
        hashT:"Check the SHA-256", hash:"Compare the printed value with the one on the Download page; if they differ, do not install.", hashWin:"certutil -hashfile Sampajanna-0.1.0-windows-x64.msi SHA256", hashMac:"shasum -a 256 Sampajanna-0.1.0-macos-intel.pkg"},
      now:[["cpu","b","Shows how the computer is doing: processor, memory, disk and temperature"],["battery","g","Looks after the battery: wear, capacity history, calibration guide and tips for a longer life"],["apps","b","Points out which apps are making the computer heavy and hot"],["bell","o","Reminds you in good time about heat, a worn battery, a nearly full disk or full RAM"],["shield","g","Data stays on the computer"],["mic","b","Measures ambient noise to choose a time to meditate, only when you turn it on; nothing is recorded"]],
      nowH:"What the app does", statH:"Status", devH:"In development",
      dev:[["five","p","Overview of the computer’s condition in five groups"],["broom","o","Clean temporary files, with a clear list and undo"]]},
    
    readT:"Text size and font", sizeT:"Text size", sizes:["Small","Medium","Large","Extra large"], fontT:"Font", fonts:{serif:"Serif · newspaper style", sans:"Sans-serif · Inter", system:"System font"}
  },
  sub:{dhammakey:"Overview", "download":"Download", "usage":"How to use", "whats-new":"What's new", "roadmap":"Roadmap", "help":"Help", "feedback":"Feedback"},
  st:{ok:"Available", dev:"In development", plan:"Planned", done:"Done", doing:"In progress", avail:"Available", betaAvail:"Beta available", partial:"Partially available", soon:"Coming", current:"Current release", next:"Next"},
  slogan:"Breaking barriers – typing beyond",
  introShort:[
    "DhammaKey is a multilingual keyboard, offered in the spirit of dāna.",
    "Type Vietnamese, Pāli and Sanskrit (Latin script) together, seamlessly and without conflict. Sanskrit in Devanāgarī, Myanmar, Thai, Korean, Chinese, Japanese and Hán Nôm are on the way.",
    "Write each language the way its own people write it, so that the Dhamma and all knowledge can reach everyone, without barriers."
  ],
  dlWin:"Download for Windows", dlSoon:"Download link coming soon",
  heroMeta:"Dāna · Windows 7 and later",
  seeFeatures:"See features",
  demoLabel:"Typing: Vietnamese + Pāli",
  demoText:"Today we chant the Mettā Sutta and reflect on the four abodes: <mark>mettā</mark>, <mark>karuṇā</mark>, <mark>muditā</mark>, <mark>upekkhā</mark>.",
  demoKeys:"Pāli right inside your Vietnamese typing:",
  homeStore:"The DhammaWare collection",
  homeStoreLead:"Apps, dictionaries and lookup tools for studying and researching the Dhamma, offered in the spirit of dāna.",
  dpt:{
    tag:"Keeping the words of the texts correct",
    short:"Checking the words in Vietnamese editions of the Nikāyas: Pāli words, character-encoding errors, spelling. On the web, nothing to install. In development.",
    web:"On the web",
    lead:[
      "Vietnamese editions of the Nikāyas, in the translation of Most Venerable Thích Minh Châu, have been used for study and research by many generations of Buddhists. Through many rounds of copying, printing, fonts and sites, the texts carry small errors: misspelled Pāli words, and names of people and places written differently from place to place. Typesetting of Pāli in publication was still limited, so the special characters of Pāli were written with Vietnamese letters. For example, “Nikayà” is used in place of “Nikāya” (the a with a macron). Another example is “Pùrana” written for “Pūraṇa”. In electronic editions, repeated passages of the Buddha’s words, and of the words of noble monks, are often shown as “như trên” (“as above”) or as “three dots”. Readers may meet these common errors across all five collections of the Sutta Piṭaka.",
      "Each one is minor; together they make it hardly possible for a reader to tell which words belong to the text and which are errors of “tam sao thất bổn” (copied three times, the original is lost).",
      "So the texts do not fully keep the long-standing principle of “ly kinh nhất tự” (not to depart from the scripture by a single word).",
      "DhammaPāṭha is part of DhammaWare and does one narrow thing: it checks for these errors and restores the correct words, so readers have a dependable place to refer to. The project hopes to help students of the Buddha's teaching in many places read from the same correct text."
    ],
    statusT:"Status",
    statusNote:"No texts have been published yet and contributor registration is not open. Everything below is in development; when something becomes usable, this page will move it to “Available”.",
    steps:[
      ["A checking tool that runs in your browser","You bring your own text; the tool points out and corrects wrong words and records each change with its reason. Your text does not leave your device."],
      ["A small library and a side-by-side reader","A number of checked texts, Pāli and Vietnamese side by side, with a fixed link to each passage."],
      ["Helping review the suttas","A little time from each person, one small task at a time."],
      ["Growing step by step","Planned in this order: Dīgha, Majjhima, Aṅguttara, Saṃyutta, Khuddaka."]
    ],
    forT:"Who it is for",
    forL:[
      "Readers and students of the Nikāyas in Vietnamese who want to be sure the words they read are correct.",
      "Students of Pāli who want to compare the Vietnamese with the Pāli on one page.",
      "Study groups and teachers who need to cite a passage by a fixed link, so everyone opens exactly the same passage.",
      "Editors, publishers and people who retype the texts, and want to check the words in their own documents.",
      "Anyone who wishes to make merit by checking words, even a few minutes at a time."
    ],
    doT:"What it does",
    doL:[
      "Corrects misspelled Pāli, character-encoding errors and spelling mistakes.",
      "Keeps the original wording and the reason for every change; hover or tap to see it.",
      "Opens passages shortened with dots so the reader can see the full text; the translator's own abbreviation is kept.",
      "Lays each text out in its proper structure, with Pāli and Vietnamese side by side.",
      "Records the source, translator and scope of correction for each text."
    ],
    notT:"What it does not do",
    notL:[
      "It does not retranslate or change the translator's choice of words. Forms such as Tỷ-kheo and Sa-môn are kept as they were.",
      "It does not add commentary, and it does not replace the sites that have long preserved these texts."
    ],
    togetherT:"Working together (planned)",
    together:[
      "Checking takes many people, each giving a little time. It is also a way of giving the Dhamma: “Sabbadānaṃ dhammadānaṃ jināti” (the gift of Dhamma excels all gifts).",
      "The tool finds the places that look wrong and makes them into a list of tasks. A contributor takes one task, looks at the place and decides whether to correct it or leave it. Each task has one person at a time, so no one repeats another's work; a correction is looked at again by a second person.",
      "Your text does not leave your device unless you choose to send it. When you choose to send, the page will say plainly what that contributes. Contributors leave only a display name and one way to be reached; every change has a history and can be reverted. No rankings, no rewards."
    ],
    srcT:"Source",
    src:"The Pāli texts and the Vietnamese translation by Most Venerable Thích Minh Châu are taken from SuttaCentral. Each text will give its source with a link. DhammaPāṭha does not change the translation; it only restores the correct words and keeps the original and the evidence.",
    srcLink:"suttacentral.net",
    whyT:"Why it belongs to DhammaWare",
    why:"DhammaKey helps people type Pāli and Vietnamese correctly. DhammaPāṭha brings the same care to the texts themselves, so students can use the right words with the right marks.",
    contact:"For questions or comments, please use the Feedback page."
  },
  tiles:[
    ["apps","Apps","Software for Windows, macOS, Linux, iOS and Android, and tools on the web.","1 available, 1 in development"],
    ["dict","Dictionaries","Pāli dictionaries and Buddhist terminology.","In preparation"],
    ["lookup","Lookup","Tools for the Tipiṭaka, Abhidhamma and Vinaya.","In preparation"]
  ],
  highlights:"DhammaKey highlights",
  hlVP:["Vietnamese and Pāli, without conflict","While typing Vietnamese, hold Right Alt for ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ. Words like buddha, majjhima and vipassanā stay as typed and are not turned into Vietnamese."],
  hlPW:["Password field protection","In a password field, a browser address bar or a command window, DhammaKey switches off tone marks by itself: every key types exactly what it says, so a password is typed exactly as you press it."],

  prodTag:"Multilingual keyboard · developed by DhammaWare",
  long:[
    "DhammaKey is an input method for Vietnamese, Pāli and Sanskrit, made for study, research and practice. DhammaWare develops DhammaKey and offers it in the spirit of dāna.",
    "Available now: typing Vietnamese with Telex, VNI and VIQR; typing Pāli and Sanskrit in Unicode, with the Velthuis table and shortcuts; switching between Vietnamese, English and Pāli; choosing ṃ (VRI) or ṁ (PTS); restoring the original keys when a word is not Vietnamese; a warning when another Vietnamese input method runs at the same time.",
    "In development: a “Try typing” box in the settings; a guide to choosing the typing method on first run; short explanations of terms such as niggahīta, Velthuis and VRI; a quick reference of shortcuts.",
    "DhammaKey does not replace other Vietnamese input methods. Every new feature serves text input only."
  ],
  philosophy:"Write each language the way its own people write it.",
  hasNow:"Available now", inDev:"In development",
  colLang:"Languages", colPlat:"Platforms", colFeat:"Features",
  nowLang:[
    "<b>Vietnamese</b>: the familiar input methods (Telex, VNI…), tone marks placed correctly, standard Unicode output.",
    "<b>Pāli</b>: type it while typing Vietnamese, using the Right Alt key (ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ). A separate Velthuis-style Pāli mode is also included (aa → ā, .t → ṭ…). Words like <i>buddha</i>, <i>majjhima</i> and <i>vipassanā</i> are not turned into Vietnamese. Choose ṃ or ṁ."
  ],
  nowPlat:["Windows 7 and later (32-bit and 64-bit). macOS and Linux in Beta."],
  nowFeat:[
    "Switch languages quickly with a shortcut or the system tray icon.",
    "A tidy control panel: changes save instantly; three skins: Light, Dark and Classic.",
    "Detects other Vietnamese keyboards running at the same time and helps turn them off, so text is not garbled.",
    "Starts with Windows (can be turned off).",
    "Password field protection: tone marks switch off by themselves in password fields, browser address bars, command windows, email and number fields.",
    "Legacy Vietnamese encodings besides Unicode: TCVN3 (ABC), VNI Windows, VPS, VISCII, VIQR, Windows CP 1258, NCR, combining Unicode, to keep editing older documents; switch right from the tray menu.",
    "Text conversion tool: convert a passage between 10 encodings (Unicode, TCVN3, VNI, VPS, VISCII, VIQR…), opened from the tray menu.",
    "Checks for new versions. Updates are downloaded over HTTPS and checked against their SHA-256 before they run.",
    "Send feedback from inside the app.",
    "A step-by-step installer.",
    "Clean install and uninstall, nothing left behind."
  ],
  devLang:[
    "Sanskrit in Devanāgarī, Pāli in many scripts.",
    "Myanmar (Burmese), Thai, Korean.",
    "Chinese, Japanese, Hán Nôm.",
    "Each language comes with the traditional input methods of its own country."
  ],
  devPlat:["iOS, Android."],
  devFeat:[
    "Interface in each new language.",
    "Abbreviations and text replacement."
  ],
  vpTitle:"Vietnamese and Pāli, without conflict",
  vpText:"No switching back and forth between two keyboards. While typing Vietnamese, hold Right Alt to add Pāli letters (for example Right Alt + a gives ā, Right Alt + k gives ṅ); add Shift for capitals. For whole passages of Pāli, turn on Velthuis mode with Ctrl+Shift+P.",
  keysHead:["Keys","Output"],
  keysRows:[
    ["<b>Switch Vietnamese ↔ English</b>: <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Space</kbd> (macOS: <kbd>⌃</kbd> <kbd>⇧</kbd> <kbd>Space</kbd>); <kbd>Ctrl</kbd>+<kbd>`</kbd> also works","turn Vietnamese typing on or off",""],
    ["<b>Telex</b>: <kbd>s</kbd> <kbd>f</kbd> <kbd>r</kbd> <kbd>x</kbd> <kbd>j</kbd> <kbd>z</kbd>","acute, grave, hook, tilde, dot below, remove mark",""],
    ["Telex: <kbd>aa</kbd> <kbd>ee</kbd> <kbd>oo</kbd> <kbd>aw</kbd> <kbd>ow</kbd> <kbd>uw</kbd> <kbd>dd</kbd>","â ê ô ă ơ ư đ",""],
    ["<b>VNI</b>: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> <kbd>5</kbd> · <kbd>6</kbd> <kbd>7</kbd> <kbd>8</kbd> <kbd>9</kbd>","acute, grave, hook, tilde, dot below · â ơ ă đ (6 for â ê ô, 7 for ơ ư)",""],
    ["<b>VIQR</b>: <kbd>'</kbd> <kbd>`</kbd> <kbd>?</kbd> <kbd>~</kbd> <kbd>.</kbd> · <kbd>^</kbd> <kbd>+</kbd> <kbd>(</kbd> <kbd>dd</kbd>","acute, grave, hook, tilde, dot below · â ơ ă đ",""],    ["<kbd>Right Alt</kbd> + <kbd>a</kbd> <kbd>i</kbd> <kbd>u</kbd>","ā ī ū",""],
    ["<kbd>Right Alt</kbd> + <kbd>m</kbd>","ṃ",""],
    ["<kbd>Right Alt</kbd> + <kbd>n</kbd> <kbd>k</kbd> <kbd>j</kbd>","ṇ ṅ ñ",""],
    ["<kbd>Right Alt</kbd> + <kbd>t</kbd> <kbd>d</kbd> <kbd>l</kbd>","ṭ ḍ ḷ",""],
    ["Sanskrit: <kbd>Right Alt</kbd> + <kbd>s</kbd> <kbd>c</kbd> <kbd>r</kbd> <kbd>h</kbd>","ṣ ś ṛ ḥ",""],
    ["Velthuis (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>): <kbd>aa</kbd> <kbd>ii</kbd> <kbd>uu</kbd> <kbd>.m</kbd> <kbd>.n</kbd> <kbd>\"n</kbd> <kbd>~n</kbd>","ā ī ū ṃ ṇ ṅ ñ",""],
    ["Velthuis: <kbd>.t</kbd> <kbd>.d</kbd> <kbd>.l</kbd>","ṭ ḍ ḷ",""],
    ["Velthuis, Sanskrit: <kbd>.s</kbd> <kbd>\"s</kbd> <kbd>.r</kbd> <kbd>.rr</kbd> <kbd>.ll</kbd> <kbd>.h</kbd>","ṣ ś ṛ ṝ ḹ ḥ",""]
  ],
  soonShort:"coming",
  pwTitle:"Password field protection",
  pwText:"When you type in a password field, DhammaKey turns off tone marks by itself: every key types exactly what it says, so your password is typed exactly as you press it. Leave the field and tone marks come back. Browser address bars, command windows (Command Prompt, PowerShell, Windows Terminal…), email and number fields are protected the same way. Each can be switched off separately in Settings, on the “Turn off tone marks” page (for example the address bar, if you like typing Vietnamese search words there).",
  pwFields:[["Text field","Tiếng Việt có dấu","tone marks on"],["Password field","Tieengs Vieetj 2026","keys as typed"],["Email field","your.name@example.org","keys as typed"]],
  trayTitle:"The system tray icon",
  trayText:"A mangosteen-coloured key shows which language you are typing. Left-click to turn it on or off, right-click to choose an input method. Show Latin letters or native script, as you prefer.",
  trayItems:[["V","Vi","Vietnamese",1],["P","Pā","Pāli",1],["E","EN","English typing",1],["V-conflict","Vi","Conflict with another keyboard",1],["S","अ","Sanskrit",0],["M","က","Myanmar",0],["T","ก","Thai",0],["K","한","Korean",0],["H","中","Chinese",0],["J","あ","Japanese",0],["N","喃","Hán Nôm",0]],
  panelTitle:"Control panel: 7 sections",
  panelItems:["Input method","Pāli and Sanskrit","Shortcuts","Other keyboards","Appearance","Updates","Feedback"],
  missionT:"Mission",
  mission:"DhammaKey was created to remove the barriers to typing across languages and scripts, especially in scholarship, culture, religion and Asian studies. Knowledge should reach everyone easily, and so should the tools for writing it down.",
  freeT:"Offered to everyone",
  free:"In DhammaWare's spirit of dāna, DhammaKey is offered to everyone. Anyone may download it, use it and send feedback to help it grow.",

  dlTitle:"Download DhammaKey",
  dlLead:"Choose the version that suits your computer.",
  instT:"Installation guide",
  instPick:"Choose your operating system and its instructions will open.",
  instLink:"Installation guide and file check",
  useLink:"How to use, key by key",
  vtLink:"VirusTotal scan result",
  instIntro:[
    "The DhammaKey installer is not yet digitally signed. DhammaKey is offered in the spirit of dāna, so it does not use a code-signing certificate that must be paid for every year.",
    "Because of this, when you open the installer Windows may show \"Windows protected your PC\" and list the publisher as \"Unknown\". Windows shows this warning for all unsigned software."
  ],
  instWhyT:"About digital signatures",
  instWhy:[
    "A digital signature is the publisher's confirmation, together with a check that the file has not been altered since it was released. A keyboard receives every key a person types, so knowing for certain where the file comes from is necessary.",
    "With a signature, Windows shows fewer warnings, antivirus programs give fewer false alarms, and computers that only allow signed software (offices, schools) can install it.",
    "Other systems set similar conditions. macOS blocks apps that are not signed and notarized. iPhones and iPads mainly install apps through the App Store; Android has Google Play; Windows has the Microsoft Store. These stores all require a signature, and provide automatic updates.",
    "For now DhammaKey has no digital signature. So that people can check for themselves, DhammaWare does three things: files are offered only from dhammaware.org over HTTPS; the SHA-256 code is shown beside the download button; and the app compares the SHA-256 code before running an update. When conditions allow, signing will be considered. The software continues to be offered in the spirit of dāna."
  ],
  instCheckT:"Check the file before installing (recommended)",
  instCheck:[
    "Open the folder containing the downloaded file, click the folder's address bar, type cmd and press Enter to open a command window.",
    "Type the command below and press Enter:",
    "Compare the string shown with the SHA-256 code on the Download page. If they match, the file is intact and is exactly the version published by DhammaWare."
  ],
  instStepsT:"Installation steps",
  instSteps:[
    "Open the installer you downloaded.",
    "If a blue \"Windows protected your PC\" box appears, click \"More info\".",
    "Click the \"Run anyway\" button that appears.",
    "Windows 7 shows an \"Open File – Security Warning\" box instead: click \"Run\". For the app to download new versions on Windows 7, the computer needs Microsoft update KB3140245 (which enables TLS 1.2 connections).",
    "Follow the steps on screen: Welcome and License, Install, Finish. When done, the system tray (bottom right) shows DhammaKey's ṃ key (carrying Vi, Pā or EN)."
  ],
  instSacStep:"See the steps with pictures",
  instSacT:"If Windows 11 will not open the installer and shows no \"Run anyway\" button",
  instSac:[
    "On some Windows 11 computers, Smart App Control may be turned on. It blocks software that has no valid digital signature, and Microsoft states that there is currently no way to allow a single app. In that case the warning box has no \"More info\" or \"Run anyway\". This is not a fault in the downloaded file.",
    "To check that Smart App Control is the cause: open Windows Security > Virus & threat protection > Protection history, and look for an entry named Smart App Control or Blocked app at the time you opened the installer. You can also open Windows Security > App & browser control > Smart App Control settings to see whether it is On, in Evaluation, or Off.",
    "DhammaKey is not yet digitally signed, so, as Microsoft describes it, it cannot be installed while Smart App Control is on. If you choose to turn it off in order to install, the steps are: open Windows Security > App & browser control > Smart App Control settings and select Off. With it off, Windows may still show a SmartScreen warning; then choose \"More info\" and \"Run anyway\" as described above.",
    "Smart App Control protects the whole computer, not only DhammaKey; turning it off is your decision. Download the installer only from dhammaware.org and check its SHA-256 as described above. According to Microsoft, on recent Windows 11 builds Smart App Control can be turned back on without reinstalling Windows, while older builds cannot; please check the Smart App Control settings on your computer before turning it off. DhammaKey will be digitally signed when circumstances allow, and then nothing needs to be turned off. If you run into difficulty, please let us know at feedback@dhammaware.org."
  ],
  instSafe:"Only do this for files downloaded from dhammaware.org. A DhammaKey file from anywhere else may have been altered.",
  instWinT:"Windows (Intel, AMD and ARM chips)",
  instWinArm:"Windows computers with an ARM chip (for example Surface Pro X, or Copilot+ PCs with Snapdragon chips) use the file marked win-arm64 (Beta); the steps are the same.",
  instMacT:"macOS (Intel and Apple Silicon) · Beta",
  instMacIntro:[
    "The macOS installer is signed and notarized by Apple, so you open it by double-clicking, like any other app. The macOS version is still a test version (Beta).",
    "Choose the file for your Mac's chip: Apple menu → About This Mac. If the \"Chip\" line says Apple M1, M2 and so on, download the Apple Silicon version; if the \"Processor\" line says Intel, download the Intel version."
  ],
  instMacKey:"The .dmg file contains two items: the DhammaKey installer (a .pkg file) and the uninstaller \"Go cai dat DhammaKey\". To install, double-click the .pkg installer.",
  instMacStepsT:"Installation steps (macOS 10.13 and later)",
  instMacSteps:[
    "Open the downloaded .dmg file. A window appears with the installer, for example \"DhammaKey 0.4.1 (Intel).pkg\" or \"DhammaKey 0.4.1 (Apple Silicon).pkg\".",
    "Double-click the .pkg installer. It shows a welcome screen, the license and the install location: click \"Continue\", agree to the license, then click \"Install\".",
    "Enter your login password when asked.",
    "When done, DhammaKey adds itself to your input sources and opens the Control Panel. The orange Dhamma wheel appears in the menu bar, top right. Click it to choose Telex, VNI, VIQR or Pāli. Switch between Vietnamese and English with Control + Shift + Space. If it does not appear, log out and log in again.",
    "If you installed an earlier test version: just install over it; the installer removes the old one.",
    "To uninstall: open the .dmg file again, double-click \"Go cai dat DhammaKey\" and enter your password when asked."
  ],
  instMacLineT:"Quick way: one line in Terminal",
  instMacLine:"Open Terminal (Spotlight, type Terminal), paste the line below and press Enter. It downloads the installer for your Mac's chip from dhammaware.org, checks the SHA-256 (if it does not match, it stops and installs nothing) checks Apple's signature on the installer, then installs; it asks for your login password during installation. To read it first, open https://dhammaware.org/install-mac.sh in a browser.",
  instMacCheck:"Check the file: open Terminal, type the command below followed by a space, drag the .dmg file into the Terminal window and press Enter. Compare the string shown with the SHA-256 code on the Download page.",
  instMacUpd:"Updates downloaded through the app are the same kind of .dmg file: open it and double-click the .pkg installer.",
  fVersion:"Version", fDate:"Release date", fFile:"Installer", fSize:"Size", fReq:"Requires", fSha:"SHA-256",
  dlStore:"Get it from Microsoft Store", dlDirect:"Direct download (all Windows versions, including Windows 7/8.1)",
  reqWin:"Windows 7 SP1 or later, 32-bit and 64-bit",
  tbd:"to be announced",
  dlNote040:"The installer is an .msi file. Windows computers with an ARM chip use a separate file.",
  otherPlat:"Other platforms",
  dlWinX64:"Windows (Intel, AMD)", dlWinArm:"Windows on ARM",
  dlMacIntel:"macOS · Intel", dlMacArm:"macOS · Apple Silicon (M1 and later)",
  reqMac:"macOS 10.13 or later (Intel); macOS 11 or later (Apple Silicon)",
  macTest:"Test version (Beta)",
  macNote:"The macOS installer is signed and notarized by Apple: open the .dmg file and double-click the .pkg installer. Not sure which chip your Mac has: Apple menu → About This Mac, the Chip or Processor line. A newer macOS build is waiting to be signed and is not posted yet; the build shown here works as usual.",
  dlLinuxX64:"Linux · Intel, AMD (x64)", dlLinuxArm:"Linux · ARM (arm64)",
  reqLinux:"IBus and Qt 5 (for example Ubuntu 22.04 or later, Fedora)",
  linuxNote:"The Linux version, not yet signed: check the SHA-256 before installing. Typing goes through IBus.",
  instLinuxT:"Linux (IBus)",
  instLinuxIntro:"DhammaKey for Linux types through IBus, with the same core and shortcuts as Windows and macOS. IBus and Qt 5 are required (Ubuntu/Debian: sudo apt install ibus libqt5widgets5; Fedora: sudo dnf install ibus qt5-qtbase-gui).",
  instLinuxSteps:[
    "Download the .tar.gz file from the Download page and extract it.",
    "Open the extracted DhammaKey folder and double-click cai-dat.sh (or run the command below). The installer asks for the administrator password once, only to place two small files for IBus.",
    "Log out and log in again. If DhammaKey does not appear: Settings → Keyboard → Input Sources → Add → Vietnamese → DhammaKey.",
    "Switch Vietnamese ↔ English: Ctrl+Shift+Space. Pāli: Ctrl+Shift+P. Control panel: run dhammakey-settings."
  ],
  instLinuxRm:"Uninstall: run bash uninstall.sh in the DhammaKey folder (your settings in ~/.config/dhammakey are kept).",
  g:{"t": "How to use DhammaKey", "lead": "Step by step, key by key. Choose your operating system: each one has its own keys. In this guide, a + means hold the first key and press the next.", "pick": "Operating system", "plats": {"windows": "Windows", "macos": "macOS", "linux": "Linux"}, "beta": "Beta", "h": ["Installing", "Typing Vietnamese", "Typing Pāli, way 1: hold {ALTT} and press a letter", "Typing Pāli, way 2: Velthuis mode", "Good to know"], "seeInst": "Warnings when opening the installer, SHA-256 check and troubleshooting: see the Installation guide", "see": "See table", "typeT": "Keys to press", "wordT": "Word to type", "resT": "Result", "w1Lead": "This suits typing Vietnamese with an occasional Pāli letter. You do not switch typing mode. Words such as buddha and majjhima are not turned into Vietnamese.", "w1Steps": ["Check the DhammaKey icon: it should be in Vietnamese mode (Vi).", "Type the start of the word as usual. For nibbāna, type {k:n i b b}.", "Hold {ALT}, press {k:a}, then release both. ā appears: nibbā.", "Keep typing {k:n a}. You get nibbāna."], "w1Cap": "Add {SHIFT} for a capital: {ALT}+{SHIFT}+{k:a} gives Ā.", "w1KeysT": "Which key gives which letter (hold {ALT}, then press)", "w1Ex": [["nibbāna", "{k:n i b b} · {ALT}+{k:a} · {k:n a}"], ["Saṅgha", "{k:S a} · {ALT}+{k:k} · {k:g h a}"], ["paṭicca", "{k:p a} · {ALT}+{k:t} · {k:i c c a}"], ["Tathāgata", "{k:T a t h} · {ALT}+{k:a} · {k:g a t a}"], ["ñāṇa", "{ALT}+{k:j} · {ALT}+{k:a} · {ALT}+{k:n} · {k:a}"], ["Ānanda", "{ALT}+{SHIFT}+{k:a} · {k:n a n d a}"]], "w1Note": "ṅ is {ALT}+{k:k}, not g.", "w2Lead": "This suits typing whole passages of Pāli. Turn the mode on and type straight through, with no key to hold. It follows the Velthuis convention, a common way to type Pāli with plain letters.", "w2Steps": ["Press {C}+{SHIFT}+{k:P}. The icon changes to Pā: you are in Pāli mode.", "Type by the table below. Long vowels are doubled: aa gives ā, ii gives ī, uu gives ū. A dot before a letter gives a dot below: .t gives ṭ, .d gives ḍ, .n gives ṇ, .m gives ṃ.", "Type the whole passage as usual.", "When done, press {C}+{SHIFT}+{k:P} again to go back to your previous mode."], "w2KeysT": "Velthuis typing table", "w2Ex": [["nibbāna", "{k:n i b b a a n a}"], ["Saṅgha", "{k:s a \" n g h a}"], ["paṭicca", "{k:p a . t i c c a}"], ["ñāṇa", "{k:~ n a a . n a}"], ["evaṃ me sutaṃ", "{k:e v a . m} {k:m e} {k:s u t a . m}"], ["ṭhāna", "{k:. t h a a n a}"]], "w2Note": "To write ṁ instead of ṃ: the “Pāli and Sanskrit” page of the Control Panel.", "vi": {"telex": "Telex", "vni": "VNI"}, "startT": "Example: typing “Việt Nam”", "startEx": [["Telex", "{k:V i e e t j} {k:N a m}"], ["VNI", "{k:V i e 6 t 5} {k:N a m}"]], "common": ["To turn Vietnamese typing on or off: {C}+{SHIFT}+{k:Space}. Press again to return.", "In a password field DhammaKey turns accent typing off: each key gives its own letter."], "tbl": ["Keys", "Letter"], "plat": {"windows": {"alt": "Right Alt", "C": "Ctrl", "setup": ["Go to the Download page and press the button for Windows.", "Open the installer you downloaded. If a blue box says “Windows protected your PC”, press “More info”, then “Run anyway”.", "Follow the steps on screen: Welcome and License, Install, Finish.", "When done, the notification area (bottom right) shows the DhammaKey ṃ key, marked Vi."], "start": ["Click where you want to type, for example Notepad or Word.", "Look at the DhammaKey icon in the notification area: Vi means Vietnamese typing, EN English, Pā Pāli mode.", "Left-click the icon to turn typing on or off. Right-click to choose Telex, VNI or VIQR.", "Try the example below."], "more": ["You can also switch off quickly with {C}+{k:`} (the key above Tab).", "Uninstall: open Windows Settings → Apps, choose DhammaKey → Uninstall."], "w1Extra": "If your keyboard has no right Alt key, use way 2."}, "macos": {"alt": "Option ⌥", "C": "Control", "setup": ["Go to the Download page and get the .dmg file for your Mac’s chip (Apple menu → About This Mac).", "Open the .dmg and double-click the .pkg installer. Press Continue, accept the licence, press Install.", "Enter your Mac login password when asked.", "When done, DhammaKey adds itself to your input sources. Its icon appears in the menu bar at the top right. If you do not see it, log out and back in."], "start": ["Click where you want to type, for example Notes or Pages.", "Click the DhammaKey icon in the menu bar to choose Telex, VNI, VIQR or Pāli.", "Turn Vietnamese typing on or off with {C}+{SHIFT}+{k:Space} (⌃ ⇧ Space). On a US keyboard {C}+{k:`} also works.", "Try the example below."], "more": ["Japanese (JIS) keyboards have no right Option key. DhammaKey accepts both left and right Option, so way 1 works on any keyboard.", "Option + n, i, u are special keys in macOS (they start accented letters). DhammaKey handles this, so you still get ṇ ī ū.", "Command-line windows (Terminal, iTerm…) and password fields turn accent typing off automatically.", "Uninstall: open the .dmg again, double-click “Go cai dat DhammaKey” and enter your password."], "w1Extra": "Either the left or the right Option key works."}, "linux": {"alt": "Right Alt (AltGr)", "C": "Ctrl", "setup": ["Go to the Download page, get the .tar.gz file and unpack it. IBus and Qt 5 are required.", "Open the DhammaKey folder and double-click cai-dat.sh. The installer asks for the administrator password once, only to place two small files for IBus.", "Log out and log back in.", "If you do not see DhammaKey: Settings → Keyboard → Input Sources → Add → Vietnamese → DhammaKey."], "start": ["Choose DhammaKey as your current input source (the last step under Installing).", "Click where you want to type, for example a text editor.", "Turn Vietnamese typing on or off with {C}+{SHIFT}+{k:Space}. {C}+{k:`} also works.", "Try the example below. To open the Control Panel, run dhammakey-settings."], "more": ["IBus cannot tell left Alt from right Alt, so DhammaKey watches the right Alt key (AltGr). If your keyboard has no such key, or it is assigned to something else, use way 2.", "Password, PIN, web address, email, number and phone fields, and terminal windows turn accent typing off, according to the field type IBus reports.", "Uninstall: run bash uninstall.sh in the DhammaKey folder (your settings in ~/.config/dhammakey are kept)."], "w1Extra": "Use the Alt key on the right (AltGr)."}}},
  dlFor:"Download",
  platSoon:"In development",
  stage:"Stage",
  updNote:"The app checks for new versions at /update/latest.json on this website.",
  dlCount:n => `Downloaded ${n} times`, fDl:"Downloads",

  homeTitle:"DhammaWare – Pāli texts and vocabulary",
  logTitle:"What's new",
  logLead:"Release notes. They match the “What's new” section on the app's Updates page.",
  log:[
    {v:"cur", items:[
      "The shortcut Control + Shift + Space switches between Vietnamese and English typing, the same on Windows, macOS and Linux (Control + ` still works). The shortcut is named in the “Vietnamese typing” section and on the Shortcuts page. The tray menu no longer has “Off – type English”.",
      "Windows: a step-by-step installer (Welcome and License, Installing, Finish).",
      "Windows: a text conversion tool (“Convert text…” in the tray menu): pick the source and target among 10 encodings (Unicode, TCVN3, VNI, VPS, VISCII, VIQR, CP 1258, NCR…), click Convert, then copy the result. Pāli letters are kept.",
      "Windows: the tray icon is the ṃ key carrying the active mode: Vi (Vietnamese), Pā (Pāli), EN (English typing), Vi on red when another keyboard conflicts.",
      "Windows: larger text in the control panel (12pt), with a wider window to fit. The “Check for updates” notice shows “Click to update” when a new version is available.",
      "The typing-mode popup and the “Check for updates” notice share one position and one style: frosted purple glass with four rounded corners.",
      "“About DhammaKey” box: smaller logo; the trademark line now includes DhammaSadda; the Copyright line is centred on its own line below.",
      "macOS: the control panel opens a single window; opening it again brings the existing window to the front. A 6-page installer; a one-line Terminal install command.",
      "Linux: first version (0.4.0), typing through IBus with the same core and shortcuts; an installer with dialogs.",
      "The interface is available in Vietnamese and English: choose on the Interface page; the change applies at once. The tray menu follows the same choice. The install folder and Start menu entry move under DhammaWare; old settings are copied to the new location.",
      "Interface refinements."
    ]},
    {v:"0.3.34", items:[
      "Fixed the Character set list in the tray menu: the two NCR items had lost the \"&\" at the start of the code (showing \"#7879;\" instead of \"&#7879;\"). They now display correctly.",
      "The Character set list now has icons and group labels to tell the groups apart: Unicode, legacy fonts (TCVN3, VNI, VPS, VISCII, CP 1258), plain text (VIQR, NCR).",
      "Added a diagnostic log for the address bar of Chrome in incognito windows (written only when diagnostics are switched on; typing is not changed), so later versions can switch off tone marks there more accurately.",
      "Interface refinements."
    ]},
    {v:"0.3.32", items:[
      "A new \"Turn off tone marks\" page in Settings: switch each place on or off separately — password fields, web address bars, command windows, email and number fields. If you like typing Vietnamese search words in the address bar, turn that one off to get tone marks back.",
      "Interface refinements."
    ]},
    {v:"0.3.31", items:[
      "ṅ is now typed with Right Alt + k (instead of Right Alt + g, because Alt + g clashes with the shortcut that opens Google's Gemini). The other letters stay the same.",
      "Settings now have an ⓘ mark on many items: hover over it to see typing instructions (Telex, VNI, VIQR, character sets, Pāli).",
      "The Pāli and Sanskrit page now has a full Velthuis typing table.",
      "Interface refinements."
    ]},
    {v:"0.3.30", items:[
      "Fixed typing Pāli and Sanskrit with Right Alt + letter (ā ī ū ṃ ṇ ṅ ñ ṭ ḍ ḷ ṣ ś ṛ ḥ), including in the middle of a word.",
      "Pāli mode (Velthuis): a dot can now start a word (.t → ṭ, .thaana → ṭhāna)."
    ]},
    {v:"0.3.29", items:[
      "Tone marks switch off by themselves in password fields, browser address bars, command windows (Command Prompt, PowerShell, Windows Terminal…), email and number fields: every key types exactly what it says. Leave the field and tone marks come back; the tray icon briefly shows the off state."
    ]},
    {v:"0.3.22", items:["Fixed the TCVN3 character set: the letter ã no longer shows as a dot in Word."]},
    {v:"0.3.21", items:["After installing or updating, the installer asks you to restart so the new keyboard takes effect in every app.","Cleaner upgrades: the old version is fully removed before the new one is installed.","Interface refinements."]},
    {v:"0.3.20", items:["Choose the output character set (Typing page, Character set): precomposed Unicode, combining Unicode, TCVN3 (ABC), VNI Windows, VPS, VISCII, VIQR, Windows CP 1258, NCR — to keep editing old documents in .VnTime, VNI-Times and similar fonts. Pāli letters stay in Unicode.","Switch the character set right from the DhammaKey tray icon's right-click menu.","Interface refinements."]},
    {v:"0.3.19", items:["When it cannot check for a new version, DhammaKey now says why: no network, no new version on the server yet, or wrong information on the server.","Interface refinements."]},
    {v:"0.3.18", items:["Safer updates: the installer is downloaded over HTTPS and its SHA-256 is always checked before it runs.","Interface refinements."]},
    {v:"0.3.12 – 0.3.16", items:["Interface refinements."]},
    {v:"0.3.11", items:["Fixed the control panel of versions 0.3.9 and 0.3.10 failing to build."]},
    {v:"0.3.7 – 0.3.10", items:["Interface refinements."]},
    {v:"0.3.6", items:["New switch “Turn on DhammaKey at startup” (Input method page, on by default): DhammaKey stays the default keyboard after a restart. Turn it off to return to the previous keyboard.","Uninstalling DhammaKey restores the previous default keyboard."]},
    {v:"0.3.3 – 0.3.5", items:["Interface refinements."]},
    {v:"0.3.2", items:["The system tray icon can show Latin letters (V, P) or native script (Vi, Pā).","Interface refinements."]},
    {v:"0.3.0 – 0.3.1", items:["Control panel: input method, shortcuts, Light, Dark and Classic skins.","Checks for and installs new versions; sends feedback.","Detects another Vietnamese keyboard running at the same time and offers to turn it off, so letters are not converted twice."]},
    {v:"0.2.0", items:["Type Vietnamese (Telex, VNI, VIQR), Pāli and Sanskrit (Right Alt key, Velthuis mode) in every Windows app."]},
    {v:"0.1", t:"Input engine core.", items:[]}
  ],

  roadTitle:"Roadmap",
  roadLead:"When a feature ships, it moves from “In development” to “Available now”.",
  road:[
    {g:"0", s:"done", t:"Input engine core", d:"Done (0.1)."},
    {g:"1", s:"doing", t:"Windows", list:["Vietnamese + Pāli, control panel, updates, feedback (0.2 – 0.3)","English–Vietnamese interface, guided installer (0.4.0)","Password field protection (0.3.29)","Legacy encodings TCVN3, VNI, VIQR (0.3.20)","Text conversion tool (0.4.1)","Abbreviations (0.5.x)"]},
    {g:"2", s:"doing", t:"macOS, Linux", list:["macOS: test version (Beta), installer signed and notarized by Apple (0.4.1)","Linux (IBus): first test version (Beta) (0.4.0)"]},
    {g:"3", s:"soon", t:"Sanskrit in Devanāgarī, Pāli in many scripts, Myanmar, Thai, Korean", d:"With Myanmar, Thai and Korean interfaces.", vision:"Pāli students in Myanmar, Thailand, Sri Lanka and India will share one keyboard to copy the Tipiṭaka in their own scripts."},
    {g:"4", s:"soon", t:"Chinese, Japanese, Hán Nôm", d:"With Simplified and Traditional Chinese and Japanese interfaces.", list:["Chinese typing with pinyin, Simplified and Traditional (Windows)","Japanese typing","Hán Nôm typing"]},
    {g:"5", s:"soon", t:"Android, iOS"},
    {g:"6", s:"soon", t:"Polish and release version 1.0"}
  ],
  minOsT:"Minimum system requirements (when available)",

  dptNow: st => `${st.total.toLocaleString("en")} suttas in the translation by Venerable Thích Minh Châu (${st.groups.map(g => `${g.en} ${g.n.toLocaleString("en")}`).join(", ")})`,
  saddaNow: w => `${w.length} ${w.length === 1 ? "entry" : "entries"} (${w.map(x => x.lemma).join(", ")})`,
  dwFaqT:"Questions and answers",
  dwFaqNav:"Questions about DhammaWare",
  dwUi:{find:"Search the FAQ", count:(q, s) => `${q} questions · ${s} topics`, topics:"Topics", qs:"questions", link:"Link to this question",
    none:"No questions match. Try another word, or send the question by email.",
    helpT:"Can't find an answer?", helpP:"Questions sent in are answered and, when many people ask the same thing, added to this page."},
  ab:{h:"About DhammaWare",
    lead:"DhammaWare is a set of tools for studying Pāli and the Buddhist texts.",
    appsH:"Apps", appsSub:"Each app does one job; all follow the same way of working.", now:"Available", dev:"In development", open:"Open",
    dpt:{d:"Checking the Pāli in the Vietnamese Nikāyas", now:[st => `${st.total.toLocaleString("en")} suttas, translation by Ven. Thích Minh Châu`, "Pāli and Vietnamese side by side, passage by passage", "Review with contributors: sign up, then start right on real sutta rows"], dev:["The full error-checking tool"]},
    sadda:{d:"One Pāli word a day", now:["Pronunciation, meaning and a passage that uses the word", "A new entry every day", "Links to the passage in DhammaPāṭha"], dev:["Personal word lists and review"]},
    sj:{d:"System monitoring and optimization", now:["Beta for Windows and macOS (Intel chip)","Monitoring and diagnosing the machine’s condition"], dev:["System optimization","A build for Apple chips"]},
    dk:{d:"An input method for Vietnamese, Pāli and Sanskrit", dev:["Other platforms"]}, beta:"Beta", and:" and ",
    prinH:"How it works",
    prin:[["Faithful to the source","Texts, knowledge and data are presented as the sources give them, with the source named. Where something is uncertain, or sources disagree, this is stated rather than decided for the reader."],
      ["Nothing added","Sources only: no content of its own, no commentary or advice on practice. Understanding and practice belong to each person."],
      ["Simple, built to last","Static pages and simple, low-cost technology. AI helps only with technical work; every text is checked by a person before it is published."]],
    roadH:"Roadmap", roadSub:"What is being built. There are no dates; when something is done it is added to that app.",
    freeH:"Licences",
    dl:[["Spirit","Everything is given in the spirit of dāna."],["Software","Open to everyone, under each program's own licence."],["Source code","Public, under the PolyForm Noncommercial 1.0.0 licence."],["Content","CC BY-NC-ND 4.0; some DhammaSadda entries carry their source's own licence."]],
    nextH:"Next", next:[["FAQ","Common questions"],["Policy & Terms","How information is handled"],["Contact","contact@dhammaware.org"]]},
  dwFaqLead:"Common questions about DhammaWare and its parts.",
  dptRead:"Contents: Dīgha Nikāya (Vietnamese page)",
  dptGuide:"DhammaPāṭha step-by-step guide (in Vietnamese)",
  dwFaq:[["About DhammaWare", [["What is DhammaWare?", "An ecosystem of tools for learning and preserving the Theravāda Buddhist canon: DhammaPāṭha (checking the text and reading the suttas), DhammaSadda (learning Pāli vocabulary), DhammaKey (an input method), and Sampajañña (watching the condition of a computer, Beta). dhammaware.org is the shared portal, not a product of its own."], ["Do I need to give anything to use it?", "No. All software and content is offered in the spirit of dāna, and DhammaWare does not ask for donations."], ["Is DhammaWare a legal organisation?", "DhammaWare does not yet have legal entity status. It is a project run simply, with no fundraising and no company structure."], ["Why were these projects started?", "Because the Nikāya in Vietnamese, copied and reprinted many times, has picked up some small errors (Pāli words misspelt, proper names written inconsistently). And because Pāli learners need a place to study vocabulary with clear sources, tied to real passages of the suttas."], ["Is my data safe? Does DhammaWare track me?", "If you only read, nobody tracks you. Page-view statistics set no cookies and do not identify individuals. Data is not sold. Details are on the <a href=\"#privacy\">Privacy Policy & Terms of Use</a> page, if you would like to read them."], ["How do I send feedback or report an error?", "You can use the <a href=\"#feedback\">Feedback</a> page, or write to feedback@dhammaware.org."]]], ["DhammaPāṭha (checking the text, reading the suttas)", [["How do I use DhammaPāṭha and join the review?", "Please see the <a href='/dpt/guide/'>DhammaPāṭha guide</a> (in Vietnamese): it goes step by step, from signing up to reviewing a row."], ["Is DhammaPāṭha running yet? Which suttas can I read?", "Available now: {dptNow}, opened from the DhammaPāṭha card on the home page or from the <a href=\"/dpt/\">Contents</a> page. The Pāli and the Vietnamese were aligned by machine. Contributor work is open and you can sign up. In development: the full error-checking tool."], ["What is DhammaPāṭha, and what is it for?", "A text-checking tool. It reads the Vietnamese translation of the Nikāya (by Venerable Thích Minh Châu), compares it with the Pāli original, and finds misspelt Pāli, encoding faults and typing errors. It then restores the correct form and always shows the evidence. Readers get a text they can rely on without having to work out which words belong to the sutta and which are copying errors. Learners can read Pāli and Vietnamese side by side on one page, and teachers can point to a passage by a fixed address. (This is the aim, and it is still being developed.)"], ["How does the error-checking work, and why can it be trusted?", "What runs today checks words by fixed rules, with no artificial intelligence and no guessing at meaning; the full error-checking tool is still in development. There are three levels: automatic (encoding errors; Pāli words and proper names with missing or wrong diacritics or a typing slip, where there is evidence from the Pāli texts held on the site, first of all the Pāli of the same sutta, or from the dictionary of proper names and places); flagged only (when there is not enough certainty, the word is left as it is and underlined with a wavy line for the reader); looked at by people (contributors check the words the machine doubts and the words it has changed, and a reviewer checks again). Words the machine changed are underlined, and hovering or tapping shows the original and the evidence; encoding faults are not underlined, to keep the page uncluttered. The translator's Vietnamese and choice of terms are not changed, for example \"Tỷ-kheo\" and \"Sa-môn\" stay as they are."], ["Can I make merit by checking texts? How do I register?", "You can sign up yourself on the “Your reviews” page: sign in and review right on the reading page, with no wait for approval. At the start, each person has at most 10 rows waiting for a reviewer, to keep a steady rhythm together. Joining needs only a display name (a Dhamma name or nickname) and a Google, Yahoo or Facebook account or an email address; no phone number and no password. The display name is shown publicly with accepted corrections. To affect the content, even to report a small error, a display name is needed; there is no anonymous way."], ["Why no anonymity, when DhammaWare says it does not track users?", "These two points do not conflict with each other. \"No tracking\" is a promise to READERS: nobody is followed while reading the suttas. A person who CONTRIBUTES to a correction is different: their change becomes part of the public text, so their display name is tied to that revision history, and anyone can trace who changed a word and on what evidence. The email address is never shown publicly, not even to administrators, and is used only to send sign-in links and, from 20 December 2026, notification emails about your work (which you can switch off with a link in each email). If you leave, your email address is deleted; the display name on accepted corrections stays."], ["How do a reviewer and a moderator differ?", "Everyone who joins starts as a reviewer: choosing work, looking at the evidence, proposing changes. After a certain amount of work, with enough accuracy and commitment, administrators may invite a person to become a moderator, who re-checks the second pass of other people's corrections. This is not a public ranking or a reward, only a matching of the work to experience."], ["Do I need to know programming to take part?", "No. Reviewing is done directly on the page. The tool runs first and only brings forward the places where a person needs to decide."], ["Where do the Pāli and the Vietnamese come from?", "Both are taken automatically from the SuttaCentral data repositories. Pāli: the Mahāsaṅgīti edition (based on the Chaṭṭha Saṅgāyana). Vietnamese: the translation by Venerable Thích Minh Châu. Each sutta page names its source and links to the exact place it was taken from. DhammaPāṭha does not retranslate and does not change the translator's choice of terms."]]], ["DhammaSadda (learning Pāli vocabulary)", [["What is DhammaSadda?", "Each day it introduces one Pāli word: how to pronounce it (a suggested reading), the part of speech, the meaning (from the PTS dictionary, checked against the Pāli–Vietnamese dictionaries in common use), together with a passage from the suttas that uses it. Published so far: {saddaNow}; further entries are being drafted and approved, one published each day. Many passages already link to their place in DhammaPāṭha. A personal word list and review are in development."], ["Do I need to know Pāli first?", "No need. DhammaSadda is for people beginning to learn Pāli, studying a little each day."]]], ["DhammaKey (input method)", [["What is DhammaKey?", "An input method for Vietnamese and for Pāli/Sanskrit. It types Pāli with diacritics (ā, ṭ, ṃ…) alongside Vietnamese typed in Telex, VNI or VIQR. Available now for Windows (Intel, AMD and ARM chips), with test versions (Beta) for macOS (Intel and Apple Silicon) and Linux. Other platforms are in development.{hanNow}"], ["Does DhammaKey record what I type?", "No. DhammaKey does not record or store what you type, and does not send it anywhere. It connects to the internet only to check for updates."], ["Where do I download DhammaKey, and is it safe?", "You can download it from the <a href=\"#download\">Download</a> page on dhammaware.org. Every release has a published SHA-256 hash so you can check the file yourself. See also the <a href=\"#install-guide\">Installation guide</a>."]]], ["Other questions", [["May I reuse DhammaWare's content and source code?", "Software: open to everyone. The public source code is under the PolyForm Noncommercial 1.0.0 licence. Content (articles, dictionary entries and so on): CC BY-NC-ND 4.0; some DhammaSadda entries also use CC BY-NC-SA 4.0 sources, noted on each entry. See section 4 of the <a href=\"#privacy\">Privacy Policy & Terms of Use</a>."], ["How can DhammaWare be contacted?", "You can write to contact@dhammaware.org (general), feedback@dhammaware.org (feedback and error reports) or security@dhammaware.org (security vulnerabilities)."], ["Is there an English version?", "Yes. The website and public documents are bilingual, Vietnamese and English. The reader for the suttas is currently in Vietnamese only."]]]],
  helpTitle:"Help and FAQ",
  faq:[
    ["How do I install DhammaKey?",["Go to <a href=\"#download\">Download</a> and get the Windows installer.","Open the downloaded file and follow the steps on screen. If Windows shows a warning, see the <a href=\"#install-guide\">installation guide</a>.","Once installed, a mangosteen-coloured key appears in the system tray (bottom right). DhammaKey starts with Windows; you can turn this off in the control panel."]],
    ["How do I switch between Vietnamese and Pāli?",["No switching needed: while typing Vietnamese, hold <kbd>Right Alt</kbd> and press a key for a Pāli letter, e.g. <kbd>Right Alt</kbd>+<kbd>a</kbd> gives ā, <kbd>Right Alt</kbd>+<kbd>k</kbd> gives ṅ. Add <kbd>Shift</kbd> for capitals.","For whole passages in Velthuis style (aa → ā, .t → ṭ), press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>. Press again to go back.","Left-click the tray icon to turn DhammaKey on or off; right-click to choose an input method. <kbd>Ctrl</kbd>+<kbd>`</kbd> turns it off quickly for English."]],
    ["How do I switch between Vietnamese and English typing?",["Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Space</kbd> (on macOS <kbd>⌃</kbd> <kbd>⇧</kbd> <kbd>Space</kbd>); press again to return to Vietnamese. <kbd>Ctrl</kbd>+<kbd>`</kbd> also works.","The icon in the tray or menu bar changes from V to E while you type English."]],
    ["Letters come out wrong, or tone marks appear twice?",["Usually another Vietnamese keyboard is running at the same time. When this happens, the DhammaKey icon turns red and DhammaKey offers to turn the other keyboard off.","You can accept, or quit the other keyboard yourself. The “Other keyboards” section of the control panel helps with this too."]],
    ["Will “buddha” be turned into Vietnamese?",["No. DhammaKey checks spelling: words that are not Vietnamese keep the keys you typed, so buddha, majjhima and vipassanā stay correct."]],
    ["ṃ or ṁ?",["Your choice, in the “Pāli and Sanskrit” section of the control panel."]],
    ["How do I uninstall DhammaKey?",["Open Windows Settings → Apps, select DhammaKey → Uninstall.","Windows returns to your previous keyboard, with nothing left behind."]]
  ],

  fbTitle:"Feedback",
  fbText:"All feedback, bug reports and suggestions are welcome. The form is the same one used inside the app.",
  fbBtn:"Open the feedback form", fbSoon:"Form coming soon",
  fbEmailLabel:"Or send an email:",
  shotsTitle:"Screenshots",
  shotAltsNew:["Screenshot of the Chinese (Beta) section in the DhammaKey control panel, Vietnamese interface","Screenshot of the DhammaKey tray menu with the Chinese (Pinyin) · Beta item, Vietnamese interface"],
  shotAlts:["Screenshot of the Interface section in Settings","Screenshot of the Update section, showing version 0.3.34 and What's new","Screenshot of the Vietnamese typing section, light interface","Screenshot of the Pāli and Sanskrit section, light interface","Screenshot of the Auto-off tone marks section, light interface","Screenshot of the Vietnamese typing section, dark interface","Screenshot of the Pāli and Sanskrit section, dark interface"],
  homeProducts:"Products",
  fbInApp:"In the app: Control panel → Feedback.",

  storeTitle:"Apps",
  storeLead:"Choose a platform to see the apps available for your device.",
  all:"All", thisPc:"this device",
  han:{"title": "Chinese typing (Beta)", "line": "Type pinyin to get Chinese characters, Simplified or Traditional, on a Windows computer. The feature is still being tried out, and reports through the Feedback page are welcome.", "how": "How to turn it on and type", "linuxStart": "Run dhammakey-settings, open the “Chinese” section, turn on “Chinese typing (Beta)” and choose Simplified or Traditional. Then press {C}+{SHIFT}+{k:Space} to switch to Chinese, or choose “Chinese (Pinyin) · Beta” in the input method menu on the system bar.", "steps": ["Open the control panel, “Chinese” section, and turn on “Chinese typing (Beta)”. In “Chinese script”, choose Simplified or Traditional.", "Press {C}+{SHIFT}+{k:Space} or left-click the DhammaKey icon in the system tray to move through Vietnamese → Pāli → Chinese → English; you can also right-click it and choose “Chinese (Pinyin) · Beta”.", "Type pinyin without tone marks; ü is typed as {k:v}. The candidate list appears right below the text.", "Press {k:Space} or a number from {k:1} to {k:9} to pick a character, {k:Enter} to keep the Latin letters, {k:Esc} to cancel.", "Turn the page with {k:PgUp PgDn} or {k:- =}. The {k:'} mark separates syllables, as in xi'an."], "log": "Windows: Chinese typing (Beta), pinyin to Chinese characters, Simplified or Traditional, processed on your computer. Off by default; turn it on in the control panel, “Chinese” section.", "prevT": "Earlier versions", "prevNote": "For going back to an older version when needed. The current version above is the one to use if nothing stands in the way."},
  dkShort:"A multilingual keyboard: Vietnamese, Pāli and Sanskrit together, without conflict; Sanskrit in Devanāgarī, Myanmar, Thai, Korean, Chinese, Japanese and Hán Nôm on the way.",
  detail:"Details",
  noApp:"No apps for this platform yet. DhammaKey will arrive here according to the roadmap.",
  dictTitle:"Dictionaries", lookupTitle:"Lookup",
  prepLead:"This section is in preparation. The tools below are planned and not yet released.",
  dictItems:[["Pāli – Vietnamese dictionary","Look up Pāli words, word class, declensions and sutta examples."],["Pāli – English dictionary","Compare English meanings when reading research literature."],["Abhidhamma terminology","Pāli – Vietnamese terms with the translations in use."],["Pāli proper names","People and places in the Tipiṭaka and commentaries."]],
  lookupItems:[["Citta and cetasika","The 89 (121) cittas, 52 cetasikas and how they combine."],["The 24 conditions","The 24 conditions of the Paṭṭhāna."],["Bhikkhu Pātimokkha","The 227 training rules, by group."],["Citation finder","Find the Pāli passage by sutta number or content."]],

  aboutTitle:"About DhammaWare",
  aboutP:[
    "DhammaWare develops and gives away apps, dictionaries and lookup tools for studying and researching the Dhamma.",
    "All DhammaWare software is released in the spirit of dāna (giving). DhammaKey is the first product."
  ],
  wheelT:"The Dhamma wheel of eight scripts",
  wheelP:"The DhammaWare logo is an eight-spoked Dhamma wheel. Around the rim, the syllable “dha / Dhamma” is written in eight scripts: a wish to bring the Dhamma to learners everywhere, in their own writing.",
  scripts:[["ā","Latin (Pāli)"],["ध","Devanāgarī"],["ဓ","Myanmar"],["ธ","Thai"],["ධ","Sinhala"],["法","Chinese"],["법","Korean"],["ダ","Japanese"]],

  legalT:"Privacy Policy & Terms of Use",
  legalShort:"Policy & Terms",
  legalScope:"Applies to the website www.dhammaware.org and to the software released by DhammaWare.",
  legalFrom:"Version 3 · Effective from 24 December 2026",
  legalHistH:"Document history",
  legalHist:["Addition of 1 January 2027: printing and export on the Calendar page; monastery logo and details are processed on the device.","Addition of 1 January 2027: the Calendar page and adjusted retreat dates kept in the browser.","Addition of 1 January 2027: the Theravāda temple list in the \"Today\" panel and its sources.","Addition of 1 January 2027: elevation in the \"Today\" panel and its Copernicus source.","Addition of 1 January 2027: weather in the \"Today\" panel, asked from Open-Meteo only when requested, with coordinates rounded to about 11 km.","Addition of 1 January 2027: the \"Today\" panel also keeps the monastic or lay choice in the browser.","Addition of 31 December 2026: printing with a logo and monastery details from the \"Today\" panel.","Addition of 31 December 2026: the \"Today\" panel on the home page, which works out times on the device and reads the location once only when asked.","Addition of 28 December 2026: a note on Chinese typing (Beta) in DhammaKey and the source of its character tables.","Version 3 (24 December 2026): rearranged into 6 sections and reworded in plainer language; introduction of Tàng kinh các added. No change in how information is handled.","Version 2 (1 December 2026): rewritten; DhammaPāṭha contributors, the Sampajañña app, passwordless sign-in and later additions on how information is handled.","Version 1 (16 November 2026): first version, combining the Privacy Policy and the Terms of Use."],
  tk:{
    a0:"Tàng kinh các Trưởng lão bộ (", a1:"tipitaka.dhammaware.org", a1b:") is a library preserving the Pāli Canon of the Theravāda tradition. It operates separately under its own ", a2:"Privacy Policy & Terms", a2b:" (the content licence in section 4 of this document does not apply to texts published there).",
    policyUrl:"https://tipitaka.dhammaware.org/en/privacy.html"
  },
  legal:[
    ["", ["This document explains what information is processed, why, who can see it and for how long, and the conditions for using DhammaWare's software and content."]],
    ["1. General principles and scope", [["Reading needs no account:", "Reading the suttas, studying words and downloading software do not require registration, and no name or email address is asked for."], ["Minimal collection:", "Only what a specific task needs is collected, and each such task is described below. Data is not sold or shared for financial gain."], ["Two separate matters:", "Readers are not tracked (section 2). People who contribute corrections to the suttas are credited by name, because an accepted correction becomes part of the public text (section 3)."], "@tk"]],
    ["2. Reading, learning words and using the software", [{"h3": "Reading the website"}, ["Statistics:", "The site sets no cookies and does not identify individual readers. It only views aggregate, non-identifying visit counts: page views, pages visited, referring pages, country, device type, browser and page loading speed, counted by the hosting provider's statistics tool."], ["The \"Was this page helpful?\" button:", "At the end of each sutta and dictionary entry. A click only adds one to a count for that page and day; the person clicking is not recorded. To prevent more than 30 clicks in an hour, the server briefly remembers a trace of the device that clicked, with the time of the click, that cannot be reversed; it does not store the page or the choice, and the trace is deleted automatically after 2 days."], ["Search engines:", "Google's and Bing's tools for site owners show which search terms bring people to the site. They place no tracking code or cookies on dhammaware.org."], ["Sending pages to your device:", "Like any web host, the hosting provider processes the information needed to send pages and files to your device (such as the network address of the device reading). Fonts and all other resources are served from dhammaware.org; when you only read, pages load nothing from third parties. There are two exceptions, both only at the reader's own request: Google's sign-in part, described in section 3, loaded when the confirmation box to save a correction is opened; and the weather in the \"Today\" panel, described in this section."], {"h3": "What is kept in your own browser"}, ["Choices stored in the browser:", "Language, appearance, text size, font, the view chosen on a reading page (Vietnamese only, Pāli – Vietnamese or Review), whether paragraph numbers are shown, whether the contents panel is pinned on a reading page, whether doubt marks are hidden while reading (in the Aa menu), and the pages where the helpful button was used are saved in the browser itself and are not sent anywhere. They can be removed by clearing this site's data in the browser. The rows you have just sent for review are kept only for the open browser tab (to show \"Sent · awaiting check\") and are forgotten when the tab is closed."], ["Personal word list in DhammaSadda:", "When you use this feature, the saved words and the status of each word (to review or familiar) are held in the browser itself, are not sent to a server and cannot be seen by anyone else. The list can be exported as a file to keep yourself, or imported again from that file; the file is read on your own device and DhammaWare keeps no copy of it. You can also copy a link that carries the list in the part after the # of the address; the browser does not send that part to a server, DhammaWare does not receive or store it, and the page removes it from the address bar after reading. Opening the link on another device merges the list into the one already there. Anyone who has the link can read the list, so send it only to a place of your own. Some browsers clear a site's data after a long time without a visit, and a browser built into another app (for example Zalo) may store data separately, so export the file if you want to keep the list for long."], ["The \"Today\" panel at the top of the home page (dawn, solar noon, Uposatha):", "Times and dates are worked out in the browser itself, from the place and calendar you choose. The chosen place, dawn method, safety margin, Uposatha calendar, the monastic or lay choice and whether weather is on are kept in the browser. These choices are not sent anywhere; weather is described in the next paragraph. The device's location is read only when you press \"Use current location\": the browser asks first, and if you agree it is read exactly once, with no tracking afterwards. The coordinates are rounded to about 1 km and kept in the browser for working out the times; DhammaWare does not receive or store them. Choosing a city removes the coordinates that were kept. To find the location, the browser or operating system may use its own maker's service, under that maker's policy. If you prefer not to use location, simply choose a city from the list."], ["Weather in the \"Today\" panel:", "Weather in the \"Today\" panel is requested only after you press \"Show weather\". The browser then sends the coordinates of the chosen place, rounded to about 11 km, directly to Open-Meteo. Open-Meteo sees your IP address, as with any connection, and states that server logs are deleted after 90 days. You can turn this off at any time."], ["Elevation in the \"Today\" panel:", "Elevations for listed places are worked out in advance and stored with the site, so viewing them makes no request. For the device's location, an estimate appears only while weather is on, taken from the same Open-Meteo reply. Source of the stored figures (Copernicus DEM GLO-30): produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved."], ["The Calendar page:", "Uposatha days and rains retreat dates are worked out and shown on the device. Rains entry and Pavāraṇā dates adjusted for a monastery, and the options chosen on the page (such as the day marked Māgha), are kept only in the browser, are not sent anywhere, and can be removed at any time. When printing or exporting, the logo, name, address and note of a monastery stay on the computer or phone of the person using the page; the website does not receive or keep them. If Keep on this device is chosen, the browser on that device keeps them so they need not be entered again; Delete the kept copy removes them."], ["Theravāda temple list in the \"Today\" panel:", "The list is compiled in advance and stored with the site, and is loaded only when the place screen is opened. Searching and choosing a temple sends nothing out; the chosen temple is remembered in the browser. Sources of names and positions: Overture Maps Foundation and © OpenStreetMap contributors (openstreetmap.org/copyright); elevations come from Copernicus."], ["Printing from the \"Today\" panel:", "The logo and monastery details entered for printing are processed only in the browser and are not sent to any server. They are saved in the browser (localStorage) only when “Remember on this device” is ticked; unticking removes them."], {"h3": "The DhammaKey keyboard"}, ["Typing is never recorded:", "DhammaKey processes keystrokes on the device itself. The app does not record, store or send anything that is typed."], ["Network use:", "The app connects to the network only to check for new versions (by reading the file with new-version information on dhammaware.org, with its signature file when present) and to download the installer of a new version. The app checks for new versions on its own once every 7 days."], ["Statistics:", "Installer downloads and update checks are counted by device type, operating system and version, to help improve performance in the future. The counting does not record users and does not store network addresses."], ["Feedback:", "Feedback sent from the app goes through Google Forms and contains only what the sender enters."], ["Chinese typing (Beta):", "When this mode is turned on, pinyin is converted into Chinese characters on the computer itself, using tables that come with the app."], {"h3": "Sampajañña (the machine-health app)"}, "This section applies to Sampajañña from the Beta version 0.1.0 (released 9 December 2026).", ["Readings stay on the device:", "Sampajañña looks at temperature, RAM, CPU, battery, disk and noise level on the user's own computer. These readings are not sent anywhere, and DhammaWare does not receive them."], ["The microphone is used only to measure noise:", "Measuring noise with the microphone is off by default; the user turns it on in the app's Settings and the operating system asks for permission. After that the microphone opens only when the user presses a button. \"Measure now\" opens it for about 10 seconds, then turns it off. \"Listen live\" keeps it open to show the noise level in real time, with an on-screen \"Microphone is on\" indicator, and turns it off when the user leaves the Noise tab, minimises or hides the window, or when the chosen time runs out (1, 5 or 15 minutes, default 5). The app does not record, does not keep speech or any sound, and sends nothing out. While listening live, only the last 30 seconds of noise levels are kept in memory and vanish when it stops. The figure from each Measure now is kept on the device to draw the chart and can be deleted in Settings; turning the switch off or revoking microphone permission in the operating system leaves the app unable to hear anything."], ["Network connections:", "Sampajañña connects to the network only to check for a new version (by reading the file with new-version information on dhammaware.org, with its signature file), to download the installer of a new version and to measure network speed when the user presses the button and has agreed (see the paragraph below); in the Beta version 0.1.0 the check for a new version is still switched off and will only be switched on in a later version. Each check carries only a label made of the app name, the version number and how the check began (automatic or started by the user). Apart from the speed test described below, the app sends no readings, typed content or personal information over the network. The automatic check for new versions can be turned off in Settings."], ["Network speed test:", "It runs only when you press and have agreed. The test uses public servers run by Measurement Lab (M-Lab), not by DhammaWare. M-Lab receives your public network address, the time of the test, the results and technical measurements of the connection, and the app name and version; it publishes them as open data and keeps them indefinitely. DhammaWare neither receives nor stores the results. Your computer keeps only your consent and the times of tests in the last 24 hours. You can withdraw consent in the app; for data already published, contact M-Lab (privacy@measurementlab.net). M-Lab's policy: https://www.measurementlab.net/privacy/ The Beta version 0.1.0 does not include this test yet."], {"h3": "Service providers"}, "Cloudflare (hosting, visit counts, where contributor data is kept), Brevo (sign-in and notification emails) and Google, Yahoo, Facebook (when a contributor chooses to sign in with that provider). None of them receives data for advertising."]],
    ["3. Taking part in proofreading the suttas (DhammaPāṭha)", [{"h3": "Why an account is needed"}, "Reading needs no account. To send a correction, even a single word, a contributor account is needed; anonymous changes are not accepted. The reason: an accepted correction becomes part of the public text, so it needs to be known who made it and on what basis.", {"h3": "What is kept"}, ["When registering:", "A display name (a Dhamma name or nickname; names that look like an email address, phone number or web address are not accepted), and one of: a Google, Yahoo or Facebook account, or an email address. No phone number is needed. At the start, each person has at most 10 rows waiting for a reviewer; the server records that a person is new in order to do this. Some corrections are chosen at random for a second reviewer to look at again before they enter the public text."], ["Signing in without a password:", "There are three ways. One is \"Continue with Google\" (or Yahoo, Facebook): you choose the account on the provider's page. That provider knows you signed in to DhammaWare; DhammaWare keeps only a trace, which cannot be reversed, made from the identifier the provider issues, and keeps no email, name or picture. Two is to enter an email address and press the link in the message (single use; expires after 15 minutes; usable for 7 days by someone who has not yet made an account), or to enter a 6-digit code sent by email (expires after 10 minutes, locks after 5 wrong attempts; the code is stored in a form that cannot be read back). Three is a passkey (fingerprint or face): your device keeps the private key; DhammaPāṭha keeps only the public part and identifying information of the key (not your private key), the date it was created, the time it was last used and the kind of connection the browser suggests (for example built in or by USB); it stores no device name. Your fingerprint, face and private key never leave your device. Each time you register or sign in with a passkey, the server creates a short one-time challenge that expires after 5 minutes and is cleared out after about a day. You can remove a passkey at any time while your account is active; signing in with an emailed code always remains available. If an account is locked, its passkeys are kept so that no one can register the same key again.", ["DhammaWare has no password of its own, so there is nothing to forget or leak; please keep your Google, Yahoo or Facebook account or your mailbox safe. If you lose access to the account, write to feedback@dhammaware.org.", "After signing in, the browser stays signed in for 30 days through a cookie used only for this purpose, not for tracking.", "When you press sign in with a provider, the browser receives one more short-lived cookie to confirm that this same browser started the sign-in. It holds no information about you and is deleted after 10 minutes or as soon as sign-in finishes.", "The number of code emails and attempts is limited per email address and per temporary trace of the network address (deleted automatically after 2 days)."]], ["Getting started and confirming on the page itself:", "New contributors get started right on the real rows of the sutta being read. You tap a doubtful word to see a suggestion without signing in. Only once you have signed in and started editing, or chosen to save a correction, is the row held for you for 30 minutes; when you save, the page asks you to confirm once. The confirmation box may load Google's sign-in part, and only when that box opens; Google receives information under Google's own policy. A word kept on a real row counts towards the first ten rows of the getting-started stage; a second reviewer still looks at those rows again."], ["The contact form:", "You write the display name you wish to use, an email address and a few words (optional) right on the page. What is written there is turned into one message to contact@dhammaware.org, used only to reply and not made public; no invitation is sent automatically to that address. The copy kept on the server is deleted automatically after 90 days."], ["Suggestions for the proper-name dictionary:", "You may suggest the correct spelling of a proper name or place name on the work panel. The server stores the suggested word, the sutta, the row and the evidence (if any) together with the contributor's account; the person who reviews it sees the display name, not the email. An accepted entry goes into the dictionary file in the public source repository, without the contributor's name. Entries that are pending or not accepted are not public."], ["Feedback for the machine:", "You may write a few lines about where the word-review machine is wrong. The server stores the kind of feedback and the note; if you keep the box \"attach the row and word I am looking at\" ticked, it also records the sutta, the row, the word being viewed and the changed words, to understand where the machine is wrong. No email, network address, name or account number is stored with the feedback (the daily count uses a temporary trace, deleted after 2 days)."], ["Notification emails:", "Sent only to accounts registered with an email address, and only for work approved from 20 December 2026; none are sent before that date. At most one a day, reporting how many rows were looked at, kept and returned (if any) and, for new contributors, progress through the getting-started stage; with a link to the \"Work you have done\" page and a link to switch notifications off (press it and confirm once to receive no more). Reviewers and administrators may receive one email a day when new rows are waiting; it states only the number of rows, without the name or email of whoever sent them. Accounts that sign in with Google, Yahoo or Facebook have no email address on the server and so receive no notification emails."], ["Protection against abuse:", "The sign-up and sign-in pages have a check that tells people from machines, and the number of attempts is limited. When many new accounts come from one network in a day, the new accounts pause for review; when the share of kept work is too low, the account returns to the newcomer stage. The data used for this is only a trace that cannot be reversed, deleted automatically after 2 days."], {"h3": "What it is used for, who sees it, how long it is kept"}, ["What is public:", "The display name, shown with each accepted correction (sutta, line, old text, proposed text, reason, date) in the passage's history and in the public source repository. Contributors agree to this when they join. The names of second-pass reviewers are not public."], ["What is not public:", "Email; proposals that are pending or returned; results of the earlier trial; the newcomer state; work figures; who introduced someone; the reason for a pause or lock. The administration page does not show email either. Data backups, when made, are encrypted before they leave the server. The quick-select reason group used when editing a word is shown only to reviewers and used for general statistics. Feedback for the machine is read only by administrators, used to improve how the machine checks words, is not public and is deleted automatically after 365 days."], {"h3": "The right to leave"}, "Please send a request to feedback@dhammaware.org. The account is then locked: all sessions are ended, the email address and the provider sign-in are deleted, and any rows held are released. The display name in corrections that were already accepted stays, because it is by then part of the sutta's public history; please keep this in mind when choosing a display name.", ["Locked for deliberate damage:", "The email address is deleted too, but the server keeps only a trace of it (and of any provider sign-in) that cannot be reversed to the email address, only so that the same account cannot register again. Anyone who believes they were locked by mistake is welcome to write to feedback@dhammaware.org."]]],
    ["4. Sources of the texts, copyright and licences", [["DhammaPāṭha:", "The Pāli text and the Vietnamese translation by Venerable Thích Minh Châu are taken from SuttaCentral; each sutta names its source with a link and the translator. DhammaWare does not retranslate or change the translator's meaning; checking corrects only misspelt Pāli, encoding faults and typing errors."], ["DhammaSadda:", "Each entry credits its sources on the entry itself. Sources used: the PTS dictionary, the Digital Pāḷi Dictionary (DPD), the Pāḷi Tipiṭaka in the Chaṭṭha Saṅgāyana edition (VRI, tipitaka.org), SuttaCentral (Bhikkhu Sujato's English translation, CC0) and the Kaccāyana-vyākaraṇa (grammar). Entries that use meanings from DPD are released under CC BY-NC-SA 4.0, like DPD, as noted on the entry."], ["The software:", "Everyone is free to download, install and use DhammaWare software, including for study, teaching and work."], ["Source code:", "DhammaWare's public source code is licensed under the PolyForm Noncommercial License 1.0.0: it may be viewed, studied, modified and shared for non-commercial purposes, keeping the copyright notices. Each program's licence is in the LICENSE file of its official repository."], ["Third-party components:", "DhammaKey uses the Qt 5.15.2 libraries under the LGPL, as separate, replaceable files. The components and their licences are listed in THIRD-PARTY-NOTICES.txt, included with the installer. The corresponding Qt source code is provided on request to feedback@dhammaware.org for at least 3 years. The pinyin table and the Simplified-to-Traditional tables used for Chinese typing come from rime-pinyin-simp and OpenCC, under the Apache License 2.0."], ["Content and materials:", "Documents, articles and language resources on this website are licensed under Creative Commons BY-NC-ND 4.0: they may be shared for study and teaching, crediting www.dhammaware.org, unchanged and not for commercial use. Material quoted from other authors keeps its own licence and rights. This licence does not apply to the scriptures and translations published at Tàng kinh các (see section 1)."], ["Names and logos:", "DhammaWare, DhammaPāṭha, DhammaSadda, DhammaKey and Sampajañña are members of DhammaWare. These licences do not permit using these names or logos for other products, or in any way that suggests an official DhammaWare product."], ["Links to outside sources:", "The website links to outside sources (for example SuttaCentral and tipitaka.org). Those sites are responsible for their own content, privacy policies and terms."]]],
    ["5. Conditions of use", [["Dāna:", "The tools, applications and resources at www.dhammaware.org are offered for study, research and sharing the Dhamma, in the spirit of dāna. Card or payment details are not requested. Data is not used for advertising or marketing for commission and is not shared with third parties for financial gain."], ["No resale:", "DhammaWare software, source code or content may not be sold, rented out, redistributed for a fee, or bundled with any paid product or service, directly or indirectly, in any form."], ["As is:", "Software and resources are provided \"AS IS\", without warranty of any kind. To the extent permitted by law, the author and development team accept no legal liability for technical faults or problems arising from their use."]]],
    ["6. Contact and changes", [["General:", "contact@dhammaware.org"], ["Feedback, error reports, leaving the contributor programme, requests for Qt source code:", "feedback@dhammaware.org"], ["Security vulnerabilities:", "security@dhammaware.org"], ["Changes to this document:", "When the handling of information changes, this document is updated before the change takes effect. Each new version is published on this page with its version number and effective date."]]]
  ],
  foot:{tag:"Small, simple apps for people learning Pāli and its texts.", dana:"All software is released in the spirit of dāna."}
}
};
const MIN_OS = [["Windows","7 SP1"],["macOS","10.13"],["Linux","Ubuntu 14.04, CentOS 7"],["Android","5.0"],["iOS","15"]];
const PLATS = [["Windows",""],["macOS","2"],["Linux","2"],["iOS","5"],["Android","5"]];

/* ============ GIAO DIỆN (SKIN) ============ */
const SKINS = [
  ["auto", "linear-gradient(135deg,#F1E9D9 50%,#0B0A09 50%)", ""],
  ["light", "#F1E9D9", "light"],
  ["dark", "#0B0A09", "dark"],
  ["oled", "#000000", "dark"],
  ["dusk", "#1A1C30", "dark"],
  ["mangosteen", "#4B1E3F", "dark"],
  ["classic", "#E3CF9F", "light"]
];
let skin = "auto";
try { skin = localStorage.getItem("dw-skin") || "auto"; } catch(e){}
if(!SKINS.some(s => s[0] === skin)) skin = "auto";
function applySkin(){
  const root = document.documentElement, def = SKINS.find(s => s[0] === skin);
  if(skin === "auto"){ delete root.dataset.skin; delete root.dataset.mode; }
  else { root.dataset.skin = skin; root.dataset.mode = def[2]; }
}
function renderSkinMenu(){
  const btn = $("#skin-btn"), menu = $("#skin-menu");
  if(!btn) return;
  btn.innerHTML = MI.palette;
  btn.title = t.skinT; btn.setAttribute("aria-label", t.skinT);
  // (i) cạnh nhãn: dùng chung mã .pj-i (assets/info-tip.js)
  menu.innerHTML = `<div class="lbl skin-lbl">${esc(t.skinT)}<button type="button" class="pj-i" aria-label="${esc(t.skinInfoL)}" aria-expanded="false">i</button><span class="pj-tip" id="skin-tip" role="tooltip">${esc(t.skinInfo)}</span></div>` + SKINS.map(([k,sw]) =>
    `<button type="button" role="menuitemradio" data-skin="${k}" aria-checked="${k===skin}"><span class="sw" style="background:${sw}"></span>${esc(t.skins[k])}<span class="ck">${MI.check}</span></button>`).join("");
}
function toggleSkinMenu(open){
  const menu = $("#skin-menu"), btn = $("#skin-btn");
  const o = open == null ? menu.hidden : open;
  menu.hidden = !o; btn.setAttribute("aria-expanded", o);
}
document.addEventListener("click", e => {
  if(e.target.closest("#skin-btn")){ toggleSkinMenu(); return; }
  const b = e.target.closest("#skin-menu [data-skin]");
  if(b){ skin = b.dataset.skin; try{ localStorage.setItem("dw-skin", skin); }catch(err){} applySkin(); renderSkinMenu(); toggleSkinMenu(false); return; }
  if(!e.target.closest("#skin-menu")) toggleSkinMenu(false);
});
document.addEventListener("keydown", e => { if(e.key === "Escape") toggleSkinMenu(false); });
// "Bỏ qua tới nội dung": đưa tiêu điểm vào phần chính mà không đổi #hash (trang dùng #hash để điều hướng)
document.getElementById("skip")?.addEventListener("click", e => { e.preventDefault(); const m = $("#app"); if(m) m.focus(); });
applySkin();

/* ============ NGÔN NGỮ ============ */
const EXTRA_LANGS = {"zh-hant": "zh-Hant", "zh-hans": "zh-Hans", "th": "th", "si": "si", "my": "my", "km": "km", "lo": "lo"};
// Ngôn ngữ đã có đủ trang tĩnh (Giới thiệu, Hỏi đáp, Sampajañña); tiếng Beta khác mới có trang chủ, còn lại mở bản tiếng Anh
const hasPages = l => /^zh-/.test(l);
const PAGE_LANG = document.documentElement.dataset.lang || "";   // trang /zh-hant/, /zh-hans/
/* auto-lang:begin */
// Chưa tự chọn ngôn ngữ thì theo trình duyệt; ngôn ngữ chưa có trên trang thì tiếng Anh
function autoLang(){
  var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
  for (var i = 0; i < list.length; i++) {
    var t = String(list[i]).toLowerCase().replace(/_/g, "-"), p = t.split("-")[0];
    if (p === "vi") return p;
    // Người Việt hay để trình duyệt tiếng Anh: múi giờ Việt Nam thì mở tiếng Việt (nhận biết trên máy, không dùng IP)
    if (p === "en") return /^Asia\/(Ho_Chi_Minh|Saigon)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "vi" : "en";
    if (p === "zh") return /-hans\b/.test(t) ? "zh-hans" : /-(hant|tw|hk|mo)\b/.test(t) ? "zh-hant" : "zh-hans";
  }
  return "en";
}
/* auto-lang:end */
let lang = autoLang();
try { lang = localStorage.getItem("dw-lang") || lang; } catch(e){}
// ?lang=vi / ?lang=en (địa chỉ riêng cho từng ngôn ngữ, để máy tìm kiếm thấy cả hai bản)
try { const q = new URLSearchParams(location.search).get("lang"); if(q && T[q]) lang = q; } catch(e){}
// Đã chọn tiếng Hoa mà mở địa chỉ gốc thì đưa về trang chủ tiếng Hoa
if(EXTRA_LANGS[lang] && !PAGE_LANG && location.pathname === "/" && !location.search) location.replace(`/${lang}/${location.hash}`);
if(!T[lang]) lang = PAGE_LANG || EXTRA_LANGS[lang] ? "en" : "vi";
// Khi bản Windows đã đăng có gõ tiếng Hoa: các câu giới thiệu DhammaKey nêu thêm tiếng Hoa (Beta).
// Khối giữa hai mốc han được tools/build_dw_pages.mjs và tools/build_search.mjs đọc lại, chỉ giữ một bộ câu.
/* han:begin */
const HAN_SUBS = (() => {
  const vi = "tiếng Hoa (Phồn thể, Giản thể · Windows · Beta)", en = "Chinese (Traditional & Simplified · Windows · Beta)";
  return {
    vi:[["tiếng Việt, Pāli và Sanskrit", `tiếng Việt, ${vi}, Pāli và Sanskrit`], ["tiếng Việt, tiếng Pāli và Sanskrit", `tiếng Việt, ${vi}, tiếng Pāli và Sanskrit`],
        ["tiếng Việt (Telex, VNI, VIQR) và tiếng Pāli", `tiếng Việt (Telex, VNI, VIQR), ${vi}, tiếng Pāli`], ["tiếng Việt và Pāli", `tiếng Việt, ${vi}, Pāli`], ["Hàn, Trung, Nhật", "Hàn, Nhật"]],
    en:[["Vietnamese, Pāli and Sanskrit", `Vietnamese, ${en}, Pāli and Sanskrit`], ["Vietnamese and for Pāli", `Vietnamese, ${en}, Pāli`],
        ["Vietnamese and Pāli", `Vietnamese, ${en}, Pāli`], ["Korean, Chinese, Japanese", "Korean, Japanese"]]
  };
})();
const hanText = (s, l) => HAN_SUBS[l].reduce((x, [from, to]) => x.split(from).join(to), s);
/* han:end */
if (hanOut()) for (const l of ["vi","en"]) {
  const x = T[l], zh = s => hanText(s, l);
  x.pt.softLine = zh(x.pt.softLine); x.pt.dkD = zh(x.pt.dkD); x.dkShort = zh(x.dkShort); x.ab.dk.d = zh(x.ab.dk.d);
  x.introShort = x.introShort.map(zh); x.long[0] = zh(x.long[0]);
  const [at, more] = l === "vi" ? ["bảng Velthuis và phím tắt", "; gõ tiếng Hoa (Phồn thể, Giản thể) bằng pinyin trên Windows (Beta)"] : ["with the Velthuis table and shortcuts", "; typing Chinese (Traditional and Simplified) with pinyin on Windows (Beta)"];
  x.long[1] = x.long[1].replace(at, at + more);
  // Trang DhammaKey: tiếng Hoa sang cột "Đang có" (Beta), rời khỏi cột "Đang phát triển"
  x.nowLang = x.nowLang.concat(l === "vi" ? "<b>Tiếng Hoa</b> (Windows · Beta): gõ pinyin ra chữ Hán, Phồn thể hoặc Giản thể." : "<b>Chinese</b> (Windows · Beta): type pinyin to get Chinese characters, Traditional or Simplified.");
  x.devLang = x.devLang.map(s => s.replace("Tiếng Trung, tiếng Nhật", "Tiếng Nhật").replace("Chinese, Japanese,", "Japanese,"));
  // Bảng điều khiển gọn lại từ bản này: tên các mục và dòng “Có gì mới” đổi theo ứng dụng
  x.panelTitle = l === "vi" ? "Bảng điều khiển: 9 mục" : "Control panel: 9 sections";
  x.panelItems = l === "vi" ? ["Chung", "Tiếng Việt", "Tiếng Hoa (Beta)", "Pāli và Sanskrit", "Tự tắt gõ dấu", "Bộ gõ khác", "Giao diện", "Cập nhật", "Góp ý"]
    : ["General", "Vietnamese", "Chinese (Beta)", "Pāli and Sanskrit", "Auto-off diacritics", "Other keyboards", "Appearance", "Updates", "Feedback"];
  const fix = l === "vi" ? [["ghi ở phần “Kiểu gõ tiếng Việt” và trang “Phím tắt”", "ghi ở mục “Chung”"],
      ["chữ trong Bảng điều khiển to hơn (12pt), cửa sổ rộng hơn cho vừa.", "Bảng điều khiển gọn lại cho vừa màn hình, không phải cuộn; menu khay xếp thành từng nhóm."]]
    : [["named in the “Vietnamese typing” section and on the Shortcuts page", "named in the “General” section"],
      ["larger text in the control panel (12pt), with a wider window to fit.", "a more compact control panel that fits the screen without scrolling; the tray menu is arranged in groups."]];
  // Bản 0.4.1.24: thêm các mục mới lên đầu, bỏ dòng phím tắt cũ
  const news = l === "vi" ? [
    "Windows, Linux: Control + Shift + Cách đổi kiểu gõ theo vòng Việt → Pāli → Hoa (khi đã bật) → Anh; Control + ` bật hoặc tắt nhanh kiểu đang gõ.",
    "Bấm vào chỗ trống của Bảng điều khiển rồi kéo để di chuyển.",
    "Giao diện có thêm tiếng Hoa (Giản thể)."
  ] : [
    "Windows, Linux: Control + Shift + Space cycles Vietnamese → Pāli → Chinese (once turned on) → English; Control + ` turns the current mode on or off.",
    "Drag any empty area of the control panel to move it.",
    "The interface is now also available in Chinese (Simplified)."
  ];
  const oldShortcut = /^(Phím tắt Control|The shortcut Control)/;
  x.log = x.log.map(e => e.v === "cur" ? { ...e, items: news.concat(e.items.filter(i => !oldShortcut.test(i)).map(i => fix.reduce((y, [a, b]) => y.split(a).join(b), i))) } : e);
}
// Bản 0.4.1.25 (Windows) và 0.4.0.11 (Linux): gõ tắt, dấu câu, phím Shift cho tiếng Hoa; Bảng điều khiển gom lại.
const build25 = !!DK.version && verGe(DK.version, "0.4.1.25");
if (build25) for (const l of ["vi","en"]) {
  const x = T[l], vi = l === "vi";
  x.panelTitle = vi ? "Bảng điều khiển: 6 mục" : "Control panel: 6 sections";
  x.panelItems = vi ? ["Chung", "Ngôn ngữ & Bộ gõ", "Tự tắt gõ dấu", "Giao diện", "Cập nhật", "Góp ý"]
    : ["General", "Languages & input", "Auto-off diacritics", "Appearance", "Updates", "Feedback"];
  const move = s => s.split(vi ? "mục “Tiếng Hoa”" : "“Chinese” section").join(vi ? "mục “Ngôn ngữ & Bộ gõ”, phần Tiếng Hoa" : "“Languages & input” section, under Chinese");
  x.han = { ...x.han, linuxStart: move(x.han.linuxStart), log: move(x.han.log),
    steps: x.han.steps.map(move).concat(vi
      ? "Gõ tắt bằng âm đầu (nh ra 你好). Dấu câu được đổi sang dấu kiểu Trung; nhấn riêng {k:Shift} để đổi qua lại Trung và Anh."
      : "Type initials as a shortcut (nh gives 你好). Punctuation turns into Chinese marks; press {k:Shift} on its own to switch between Chinese and English.") };
  const news = vi ? [
    "Windows, Linux: tiếng Hoa (Beta) thêm gõ tắt bằng âm đầu, dấu câu kiểu Trung và phím Shift để đổi Trung / Anh.",
    "Giao diện theo hệ thống, sáng hoặc tối; thêm tiếng Miến, Thái, Hàn, Nhật và Hoa phồn thể (Beta).",
    "Lần đầu cài, ngôn ngữ giao diện theo máy; người nâng cấp vẫn giữ ngôn ngữ đang dùng.",
    "Bảng điều khiển gom các ngôn ngữ vào mục “Ngôn ngữ & Bộ gõ”; menu khay mỗi ngôn ngữ một dòng."
  ] : [
    "Windows, Linux: Chinese typing (Beta) adds initials shortcuts, Chinese punctuation and the Shift key to switch between Chinese and English.",
    "The interface can follow the system, light or dark, and adds Burmese, Thai, Korean, Japanese and Traditional Chinese (Beta).",
    "On a first install the interface language follows the computer; those upgrading keep the language already in use.",
    "The control panel gathers the languages under “Languages & input”; the tray menu has one line per language."
  ];
  x.log = x.log.map(e => e.v === "cur" ? { ...e, items: news.concat(e.items) } : e);
}
// Bản mới đổi phím tắt (xoay vòng kiểu gõ) và thêm tiếng Hoa cho Linux. Mỗi hệ chỉ đổi chữ khi bản của chính hệ ấy đã đăng.
const newBuild = (keys, min) => keys.some(k => { const b = (S.dhammakeyBuilds || {})[k]; return !!b && verGe(b.version, min); });
const winNew = hanOut();
const macNew = newBuild(["dhammakey-mac-x64","dhammakey-mac-arm64"], "0.4.1.46");
const linuxNew = newBuild(["dhammakey-linux-x64","dhammakey-linux-arm64"], "0.4.0.10");
// Thay đúng cụm chữ ở mọi chuỗi; bỏ qua nhật ký các bản đã phát hành
const swapText = (node, pairs) => typeof node === "string" ? pairs.reduce((s, [a, b]) => s.split(a).join(b), node)
  : Array.isArray(node) ? node.map(n => swapText(n, pairs))
  : node && node.constructor === Object ? Object.fromEntries(Object.entries(node).map(([k, v]) => [k, k === "log" ? v : swapText(v, pairs)])) : node;
for (const l of ["vi","en"]) {
  const vi = l === "vi", pairs = [];
  if (winNew) pairs.push(...(vi ? [
    ["Bấm trái để bật/tắt, bấm phải", "Bấm trái để sang kiểu gõ kế tiếp, bấm phải"],
    ["Bấm trái biểu tượng ở khay hệ thống để bật/tắt;", "Bấm trái biểu tượng ở khay hệ thống để sang kiểu gõ kế tiếp;"],
    ["tắt nhanh để gõ tiếng Anh.", "chuyển nhanh sang tiếng Anh, bấm lần nữa thì trở về kiểu vừa gõ."],
    ["Bấm trái vào biểu tượng để bật hoặc tắt.", "Bấm trái vào biểu tượng để sang kiểu gõ kế tiếp."],
    ["Muốn bật hoặc tắt gõ tiếng Việt: {C}+{SHIFT}+{k:Cách}. Bấm lần nữa để trở lại.", "Muốn chuyển sang tiếng Anh: {C}+{k:`}, bấm lần nữa để trở lại. Muốn đổi kiểu gõ: {C}+{SHIFT}+{k:Cách}."]
  ] : [
    ["Left-click to turn it on or off, right-click", "Left-click to move to the next typing mode, right-click"],
    ["Left-click the tray icon to turn DhammaKey on or off;", "Left-click the tray icon to move to the next typing mode;"],
    ["turns it off quickly for English.", "switches quickly to English; press it again to return to the mode you were using."],
    ["Left-click the icon to turn typing on or off.", "Left-click the icon to move to the next typing mode."],
    ["To turn Vietnamese typing on or off: {C}+{SHIFT}+{k:Space}. Press again to return.", "To switch to English: {C}+{k:`}, and press it again to return. To change the typing mode: {C}+{SHIFT}+{k:Space}."]
  ]));
  if (macNew) pairs.push(...(vi ? [
    ["Chuyển qua lại Việt ↔ Anh bằng Control + Shift + Cách.", "Đổi kiểu gõ theo vòng Việt → Pāli → Anh bằng Control + Shift + Cách."],
    ["Bật hoặc tắt gõ tiếng Việt bằng {C}+{SHIFT}+{k:Cách} (⌃ ⇧ Cách). Bàn phím Mỹ cũng dùng được {C}+{k:`}.", "Đổi kiểu gõ theo vòng Việt → Pāli → Anh bằng {C}+{SHIFT}+{k:Cách} (⌃ ⇧ Cách). Bàn phím Mỹ dùng {C}+{k:`} để chuyển nhanh giữa kiểu đang gõ và tiếng Anh."]
  ] : [
    ["Switch between Vietnamese and English with Control + Shift + Space.", "Control + Shift + Space moves through Vietnamese → Pāli → English."],
    ["Turn Vietnamese typing on or off with {C}+{SHIFT}+{k:Space} (⌃ ⇧ Space). On a US keyboard {C}+{k:`} also works.", "{C}+{SHIFT}+{k:Space} (⌃ ⇧ Space) moves through Vietnamese → Pāli → English. On a US keyboard {C}+{k:`} switches between the current mode and English."]
  ]));
  if (linuxNew) pairs.push(...(vi ? [
    ["Chuyển Việt ↔ Anh: Ctrl+Shift+Cách.", "Đổi kiểu gõ: Ctrl+Shift+Cách."],
    ["Bật hoặc tắt gõ tiếng Việt bằng {C}+{SHIFT}+{k:Cách}. {C}+{k:`} cũng được.", "{C}+{SHIFT}+{k:Cách} đổi kiểu gõ theo vòng Việt → Pāli → Hoa (khi đã bật) → Anh; {C}+{k:`} chuyển nhanh giữa kiểu đang gõ và tiếng Anh."],
    ["ngay trên máy Windows.", "ngay trên máy Windows hoặc Linux."]
  ] : [
    ["Switch Vietnamese ↔ English: Ctrl+Shift+Space.", "Change typing mode: Ctrl+Shift+Space."],
    ["Turn Vietnamese typing on or off with {C}+{SHIFT}+{k:Space}. {C}+{k:`} also works.", "{C}+{SHIFT}+{k:Space} moves through Vietnamese → Pāli → Chinese (once turned on) → English; {C}+{k:`} switches between the current mode and English."],
    ["on a Windows computer.", "on a Windows or Linux computer."]
  ]));
  if (linuxNew && winNew) pairs.push(["Windows · Beta", "Windows, Linux · Beta"],
    ...(vi ? [["trên Windows (Beta)", "trên Windows và Linux (Beta)"], ["(Windows)", "(Windows, Linux)"]]
      : [["on Windows (Beta)", "on Windows and Linux (Beta)"], ["(Windows)", "(Windows, Linux)"]]));
  T[l] = swapText(T[l], pairs);
  // Nhật ký không qua swapText: dòng tiếng Hoa của bản hiện hành thêm Linux
  if (linuxNew && winNew) T[l].han.log = T[l].han.log.replace(/^Windows:/, "Windows, Linux:");
  if (winNew) {
    const x = T[l], sp = `<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>${vi ? "Cách" : "Space"}</kbd> (macOS: <kbd>⌃</kbd> <kbd>⇧</kbd> <kbd>${vi ? "Cách" : "Space"}</kbd>)`;
    x.keysRows = [
      [`<b>${vi ? "Đổi kiểu gõ" : "Change typing mode"}</b>: ${sp}`, vi ? "xoay vòng Việt → Pāli → Hoa (khi đã bật) → Anh" : "Vietnamese → Pāli → Chinese (once turned on) → English", ""],
      [`<b>${vi ? "Bật / tắt nhanh" : "Quick on / off"}</b>: <kbd>Ctrl</kbd>+<kbd>\``+`</kbd>`, vi ? "kiểu đang gõ ↔ tiếng Anh" : "current mode ↔ English", ""]
    ].concat(x.keysRows.slice(1));
    x.trayItems = x.trayItems.map(i => i[0] === "H" ? ["han", "中", vi ? "Tiếng Hoa · Beta" : "Chinese · Beta", 1] : i);
    x.faq = x.faq.map(([q, a]) => /Việt và gõ tiếng Anh|Vietnamese and English typing/.test(q) ? [q, [vi
      ? "<kbd>Ctrl</kbd>+<kbd>`</kbd> (trên macOS là <kbd>⌃</kbd> <kbd>`</kbd>) chuyển giữa kiểu đang gõ và tiếng Anh. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Cách</kbd> đổi kiểu gõ theo vòng."
      : "<kbd>Ctrl</kbd>+<kbd>`</kbd> (on macOS <kbd>⌃</kbd> <kbd>`</kbd>) switches between the current mode and English. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Space</kbd> moves to the next typing mode.", ...a.slice(1)]] : [q, a]);
  }
}
let t = T[lang];
/* Chữ tiếng Hoa nằm ở assets/i18n/<mã>.json, chỉ tải ở trang /<mã>/; khoá còn thiếu thì lấy từ tiếng Anh. */
const mergeText = (base, over) => {
  if(over === undefined) return base;
  if(!base || typeof base !== "object" || Array.isArray(base) || typeof over !== "object") return over;
  return Object.fromEntries([...new Set([...Object.keys(base), ...Object.keys(over)])].map(k => [k, mergeText(base[k], over[k])]));
};
// Phần "gated" trong tệp chữ chỉ dùng khi bản ứng dụng tương ứng đã đăng (cùng điều kiện với tiếng Việt, tiếng Anh)
function gatedText(json){
  const on = {hanOut: winNew, macNew, linuxNew: linuxNew && winNew, build25};
  const out = Object.keys(on).reduce((x, k) => on[k] && json.gated && json.gated[k] ? mergeText(x, json.gated[k]) : x, json);
  // Nhật ký: mục của bản hiện hành có thể thay theo bản đã đăng (logCur)
  return out.logCur && out.log ? {...out, log: out.log.map(e => e.v === "cur" ? {...e, items: out.logCur} : e)} : out;
}
const homeUrl = () => EXTRA_LANGS[lang] ? `/${lang}/` : lang === "en" ? "/?lang=en" : "/";
function setLang(l, save){
  // save === false: ngôn ngữ tự nhận lúc mở trang, không ghi thành lựa chọn của người đọc
  if(save !== false && (T[l] || EXTRA_LANGS[l])) try{ localStorage.setItem("dw-lang", l); }catch(e){}
  // Tiếng Hoa có địa chỉ riêng: đổi sang hay đổi khỏi thì đi tới trang ấy
  if((EXTRA_LANGS[l] || PAGE_LANG) && l !== PAGE_LANG){ location.href = (EXTRA_LANGS[l] ? `/${l}/` : l === "en" ? "/?lang=en" : "/?lang=vi") + location.hash; return; }
  if(!T[l]) return;
  lang = l; t = T[l]; document.documentElement.lang = EXTRA_LANGS[l] || l;
  document.querySelectorAll(".langs-switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l));
  render();
}
document.querySelectorAll(".langs-switch button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
window.dwSetLang = setLang;   // assets/lang-menu.js

function detectOS(){
  const ua = navigator.userAgent || "";
  if(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iOS";
  if(/Android/.test(ua)) return "Android";
  if(/Windows/.test(ua)) return "Windows";
  if(/Mac OS X|Macintosh/.test(ua)) return "macOS";
  if(/Linux|X11/.test(ua)) return "Linux";
  return "";
}
const MY_OS = detectOS();
const guidePlat = () => ({Windows:"windows", macOS:"macos", Linux:"linux"})[MY_OS] || "windows";
// Chip của máy: "arm64" | "x64" | "" (không biết). Chrome/Edge có userAgentData; Safari trên Mac không nói chip nên
// đoán qua tên card đồ hoạ (Apple GPU = Apple Silicon). Firefox trên Windows luôn báo x64: coi là x64, có ghi "đoán".
function detectArchSync(){
  const ua = navigator.userAgent || "";
  if(/aarch64|arm64|ARM64/.test(ua)) return ["arm64", true];
  if(MY_OS === "macOS"){
    try{
      const c = document.createElement("canvas"), g = c.getContext("webgl") || c.getContext("experimental-webgl");
      const e = g && g.getExtension("WEBGL_debug_renderer_info");
      const r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
      if(/Apple (M\d|GPU)/i.test(r)) return ["arm64", false];
      if(/Intel|AMD|Radeon|NVIDIA|GeForce/i.test(r)) return ["x64", false];
    }catch(e){}
    return ["", false];
  }
  if(MY_OS === "Windows" || MY_OS === "Linux") return ["x64", false];
  return ["", false];
}
let MY_ARCH = detectArchSync();
if(navigator.userAgentData && navigator.userAgentData.getHighEntropyValues){
  navigator.userAgentData.getHighEntropyValues(["architecture","platform"]).then(v => {
    const a = String(v.architecture || "").toLowerCase();
    if(a === "arm") MY_ARCH = ["arm64", true]; else if(a === "x86") MY_ARCH = [MY_OS === "macOS" ? "x64" : "x64", true];
    const el = document.getElementById("dk-rec"); if(el) el.innerHTML = recWrap(recHtml());
    const sl = document.getElementById("sj-rec"); if(sl) sl.innerHTML = recWrap(sjRecHtml());
  }).catch(() => {});
}

/* ============ THÀNH PHẦN ============ */
const tag = (k, txt) => `<span class="tag ${k}">${esc(txt || t.st[k])}</span>`;
const li = arr => `<ul class="clean">${arr.map(x => `<li><span>${x}</span></li>`).join("")}</ul>`;
const dkVer = () => DK.version || "";
// Đường dẫn tải cố định theo ứng dụng và phiên bản: https://dhammaware.org/download/dhammakey/<phiên bản>/<tên tệp>
const dkUrl = () => DK.url || (DK.published && DK.version && DK.file ? `${S.downloadBase || "/download/"}dhammakey/${DK.version}/${DK.file}` : "");
function storeButton(){
  if(!S.storeUrl) return "";
  return `<a class="btn ghost" href="${esc(S.storeUrl)}" target="_blank" rel="noopener">${ICON.win} ${esc(t.dlStore)} <small>Windows 10/11</small></a>`;
}
function dlButton(big){
  const label = `${ICON.win} ${esc(t.dlWin)}`;
  if(dkUrl()) return `<a class="btn primary ${big?"big":""}" href="${esc(dkUrl())}" target="_blank" rel="noopener">${label}${dkVer() ? ` <small>${esc(dkVer())}</small>` : ""}</a>`;
  return `<span class="btn primary ${big?"big":""}" aria-disabled="true" title="${esc(t.dlSoon)}">${label} <small>· ${esc(t.dlSoon)}</small></span>`;
}
function lockup(cls){ return `<img class="only-light ${cls}" src="/logo.svg" alt="DhammaKey — Breaking barriers – typing beyond"><img class="only-dark ${cls}" src="/logo-dark.svg" alt="DhammaKey — Breaking barriers – typing beyond">`; }

/* ============ BẢN DHAMMAKEY CHO MÁY NGƯỜI DÙNG ============ */
const DK_ROWS = [["dhammakey","win",()=>ICON.win],["dhammakey-win-arm64","winarm",()=>ICON.win],
  ["dhammakey-mac-x64","macx",()=>ICON.mac],["dhammakey-mac-arm64","macarm",()=>ICON.mac],
  ["dhammakey-linux-x64","linx",()=>ICON.linux],["dhammakey-linux-arm64","linarm",()=>ICON.linux]];
function recKey(){
  const a = MY_ARCH[0];
  if(MY_OS === "Windows") return a === "arm64" ? "dhammakey-win-arm64" : "dhammakey";
  if(MY_OS === "macOS") return a === "arm64" ? "dhammakey-mac-arm64" : a === "x64" ? "dhammakey-mac-x64" : "?";
  if(MY_OS === "Linux") return a === "arm64" ? "dhammakey-linux-arm64" : "dhammakey-linux-x64";
  return "";
}
function dkBuild(k){
  const b = DKB()[k];
  if(b) return b;
  if(k === "dhammakey" && DK.file) return {version: DK.version, file: DK.file, url: dkUrl()};
  return null;
}
// Gợi ý bản cho máy người dùng: chỉ hiện khi khớp đúng một bản có sẵn; không khớp (điện thoại, chưa rõ chip, chưa có bản cho chip ấy)
// thì không hiện gì, danh sách đầy đủ vẫn nằm ngay bên dưới.
const recWrap = inner => inner ? `<h4 class="rec-h">${esc(t.pt.recT)}</h4><div class="btns">${inner}</div>` : "";
function recHtml(){
  const p = t.pt, k = recKey();
  if(!k || k === "?" || (S.macPaused && MY_OS === "macOS")) return "";
  const b = dkBuild(k), row = DK_ROWS.find(r => r[0] === k);
  if(!b) return "";
  const label = p.platSub[row[1]];
  const url = b.url || buildUrl(b);
  return `<a class="btn rec" href="${esc(url)}" target="_blank" rel="noopener">${row[2]()} ${esc(p.recFor)} ${esc(label)} <small>${esc(b.version)}</small></a>${MY_ARCH[1] === false && MY_OS !== "Linux" ? ` <span class="note">${esc(p.recGuess)}</span>` : ""}`;
}
// Bản Sampajañña cho máy người dùng: nhận dạng hệ điều hành và chip như DhammaKey (recKey), dùng chung MY_OS, MY_ARCH.
// Chỉ gợi ý bản có thật trong config.js (sampajannaBuilds); chưa có bản cho máy ấy thì không hiện gì, không gợi ý bản khác.
function sjRecHtml(){
  const p = t.pt, sj = p.sj, B = S.sampajannaBuilds || {}, a = MY_ARCH[0];
  if((MY_OS !== "Windows" && MY_OS !== "macOS") || (MY_OS === "macOS" && !a)) return "";
  const k = MY_OS === "Windows" ? (a === "arm64" ? "sampajanna-win-arm64" : "sampajanna-win-x64")
                                : (a === "arm64" ? "sampajanna-mac-arm64" : "sampajanna-mac-x64");
  const b = B[k];
  if(!b) return "";
  const sub = {"sampajanna-win-x64":"win", "sampajanna-win-arm64":"winarm", "sampajanna-mac-x64":"macx", "sampajanna-mac-arm64":"macarm"}[k];
  const ic = MY_OS === "Windows" ? ICON.win : ICON.mac;
  return `<a class="btn rec" href="${esc(buildUrl(b))}" target="_blank" rel="noopener">${ic} ${esc(sj.recFor)} ${esc(p.platSub[sub])} <small>${esc(b.version)}${b.beta ? ` · ${esc(p.betaL)}` : ""}</small></a>${MY_ARCH[1] === false ? ` <span class="note">${esc(p.recGuess)}</span>` : ""}`;
}
// Dòng giới thiệu gõ tiếng Hoa (nhãn Beta) ở trang Tải về
const hanNote = () => hanOut() ? `<p class="han-note">${tag("beta", "Beta")} <b>${esc(t.han.title.replace(" (Beta)", ""))}.</b> ${esc(t.han.line)} <a href="#usage-windows">${esc(t.han.how)} ›</a></p>` : "";
// Liên kết tải vài bản trước (config.js: dhammakeyPrevious, do publish_website.py ghi)
function prevVersions(id){
  const P = S.dhammakeyPrevious || {};
  const rows = DK_ROWS.flatMap(([k, pid, ic]) => (P[k] || []).map(b => [ic(), t.pt.platSub[pid], b, !!b.beta]));
  if(!rows.length) return "";
  return `<details class="sw-sha sw-prev" id="${id}"><summary>${esc(t.han.prevT)}</summary><p class="note">${esc(t.han.prevNote)}</p>${swRows(rows)}${swSha(rows, id + "-sha")}</details>`;
}
/* ============ CÁC TRANG ============ */
/* ============ TRANG CHỦ DHAMMAWARE (làm sạch 09/12/2026, Sư duyệt) ============
   Một cột, chữ là chính: mỗi sản phẩm xuất hiện đúng một chỗ.
   Thứ tự: tên và lời giới thiệu, ô tìm kiếm, DhammaPāṭha, DhammaSadda, phần mềm cho máy tính, nguyên tắc, dòng "đang xây dựng".
   Liên kết #dhammapatha, #apps mở trang chủ (cuộn tới đúng mục, xem SCROLL_TO); #software mở trang Tải về (vSoftware); #about chuyển sang trang Giới thiệu. */
const NK_LINK = {dn:"/dpt/#dn", mn:"/dpt/mn/", sn:"/dpt/sn/", an:"/dpt/an/", kn:"/dpt/kn/"};
// Nút (i) dùng chung: rê chuột hiện, chạm hoặc bấm thì ghim (xem joinTip); lời giải nằm cùng hàng để không tràn khỏi màn hình
function swRows(rows){
  const p = t.pt;
  const first = rows.findIndex(r => r[3]);
  const betaTip = i => i === first ? ` <button type="button" class="pj-i" aria-label="${esc(p.softLead)}" aria-expanded="false">i</button><span class="pj-tip" role="tooltip" hidden>${esc(p.softLead)}</span>` : "";
  return `<ul class="sw-list">${rows.map(([ic, label, b, beta], i) =>
    `<li><span class="sw-p">${ic} ${esc(label)}</span><span class="sw-v">${esc(b.version)}</span><span class="stt${beta ? " beta" : ""}">${esc(beta ? p.betaL : p.stable)}${betaTip(i)}</span><a class="btn ghost" href="${esc(b.url || buildUrl(b))}" target="_blank" rel="noopener">${esc(p.dlL)}<small>${esc(b.size || "")}</small></a></li>`).join("")}</ul>`;
}
function swSha(rows, id){
  const p = t.pt;
  return `<details class="sw-sha" id="${id}"><summary>${esc(p.shaT)}</summary><dl>${rows.map(([, label, b]) => `<dt>${esc(label)}</dt><dd class="sha">${esc(b.sha256)}</dd>`).join("")}</dl></details>`;
}
// Logo thật cỡ nhỏ của từng ứng dụng (bản chữ không khẩu hiệu, có bản sáng và tối); tên ứng dụng làm chữ thay thế
const APPLOGO = {tk:["Tipiṭaka","tipitaka-site-logo","tipitaka-site-logo-dark"], dpt:["DhammaPāṭha","dhammapatha-wordmark-static","dhammapatha-wordmark-dark-static"], sadda:["DhammaSadda","dhammasadda-wordmark-static","dhammasadda-wordmark-dark-static"], dk:["DhammaKey","dhammakey-wordmark","dhammakey-wordmark-dark"], sj:["Sampajañña","sampajanna-wordmark","sampajanna-wordmark-dark"]};
const appLogo = k => `<img class="alogo only-light" src="/assets/${APPLOGO[k][1]}.svg" alt="${APPLOGO[k][0]}"><img class="alogo only-dark" src="/assets/${APPLOGO[k][2]}.svg" alt="" aria-hidden="true">`;
// Hai thẻ phần mềm (DhammaKey, Sampajañña) dùng cho trang Tải về (#software); trang chủ chỉ có một dòng dẫn.
function softCards(){
  const p = t.pt;
  const dkRows = DK_ROWS.map(([k, id, ic]) => { const b = dkBuild(k); return b ? [ic(), p.platSub[id], b, isBeta(k, b)] : null; }).filter(Boolean);
  const SJ = S.sampajannaBuilds || {};
  const sjRows = [["sampajanna-win-x64","win",ICON.win],["sampajanna-win-arm64","winarm",ICON.win],["sampajanna-mac-x64","macx",ICON.mac],["sampajanna-mac-arm64","macarm",ICON.mac]]
    .map(([k, id, ic]) => SJ[k] ? [ic, p.platSub[id], SJ[k], !!SJ[k].beta] : null).filter(Boolean);
  return `
      <article class="sw" id="dk-dhammakey">
        <h3>${appLogo("dk")}</h3>
        <p>${esc(p.dkD)}</p>
        <div id="dk-rec">${recWrap(recHtml())}</div>
        ${swRows(dkRows)}${swSha(dkRows, "sha-dhammakey")}
        ${hanNote()}${prevVersions("prev-software")}
        <p class="plink"><a href="#dhammakey">${esc(p.dkPage)}</a> · <a href="#install-guide">${esc(t.instT)}</a> · <a href="#usage">${esc(p.useL)}</a></p>
      </article>
      ${sjRows.length ? `<article class="sw" id="dk-sampajanna">
        <h3>${appLogo("sj")}</h3>
        <p>${esc(p.sjD)}</p>
        <div id="sj-rec">${recWrap(sjRecHtml())}</div>
        ${swRows(sjRows)}${swSha(sjRows, "sha-sampajanna")}
        <p class="plink"><a href="${hasPages(lang) ? `/${lang}/sampajanna/` : lang === "en" ? "/en/sampajanna/" : "/sampajanna/"}">${esc(p.sjPage)}</a> · <a href="#install-guide">${esc(t.instT)}</a></p>
      </article>` : ""}`;
}
function vSoftware(){
  const p = t.pt;
  return `<section class="portal home sw-page">
    <h1 class="sw-h1">${esc(t.nav.download)}</h1>
    ${softCards()}
    <p class="plink sw-back"><a href="${homeUrl()}">‹ ${esc(t.nav.home)}</a></p>
  </section>`;
}
function vPortal(){
  const p = t.pt;
  const sadHref = lang !== "vi" ? "/en/sadda/" : "/sadda/";
  const vnOnly = lang === "vi";
  const calHref = lang === "vi" ? "/calendar/" : hasPages(lang) ? `/${lang}/calendar/` : "/en/calendar/";
  return `
  <section class="portal home">
    <h1 class="dw-lock"><img class="dw-big only-light" src="/assets/dhammaware-emblem.svg" alt=""><img class="dw-big only-dark" src="/assets/dhammaware-emblem-dark.svg" alt=""><img class="dw-wm only-light" src="/assets/dhammaware-wordmark.svg" alt=""><img class="dw-wm only-dark" src="/assets/dhammaware-wordmark-dark.svg" alt=""><span class="sr-only">DhammaWare</span></h1>
    <p class="plead">${esc(p.lead)}</p>
    <div class="hrow hsearch"><button type="button" class="btn ghost" data-dw-search data-ph-short="${esc(p.searchBtnS)}">${MI.search}<span>${esc(p.searchBtn)}</span></button></div>

    <div class="grid tier">
      <section class="card tc tc-wide" id="s-tk">
        <h2 class="tkh">${appLogo("tk")}</h2>
        <p class="tkt">${esc(p.tkT)}</p>${p.tkS?`<p class="tks">${esc(p.tkS)}</p>`:""}
        <p>${esc(p.tkD)}</p>
        <p class="plink"><a href="${TK_HOME()}" target="_blank" rel="noopener">${esc(p.tkGo)} ›</a></p>
      </section>

      <section class="card tc" id="s-dpt">
        <h2>${appLogo("dpt")}</h2>
        <p>${esc(p.dptD)}</p>
        <p class="plink"><a href="${NAV_HREF("dpt")}">${esc(p.readDpt)} ›</a></p>
      </section>

      <section class="card tc" id="s-sadda">
        <h2>${appLogo("sadda")}</h2>
        <p>${esc(p.saddaD)}</p>
        <a class="wod" id="wod" href="${sadHref}" hidden></a>
        <p class="plink"><a href="${sadHref}">${esc(p.saddaAll)} ›</a></p>
      </section>

      <section class="card tc tc-wide" id="s-cal">
        <h2 class="calh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3a9 9 0 1 0 10 10.5A7.5 7.5 0 0 1 11 3z"/><circle cx="18" cy="6" r="3"/></svg><span>Dhamma<b>Calendar</b></span></h2>
        <p class="tkt">${esc(p.calT)}</p>
        <p>${esc(p.calD)}</p>
        <p class="plink"><a href="${calHref}">${esc(p.calGo)} ›</a></p>
      </section>
    </div>

  </section>`;
}


/* ============ CỠ CHỮ VÀ PHÔNG CHỮ (cho người mắt kém; mặc định chữ nhỏ) ============ */
const ZOOMS = [1, 1.12, 1.25, 1.4];
let zoomI = 0, font = "serif";
try { zoomI = Math.min(ZOOMS.length-1, Math.max(0, +localStorage.getItem("dw-zoom") || 0)); font = localStorage.getItem("dw-font") || "serif"; } catch(e){}
if(!["serif","sans","system"].includes(font)) font = "serif";
function applyRead(){ const r = document.documentElement; r.style.setProperty("--z", ZOOMS[zoomI]); r.dataset.font = font; }
function renderReadMenu(){
  const btn = $("#read-btn"), menu = $("#read-menu");
  if(!btn) return;
  btn.title = t.pt.readT; btn.setAttribute("aria-label", t.pt.readT);
  menu.innerHTML = `<div class="lbl">${esc(t.pt.sizeT)}</div>
    <div class="seg"><button type="button" data-z="-" aria-label="A−" ${zoomI===0?"disabled":""}>A−</button><span class="cur">${esc(t.pt.sizes[zoomI])}</span><button type="button" data-z="+" aria-label="A+" ${zoomI===ZOOMS.length-1?"disabled":""}>A+</button></div>
    <div class="lbl">${esc(t.pt.fontT)}</div>
    ${Object.entries(t.pt.fonts).map(([k,n]) => `<button type="button" class="fopt f-${k}" data-font="${k}" aria-pressed="${k===font}">${esc(n)}<span class="ck">${MI.check}</span></button>`).join("")}`;
}
document.addEventListener("click", e => {
  const menu = $("#read-menu"); if(!menu) return;
  if(e.target.closest("#read-btn")){ menu.hidden = !menu.hidden; $("#read-btn").setAttribute("aria-expanded", !menu.hidden); return; }
  const z = e.target.closest("#read-menu [data-z]"), f = e.target.closest("#read-menu [data-font]");
  if(z){ const v = z.dataset.z; zoomI = v==="-" ? Math.max(0, zoomI-1) : v==="+" ? Math.min(ZOOMS.length-1, zoomI+1) : +v; }
  if(f) font = f.dataset.font;
  if(z || f){ try{ localStorage.setItem("dw-zoom", zoomI); localStorage.setItem("dw-font", font); }catch(err){} applyRead(); renderReadMenu(); return; }
  if(!e.target.closest("#read-menu")) menu.hidden = true;
});
document.addEventListener("keydown", e => { if(e.key === "Escape" && $("#read-menu")) $("#read-menu").hidden = true; });
applyRead();

function vHome(){
  return `
  <div class="hero">
    <div>
      <h1>${lockup("lockup")}</h1>
      <div class="intro">${t.introShort.map(p => `<p>${esc(p)}</p>`).join("")}</div>
      <div class="btns">${dlButton(true)}<a class="btn ghost" href="#dhammakey">${esc(t.seeFeatures)} ${ICON.arrow}</a></div>
      <p class="meta">${esc(t.heroMeta)}</p>
    </div>
    <div class="demo" aria-label="${esc(t.demoLabel)}">
      <div class="demo-top"><span>${esc(t.demoLabel)}</span><img src="/assets/tray/tray-V.svg" alt=""></div>
      <p class="demo-text">${t.demoText}<span class="caret"></span></p>
      <div class="demo-keys"><span>${esc(t.demoKeys)}</span><span><kbd>${lang==="vi"?"Alt phải":"Right Alt"}</kbd>+<kbd>a</kbd> → ā</span><span><kbd>${lang==="vi"?"Alt phải":"Right Alt"}</kbd>+<kbd>m</kbd> → ṃ</span></div>
    </div>
  </div>
  <section>
    <div class="sec-head"><h2>${esc(t.homeProducts)}</h2></div>
    <div class="grid g2">
      <a class="card" href="#dhammakey"><span>${lockup("app-logo")}</span><p>${esc(t.dkShort)}</p><div class="tags">${tag("ok")}</div></a>
      <a class="card" href="#dhammapatha"><span><img class="only-light app-logo" src="/assets/dhammapatha-logo.svg" alt="DhammaPāṭha"><img class="only-dark app-logo" src="/assets/dhammapatha-logo-dark.svg" alt="DhammaPāṭha"></span><p>${esc(t.dpt.short)}</p><div class="tags">${tag("dev")}</div></a>
    </div>
  </section>
  <section>
    <div class="sec-head"><h2>${esc(t.highlights)}</h2></div>
    <div class="grid g2">
      <a class="card" href="#dhammakey">${tag("ok")}<h3>${esc(t.hlVP[0])}</h3><p>${esc(t.hlVP[1])}</p></a>
      <a class="card" href="#dhammakey">${tag("ok")}<h3>${esc(t.hlPW[0])}</h3><p>${esc(t.hlPW[1])}</p></a>
    </div>
  </section>
  <section>
    <div class="sec-head"><h2>${esc(t.homeStore)}</h2></div>
    <p class="lead" style="margin:-8px 0 18px">${esc(t.homeStoreLead)}</p>
    <div class="grid g3">${t.tiles.map(([k,n,d,c]) => `<a class="card" href="#${ROUTE_OF[k]}"><h3>${esc(n)}</h3><p>${esc(d)}</p><span class="go">${esc(c)} →</span></a>`).join("")}</div>
  </section>`;
}

function prodHead(cur){
  return `
  <div class="prod-head">
    <h1 class="sr-only">DhammaKey</h1>
    ${lockup("prod-logo")}
    <p class="prod-tag">${esc(t.prodTag)}</p>
  </div>
  <nav class="subnav" aria-label="DhammaKey">${Object.entries(t.sub).map(([k,v]) => `<a href="#${k}" ${k===cur?'aria-current="page"':''}>${MI[k]||""}${esc(v)}</a>`).join("")}</nav>`;
}

const SHOT_ORDER = ["sang-giao-dien","sang-cap-nhat","sang-kieu-go","sang-pali","sang-tu-tat-go-dau","toi-kieu-go","toi-pali"];
/* Ảnh Bảng điều khiển bản mới: chỉ thay khi bản Windows có gõ tiếng Hoa đã đăng */
const galleryShots = () => hanOut()
  ? [["panel-chinese", t.shotAltsNew[0], "shot wide"], ["tray-menu-chinese", t.shotAltsNew[1], "shot"]]
  : SHOT_ORDER.map((f,i) => [f, t.shotAlts[i], "shot"]);
function vOverview(){
  const keys = `<div class="tbl"><table class="keys"><thead><tr><th>${esc(t.keysHead[0])}</th><th>${esc(t.keysHead[1])}</th></tr></thead><tbody>${
    t.keysRows.map(([k,o,s]) => `<tr><td>${k}${s ? ` ${tag("plan", t.soonShort)}` : ""}</td><td class="out">${esc(o)}</td></tr>`).join("")}</tbody></table></div>`;
  return prodHead("dhammakey") + `
  <section style="padding-top:20px">
    <div style="display:flex;flex-direction:column;gap:12px;max-width:72ch">${t.long.map(p => `<p class="lead" style="color:var(--ink)">${esc(p)}</p>`).join("")}</div>
    <p class="quote" style="margin-top:22px">“${esc(t.philosophy)}”</p>
  </section>

  <section>
    <div class="block">
      <div>${tag("ok")}<h3>${esc(t.vpTitle)}</h3><p>${esc(t.vpText)}</p></div>
      ${keys}
    </div>
  </section>

  <section style="padding-top:0">
    <div class="block shield">
      <div>${tag("ok")}<h3>${esc(t.pwTitle)}</h3><p>${esc(t.pwText)}</p></div>
      <div class="pw-demo">${t.pwFields.map(([l,v,s]) => `<div class="field">${esc(l)}<div class="box"><span>${esc(v)}</span><em>${esc(s)}</em></div></div>`).join("")}</div>
    </div>
  </section>

  <section>
    <div class="sec-head"><h2>${esc(t.shotsTitle)}</h2></div>
    <div class="shots">${galleryShots().map(([f,alt,cls]) => `<figure class="${cls}"><img src="/assets/screens/${f}.png" alt="${esc(alt)}" loading="lazy"></figure>`).join("")}</div>
  </section>
  <section>
    <div class="sec-head"><h2>${esc(t.hasNow)}</h2>${tag("ok")}</div>
    <div class="grid g3">
      <div class="card"><h3>${esc(t.colLang)}</h3>${li(t.nowLang)}</div>
      <div class="card"><h3>${esc(t.colPlat)}</h3>${li(t.nowPlat)}</div>
      <div class="card"><h3>${esc(t.colFeat)}</h3>${li(t.nowFeat.map(esc))}</div>
    </div>
  </section>

  <section style="padding-top:0">
    <div class="sec-head"><h2>${esc(t.inDev)}</h2>${tag("dev")}</div>
    <div class="grid g3">
      <div class="card"><h3>${esc(t.colLang)}</h3>${li(t.devLang.map(esc))}</div>
      <div class="card"><h3>${esc(t.colPlat)}</h3>${li(t.devPlat.map(esc))}</div>
      <div class="card"><h3>${esc(t.colFeat)}</h3>${li(t.devFeat.map(esc))}</div>
    </div>
  </section>

  <section style="padding-top:0">
    <div class="sec-head"><h2>${esc(t.trayTitle)}</h2></div>
    <p class="lead" style="margin:-8px 0 16px">${esc(t.trayText)}</p>
    <div class="tray">${t.trayItems.map(([f,n,l,on]) => `<figure class="${on?"":"later"} ${f==="V-conflict"?"warn":""}"><img src="/assets/tray/tray-${f}.svg" alt=""><span class="nat">${esc(n)}</span><figcaption>${esc(l)}${on?"":`<br><small>${esc(t.soonShort)}</small>`}</figcaption></figure>`).join("")}</div>
  </section>

  <section style="padding-top:0">
    <div class="sec-head"><h2>${esc(t.panelTitle)}</h2></div>
    <div class="panel-list">${t.panelItems.map(x => `<span>${esc(x)}</span>`).join("")}</div>
  </section>

  <section style="padding-top:0">
    <div class="grid g2">
      <div class="card"><h3>${esc(t.missionT)}</h3><p>${esc(t.mission)}</p></div>
      <div class="card"><h3>${esc(t.freeT)}</h3><p>${esc(t.free)}</p><div style="margin-top:10px">${dlButton(false)}</div></div>
    </div>
  </section>`;
}

// Mọi bản đã đăng theo nền tảng và chip (config.js dhammakeyBuilds, khoá giống update/latest.json;
// tools/release/publish_website.py ghi cùng lúc, nên nút tải và kênh cập nhật luôn khớp nhau).
// macPaused (config.js): ẩn bản macOS khi đang chờ bản ký số; dữ liệu và latest.json giữ nguyên.
const DKB = () => { const b = S.dhammakeyBuilds || {}; if(!S.macPaused) return b;
  const o = {}; for(const k in b) if(!/^dhammakey-mac-/.test(k)) o[k] = b[k]; return o; };
// Bản đang là Beta? Lấy từ cờ "beta" công cụ đăng bản ghi trong config.js; thiếu cờ thì coi mọi bản trừ Windows x64 là Beta.
const isBeta = (key, b) => b && typeof b.beta === "boolean" ? b.beta : key !== "dhammakey";
const buildUrl = b => `${S.downloadBase || "/download/"}${/^Sampajanna-/.test(b.file) ? "sampajanna" : "dhammakey"}/${b.version}/${b.file}`;
function buildFacts(b, req){
  return `<dl class="facts">
    <dt>${esc(t.fVersion)}</dt><dd>${esc(b.version)}</dd>
    <dt>${esc(t.fDate)}</dt><dd>${esc(b.released || t.tbd)}</dd>
    <dt>${esc(t.fFile)}</dt><dd>${esc(b.file)}</dd>
    <dt>${esc(t.fSize)}</dt><dd>${esc(b.size || t.tbd)}</dd>
    ${req ? `<dt>${esc(t.fReq)}</dt><dd>${esc(req)}</dd>` : ""}
    <dt>${esc(t.fSha)}</dt><dd class="sha">${esc(b.sha256)}</dd>
  </dl>`;
}
function buildBtn(b, label, icon, primary){
  return `<a class="btn ${primary ? "primary big" : "ghost"}" href="${esc(buildUrl(b))}" target="_blank" rel="noopener">${icon} ${esc(label)} <small>${esc(b.version)}</small></a>`;
}
function macCard(){
  const x = DKB()["dhammakey-mac-x64"], a = DKB()["dhammakey-mac-arm64"];
  if(!x && !a) return "";
  const parts = [[x, t.dlMacIntel], [a, t.dlMacArm]].filter(p => p[0]);
  return `<div class="dl-card">
    <h2>${ICON.mac} macOS ${(isBeta("dhammakey-mac-x64", x) || isBeta("dhammakey-mac-arm64", a)) ? tag("beta", t.macTest) : tag("ok")}</h2>
    ${parts.map(([b, l], i) => `<h3 style="font-size:1rem;margin:14px 0 4px">${esc(l)}</h3>${buildFacts(b, i === 0 ? t.reqMac : "")}<div class="btns">${buildBtn(b, t.dlFor, ICON.mac, MY_OS === "macOS")}</div>`).join("")}
    <p class="note" style="margin-top:14px">${esc(t.macNote)}</p>
    <p class="dl-links"><a href="#install-guide">${esc(t.instLink)} →</a><a href="#usage-macos">${esc(t.useLink)} →</a></p>
  </div>`;
}
function linuxCard(){
  const x = DKB()["dhammakey-linux-x64"], a = DKB()["dhammakey-linux-arm64"];
  if(!x && !a) return "";
  const parts = [[x, t.dlLinuxX64], [a, t.dlLinuxArm]].filter(p => p[0]);
  return `<div class="dl-card">
    <h2>${ICON.linux || ""} Linux ${(isBeta("dhammakey-linux-x64", x) || isBeta("dhammakey-linux-arm64", a)) ? tag("beta", t.macTest) : tag("ok")}</h2>
    ${parts.map(([b, l], i) => `<h3 style="font-size:1rem;margin:14px 0 4px">${esc(l)}</h3>${buildFacts(b, i === 0 ? t.reqLinux : "")}<div class="btns">${buildBtn(b, t.dlFor, ICON.linux || "", MY_OS === "Linux")}</div>`).join("")}
    <p class="note" style="margin-top:14px">${esc(t.linuxNote)}</p>
    <p class="dl-links"><a href="#install-guide">${esc(t.instLink)} →</a><a href="#usage-linux">${esc(t.useLink)} →</a></p>
  </div>`;
}
function winArmBlock(){
  const b = DKB()["dhammakey-win-arm64"];
  if(!b) return "";
  return `<h3 style="font-size:1rem;margin:18px 0 4px">${esc(t.dlWinArm)} · Beta</h3>${buildFacts(b, "Windows 11")}<div class="btns">${buildBtn(b, t.dlFor, ICON.win, false)}</div>`;
}

function vDownload(){
  return prodHead("download") + `
  <section style="padding-top:20px">
    <p class="lead" style="margin-bottom:18px">${esc(t.dlLead)}</p>
    <p class="plink"><a href="/zh-hans/dhammakey/" lang="zh-Hans">中文说明 ›</a></p>
    <div class="dl-main">
      <div class="dl-card">
        <h2>${ICON.win} Windows ${tag("ok")}</h2>
        ${DKB()["dhammakey-win-arm64"] ? `<h3 style="font-size:1rem;margin:14px 0 4px">${esc(t.dlWinX64)}</h3>` : ""}
        <dl class="facts">
          <dt>${esc(t.fVersion)}</dt><dd>${esc(dkVer() || t.tbd)}</dd>
          <dt>${esc(t.fDate)}</dt><dd>${esc(DK.released || t.tbd)}</dd>
          <dt>${esc(t.fFile)}</dt><dd>${esc(DK.file || t.tbd)}</dd>
          <dt>${esc(t.fSize)}</dt><dd>${esc(DK.size || t.tbd)}</dd>
          <dt>${esc(t.fReq)}</dt><dd>${esc(t.reqWin)}</dd>
          ${DK.sha256 ? `<dt>${esc(t.fSha)}</dt><dd class="sha">${esc(DK.sha256)}</dd>` : ""}
          ${DL_TOTAL != null ? `<dt>${esc(t.fDl)}</dt><dd>${fmtN(DL_TOTAL)}</dd>` : ""}
        </dl>
        <div class="btns">${storeButton()}${dlButton(true)}</div>
        <p class="dl-links"><a href="#install-guide">${esc(t.instLink)} →</a><a href="#usage-windows">${esc(t.useLink)} →</a>${S.virustotal ? `<a href="${esc(S.virustotal)}" target="_blank" rel="noopener">${esc(t.vtLink)} ↗</a>` : ""}</p>
        ${S.storeUrl ? `<p class="note" style="margin-top:10px">${esc(t.dlDirect)}</p>` : ""}
        ${winArmBlock()}
        ${hanNote()}
        <p class="note" style="margin-top:14px">${esc(t.dlNote040)}</p>
      </div>
      ${macCard()}
      ${linuxCard()}
      ${prevVersions("prev-download") ? `<div class="dl-card">${prevVersions("prev-download")}</div>` : ""}
      <div class="dl-card">
        <h2 style="font-size:1.1rem">${esc(t.otherPlat)}</h2>
        <div class="plat-list" style="margin-top:8px">${PLATS.filter(p => p[1] && !(p[0] === "macOS" && macCard()) && !(p[0] === "Linux" && linuxCard())).map(([p,g]) => {
          const m = MIN_OS.find(x => x[0] === p);
          return `<div class="plat"><div><b>${esc(p)}</b>${p===MY_OS?` <small style="display:inline;color:var(--mauve)">· ${esc(t.thisPc)}</small>`:""}<small>${esc(t.stage)} ${g} · ${esc(m[1])}+</small></div>${tag("dev", t.platSoon)}</div>`;
        }).join("")}</div>
      </div>
    </div>
    <p class="note" style="margin-top:18px">${esc(t.updNote)}</p>
  </section>`;
}

// Phần hướng dẫn cài macOS (ẩn khi macPaused)
function macGuide(){
  return `
    ${t.instMacIntro.map(p => `<p>${esc(p)}</p>`).join("")}
    <div class="sac-list"><div class="sac-row care"><span class="sac-sym">${MI.sacCare}</span><p class="note" style="margin:0">${esc(t.instMacKey)}</p></div></div>
    ${sh("h3","gSteps",t.instMacStepsT)}
    <ol class="steps">${t.instMacSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
    ${sh("h3","gTerm",t.instMacLineT)}
    <p>${esc(t.instMacLine)}</p><pre class="cmd">curl -fsSL https://dhammaware.org/install-mac.sh | bash</pre>
    <p>${esc(t.instMacCheck)}</p><pre class="cmd">shasum -a 256</pre>
    <p>${esc(t.instMacUpd)}</p>
  `;
}
// Mỗi hệ điều hành một ngăn, chọn đúng thì bung ra (Sư dặn 06/12/2026); ngăn của máy đang dùng mở sẵn
function osPane(id, os, ic, title, body, open){
  return `<details class="os-pane" name="os" id="${id}"${open ? " open" : ""}><summary><span class="sac-sym">${MI[ic]}</span><span class="os-t">${esc(title)}${os === MY_OS ? ` <small class="os-me">· ${esc(t.thisPc)}</small>` : ""}</span></summary><div class="os-body">${body}</div></details>`;
}
function sjInstall(){
  const g = t.pt.sj.ig, B = S.sampajannaBuilds || {};
  if(!B["sampajanna-win-x64"] && !B["sampajanna-mac-x64"]) return "";
  const list = a => `<ol class="steps">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
  const win = `${list(g.win)}<p>${esc(g.hash)}</p><pre class="cmd">${esc(g.hashWin)}</pre>`;
  const mac = `${list(g.mac)}<p>${esc(g.hash)}</p><pre class="cmd">${esc(g.hashMac)}</pre>`;
  return `<h2 class="sh" id="cai-sampajanna" style="margin-top:28px">${esc(g.h)} ${tag("beta", "Beta")}</h2><p>${esc(g.intro)}</p>
    <div class="os-list">${osPane("sj-cai-windows", "Windows", "gWin", g.winT, win, false)}${osPane("sj-cai-macos", "macOS", "gMac", g.macT, mac, false)}</div>`;
}
function vInstall(){
  const file = DK.file || "DhammaKey-Setup-x.y.z.exe";
  const hasLinux = !!linuxCard();
  const open = (MY_OS === "macOS" ? "macOS" : MY_OS === "Linux" && hasLinux ? "Linux" : "Windows");
  const win = `
    ${t.instIntro.map(p => `<p>${esc(p)}</p>`).join("")}
    ${sh("h3","gSteps",t.instStepsT)}
    <ol class="steps">${t.instSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
    <p>${esc(t.instWinArm)}</p>
    ${sh("h3","sacWhat",t.instSacT,"smart-app-control")}
    <div class="sac-list">${t.instSac.map((p, k) => `<div class="sac-row${k === 3 ? " care" : ""}"><span class="sac-sym">${MI[["sacWhat","sacCheck","sacOff","sacCare"][k]] || ""}</span><p>${esc(p)}</p></div>`).join("")}</div>
    <p><a href="${lang !== "vi" ? "/en" : ""}/install-guide/steps/">${esc(t.instSacStep)} →</a></p>
    <p><a href="#usage-windows">${esc(t.useLink)} →</a></p>
    ${sh("h3","gHash",t.instCheckT)}
    <ol class="steps">
      <li>${esc(t.instCheck[0])}</li>
      <li>${esc(t.instCheck[1])}<pre class="cmd">certutil -hashfile ${esc(file)} SHA256</pre></li>
      <li>${esc(t.instCheck[2])}</li>
    </ol>`;
  const mac = S.macPaused ? `<p>${esc(t.pt.recMacWait)}</p>` : macGuide();
  const lin = hasLinux ? `
    <p>${esc(t.instLinuxIntro)}</p>
    <ol class="steps">${t.instLinuxSteps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    <pre class="cmd">tar -xzf ${esc((DKB()["dhammakey-linux-x64"] || DKB()["dhammakey-linux-arm64"]).file)}\ncd DhammaKey &amp;&amp; bash install.sh</pre>
    <p>${esc(t.instLinuxRm)}</p>` : "";
  return prodHead("download") + `
  <section class="terms" style="padding-top:20px">
    <h1>${esc(t.instT)}</h1>
    <p class="note">${esc(t.instPick)}</p>
    <div class="os-list">
      ${osPane("cai-windows", "Windows", "gWin", t.instWinT, win, open === "Windows")}
      ${osPane("cai-macos", "macOS", "gMac", S.macPaused ? "macOS" : t.instMacT, mac, open === "macOS")}
      ${hasLinux ? osPane("cai-linux", "Linux", "gLinux", t.instLinuxT, lin, open === "Linux") : ""}
    </div>
    <div class="sac-list"><div class="sac-row care"><span class="sac-sym">${MI.sacCare}</span><p class="note" style="margin:0">${esc(t.instSafe)}</p></div></div>
    ${sjInstall()}
    ${sh("h2","gSign",t.instWhyT)}
    ${t.instWhy.map(p => `<p>${esc(p)}</p>`).join("")}
    <p style="margin-top:18px"><a href="#download">← ${esc(t.sub["download"])}</a></p>
  </section>`;
}

function vLog(){
  return prodHead("whats-new") + `
  <section style="padding-top:20px">
    <p class="lead" style="margin-bottom:18px">${esc(t.logLead)}</p>
    <div class="log">${t.log.map(e => {
      const isCur = e.v === "cur";
      const v = isCur ? (dkVer() || "—") : e.v;
      const items = isCur && hanOut() ? [t.han.log, ...e.items] : e.items;
      return `<article><h3>${esc(v)} ${isCur ? tag("ok", t.st.current) : ""}${isCur && DK.released ? `<span class="note">${esc(DK.released)}</span>` : ""}</h3>
        ${e.t ? `<p class="note" style="margin-top:6px;font-size:.93rem">${esc(e.t)}</p>` : ""}
        ${items.length ? li(items.map(esc)) : ""}</article>`;
    }).join("")}</div>
  </section>`;
}

/* Lộ trình tự cập nhật: trạng thái từng mục lấy từ các bản ĐÃ ĐĂNG (config.js: dhammakey, dhammakeyBuilds), không gõ tay.
   Mỗi mục có điều kiện [các khoá bản, phiên bản tối thiểu]; đủ điều kiện thì "Đang có" (xanh), riêng macOS/Linux là Beta (cam).
   Chưa đủ thì để trống. Thêm tính năng mới: thêm một dòng vào list (VI và EN) và một điều kiện vào ROAD_REQ cùng vị trí. */
const WIN = ["dhammakey"], MAC = ["dhammakey-mac-x64","dhammakey-mac-arm64"], LIN = ["dhammakey-linux-x64","dhammakey-linux-arm64"];
const ROAD_REQ = {
  "1": [[WIN,"0.2"],[WIN,"0.4.0"],[WIN,"0.3.29"],[WIN,"0.3.20"],[WIN,"0.4.1"],[WIN,"0.5.0"]],
  "2": [[MAC,"0.4.1"],[LIN,"0.4.0"]],
  "4": [[WIN,HAN_FIRST,"beta"],[WIN,"99"],[WIN,"99"]]
};
// Giai đoạn đã có bản dùng được nhưng chưa xong hết: nhãn nói rõ mức đã có (Sư dặn 30/12/2026), thay chữ "Đang làm".
const ROAD_LABEL = {"1":["avail","ok"], "2":["betaAvail","beta"], "4":["partial","beta"]};
function verGe(a, b){
  const x = String(a).split(".").map(n => parseInt(n,10) || 0), y = String(b).split(".").map(n => parseInt(n,10) || 0);
  for(let i = 0; i < Math.max(x.length, y.length); i++){ const d = (x[i]||0) - (y[i]||0); if(d) return d > 0; }
  return true;
}
function reqState([keys, min, state]){   // state: "beta" cho tính năng còn đang thử trên bản đã chính thức

  const B = DKB();
  for(const k of keys){
    const b = B[k] || (k === "dhammakey" && DK.version ? {version: DK.version} : null);
    if(b && verGe(b.version, min)) return state || (isBeta(k, b) ? "beta" : "done");
  }
  return "";
}
function vRoad(){
  const sKey = {done:"ok", doing:"dev", soon:"plan"};
  const roadTag = r => {
    const [word, style] = (r.s === "doing" && ROAD_LABEL[r.g]) || [r.s, sKey[r.s]];
    return tag(style, t.st[word]);
  };
  const road = t.road.map(r => {
    const rq = ROAD_REQ[r.g];
    if(!rq || !r.list) return r;
    const st = rq.map(reqState), have = st.filter(Boolean).length;
    return Object.assign({}, r, {st, s: st.every(x => x === "done") ? "done" : have ? "doing" : "soon"});
  });
  return prodHead("roadmap") + `
  <section style="padding-top:20px">
    <p class="lead" style="margin-bottom:24px">${esc(t.roadLead)}</p>
    <ol class="road">${road.map(r => `
      <li class="${r.s}">
        <h3>${esc(t.stage)} ${esc(r.g)}: ${esc(r.t)} ${roadTag(r)}</h3>
        ${r.d ? `<p>${esc(r.d)}</p>` : ""}
        ${r.list ? `<ul>${r.list.map((x,i) => `<li${r.st && r.st[i] ? ` class="${r.st[i]}"` : ""}>${esc(x)}</li>`).join("")}</ul>` : ""}
        ${r.vision ? `<p class="vision">${esc(r.vision)}</p>` : ""}
      </li>`).join("")}</ol>
  </section>
  <section style="padding-top:0">
    <div class="sec-head"><h2 style="font-size:1.15rem">${esc(t.minOsT)}</h2></div>
    <div class="minos">${MIN_OS.map(([p,v]) => `<div><b>${esc(p)}</b><span>${esc(v)}</span></div>`).join("")}</div>
  </section>`;
}

function vHelp(){
  return prodHead("help") + `
  <section style="padding-top:20px">
    <div class="faq">${t.faq.map(([q,a],i) => `<details ${i===0?"open":""}><summary>${esc(q)}</summary><div class="ans">${a.length>1 ? `<ol>${a.map(x=>`<li>${x}</li>`).join("")}</ol>` : `<p>${a[0]}</p>`}</div></details>`).join("")}</div>
  </section>`;
}

/* Hướng dẫn dùng DhammaKey, từng phím, tách theo hệ điều hành (Sư giao 06/12/2026). Chữ ở T.vi.g / T.en.g.
   Cách 1: giữ Alt phải (Option trên macOS, AltGr trên Linux) rồi bấm chữ. Cách 2: chế độ Velthuis, Ctrl+Shift+P. */
const GD_PLATS = ["windows","macos","linux"];
const GD_ALT = [["a i u","ā ī ū"],["m","ṃ"],["n k j","ṇ ṅ ñ"],["t d l","ṭ ḍ ḷ"],["s c r h","ṣ ś ṛ ḥ"]];
const GD_VEL = [["aa ii uu","ā ī ū"],[".m .n \"n ~n","ṃ ṇ ṅ ñ"],[".t .d .l","ṭ ḍ ḷ"],[".s \"s .r .rr .ll .h","ṣ ś ṛ ṝ ḹ ḥ"]];
function vGuide(plat){
  const g = t.g, p = g.plat[plat];
  const kb = x => x.split(" ").map(c => `<kbd>${esc(c)}</kbd>`).join(" ");
  const alt = `<kbd>${esc(p.alt)}</kbd>`;
  const f = x => x.replace(/\{ALTT\}/g, esc(p.alt)).replace(/\{ALT\}/g, alt).replace(/\{C\}/g, `<kbd>${esc(p.C)}</kbd>`)
    .replace(/\{SHIFT\}/g, "<kbd>Shift</kbd>").replace(/\{k:([^}]+)\}/g, (m, k) => kb(k));
  const ol = a => `<ol class="steps">${a.map(x => `<li>${f(x)}</li>`).join("")}</ol>`;
  const tbl = (rows, pre) => `<div class="tbl"><table class="keys"><thead><tr><th>${esc(g.tbl[0])}</th><th>${esc(g.tbl[1])}</th></tr></thead><tbody>${rows.map(([k, o]) => `<tr><td>${pre ? alt + " + " : ""}${kb(k)}</td><td class="out">${esc(o)}</td></tr>`).join("")}</tbody></table></div>`;
  const ex = rows => `<div class="tbl"><table class="keys"><thead><tr><th>${esc(g.wordT)}</th><th>${esc(g.typeT)}</th></tr></thead><tbody>${rows.map(([w, k]) => `<tr><td class="out">${esc(w)}</td><td>${f(k)}</td></tr>`).join("")}</tbody></table></div>`;
  const beta = plat !== "windows" ? ` ${tag("beta", g.beta)}` : "";
  const pills = `<nav class="gd-pick" aria-label="${esc(g.pick)}">${GD_PLATS.map(k => `<a href="#usage-${k}" ${k === plat ? 'aria-current="page"' : ""}>${ICON[{windows:"win",macos:"mac",linux:"linux"}[k]]}${esc(g.plats[k])}</a>`).join("")}</nav>`;
  const H = i => f(g.h[i]).replace(/<\/?kbd>/g, "");
  return prodHead("usage") + `
  <section class="terms gd" style="padding-top:20px">
    <h1>${esc(g.t)}</h1>
    <p class="note">${esc(g.lead)}</p>
    <p class="plink"><a href="/zh-hans/dhammakey/" lang="zh-Hans">中文说明 ›</a></p>
    ${pills}
    ${sh("h2","gSteps",`1. ${H(0)}`)}${beta}
    ${ol(p.setup)}
    <p><a href="#install-guide">${esc(g.seeInst)} →</a></p>
    ${sh("h2","speak",`2. ${H(1)}`)}
    ${ol(p.start)}
    <h3>${esc(g.startT)}</h3>${ex(g.startEx)}
    ${g.common.map(x => `<p>${f(x)}</p>`).join("")}
    ${sh("h2","check",`3. ${H(2)}`,"pali-1")}
    <p>${esc(g.w1Lead)} ${esc(p.w1Extra)}</p>
    ${ol(g.w1Steps)}
    <p>${f(g.w1Cap)} ${f(g.w1Note)}</p>
    <h3>${f(g.w1KeysT).replace(/<\/?kbd>/g, "")}</h3>${tbl(GD_ALT, true)}
    ${ex(g.w1Ex)}
    ${sh("h2","check",`4. ${H(3)}`,"pali-2")}
    <p>${esc(g.w2Lead)}</p>
    ${ol(g.w2Steps)}
    <h3>${esc(g.w2KeysT)}</h3>${tbl(GD_VEL, false)}
    ${ex(g.w2Ex)}
    <p>${esc(g.w2Note)}</p>
    ${sh("h2","sacCare",`5. ${H(4)}`)}
    <ul>${p.more.map(x => `<li>${f(x)}</li>`).join("")}</ul>
    ${(plat === "windows" && winNew) || (plat === "linux" && linuxNew) ? `${sh("h2","speak",`6. ${esc(t.han.title)}`)}<p>${esc(t.han.line)}</p>${ol(plat === "linux" ? [t.han.linuxStart, ...t.han.steps.slice(2)] : t.han.steps)}` : ""}
  </section>`;
}

function vFeedback(){
  const btn = S.feedbackUrl
    ? `<a class="btn primary" href="${esc(S.feedbackUrl)}" target="_blank" rel="noopener">${esc(t.fbBtn)} ${ICON.out}</a>`
    : `<span class="btn primary" aria-disabled="true">${esc(t.fbBtn)} <small>· ${esc(t.fbSoon)}</small></span>`;
  return prodHead("feedback") + `
  <section style="padding-top:20px">
    <div class="dl-card" style="max-width:640px">
      <p style="margin-bottom:18px">${esc(t.fbText)}</p>
      ${btn}
      <p class="note" style="margin-top:14px">${esc(t.fbInApp)}</p>
      ${S.contactEmail ? `<p style="margin-top:14px">${esc(t.fbEmailLabel)} <a href="mailto:${esc(S.contactEmail)}">${esc(S.contactEmail)}</a></p>` : ""}
    </div>
  </section>`;
}

let storeOS = "";
function vStore(){
  // Đèn: Đang có = xanh chớp; Beta = cam chớp; chưa có = không chớp (Sư dặn 28/11/2026)
  const anyBeta = ks => ks.some(k => DKB()[k] && isBeta(k, DKB()[k])) ? "beta" : "ok";
  const state = os => os === "Windows" ? "ok" : os === "macOS" ? (macCard() ? anyBeta(["dhammakey-mac-x64","dhammakey-mac-arm64"]) : "") : os === "Linux" ? (linuxCard() ? anyBeta(["dhammakey-linux-x64","dhammakey-linux-arm64"]) : "") : "";
  const has = os => os === "Windows" || !!state(os);
  const tabs = [["", t.all, 1]].concat(PLATS.map(([p]) => [p, p, has(p)?1:0]));
  const show = !storeOS || has(storeOS);
  return `
  <section>
    <div class="sec-head"><h2 style="font-size:1.8rem">${esc(t.storeTitle)}</h2></div>
    <p class="lead" style="margin:-8px 0 18px">${esc(t.storeLead)}</p>
    <div class="ptabs" id="ptabs">${tabs.map(([v,l,c]) => `<button type="button" data-os="${v}" aria-pressed="${v===storeOS}">${v && state(v) ? `<i class="${state(v)==="beta" ? "beta" : ""}" aria-hidden="true"></i>` : ""}${esc(l)}${v && v===MY_OS ? ` · ${esc(t.thisPc)}`:""}<span>${c}</span></button>`).join("")}</div>
    ${show ? `
    <div class="app-row">
      <div>
        ${lockup("app-logo")}
        <p>${esc(t.dkShort)}</p>
        <div class="tags">${DL_TOTAL != null ? `<span class="tag plan">${esc(t.dlCount(fmtN(DL_TOTAL)))}</span>` : ""}${tag("ok", "Windows")}${PLATS.filter(p=>p[1]).map(([p,g]) => state(p) ? tag("beta", `${p} · ${t.macTest}`) : tag("dev", `${p} · ${t.stage} ${g}`)).join("")}</div>
      </div>
      <div class="act btns">${(storeOS === "macOS" || storeOS === "Linux") ? `<a class="btn primary" href="#download">${esc(t.dlFor)} ${esc(storeOS)}</a>` : dlButton(false)}<a class="btn ghost" href="#dhammakey">${esc(t.detail)}</a></div>
    </div>` : `<div class="empty">${esc(t.noApp)} <a href="#roadmap">${esc(t.sub["roadmap"])} →</a></div>`}
    <div class="app-row" style="margin-top:14px">
      <div>
        <span><img class="only-light app-logo" src="/assets/dhammapatha-logo-static.svg" alt="DhammaPāṭha"><img class="only-dark app-logo" src="/assets/dhammapatha-logo-dark-static.svg" alt="DhammaPāṭha"></span>
        <p>${esc(t.dpt.short)}</p>
        <div class="tags">${tag("dev")}${tag("plan", t.dpt.web)}</div>
      </div>
      <div class="act btns"><a class="btn ghost" href="#dhammapatha">${esc(t.detail)}</a></div>
    </div>
  </section>`;
}

function vPrep(title, items){
  return `
  <section>
    <div class="sec-head"><h2 style="font-size:1.8rem">${esc(title)}</h2></div>
    <p class="lead" style="margin:-8px 0 18px">${esc(t.prepLead)}</p>
    <div class="grid g2">${items.map(([n,d]) => `<div class="card">${tag("plan")}<h3>${esc(n)}</h3><p>${esc(d)}</p></div>`).join("")}</div>
  </section>`;
}

function vAbout(){
  return `
  <section>
    <div class="about-top">
      <div>
        <h1 style="font-size:2rem;margin-bottom:16px">${esc(t.aboutTitle)}</h1>
        <div style="display:flex;flex-direction:column;gap:10px">${t.aboutP.map(p => `<p class="lead" style="color:var(--ink)">${esc(p)}</p>`).join("")}</div>
      </div>
      <img class="only-light" src="/assets/dhammaware-emblem.svg" alt="DhammaWare">
      <img class="only-dark" src="/assets/dhammaware-emblem-dark.svg" alt="DhammaWare">
    </div>
  </section>
  <section style="padding-top:0">
    <div class="sec-head"><h2>${esc(t.wheelT)}</h2></div>
    <p class="lead">${esc(t.wheelP)}</p>
    <div class="scripts">${t.scripts.map(([c,n]) => `<div><b>${esc(c)}</b><span>${esc(n)}</span></div>`).join("")}</div>
  </section>
`;
}

function legalBlock(b){
  if(b === "@tk") return tkFeature();   // hai câu giới thiệu Tàng kinh các, nằm trong mục 1
  if(b && b.h3) return `<h3>${esc(b.h3)}</h3>`;
  if(typeof b === "string") return `<p>${esc(b)}</p>`;
  const [lead, text, sub] = b;
  // Mỗi mục là một khối thẳng lề trái: tiêu đề đậm + lời; ý phụ (nếu có) là danh sách thụt vào một nấc.
  // Ghi công OpenStreetMap phải kèm liên kết tới trang bản quyền của họ
  const osm = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>';
  return `<div class="ti"><p>${lead ? `<b>${esc(lead)}</b> ` : ""}${esc(text).replace("© OpenStreetMap contributors", osm)}</p>${sub ? `<ul>${sub.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>`;
}
/* Biểu tượng nét mảnh, một màu nhạt, cho tiêu đề mục của văn bản pháp lý (mười hình có sẵn; LEGAL_ICON_MAP chọn hình cho sáu mục, Việt và Anh giống nhau) */
const LEGAL_ICONS = [
  '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
  '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5S9.6 6.1 12 3.500z"/>',
  '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M8 14h8"/>',
  '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.5-3.2 3-5 6-5s5.5 1.8 6 5M16 5.500a3 3 0 0 1 0 6M18 14.200c1.7.6 2.8 2.2 3 4.8"/>',
  '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-4-5.5-4-5.5-1.500S9 9 12 9zM12 9c1.5-4 5.5-4 5.5-1.500S15 9 12 9z"/>',
  '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 15.500h5"/>',
  '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1"/>',
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.800h.01"/>',
  '<path d="M20 12a8 8 0 1 1-2.5-5.800M20 4v4.500h-4.5"/>',
  '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'
];
/* Giới thiệu Tàng kinh các: khung riêng, đặt ngay sau lời dẫn đầu văn bản, trước mục 1 (không đánh số để các số mục cũ giữ nguyên) */
function tkFeature(){
  const k = t.tk;
  const l = (u, x) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(x)}</a>`;
  return `<p>${esc(k.a0)}${l(TK_URL, k.a1)}${esc(k.a1b)}${l(k.policyUrl, k.a2)}${esc(k.a2b)}</p>`;
}
const LEGAL_ICON_MAP = [0, 1, 3, 5, 4, 9];   // cân thăng bằng, quả cầu, người, tài liệu, quà, thư
function legalParts(){
  return t.legal.map(([h, blocks], i) => {
    const ic = LEGAL_ICONS[LEGAL_ICON_MAP[i-1]];
    return `${h ? `<h2>${ic ? `<svg class="lg-i" viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>` : ""}${esc(h)}</h2>` : ""}${blocks.map(legalBlock).join("")}`;
  });
}
function vLegal(){
  return `
  <section class="terms legal">
    <h1>${esc(t.legalT)}</h1>
    <div class="legal-meta"><p>${esc(t.legalFrom)}</p><p>${esc(t.legalScope)}</p>${t.legalNote ? `<p>${esc(t.legalNote)}</p>` : ""}</div>
    ${legalParts().join("")}
    <details class="legal-history"><summary>${esc(t.legalHistH)}</summary><ul>${t.legalHist.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>
  </section>`;
}

/* ============ THỐNG KÊ ============ */
let DL_TOTAL = null;
const fmtN = n => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");

// Lượt tải: cộng download_count của mọi tệp trong các bản phát hành trên GitHub
function loadDownloads(){
  if(!S.githubRepo) return;
  fetch(`https://api.github.com/repos/${S.githubRepo}/releases?per_page=100`, {headers:{Accept:"application/vnd.github+json"}})
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(list => {
      const sum = list.reduce((s, rel) => s + (rel.assets || []).reduce((x, as) => x + (as.download_count || 0), 0), 0);
      const hasAssets = list.some(rel => (rel.assets || []).length);
      if(hasAssets){ DL_TOTAL = sum; const h = location.hash.replace("#",""); if(h === "download" || h === "apps") render(true); }
    })
    .catch(() => {});
}

// Lượt truy cập theo quốc gia: Cloudflare Web Analytics (không cookie, không theo dõi cá nhân)
function loadAnalytics(){
  const tok = S.analytics && S.analytics.cloudflareToken;
  if(!tok) return;
  const sc = document.createElement("script");
  sc.defer = true;
  sc.src = "https://static.cloudflareinsights.com/beacon.min.js";
  sc.setAttribute("data-cf-beacon", JSON.stringify({token: tok, spa: true}));
  document.head.appendChild(sc);
}

/* ============ ĐIỀU HƯỚNG ============ */
const ROUTE_OF = {home:"", apps:"apps", download:"software", about:"about", faq:"faq", privacy:"privacy"};
// Trang tĩnh có đường dẫn thật (tools/build_dw_pages.mjs; Sư duyệt 01/12/2026). Địa chỉ #faq, #about (và tên cũ, xem OLD_HASH) được chuyển sang các trang ấy.
// Chỉ Hỏi đáp và Giới thiệu có trang riêng; mục khác (Trang chủ, Tải về) ở ngay trang chủ, mọi ngôn ngữ
const PAGE_OF = k => {
  const page = {faq: lang!=="vi" ? "/en/faq/" : "/faq/", about: lang!=="vi" ? "/en/about/" : "/about/"}[k];
  return page && hasPages(lang) ? `/${lang}/${k}/` : page;
};
// Thanh menu chỉ giữ các mục nội dung chính (Sư dặn 09/12/2026); Hỏi đáp, Chính sách & Điều khoản, Đăng nhập cộng tác viên nằm ở chân trang.
const NAV_KEYS = ["home", "tipitaka", "dpt", "sadda", "calendar", "download", "about"];
// Trang Lịch có bản Việt, Anh và tiếng Hoa; tiếng khác mở bản Anh
const CAL_HREF = () => lang === "vi" ? "/calendar/" : hasPages(lang) ? `/${lang}/calendar/` : "/en/calendar/";
const NAV_HREF = k => k === "calendar" ? CAL_HREF() : k === "tipitaka" ? TK_HOME() : k === "dpt" ? "/dpt/" : k === "sadda" ? (lang !== "vi" ? "/en/sadda/" : "/sadda/") : PAGE_OF(k) || "#" + ROUTE_OF[k];
// Mục Tipiṭaka mang logo của trang Tipiṭaka, bó lá bối (Sư giao 27/12/2026); điện thoại chỉ đủ chỗ cho dấu tròn
const NAV_ICON = k => MI[k];
const NAV_LABEL = k => k === "tipitaka" ? "Tipiṭaka" : k === "dpt" ? "DhammaPāṭha" : k === "sadda" ? "DhammaSadda" : t.nav[k];
// Tên mục cũ (tiếng Việt) → tên mới (Sư duyệt 12/12/2026). Liên kết đã gửi, đã lưu vẫn tới đúng chỗ: đừng xoá.
const OLD_HASH = {"phan-mem":"software", "tai-ve":"download", "ung-dung":"apps", "bao-mat":"privacy", "dieu-khoan":"terms", "gop-y":"feedback",
  "co-gi-moi":"whats-new", "lo-trinh":"roadmap", "huong-dan":"help", "huong-dan-cai":"install-guide", "cach-dung":"usage", "cach-dung-windows":"usage-windows",
  "cach-dung-macos":"usage-macos", "cach-dung-linux":"usage-linux", "dhammapatha-gioi-thieu":"dhammapatha-about", "hoi-dap":"faq", "gioi-thieu":"about"};
// Liên kết #hash vẫn mở trang chủ và cuộn tới đúng mục
const SCROLL_TO = {dhammapatha:"s-dpt"};
const VIEWS = {
  "": [vPortal,"home"], "apps":[vPortal,"home"],
  "dhammapatha":[vPortal,"home"], "software":[vSoftware,"download"],
  "privacy":[vLegal,"privacy"], "terms":[vLegal,"privacy"],
  "dhammakey":[vOverview,"download"], "download":[vDownload,"download"], "whats-new":[vLog,"download"],
  "roadmap":[vRoad,"download"], "help":[vHelp,"download"], "install-guide":[vInstall,"download"], "usage":[() => vGuide(guidePlat()),"download"], "usage-windows":[() => vGuide("windows"),"download"], "usage-macos":[() => vGuide("macos"),"download"], "usage-linux":[() => vGuide("linux"),"download"], "feedback":[vFeedback,"download"]
};
const TITLES = h => (h==="" || h==="apps") ? t.homeTitle : h==="about" ? `${t.nav.about} · DhammaWare` : h==="dhammasadda" ? "DhammaSadda · DhammaWare" : h==="software" ? `${t.nav.download} · DhammaWare` : h==="install-guide" ? `DhammaKey · ${t.instT}` : (h==="privacy"||h==="terms") ? `${t.legalShort} · DhammaWare` : h==="dhammapatha" ? "DhammaPāṭha · DhammaWare" : (h.indexOf("usage")===0 ? `DhammaKey · ${t.sub["usage"]}` : h in t.sub ? `DhammaKey · ${t.sub[h]}` : `${t.nav[VIEWS[h][1]]} · DhammaWare`);

function render(keepScroll){
  let h = location.hash.replace("#","");
  // Đổi tên cũ sang tên mới ngay trên thanh địa chỉ, giữ ?lang=…
  if(Object.prototype.hasOwnProperty.call(OLD_HASH, h)){ h = OLD_HASH[h]; history.replaceState(null, "", location.pathname + location.search + "#" + h); }
  if(h === "dhammasadda"){ location.replace(lang !== "vi" ? "/en/sadda/" : "/sadda/"); return; }
  if(h === "about"){ location.replace(PAGE_OF("about")); return; }
  // Địa chỉ giới thiệu cũ của DhammaPāṭha: dẫn về mục lục
  if(h === "dhammapatha-about"){ location.replace("/dpt/"); return; }
  // Hỏi đáp chỉ còn là trang tĩnh (tools/build_dw_pages.mjs); #faq (và #hoi-dap cũ) chuyển sang trang ấy.
  if(h === "faq"){ location.replace(PAGE_OF("faq")); return; }
  if(!(h in VIEWS)) h = "";
  const [fn, navKey] = VIEWS[h];
  const sk = $("#skip"); if(sk) sk.textContent = t.skipT;
  $("#nav").innerHTML = NAV_KEYS.map(k => `<a href="${NAV_HREF(k)}" title="${esc(NAV_LABEL(k))}" aria-label="${esc(NAV_LABEL(k))}" ${k===navKey?'aria-current="page"':''}>${NAV_ICON(k)}<span class="t">${esc(NAV_LABEL(k))}</span></a>`).join("")
    // Tìm kiếm toàn website (Sư giao 06/12/2026): phím / hoặc Ctrl+K cũng mở; assets/dw-search.js
    + `<button type="button" class="nav-search" data-dw-search title="${esc(t.navSearch)} ( / )" aria-label="${esc(t.navSearch)}">${MI.search}<span class="t">${esc(t.navSearch)}</span></button>`;
  renderSkinMenu(); renderReadMenu();
  const cur = $("#nav a[aria-current]"), nv = $("#nav");
  if(cur && nv.scrollWidth > nv.clientWidth) nv.scrollLeft = Math.max(0, cur.offsetLeft + cur.offsetWidth - nv.clientWidth + 48);
  $("#app").innerHTML = fn();
  document.title = TITLES(h);
  // Chân trang dùng chung với các trang con (assets/dw-footer.js): một nguồn chữ và liên kết.
  $("#foot").innerHTML = window.dwFooter.html("full", lang, true, t.footer);
  sadWod(); dptStats();
  const pt = $("#ptabs");
  if(pt) pt.addEventListener("click", e => { const b = e.target.closest("[data-os]"); if(!b) return; storeOS = b.dataset.os; render(true); });
  if(!keepScroll) scrollToRoute(h);
}
function scrollToRoute(h){
  // Đầu trang dính: chừa đúng chiều cao của nó (đổi theo bề ngang máy) để không che tiêu đề mục.
  document.documentElement.style.scrollPaddingTop = $("header").offsetHeight + "px";
  const sc = SCROLL_TO[h] && document.getElementById(SCROLL_TO[h]);
  if(sc) sc.scrollIntoView(); else window.scrollTo(0,0);
}
// Bấm lại liên kết của chính mục đang mở thì #hash không đổi, hashchange không chạy: tự cuộn tới mục.
// Ctrl, Cmd, Shift, Alt, nút giữa và target="_blank" để trình duyệt xử lý như cũ.
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href*="#"]');
  if(!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self")) return;
  if(a.origin !== location.origin || a.pathname !== location.pathname || a.search !== location.search || a.hash !== location.hash) return;
  e.preventDefault();
  scrollToRoute(a.hash.slice(1));
});
/* "Từ của ngày hôm nay" ở mục DhammaSadda: đọc /sadda/words.json (do tools/build_sadda.py sinh từ các mục đã duyệt,
   mỗi mục có ngày đăng). Chọn mục có ngày đăng đúng hôm nay; chưa có thì lấy mục mới nhất đã tới ngày. Không cần AI.
   Chữ đưa vào trang bằng textContent. Không còn dòng "Sắp tới" (Sư dặn 09/12/2026). */
let WORDS = null;
async function sadWod(){
  const c = document.getElementById("wod"); if(!c) return;
  try{
    if(!WORDS){ const r = await fetch("/sadda/words.json"); if(!r.ok) return; WORDS = await r.json(); }
    const n = new Date(), pad = x => String(x).padStart(2,"0"), today = `${n.getFullYear()}-${pad(n.getMonth()+1)}-${pad(n.getDate())}`;
    const due = WORDS.filter(w => w.date <= today); if(!due.length || !c.isConnected) return;
    const w = due.find(x => x.date === today) || due[due.length-1];
    c.textContent = "";
    const cap = document.createElement("span"); cap.className = "wod-cap"; cap.textContent = w.date === today ? t.pt.wodToday : t.pt.wodLatest; c.appendChild(cap);
    const b = document.createElement("b"); b.lang = "pi"; b.textContent = w.lemma; c.appendChild(b);
    if(w.ipa){ const i = document.createElement("span"); i.className = "wod-ipa"; i.textContent = w.ipa; c.appendChild(i); }
    const go = document.createElement("span"); go.className = "wod-go"; go.textContent = t.pt.wodGo + " ›"; c.appendChild(go);
    c.href = (lang !== "vi" ? "/en/sadda/" : "/sadda/") + w.id + "/";
    c.hidden = false;
  }catch(e){}
}
/* Số liệu kho kinh (dpt/stats.json, do tools/build_dpt_stats.py đếm từ các trang đọc): số bài từng bộ, tổng, và dòng thống kê đầu trang. */
let STATS = null;
/* Liên kết "Tham gia" ở mục DhammaPāṭha (Sư duyệt mẫu 04/12/2026; từ 09/12/2026 là liên kết phụ). Người đã làm quen xong thấy "Vào việc". */
let JOIN_ST = null;
async function joinState(){
  if(JOIN_ST !== null) return JOIN_ST;
  try{ const r = await fetch("/api/dpt/me", {credentials:"same-origin"}); const d = await r.json(); JOIN_ST = d && d.user ? d.user.status : ""; }catch(e){ JOIN_ST = ""; }
  return JOIN_ST;
}
// Đăng nhập hay đăng xuất ở thẻ khác: tải lại trang chủ để liên kết "Tham gia" / "Vào việc" đúng với tài khoản.
window.addEventListener("storage", e => { if(e.key === "dpt-auth" && !(e.oldValue === null && e.newValue === "out")) location.reload(); });
async function showJoin(){
  const w = document.getElementById("pjin"); if(!w) return;
  const st = await joinState(), a = w.querySelector(".pjin-btn"), tip = w.querySelector(".pjin-note"), sp = a.querySelector("span");
  if(st === "active"){ a.href = "/dpt/contribute/"; sp.textContent = t.dptJoinGo; tip.textContent = t.dptJoinTipGo; }
  else if(st === "trial"){ a.href = "/dpt/contribute/"; sp.textContent = t.dptJoinTest; tip.textContent = t.dptJoinTipTest; }
}
// (i) trên trang chủ: assets/info-tip.js (rê chuột hiện, bấm thì ghim)
(window.infoTips = window.infoTips || []).push([".pj-i", b => b.parentNode.querySelector(".pj-tip")]);
async function dptStats(){
  showJoin();
  if(!document.getElementById("hstat")) return;
  try{
    if(!STATS){ const r = await fetch("/dpt/stats.json"); if(!r.ok) return; STATS = await r.json(); }
    const nf = x => x.toLocaleString(lang !== "vi" ? "en" : "vi");
    document.querySelectorAll("[data-nk]").forEach(e => { const g = STATS.groups.find(x => x.key === e.dataset.nk); if(g) e.textContent = nf(g.n); });
    const tot = document.getElementById("nk-total"); if(tot) tot.textContent = nf(STATS.total);
    const hs = document.getElementById("hstat"); if(hs) hs.textContent = t.pt.homeStat.replace("{n}", nf(STATS.total));
  }catch(e){}
}
window.addEventListener("hashchange", () => render());
if(EXTRA_LANGS[PAGE_LANG]) fetch(`/assets/i18n/${PAGE_LANG}.json`, {cache: "no-cache"}).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
  .then(j => { T[PAGE_LANG] = mergeText(T.en, gatedText(j)); setLang(PAGE_LANG); })
  .catch(() => location.replace("/?lang=en" + location.hash));
else setLang(lang, new URLSearchParams(location.search).has("lang"));
loadAnalytics();
loadDownloads();

})();

/* Bóng tennis của logo DhammaKey: bỏ từ 23/11/2026 (logo 2.0 không còn phím m.). */
