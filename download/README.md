# Tệp cài theo ứng dụng và phiên bản

Mỗi ứng dụng một thư mục, mỗi phiên bản một thư mục con: `download/<ứng dụng>/<phiên bản>/<tên tệp>`,
ví dụ `download/dhammakey/0.4.0/DhammaKey-0.4.0-x64.msi` (từ bản sau 0.4.0: `DhammaKey-Setup-x.y.z.exe`).
Đường dẫn công khai: `https://dhammaware.org/download/dhammakey/0.4.0/DhammaKey-0.4.0-x64.msi`.
Tên ứng dụng: chữ thường, không dấu, không cách (`dhammakey`).
Tệp đã đăng thì không bao giờ thay hay xoá (các máy đang cập nhật dựa vào đường dẫn này); sửa gì cũng ra số phiên bản mới.
SHA-256 tính trên chính tệp đặt ở đây (`certutil -hashfile <tệp> SHA256`, đổi chữ thường) và phải khớp `update/latest.json` và `config.js`.
Giới hạn của Cloudflare Pages: mỗi tệp tối đa 25 MiB.
