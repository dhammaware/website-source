/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Hướng dẫn từng bước làm nổi (Sư duyệt mẫu 05/12/2026): mỗi lúc một chỗ sáng, phần còn lại chìm.
   Đổi giao diện "Việc của quý vị" thì chạy tools/shoot-dpt-guide.mjs rồi chép toạ độ boxes nó in ra (đơn vị theo bề ngang w).
   Hai bản: điện thoại (gốc) và máy tính (dk); tự chọn theo bề ngang màn hình, đổi được. */
(function () {
  var D = [
 {
  "id": "tham-gia",
  "title": "Tham gia",
  "img": "/assets/screens/huong-dan/tung-buoc-tham-gia.webp?v=20261222a",
  "w": 400,
  "h": 778.5,
  "boxes": [
   [33, 130.5, 334, 132],
   [33, 332.5, 334, 66.2],
   [23, 538.5, 354, 42],
   [88, 645.5, 200, 44]
  ],
  "steps": [
   [
    "Bấm Google, Yahoo hoặc Facebook",
    "Trước đó không cần điền gì. Khi đăng nhập, quý vị đồng ý Điều khoản và Chính sách."
   ],
   [
    "Hoặc vào bằng Email",
    "Dành cho ai không dùng ba tài khoản trên: gõ email, rồi bấm nút trong thư."
   ],
   [
    "Chọn tên hiển thị",
    "Giữ tên gợi ý cũng được, hoặc gõ pháp danh. Tên này hiện công khai."
   ],
   [
    "Bấm \"Bắt đầu\"",
    "Trang sẽ đưa sang ba hàng mẫu để làm quen."
   ]
  ],
  "dk": {
   "img": "/assets/screens/huong-dan/tung-buoc-tham-gia-may-tinh.webp?v=20261222a",
  "w": 460,
  "h": 736.6,
  "boxes": [
   [33, 106.2, 394, 132],
   [33, 308.2, 394, 44.6],
   [33, 494.6, 394, 42],
   [118, 601.6, 200, 44]
  ]
  }
 },
 {
  "id": "mot-hang",
  "title": "Rà một hàng",
  "img": "/assets/screens/huong-dan/tung-buoc-mot-hang.webp?v=20261222b",
  "w": 400,
  "h": 2462.5,
  "boxes": [
   [9, 581.8, 382, 435],
   [9, 172.2, 382, 397.6],
   [19, 1080, 362, 483.8],
   [19, 2005, 362, 131],
   [19, 2235.5, 362, 36]
  ],
  "steps": [
   [
    "Đọc cột 3, bản máy",
    "Đây là việc của quý vị."
   ],
   [
    "Đối chiếu cột 1, Pāli",
    "Chỉ đọc, không sửa."
   ],
   [
    "Đổi chữ nếu còn lỗi",
    "Bấm một chữ máy gợi ý từ cột 1 (hoặc gõ vào ô 'Gõ chữ khác'), rồi bấm 'Dùng chữ này'."
   ],
   [
    "Chọn một lý do ngắn",
    "Chọn xong thì nút gửi mới sáng. Chỉ người kiểm thấy lý do này."
   ],
   [
    "Bấm gửi, rồi bấm lần nữa",
    "Cột 3 đã đúng thì bấm \"Đồng ý bản máy\" ở bên cạnh."
   ]
  ],
  "dk": {
   "img": "/assets/screens/huong-dan/tung-buoc-mot-hang-may-tinh.webp?v=20261222b",
  "w": 1060,
  "h": 1719,
  "boxes": [
   [367.7, 92.2, 673.3, 460.3],
   [19, 92.2, 336.7, 460.3],
   [19, 615.8, 1022, 443.5],
   [19, 1406.5, 1022, 84],
   [19, 1590, 180.5, 36]
  ]
  }
 }
];
  function $(x) { return document.getElementById(x); }
  var k = 0, i = 0, desk = innerWidth >= 900;
  function view() { return desk ? D[k].dk : D[k]; }
  if (location.hash === "#mot-hang") k = 1;
  function show(scroll) {
    var d = D[k], v0 = view(), r = $("tb-st").clientWidth / v0.w, b = v0.boxes[i].map(function (v) { return v * r; }), ho = $("tb-ho");
    ho.style.left = b[0] - 7 + "px"; ho.style.top = b[1] - 7 + "px"; ho.style.width = b[2] + 8 + "px"; ho.style.height = b[3] + 8 + "px";
    $("tb-no").textContent = i + 1;
    $("tb-t").textContent = "Bước " + (i + 1) + ": " + d.steps[i][0];
    $("tb-s").textContent = d.steps[i][1];
    $("tb-c").textContent = (i + 1) + " / " + d.steps.length;
    $("tb-pv").disabled = !i;
    $("tb-nx").textContent = i < d.steps.length - 1 ? "Tiếp" : "Xem lại";
    if (scroll) {
      var box = ho.parentNode.getBoundingClientRect(), z = box.width / $("tb-st").offsetWidth || 1;
      var top = box.top + scrollY + b[1] * z, free = innerHeight - $("tb-bar").offsetHeight;
      scrollTo({ top: Math.max(0, top - Math.max(80, (free - b[3] * z) / 2)), behavior: "smooth" });
    }
  }
  function pick(n, scroll) {
    k = n; i = 0;
    var d = D[k], v0 = view(), im = $("tb-im");
    document.body.classList.toggle("tb-desk", desk);
    $("tb-may").setAttribute("aria-pressed", String(desk)); $("tb-dt").setAttribute("aria-pressed", String(!desk));
    [].forEach.call($("tb-tabs").querySelectorAll("button[data-k]"), function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-k") === k)); });
    im.width = Math.round(v0.w); im.height = Math.round(v0.h); im.alt = "Ảnh màn hình " + (desk ? "máy tính: " : "điện thoại: ") + d.title;
    im.onload = function () { show(scroll); }; $("tb-st").style.maxWidth = Math.round(v0.w) + "px"; im.src = v0.img;
  }
  D.forEach(function (d, n) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = d.title; b.setAttribute("data-k", n);
    b.title = "Xem từng bước: " + d.title; b.onclick = function () { pick(n, true); }; $("tb-tabs").insertBefore(b, $("tb-i"));
  });
  function next() { i = (i + 1) % D[k].steps.length; show(true); }
  $("tb-nx").onclick = next; $("tb-ho").onclick = next;
  $("tb-pv").onclick = function () { if (i) { i--; show(true); } };
  $("tb-i").onclick = function () { var h = $("tb-help"); h.hidden = !h.hidden; this.setAttribute("aria-expanded", String(!h.hidden)); };
  addEventListener("resize", function () { show(false); });
  $("tb-may").onclick = function () { desk = true; pick(k, true); };
  $("tb-dt").onclick = function () { desk = false; pick(k, true); };
  pick(k, false);
})();
