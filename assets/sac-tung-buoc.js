/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Hướng dẫn từng bước: Windows 11 chặn bộ cài DhammaKey (Sư duyệt mẫu 06/12/2026).
   Hình vẽ minh hoạ bằng SVG theo Windows 11 bản tiếng Anh, không phải ảnh chụp; khi có ảnh thật thì thay phần "img".
   Chữ trong hình để nguyên tiếng Anh (như màn hình Windows); chữ hướng dẫn có hai bản vi, en. */
(function () {
  var en = document.documentElement.lang === "en";
  var W = function (x, y, w, h, t) { return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="#f3f3f3" stroke="#c6c6c6"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="32" rx="8" fill="#e9eef5"/><rect x="' + x + '" y="' + (y + 24) + '" width="' + w + '" height="8" fill="#e9eef5"/><text x="' + (x + 14) + '" y="' + (y + 21) + '" font-size="13" fill="#333">' + t + '</text><text x="' + (x + w - 26) + '" y="' + (y + 21) + '" font-size="15" fill="#333">×</text></g>'; };
  var T = function (x, y, s, t, f, b) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + (f || "#222") + '"' + (b ? ' font-weight="700"' : "") + ">" + t + "</text>"; };
  var BTN = function (x, y, w, t) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="32" rx="5" fill="#fdfdfd" stroke="#bbb"/>' + T(x + w / 2 - t.length * 3.1, y + 21, 13, t); };
  var BG = '<rect width="800" height="480" fill="#bcd0e6"/><rect y="440" width="800" height="40" fill="#e8ecf2"/><circle cx="400" cy="460" r="9" fill="#0067c0"/>';
  var RADIO = function (y, label, on) { return '<rect x="300" y="' + y + '" width="370" height="46" rx="6" fill="#fff" stroke="#ccc"/><circle cx="324" cy="' + (y + 23) + '" r="8" fill="' + (on ? "#0067c0" : "#fff") + '" stroke="#666"/>' + (on ? '<circle cx="324" cy="' + (y + 23) + '" r="3.5" fill="#fff"/>' : "") + T(344, y + 28, 14, label); };
  var BLUE = '<rect x="150" y="102" width="500" height="298" fill="#0b4f9c"/>';
  var X = {
    vi: {
      title: "Làm theo từng bước: khi Windows 11 chặn bộ cài", back: "Hướng dẫn cài", tip: "Cách xem",
      help: "Mỗi lúc chỉ một chỗ sáng, phần còn lại chìm. Bấm \"Tiếp\" hoặc chạm vào hình để sang bước sau. Hình là hình vẽ minh hoạ theo Windows 11 bản tiếng Anh; máy đang dùng có thể khác đôi chút.",
      note: "Hình vẽ minh hoạ, không phải ảnh chụp màn hình thật.",
      warn: "Smart App Control bảo vệ cả máy, không riêng DhammaKey. Việc tắt do quý vị quyết định. Chỉ tải bộ cài từ dhammaware.org và kiểm tra SHA-256. Khi DhammaKey có chữ ký số thì không cần tắt gì nữa.",
      pv: "Trước", nx: "Tiếp", nxp: "Phần kế", again: "Xem lại", step: "Bước ", alt: "Hình minh hoạ màn hình Windows"
    },
    en: {
      title: "Step by step: when Windows 11 blocks the installer", back: "Installation guide", tip: "How to use this",
      help: "Only one spot is lit at a time; the rest is dimmed. Press \"Next\" or tap the picture to go on. The pictures are drawings based on Windows 11 in English; your computer may look slightly different.",
      note: "Illustrations, not real screenshots.",
      warn: "Smart App Control protects the whole computer, not only DhammaKey. Turning it off is your own decision. Download the installer only from dhammaware.org and check its SHA-256. Once DhammaKey is digitally signed, nothing needs to be turned off.",
      pv: "Back", nx: "Next", nxp: "Next part", again: "Start again", step: "Step ", alt: "Illustration of a Windows screen"
    }
  }[en ? "en" : "vi"];
  var S = [
    { n: en ? "Recognise" : "Nhận biết",
      img: BG + W(150, 70, 500, 330, "Windows protected your PC") + BLUE + T(180, 150, 22, "Windows protected your PC", "#fff", 1) + T(180, 186, 14, "Smart App Control blocked an app that may be unsafe.", "#fff") + T(180, 214, 13, "App: DhammaKey-x.y.z-x64.msi", "#dbe8f7") + T(180, 236, 13, "Publisher: Unknown", "#dbe8f7") + BTN(530, 340, 100, "OK"),
      st: en ? [["Read the Windows message", "It says Smart App Control blocked the app. If you see this line, Smart App Control is the cause."], ["Look for \"More info\"", "There is no \"More info\" or \"Run anyway\" button. That is the sign of Smart App Control, unlike an ordinary SmartScreen warning."], ["Press OK to close", "The installer has not run. Go to the next part to turn Smart App Control off."]]
        : [["Đọc dòng báo của Windows", "Chữ ghi Smart App Control đã chặn ứng dụng. Nếu thấy dòng này, nguyên nhân là Smart App Control."], ["Tìm nút \"More info\"", "Ở đây không có nút \"More info\" hay \"Run anyway\". Đó là dấu hiệu của Smart App Control, khác với cảnh báo SmartScreen thường."], ["Bấm OK để đóng", "Bộ cài chưa chạy được. Sang phần kế để tắt Smart App Control."]],
      bx: [[170, 134, 460, 62], [170, 296, 300, 34], [520, 334, 120, 44]] },
    { n: en ? "Turn off Smart App Control" : "Tắt Smart App Control",
      img: BG + W(110, 40, 580, 400, "Windows Security") + '<rect x="110" y="72" width="170" height="368" fill="#ececec"/>' + T(126, 104, 13, "Home") + T(126, 136, 13, "Virus &amp; threat protection") + T(126, 168, 13, "Account protection") + T(126, 200, 13, "Firewall &amp; network") + '<rect x="118" y="214" width="156" height="30" rx="4" fill="#d8e6f7"/>' + T(126, 234, 13, "App &amp; browser control", null, 1) + T(300, 108, 20, "Smart App Control settings", null, 1) + T(300, 136, 13, "Blocks apps that are untrusted or unsigned.", "#555") + RADIO(158, "On", 0) + RADIO(212, "Evaluation", 0) + RADIO(266, "Off", 1) + T(300, 346, 12, "Turning this off applies to the whole PC.", "#555"),
      st: en ? [["Open Windows Security", "Press Start, type \"Windows Security\" and press Enter."], ["Choose \"App & browser control\"", "In the left column."], ["Open \"Smart App Control settings\"", "This line is on the App & browser control page."], ["Choose Off", "If it is On or Evaluation, choose Off. This applies to the whole computer."]]
        : [["Mở Windows Security", "Bấm Start, gõ \"Windows Security\" rồi bấm Enter."], ["Chọn \"App & browser control\"", "Ở cột bên trái."], ["Mở \"Smart App Control settings\"", "Dòng này nằm trong trang App & browser control."], ["Chọn Off", "Smart App Control đang là On hoặc Evaluation thì chọn Off. Việc này áp dụng cho cả máy."]],
      bx: [[110, 40, 580, 34], [116, 212, 160, 34], [296, 92, 380, 52], [296, 262, 380, 54]] },
    { n: en ? "Install DhammaKey" : "Cài DhammaKey",
      img: BG + W(150, 70, 500, 330, "Windows protected your PC") + BLUE + T(180, 150, 22, "Windows protected your PC", "#fff", 1) + T(180, 182, 13, "Microsoft Defender SmartScreen prevented an unrecognized", "#fff") + T(180, 200, 13, "app from starting. Running this app might put your PC at risk.", "#fff") + '<text x="180" y="236" font-size="13" fill="#fff" text-decoration="underline">More info</text>' + T(180, 270, 13, "App: DhammaKey-x.y.z-x64.msi", "#dbe8f7") + T(180, 290, 13, "Publisher: Unknown publisher", "#dbe8f7") + BTN(430, 350, 100, "Run anyway") + BTN(540, 350, 90, "Don't run"),
      st: en ? [["Press \"More info\"", "With Smart App Control off, Windows may still show this SmartScreen warning. Press the words \"More info\"."], ["Check the file name", "If it is DhammaKey downloaded from dhammaware.org, go on. If unsure, close it and check the SHA-256."], ["Press \"Run anyway\"", "The button appears only after \"More info\". Then follow the installer."]]
        : [["Bấm \"More info\"", "Khi đã tắt Smart App Control, Windows vẫn có thể hiện cảnh báo SmartScreen này. Bấm chữ \"More info\"."], ["Kiểm tra tên tệp", "Đúng là DhammaKey tải từ dhammaware.org thì tiếp tục. Chưa chắc thì đóng lại và kiểm SHA-256."], ["Bấm \"Run anyway\"", "Nút chỉ hiện sau khi bấm More info. Rồi làm theo các bước của bộ cài."]],
      bx: [[170, 220, 90, 24], [170, 254, 330, 46], [420, 344, 120, 44]] }
  ];
  function $(x) { return document.getElementById(x); }
  var k = 0, i = 0, sv = $("sg-sv");
  function draw() {
    var d = S[k], b = d.bx[i], s = d.st[i], steps = d.st.length;
    sv.innerHTML = '<defs><mask id="sg-mk"><rect width="800" height="480" fill="#fff"/><rect class="sg-hole" x="' + (b[0] - 6) + '" y="' + (b[1] - 6) + '" width="' + (b[2] + 12) + '" height="' + (b[3] + 12) + '" rx="10" fill="#000"/></mask></defs><g font-family="Segoe UI,Inter,system-ui,sans-serif">' + d.img + '</g><rect width="800" height="480" fill="rgba(13,17,23,.66)" mask="url(#sg-mk)"/><rect class="sg-ring" x="' + (b[0] - 6) + '" y="' + (b[1] - 6) + '" width="' + (b[2] + 12) + '" height="' + (b[3] + 12) + '" rx="10" fill="none" stroke="#4493F8" stroke-width="3"/>';
    $("sg-no").textContent = i + 1;
    $("sg-t").textContent = X.step + (i + 1) + ": " + s[0];
    $("sg-s").textContent = s[1];
    $("sg-c").textContent = (i + 1) + " / " + steps;
    $("sg-pv").disabled = !i && !k;
    $("sg-nx").textContent = i < steps - 1 ? X.nx : (k < S.length - 1 ? X.nxp : X.again);
    [].forEach.call($("sg-tabs").querySelectorAll("button[data-k]"), function (x) { x.setAttribute("aria-pressed", String(+x.getAttribute("data-k") === k)); });
  }
  function next() { if (i < S[k].st.length - 1) i++; else if (k < S.length - 1) { k++; i = 0; } else { k = 0; i = 0; } draw(); }
  function prev() { if (i) i--; else if (k) { k--; i = S[k].st.length - 1; } draw(); }
  $("sg-h1").textContent = X.title; $("sg-note").textContent = X.note; $("sg-w").textContent = X.warn; $("sg-help").textContent = X.help;
  $("sg-pv").textContent = X.pv; $("sg-i").title = X.tip; $("sg-i").setAttribute("aria-label", X.tip); sv.setAttribute("aria-label", X.alt);
  S.forEach(function (d, n) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = (n + 1) + ". " + d.n; b.setAttribute("data-k", n);
    b.onclick = function () { k = n; i = 0; draw(); }; $("sg-tabs").appendChild(b);
  });
  $("sg-nx").onclick = next; $("sg-pv").onclick = prev; sv.onclick = next;
  $("sg-i").onclick = function () { var h = $("sg-help"); h.hidden = !h.hidden; this.setAttribute("aria-expanded", String(!h.hidden)); };
  draw();
})();
