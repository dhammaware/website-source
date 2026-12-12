// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Điểm đo tốc độ cho ứng dụng Sampajañña (/api/speed/*). KHÔNG phải tính năng của website: không trang, không liên kết.
// Tách hẳn: không đụng D1, khoá, phiên đăng nhập; không ghi nhật ký; không lưu IP hay nội dung.
// Tắt mặc định (biến SPEED_ENABLED khác "1" thì trả 404). Chỉ bật sau khi trang Chính sách đã sửa và Sư duyệt.
//
// GIỚI HẠN: gói miễn phí tính mọi lượt gọi (kể cả lượt bị từ chối) vào hạn 100.000 lượt/ngày của CẢ tài khoản.
// Các trần dưới đây chỉ nằm trong bộ nhớ của từng máy chủ (isolate): hạn chế lạm dụng, KHÔNG bảo đảm trần chung.

export const SPEED_PREFIX = '/api/speed/';
export const MAX_DOWN = 10_000_000;   // byte mỗi yêu cầu (khớp SpeedConfig trong ứng dụng)
export const MAX_UP = 4_000_000;
export const LIMIT_IP_PER_MIN = 200;  // một lần đo khoảng 60 đến 100 yêu cầu
export const LIMIT_PER_DAY = 5000;    // mỗi isolate

const perIp = new Map();              // chỉ trong bộ nhớ, xoá sau mỗi phút
let minute = 0, day = 0, dayCount = 0;

export function resetSpeedLimits() { perIp.clear(); minute = 0; day = 0; dayCount = 0; }

export function allow(ip, now) {
  const m = Math.floor(now / 60000), d = Math.floor(now / 86400000);
  if (d !== day) { day = d; dayCount = 0; }
  if (m !== minute) { minute = m; perIp.clear(); }
  const n = (perIp.get(ip) || 0) + 1;
  if (n > LIMIT_IP_PER_MIN || dayCount >= LIMIT_PER_DAY || (perIp.size >= 5000 && n === 1)) return false;
  perIp.set(ip, n);
  dayCount++;
  return true;
}

// Khối ngẫu nhiên dùng lại (không nén được bằng cửa sổ 32 KB của gzip; loại octet-stream cũng không được nén).
let block = null;
function randomBlock() {
  if (!block) {
    block = new Uint8Array(256 * 1024);
    for (let i = 0; i < block.length; i += 65536) crypto.getRandomValues(block.subarray(i, i + 65536));
  }
  return block;
}

const HEADERS = {
  'Cache-Control': 'no-store, no-transform',
  'Content-Encoding': 'identity',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

function reply(status, request, body = null, extra = {}) {
  const colo = request.cf && request.cf.colo;
  return new Response(body, { status, headers: { ...HEADERS, ...(colo ? { 'X-Speed-Colo': colo } : {}), ...extra } });
}

export async function speed(request, env, now = Date.now()) {
  // Chỉ ứng dụng: trình duyệt gọi chéo trang thì có Origin, và không tự gắn được header riêng.
  if (env.SPEED_ENABLED !== '1' || request.headers.get('X-Sampajanna-Speed') !== '1' || request.headers.has('Origin'))
    return reply(404, request);
  const url = new URL(request.url);
  const down = url.pathname === SPEED_PREFIX + 'down' && request.method === 'GET';
  const up = url.pathname === SPEED_PREFIX + 'up' && request.method === 'POST';
  if (!down && !up) return reply(404, request);
  if (!allow(request.headers.get('CF-Connecting-IP') || '', now)) return reply(429, request, null, { 'Retry-After': '60' });

  if (down) {
    const q = url.searchParams.get('bytes') || '';
    if (!/^\d{1,8}$/.test(q) || Number(q) > MAX_DOWN) return reply(400, request);
    let left = Number(q);
    const body = left === 0 ? null : new ReadableStream({
      pull(c) {
        const b = randomBlock();
        const n = Math.min(left, b.length);
        c.enqueue(b.slice(0, n));
        left -= n;
        if (left === 0) c.close();
      },
    });
    return reply(200, request, body, { 'Content-Type': 'application/octet-stream' });
  }

  const len = request.headers.get('Content-Length');
  if (len === null) return reply(411, request);
  if (!/^\d{1,8}$/.test(len) || Number(len) > MAX_UP) return reply(413, request);
  if (request.body) {   // đọc rồi bỏ, không giữ
    const reader = request.body.getReader();
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.byteLength;
      if (got > MAX_UP) { await reader.cancel(); return reply(413, request); }
    }
  }
  return reply(200, request);
}
