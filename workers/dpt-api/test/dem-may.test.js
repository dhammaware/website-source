// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCheck, parseDownload } from '../src/dem-may.js';

test('nhãn kiểm bản mới: đọc đúng loại máy, không giữ gì khác', () => {
  assert.deepEqual(parseCheck('DhammaKey/0.4.1.22 (windows 10.0.22631; x64; tuan)'),
    { kind: 'kiem', os: 'windows', os_ver: '10.0.22631', arch: 'x64', app_ver: '0.4.1.22', ly_do: 'tuan' });
  assert.equal(parseCheck('DhammaKey/0.4.1.52 (macos 14.5; arm64; tay)').os, 'macos');
  assert.equal(parseCheck('DhammaKey/0.4.1 (linux ubuntu-22.04; x64; tuan)').os_ver, 'ubuntu-22.04');
  assert.equal(parseCheck('DhammaKey').os, 'cu');
  assert.equal(parseCheck('Mozilla/5.0 (Windows NT 10.0)'), null);
  assert.equal(parseCheck('DhammaKey/0.4.1.22 (windows 10; x64; tuan) evil'), null);
  assert.equal(parseCheck('DhammaKey/0.4.1.22 (windows <b>; x64; tuan)'), null);
  assert.equal(parseCheck(null), null);
});

test('tải bộ cài: nền tảng, chip theo tên tệp; trình tải nhiều mảnh chỉ đếm mảnh đầu', () => {
  const c = parseDownload('/download/dhammakey/0.4.1.8/DhammaKey-0.4.1.8-win-x64.msi', null);
  assert.deepEqual(c, { kind: 'tai', os: 'windows', os_ver: '', arch: 'x64', app_ver: '0.4.1.8', ly_do: '' });
  assert.equal(parseDownload('/download/dhammakey/0.4.1.45/DhammaKey-0.4.1.45-mac-arm64.dmg', 'bytes=0-').os, 'macos');
  assert.equal(parseDownload('/download/dhammakey/0.4.0/DhammaKey-0.4.0-linux-x64.tar.gz').os, 'linux');
  assert.equal(parseDownload('/download/dhammakey/0.4.1.8/DhammaKey-0.4.1.8-win-x64.msi', 'bytes=1000-'), null);
  assert.equal(parseDownload('/download/dhammakey/0.4.1.8/DhammaKey-0.4.1.9-win-x64.msi'), null);
  assert.equal(parseDownload('/download/dhammakey/0.4.1.8/DhammaKey-0.4.1.8-win-x64.msi.sha256'), null);
});
