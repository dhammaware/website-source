// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyCap, checkDisplayName, checkEmail, k16, shouldPause, canInvite, selfSignupOpen, canReview, newcomerState, newPendingLimit, pickRecheck, vnDayStart, DAY_MS } from '../src/rules.js';

test('trần mỗi ngày 20 → 50 → không giới hạn', () => {
  assert.equal(dailyCap(0), 20); assert.equal(dailyCap(29), 20);
  assert.equal(dailyCap(30), 50); assert.equal(dailyCap(79), 50);
  assert.equal(dailyCap(80), Infinity);
});

test('tên hiển thị: nhận pháp danh, chặn dạng email và số điện thoại', () => {
  assert.ok(checkDisplayName('Pháp Trực').ok);
  assert.ok(checkDisplayName('Bhikkhu Dhammasāra').ok);
  assert.ok(checkDisplayName('Tâm An 2').ok);
  assert.equal(checkDisplayName('a@b.com').code, 'name_email');
  assert.equal(checkDisplayName('minh chấm com').code, 'name_email');
  assert.equal(checkDisplayName('0912 345 678').code, 'name_phone');
  assert.equal(checkDisplayName('+84912345678').code, 'name_phone');
  assert.equal(checkDisplayName('www.abc').code, 'name_link');
  assert.equal(checkDisplayName('<b>x</b>').code, 'name_chars');
  assert.equal(checkDisplayName('x').code, 'name_short');
  assert.equal(checkDisplayName('  Tâm   An  ').name, 'Tâm An');
});

test('email', () => {
  assert.equal(checkEmail(' A@B.Org ').email, 'a@b.org');
  assert.equal(checkEmail('abc').ok, false);
});

test('K16 mức Vừa', () => {
  const now = Date.UTC(2027, 3, 1);
  const decided = [];
  for (let w = 0; w < 11; w++) for (let i = 0; i < 9; i++) decided.push({ accepted: true, at: now - (11 - w) * 7 * DAY_MS + i * 1000 });
  decided.push({ accepted: false, at: now - DAY_MS });
  const r = k16(decided, now);
  assert.equal(r.kept, 99); assert.ok(r.accuracy > 0.85); assert.ok(r.weeks >= 8); assert.ok(r.spanWeeks >= 10);
  assert.equal(r.eligible, true);
  assert.equal(k16(decided.slice(0, 50), now).eligible, false);   // chưa đủ 80 việc
});

test('tự tạm dừng dưới 60% trong 20 việc gần nhất', () => {
  assert.equal(shouldPause(Array(19).fill(false)), false);           // chưa đủ 20 việc
  assert.equal(shouldPause([...Array(11).fill(false), ...Array(9).fill(true)]), true);
  assert.equal(shouldPause([...Array(8).fill(false), ...Array(12).fill(true)]), false);
});

test('ai được mời theo giai đoạn', () => {
  assert.equal(canInvite('quan_tri', 'A'), true);
  assert.equal(canInvite('kiem_duyet', 'B'), false);
  assert.equal(canInvite('kiem_duyet', 'C'), true);
  assert.equal(canInvite('ra_soat', 'D'), false);
  assert.equal(selfSignupOpen('C'), false); assert.equal(selfSignupOpen('D'), true);
});

test('giai đoạn mới: đủ 10 hàng được xem và giữ từ 8 thì hết', () => {
  const t = (n) => Array(n).fill(true), f = (n) => Array(n).fill(false);
  assert.deepEqual(newcomerState(t(9)), { seen: 9, kept: 9, done: false });        // chưa đủ 10 hàng được xem
  assert.deepEqual(newcomerState([...f(2), ...t(8)]), { seen: 10, kept: 8, done: true });
  assert.deepEqual(newcomerState([...f(3), ...t(7)]), { seen: 10, kept: 7, done: false });
  assert.deepEqual(newcomerState([...t(10), ...f(10)]), { seen: 10, kept: 10, done: true });   // chỉ tính 10 hàng gần nhất
});

test('người ở giai đoạn mới chưa được kiểm bài', () => {
  assert.equal(canReview('kiem_duyet'), true); assert.equal(canReview('kiem_duyet', 1), false);
  assert.equal(canReview('ra_soat'), false);
});

test('ngày theo giờ Việt Nam', () => {
  const t = Date.UTC(2026, 10, 29, 18, 0);            // 01:00 ngày 30/11 giờ VN
  assert.equal(new Date(vnDayStart(t)).toISOString(), '2026-11-29T17:00:00.000Z');
});

test('mẫu xem lại lượt hai: khoảng 10%', () => {
  assert.equal(pickRecheck(0), true);
  assert.equal(pickRecheck(0.099), true);
  assert.equal(pickRecheck(0.1), false);
  assert.equal(pickRecheck(0.99), false);
});
test('trần hàng chờ của người mới: 10, hạ còn 5 khi 5 hàng được xem gần nhất giữ dưới 60%', () => {
  const t = n => Array(n).fill(true), f = n => Array(n).fill(false);
  assert.equal(newPendingLimit([]), 10);                       // chưa có hàng nào được xem
  assert.equal(newPendingLimit([...f(4)]), 10);                // chưa đủ 5 hàng: chưa đủ dữ kiện
  assert.equal(newPendingLimit([...t(5)]), 10);
  assert.equal(newPendingLimit([...t(3), ...f(2)]), 10);       // 3/5 = 60%: chưa hạ
  assert.equal(newPendingLimit([...t(2), ...f(3)]), 5);        // 2/5 = 40%: hạ
  assert.equal(newPendingLimit([...f(5)]), 5);
  assert.equal(newPendingLimit([...t(5), ...f(10)]), 10);      // chỉ xét 5 hàng mới nhất: phục hồi thì trở lại 10
});
