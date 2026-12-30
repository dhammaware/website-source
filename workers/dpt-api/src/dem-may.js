// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Đếm máy dùng DhammaKey theo loại máy, không biết là ai (Tổng Biên tập quyết 03/12/2026).
// 1. Ứng dụng đọc https://dhammaware.org/update/latest.json, nhãn User-Agent dạng
//      DhammaKey/0.4.1.22 (windows 10.0.22631; x64; tuan)
//    Worker cộng 1 vào ô (ngày, hệ điều hành, đời, chip, phiên bản, lý do) rồi trả tệp như cũ.
//    Bản cũ chỉ gửi "DhammaKey": đếm vào ô "cu". Nhãn khác (trình duyệt, máy dò) không đếm.
// 2. Tải bộ cài /download/dhammakey/<phiên bản>/<tên tệp>: tên tệp cho biết nền tảng và chip.
// Không lưu IP, không lưu nguyên nhãn, không mã máy. Lỗi khi đếm không bao giờ làm hỏng việc trả tệp.
import { vnDayKey, DAY_MS } from './rules.js';

const UA = /^DhammaKey\/(\d{1,3}(?:\.\d{1,4}){1,3}) \((windows|macos|linux) ([a-z0-9.\-]{0,32}); (x64|x86|arm64|khac); (tuan|ngay|tay)\)$/;
const FILE = /^\/download\/dhammakey\/(\d{1,3}(?:\.\d{1,4}){1,3})\/DhammaKey-\1-(win|mac|linux)-(x64|arm64)\.(?:msi|dmg|tar\.gz)$/;
const OS = { win: 'windows', mac: 'macos', linux: 'linux' };

// Trả về ô cần cộng, hoặc null nếu không đếm.
export function parseCheck(ua) {
  if (ua === 'DhammaKey') return { kind: 'kiem', os: 'cu', os_ver: '', arch: '', app_ver: '', ly_do: '' };
  const m = UA.exec(ua || '');
  if (!m) return null;
  return { kind: 'kiem', os: m[2], os_ver: m[3], arch: m[4], app_ver: m[1], ly_do: m[5] };
}

export function parseDownload(pathname, range) {
  const m = FILE.exec(pathname);
  if (!m) return null;
  if (range && !/^bytes=0-/.test(range)) return null;   // trình tải chia nhiều mảnh: chỉ đếm mảnh đầu
  return { kind: 'tai', os: OS[m[2]], os_ver: '', arch: m[3], app_ver: m[1], ly_do: '' };
}

export async function addCount(env, cell, now) {
  await env.DB.prepare(
    `INSERT INTO dem_may (day, kind, os, os_ver, arch, app_ver, ly_do, n) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT(day, kind, os, os_ver, arch, app_ver, ly_do) DO UPDATE SET n = n + 1`)
    .bind(vnDayKey(now), cell.kind, cell.os, cell.os_ver, cell.arch, cell.app_ver, cell.ly_do).run();
}

// Gọi từ fetch(): trả Response nếu đường dẫn này thuộc phần đếm, ngược lại null.
export function countAndPass(request, env, ctx) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  let cell = null;
  if (url.pathname === '/update/latest.json') cell = parseCheck(request.headers.get('User-Agent'));
  else if (url.pathname.startsWith('/download/dhammakey/')) {
    if (request.method === 'GET') cell = parseDownload(url.pathname, request.headers.get('Range'));
  } else return null;
  if (cell) ctx.waitUntil(addCount(env, cell, Date.now()).catch(e => console.log('dem_may', e && e.message)));
  return fetch(request);   // trả tệp tĩnh của website như cũ
}

// Số liệu cho Quản trị. Mỗi máy tự kiểm 7 ngày một lần, nên tổng lượt "tuan" trong 7 ngày ≈ số máy đang dùng.
export async function deviceSummary(env, now) {
  const today = vnDayKey(now), from7 = vnDayKey(now - 7 * DAY_MS), from30 = vnDayKey(now - 30 * DAY_MS);
  const all = async (sql, ...b) => (await env.DB.prepare(sql).bind(...b).all()).results;
  return {
    may_7_ngay: await all(
      `SELECT os, arch, SUM(n) AS n FROM dem_may WHERE kind = 'kiem' AND ly_do IN ('tuan', '') AND day > ?
        GROUP BY os, arch ORDER BY n DESC`, from7),
    doi_he_dieu_hanh: await all(
      `SELECT os, os_ver, SUM(n) AS n FROM dem_may WHERE kind = 'kiem' AND ly_do IN ('tuan', '') AND day > ?
        GROUP BY os, os_ver ORDER BY n DESC LIMIT 30`, from7),
    phien_ban: await all(
      `SELECT os, app_ver, SUM(n) AS n FROM dem_may WHERE kind = 'kiem' AND day > ?
        GROUP BY os, app_ver ORDER BY n DESC LIMIT 30`, from7),
    hom_nay: await all(
      `SELECT kind, os, arch, ly_do, SUM(n) AS n FROM dem_may WHERE day = ? GROUP BY kind, os, arch, ly_do ORDER BY n DESC`, today),
    tai_30_ngay: await all(
      `SELECT os, arch, app_ver, SUM(n) AS n FROM dem_may WHERE kind = 'tai' AND day > ?
        GROUP BY os, arch, app_ver ORDER BY n DESC`, from30),
  };
}
