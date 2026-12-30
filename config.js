/*
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 DhammaWare website - a DhammaWare project. Homepage: https://dhammaware.org
 Copyright (C) 2026 Devamanussānaṃ. Licensed under PolyForm Noncommercial 1.0.0; see LICENSE.
*/
/* =========================================================
   CẤU HÌNH WEBSITE DHAMMAWARE
   Sửa các giá trị ở đây khi có thông tin mới; không cần sửa chỗ khác.
   Mục nào để chuỗi rỗng "" thì website tự hiện "sắp có".
   ========================================================= */
window.SITE = {
  // Tên miền (chưa chốt): dhammaware.org hoặc dhammaware.com
  domain: "dhammaware.org",
  github: "https://github.com/dhammaware",

  // Thống kê lượt truy cập theo quốc gia: Cloudflare Web Analytics (miễn phí, không cookie).
  // Dán mã "token" Cloudflare cấp vào đây. Để trống thì không thống kê.
  analytics: { cloudflareToken: "" },

  // Nút "Tham gia" dưới khung DhammaPāṭha (Sư duyệt 30/11/2026, 23:05). Bật (true) khi Sư công bố lời mời
  // người góp sức và máy chủ dpt-api đã mở cửa tự đăng ký (PHASE = "D").
  dptJoinOpen: true,
  // Dải "Thư mời cùng làm với DhammaPāṭha" dưới tên DhammaWare ở trang chủ (Sư đồng ý 02/12/2026): chỉ bật trong thời gian kêu gọi; tắt thì đặt false.
  dptInvite: false, // Thư mời tạm ẩn (Sư dặn 11/12/2026); bật lại: đặt true

  // Đếm lượt tải qua GitHub Releases: TẮT, vì tệp cài nay đặt ngay trên dhammaware.org
  // và để trình duyệt người xem không phải gọi tới máy chủ GitHub (đúng với Chính sách bảo mật).
  githubRepo: "",

  // Biểu mẫu góp ý (Google Form) — cùng biểu mẫu với trong ứng dụng
  feedbackUrl: "",

  // Địa chỉ email liên hệ chính thức (chốt 16/11/2026). Để trống thì trang Góp ý không hiện email.
  contactEmail: "ujudhammo@dhammaware.org",

  // Đường dẫn tải cố định theo ứng dụng và phiên bản (hệ sinh thái DhammaWare, chốt 15/11/2026):
  //   https://dhammaware.org/download/<ứng dụng>/<phiên bản>/<tên tệp>, vd download/dhammakey/0.3.19/DhammaKey-0.3.19-x64.msi
  // Mỗi phiên bản một thư mục riêng trong thư mục download/ của kho; tệp đã đăng thì KHÔNG bao giờ thay.
  downloadBase: "https://dhammaware.org/download/",

  // Microsoft Store: tạm chưa dùng (chốt 15/11/2026: chỉ dùng cách miễn phí, bộ cài chưa ký số). Để trống.
  storeUrl: "",

  // Đường dẫn kết quả quét VirusTotal của tệp cài hiện tại (khi có)
  virustotal: "",

  // Bản DhammaKey hiện tại cho Windows
  dhammakey: {
    version: "0.4.1.25",
    released: "2026-12-30",             // ví dụ "2026-11-15"
    file: "DhammaKey-0.4.1.25-win-x64.msi",   // từ 0.4.0 bản .exe Setup sẽ thay (xem doc)
    size: "11,8 MB",
    sha256: "4f03acf20c317029e38e0208a7f11b95850d8122475b851cb60dd0c48dcec662",  // mã SHA-256 của tệp cài
    published: true,                    // đặt true khi tệp đã nằm ở download/dhammakey/<phiên bản>/<tên tệp>
    url: ""                             // chỉ điền khi muốn dùng một đường dẫn khác hẳn
  },

  // Tạm gỡ bản macOS khỏi trang Tải về và Hướng dẫn cài trong lúc chờ bản ký số với Apple (Tổng Biên tập dặn 30/11/2026).
  // 01/12/2026: đã đăng bản macOS ký số 0.4.1.45, đặt false. Không xoá dữ liệu bản macOS bên dưới, không đụng update/latest.json.
  macPaused: false,

  // sampajanna-builds:begin (do tools/release/publish_installers.py của kho sampajanna-source ghi, đừng sửa tay)
  sampajannaBuilds: {
    "sampajanna-mac-x64": {
      "version": "0.1.0",
      "released": "2026-12-09",
      "file": "Sampajanna-0.1.0-macos-intel.pkg",
      "size": "11,7 MB",
      "sha256": "38fba6b90165e64d7da743dd02f4972019e0a820805aacb75cd095c938a2b1bd",
      "beta": true
    },
    "sampajanna-win-x64": {
      "version": "0.1.0",
      "released": "2026-12-09",
      "file": "Sampajanna-0.1.0-windows-x64.msi",
      "size": "15,4 MB",
      "sha256": "1a04d1591455e4e6d411ff9bb044ab96b2a568937b7ee5a9f1e35c528806033a",
      "beta": true
    }
  },
  // sampajanna-builds:end

  // Mọi bản DhammaKey đã đăng, theo nền tảng và chip; khoá giống update/latest.json.
  // Do tools/release/publish_website.py (kho dhammakey) ghi cùng lúc với latest.json, đừng sửa tay.
  dhammakeyBuilds: {
    "dhammakey": {
      "version": "0.4.1.25",
      "released": "2026-12-30",
      "file": "DhammaKey-0.4.1.25-win-x64.msi",
      "size": "11,8 MB",
      "sha256": "4f03acf20c317029e38e0208a7f11b95850d8122475b851cb60dd0c48dcec662",
      "beta": false
    },
    "dhammakey-win-arm64": {
      "version": "0.4.1.25",
      "released": "2026-12-30",
      "file": "DhammaKey-0.4.1.25-win-arm64.msi",
      "size": "12,8 MB",
      "sha256": "d49b9f8709a15ec08eb042275fe7406ae4773fcdf7648b3483543bb3ba3edf4a",
      "beta": true
    },
    "dhammakey-mac-x64": {
      "version": "0.4.1.45",
      "released": "2026-12-01",
      "file": "DhammaKey-0.4.1.45-mac-x64.dmg",
      "size": "12,5 MB",
      "sha256": "fc54698674ca4d474ebb4bad006a1bf53d200535da516e710f79a09d2a661f9a",
      "beta": true
    },
    "dhammakey-mac-arm64": {
      "version": "0.4.1.45",
      "released": "2026-12-01",
      "file": "DhammaKey-0.4.1.45-mac-arm64.dmg",
      "size": "22,5 MB",
      "sha256": "c79ba01aaf76916267aff3a769586578e07700a7d9139bbfe15f7d880027857b",
      "beta": true
    },
    "dhammakey-linux-x64": {
      "version": "0.4.0.11",
      "released": "2026-12-30",
      "file": "DhammaKey-0.4.0.11-linux-x64.tar.gz",
      "size": "1,1 MB",
      "sha256": "ea79bac19d178ebd766b34e6ff8f49ebd95fb27537b21a96922f2fdbd8c48c13",
      "beta": true
    }
  },

  // Vài bản trước, giữ liên kết tải (publish_website.py ghi, đừng sửa tay).
  dhammakeyPrevious: {
    "dhammakey": [
      {
        "version": "0.4.1.24",
        "released": "2026-12-29",
        "file": "DhammaKey-0.4.1.24-win-x64.msi",
        "size": "11,6 MB",
        "sha256": "71d721c5fa5d41fd5ebe2fce43fa64b06666695b149fee2bd56cb4aff47a2c0c",
        "beta": false
      },
      {
        "version": "0.4.1.23",
        "released": "2026-12-25",
        "file": "DhammaKey-0.4.1.23-win-x64.msi",
        "size": "10,8 MB",
        "sha256": "95b9cce1a573a3aba070c6dc48cfbf7818157beaac9c51fb83b04e3f6714d9f6",
        "beta": false
      }
    ],
    "dhammakey-win-arm64": [
      {
        "version": "0.4.1.24",
        "released": "2026-12-29",
        "file": "DhammaKey-0.4.1.24-win-arm64.msi",
        "size": "12,6 MB",
        "sha256": "79a3448bce386ebe8f57877850d1501e477ea40b4f60d4024ebccec53ee9f58a",
        "beta": true
      },
      {
        "version": "0.4.1.23",
        "released": "2026-12-25",
        "file": "DhammaKey-0.4.1.23-win-arm64.msi",
        "size": "11,3 MB",
        "sha256": "f5b98a2d19780c8341cf77a7068a0aec3ebfd32ea377321368b2a674795990e0",
        "beta": true
      }
    ],
    "dhammakey-linux-x64": [
      {
        "version": "0.4.0.10",
        "released": "2026-12-29",
        "file": "DhammaKey-0.4.0.10-linux-x64.tar.gz",
        "size": "1,1 MB",
        "sha256": "2a34e32ee2e3d3effc437cc5de49082054be1496bd57a90e0f1428ed8ff02a96",
        "beta": true
      },
      {
        "version": "0.4.0.9",
        "released": "2026-12-25",
        "file": "DhammaKey-0.4.0.9-linux-x64.tar.gz",
        "size": "0,4 MB",
        "sha256": "c8aa824d91966dbe48909382d5ef9e3d8c6bcc66056788bd9582d89ba9908d0a",
        "beta": true
      }
    ]
  }
};
