/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · "Việc đã làm" (Tổng Biên tập giao 08/12/2026): người góp sức xem lại từng câu đã chỉnh, xem cả bài
   với các hàng của mình được tô, và lấy báo cáo riêng (in hoặc CSV). Máy chủ: workers/dpt-api/src/viec.js (/history),
   chỉ trả việc của chính người đăng nhập. Dùng chung máy gọi, người đăng nhập, ngôn ngữ của assets/dpt-tnv.js (window.dptTnv).
   Quy tắc: mọi chữ từ máy chủ đưa vào trang bằng textContent, không bao giờ innerHTML. */
(() => {
  'use strict';
  const H = () => window.dptTnv, W = window.dptWord;
  if (!H() || !W) return;
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const T = {
    vi: {
      btn: 'Việc đã làm', back: '← Về việc cần làm', h: 'Việc quý vị đã làm',
      priv: 'Chỉ quý vị thấy trang này. Người khác không xem được việc của quý vị; tên hiển thị của quý vị chỉ công khai ở những chữ đã được chấp nhận.',
      sent: 'Đã gửi', kept: 'Được giữ lại', pending: 'Đang chờ người kiểm', ret: 'Được trả lại',
      sua: 'Sửa chữ', dong_y: 'Đồng ý bản máy', lech: 'Báo câu lệch chỗ', suttas: 'Số bài', days: 'Số ngày có làm',
      p_all: 'Tất cả', p30: '30 ngày', p7: '7 ngày', f_sutta: 'Bài', f_st: 'Kết quả', f_k: 'Việc', all: 'Tất cả',
      csv: 'Tải bảng CSV', rep: 'Xem báo cáo để in', view: 'Xem cả bài, tô việc của tôi', more: (n) => `Xem thêm ${n} hàng`,
      rows: (n) => `${n} hàng`, of: (n, t) => `${n} hàng · ${t} hàng của bài`, none: 'Chưa có việc nào trong khoảng này.',
      st: { giu: 'Được giữ', cho: 'Chờ người kiểm', tra: 'Trả lại', qt: 'Chờ Quản trị', nhan: 'Quản trị đã ghi nhận', tra_ve: 'Hàng đã về hàng việc' },
      k: { sua: 'Sửa chữ', dong_y: 'Đồng ý bản máy', lech: 'Báo lệch' },
      agree: 'Đồng ý bản máy, không đổi chữ nào',
      lech_so: (p) => `Báo câu Việt lệch chỗ: ứng với câu Pāli ${p}`, lech_thieu: 'Báo câu Việt lệch chỗ: một bên thiếu câu',
      note_ret: 'Ghi chú người kiểm: ', trunc: (n) => `Chỉ hiện ${n} việc gần nhất; số tổng ở trên vẫn đủ.`, err: 'Chưa tải được danh sách. Xin thử lại.',
      // xem cả bài
      v_h: 'Đang xem việc của riêng quý vị', v_sub: (n) => `${n} hàng quý vị đã làm, tô nền`, prev: '◀ Hàng trước của tôi', next: 'Hàng sau của tôi ▶',
      only: 'Chỉ hiện hàng của tôi', to_list: '← Về danh sách việc của tôi', open_page: 'Mở trang kinh', c1: 'Pāli', c2: 'Việt · bản dịch Hòa thượng Thích Minh Châu',
      c3: 'Bản của tôi', mine: (s) => 'Quý vị đã làm · ' + s, nope: '—', loading: 'Đang mở bài…', v_err: 'Chưa mở được bài này. Xin quý vị thử lại.',
      // báo cáo
      r_h: 'Báo cáo người góp sức · DhammaPāṭha', r_per: (a, b) => `${a} đến ${b}`, r_all: 'từ lúc bắt đầu', r_made: (d) => `lập ngày ${d}`,
      r_by_k: 'Theo loại việc', r_by_s: 'Theo bài', r_ch: 'Các chữ đã sửa', r_sutta: 'Bài', r_row: 'Hàng', r_done: 'Hàng đã làm', r_wait: 'Chờ', r_last: 'Lần cuối',
      r_chg: 'Máy → quý vị', r_res: 'Kết quả', r_day: 'Ngày', print: 'In hoặc lưu PDF', r_back: '← Về danh sách', r_more: (n) => `… còn ${n} dòng`,
      r_foot: 'Chỉ gồm việc của tài khoản này. Không có email, không có việc của người khác. Tên hiển thị chỉ công khai ở những chữ đã được chấp nhận.',
      csv_h: ['Bài', 'Hàng', 'Việc', 'Chữ máy', 'Chữ của tôi', 'Kết quả', 'Ngày'],
    },
    en: {
      btn: 'Work I have done', back: '← Back to work', h: 'Work you have done',
      priv: 'Only you can see this page. Nobody else sees your work; your display name is public only on words that were accepted.',
      sent: 'Sent', kept: 'Kept', pending: 'Awaiting a check', ret: 'Returned',
      sua: 'Word changes', dong_y: 'Agreed with machine', lech: 'Misplaced sentences', suttas: 'Suttas', days: 'Days worked',
      p_all: 'All', p30: '30 days', p7: '7 days', f_sutta: 'Sutta', f_st: 'Result', f_k: 'Kind', all: 'All',
      csv: 'Download CSV', rep: 'View printable report', view: 'View whole sutta, mark my work', more: (n) => `Show ${n} more rows`,
      rows: (n) => `${n} rows`, of: (n, t) => `${n} rows · ${t} rows in the sutta`, none: 'No work in this period.',
      st: { giu: 'Kept', cho: 'Awaiting check', tra: 'Returned', qt: 'With administrators', nhan: 'Noted by administrators', tra_ve: 'Row back in the queue' },
      k: { sua: 'Word change', dong_y: 'Agreed', lech: 'Misplaced' },
      agree: 'Agreed with the machine, no word changed',
      lech_so: (p) => `Reported misplaced sentence: belongs to Pāli ${p}`, lech_thieu: 'Reported misplaced sentence: one side is missing',
      note_ret: 'Checker note: ', trunc: (n) => `Showing the latest ${n} items; totals above are complete.`, err: 'Could not load the list. Please try again.',
      v_h: 'Viewing only your own work', v_sub: (n) => `${n} rows you did, shaded`, prev: '◀ My previous row', next: 'My next row ▶',
      only: 'Show only my rows', to_list: '← Back to my list', open_page: 'Open the sutta page', c1: 'Pāli', c2: 'Vietnamese · translation by Ven. Thích Minh Châu',
      c3: 'My version', mine: (s) => 'You did this · ' + s, nope: '—', loading: 'Opening the sutta…', v_err: 'Could not open this sutta. Please try again.',
      r_h: 'Contributor report · DhammaPāṭha', r_per: (a, b) => `${a} to ${b}`, r_all: 'since the start', r_made: (d) => `made on ${d}`,
      r_by_k: 'By kind of work', r_by_s: 'By sutta', r_ch: 'Words you changed', r_sutta: 'Sutta', r_row: 'Row', r_done: 'Rows done', r_wait: 'Waiting', r_last: 'Last time',
      r_chg: 'Machine → you', r_res: 'Result', r_day: 'Date', print: 'Print or save as PDF', r_back: '← Back to the list', r_more: (n) => `… ${n} more lines`,
      r_foot: 'Only the work of this account. No email, nothing from anyone else. Your display name is public only on words that were accepted.',
      csv_h: ['Sutta', 'Row', 'Kind', 'Machine word', 'My word', 'Result', 'Date'],
    },
  };
  const L = () => T[H().lang()] || T.vi;
  const lc = () => (H().lang() === 'vi' ? 'vi-VN' : 'en-GB');
  const dstr = (ms) => new Date(ms).toLocaleDateString(lc());
  const tstr = (ms) => dstr(ms) + ' ' + new Date(ms).toLocaleTimeString(lc(), { hour: '2-digit', minute: '2-digit' });

  H().addTips({
    hv_sum: 'Các số tính cho chính quý vị trong khoảng thời gian đã chọn. "Được giữ" là việc đã qua người kiểm lượt hai; "Chờ" là chưa ai kiểm.',
    hv_period: 'Chọn khoảng thời gian cho cả trang và báo cáo. Bấm là tải lại số liệu, không đổi gì trong kho kinh.',
    hv_filter: 'Lọc danh sách bên dưới theo bài, kết quả hoặc loại việc. Chỉ đổi cách xem trên máy này.',
    hv_csv: 'Tải về một bảng CSV (mở được bằng Excel) gồm đúng các dòng việc của quý vị trong khoảng đã chọn. Không có email, không có việc của ai khác.',
    hv_rep: 'Mở bản báo cáo gọn của riêng quý vị để in hoặc lưu PDF. Chỉ tạo ngay trên máy này, không gửi đi đâu.',
    hv_view: 'Mở cả bài ngay tại đây, tô nền các hàng quý vị đã làm, kèm câu của quý vị. Không đổi gì trong bài.',
    hv_st: 'Được giữ: người kiểm lượt hai đồng ý. Chờ người kiểm: chưa ai xem. Trả lại: người kiểm chưa đồng ý, có thể kèm ghi chú. Chờ Quản trị: hàng báo lệch chỗ đang được xem.',
    hv_only: 'Ẩn các hàng quý vị không làm để dễ lướt qua việc của mình.',
    hv_nav: 'Nhảy tới hàng trước hoặc hàng sau trong số các hàng quý vị đã làm.',
  }, {
    hv_sum: 'These numbers are yours only, for the period chosen. "Kept" means a second checker agreed; "Awaiting" means nobody has checked yet.',
    hv_period: 'Chooses the period for the page and the report. It reloads your figures and changes nothing in the sutta library.',
    hv_filter: 'Filters the list below by sutta, result or kind of work. It only changes how you see it on this device.',
    hv_csv: 'Downloads a CSV table (opens in Excel) with exactly your own rows for the chosen period. No email, nothing from anyone else.',
    hv_rep: 'Opens a short report of your own work to print or save as PDF. Made on this device only, sent nowhere.',
    hv_view: 'Opens the whole sutta here with your rows shaded, with your sentences. Nothing in the sutta changes.',
    hv_st: 'Kept: a second checker agreed. Awaiting check: nobody has looked yet. Returned: the checker did not agree, maybe with a note. With administrators: a misplaced-sentence report is being looked at.',
    hv_only: 'Hides the rows you did not work on so you can skim your own work.',
    hv_nav: 'Jumps to the previous or next row among the rows you did.',
  });
  const info = (k) => H().info(k);

  let data = null, days = 0, fSutta = '', fSt = '', fK = '', shown = new Map(), mode = 'list';

  // ---- Chữ đã đổi: so từng chữ của câu máy với câu của người góp sức (số chữ luôn bằng nhau, vì câu đã khoá) ----
  function changes(it) {
    if (!it.old || !it.new) return [];
    const a = W.split(it.old), b = W.split(it.new), out = [];
    for (let i = 1; i < a.length && i < b.length; i += 2) if (a[i] !== b[i]) out.push([a[i], b[i]]);
    return out;
  }
  const changeText = (it) => changes(it).map((c) => c[0] + ' → ' + c[1]).join('; ');
  function stKey(it) { return it.st; }
  const badge = (it) => { const b = mk('span', 'badge ' + ({ giu: 'ok', cho: 'wait', qt: 'wait', tra: 'ret' }[it.st] || ''), L().st[it.st]); return b; };
  function itemText(it) {
    const C = L();
    if (it.k === 'dong_y') return C.agree;
    if (it.k === 'lech') return it.pali ? C.lech_so(it.pali.replace(/,/g, ', ')) : C.lech_thieu;
    return '';
  }

  // ---- Khung chính ----
  function mount() {
    if ($('v-hist')) return;
    const s = mk('section', 'tnv-work hv'); s.id = 'v-hist'; s.hidden = true;
    s.append(mk('div', 'hv-root'));
    $('v-work').parentNode.insertBefore(s, $('v-work').nextSibling);
    const head = document.querySelector('#v-work .tnv-head');
    const b = mk('button', 'btn btn-2 btn-s'); b.type = 'button'; b.id = 'hv-open'; b.addEventListener('click', () => open());
    head.insertBefore(b, head.querySelector('#practice-again'));
  }
  function setOn(on) { document.body.classList.toggle('hv-on', on); $('v-hist').hidden = !on; if (on) window.scrollTo(0, 0); }
  function open() { mode = 'list'; setOn(true); load(); }
  function close() { setOn(false); if (location.hash === '#history') history.replaceState(null, '', location.pathname); window.scrollTo(0, 0); }

  async function load() {
    const root = $('v-hist').firstChild; root.replaceChildren(mk('p', 'tnv-small', '…'));
    try { data = await H().api('/history', { days }); } catch (e) { root.replaceChildren(mk('p', 'notice', L().err)); return; }
    shown = new Map(); draw();
  }

  function seg() {
    const C = L(), box = mk('span', 'seg'); box.setAttribute('role', 'group');
    [[0, C.p_all], [30, C.p30], [7, C.p7]].forEach(([d, t]) => {
      const b = mk('button', days === d ? 'on' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(days === d));
      b.addEventListener('click', () => { days = d; load(); }); box.append(b);
    });
    return box;
  }
  function select(label, opts, val, on) {
    const l = mk('label', '', label + ' '), s = document.createElement('select');
    opts.forEach(([v, t]) => { const o = mk('option', '', t); o.value = v; s.append(o); });
    s.value = val; s.addEventListener('change', () => on(s.value)); l.append(s); return l;
  }
  const visible = () => data.items.filter((x) => (!fSutta || x.sutta === fSutta) && (!fSt || x.st === fSt) && (!fK || x.k === fK));
  const daysWorked = () => new Set(data.items.map((x) => new Date(x.at + 7 * 3600e3).toISOString().slice(0, 10))).size;

  function draw() {
    if (mode === 'report') return drawReport();
    const C = L(), root = $('v-hist').firstChild, S = data.summary;
    setText($('hv-open'), C.btn);
    root.replaceChildren();
    const head = mk('div', 'tnv-head'); head.append(mk('h2', '', C.h));
    const back = mk('button', 'btn btn-2 btn-s', C.back); back.type = 'button'; back.addEventListener('click', close); head.append(back);
    root.append(head, mk('p', 'tnv-small', C.priv));
    const sum = mk('div', 'hv-sum');
    [['sent', S.sent], ['kept', S.kept], ['pending', S.pending], ['ret', S.returned]].forEach(([k, n]) => {
      const d = mk('div'); d.append(mk('b', '', String(n))); const sp = mk('span', '', C[k]); sp.append(info('hv_sum')); d.append(sp); sum.append(d);
    });
    root.append(sum);
    const pr = mk('p', 'tnv-prog');
    [['sua', S.sua], ['dong_y', S.dong_y], ['lech', S.lech], ['suttas', S.suttas], ['days', daysWorked()]].forEach(([k, n]) => {
      const sp = mk('span', '', C[k] + ' '); sp.append(mk('b', '', String(n))); pr.append(sp);
    });
    root.append(pr);
    const sutta = [...new Set(data.items.map((x) => x.sutta))];
    const f = mk('div', 'hv-filter'); f.append(seg(), info('hv_period'));
    f.append(select(C.f_sutta, [['', `${C.all} (${sutta.length})`], ...sutta.map((s) => [s, H().code(s)])], fSutta, (v) => { fSutta = v; shown = new Map(); draw(); }));
    f.append(select(C.f_st, [['', C.all], ...Object.entries(C.st)], fSt, (v) => { fSt = v; shown = new Map(); draw(); }));
    f.append(select(C.f_k, [['', C.all], ...Object.entries(C.k)], fK, (v) => { fK = v; shown = new Map(); draw(); }), info('hv_filter'));
    f.append(mk('span', 'sp'));
    const tools = mk('span', 'hv-tools');
    const csv = mk('button', 'btn btn-2 btn-s', C.csv); csv.type = 'button'; csv.addEventListener('click', downloadCsv);
    const rep = mk('button', 'btn btn-s', C.rep); rep.type = 'button'; rep.addEventListener('click', () => { mode = 'report'; draw(); window.scrollTo(0, 0); });
    tools.append(csv, info('hv_csv'), rep, info('hv_rep')); f.append(tools);
    root.append(f);
    const list = visible();
    if (!list.length) root.append(mk('p', 'tnv-card tnv-empty', C.none));
    const groups = new Map();
    list.forEach((x) => { if (!groups.has(x.sutta)) groups.set(x.sutta, []); groups.get(x.sutta).push(x); });
    for (const [s, rows] of groups) root.append(group(s, rows));
    if (data.truncated) root.append(mk('p', 'tnv-small', C.trunc(data.items.length)));
  }
  const setText = (e, t) => { e.textContent = t == null ? '' : String(t); };

  function group(sutta, rows) {
    const C = L(), g = mk('section', 'hv-sutta'), h = mk('h3');
    h.append(H().code(sutta)); const sub = mk('small', '', ''); h.append(sub);
    H().title(sutta).then((t) => { if (t) sub.textContent = '· ' + t.split(' · ').slice(1).join(' · '); });
    h.append(mk('span', 'sp'), mk('small', '', C.of(rows.length, rows[0].total)));
    const v = mk('button', 'btn btn-s', C.view); v.type = 'button'; v.addEventListener('click', () => viewSutta(sutta)); h.append(v, info('hv_view'));
    g.append(h);
    const lim = shown.get(sutta) || 8;
    rows.slice(0, lim).forEach((it) => g.append(rowEl(it)));
    if (rows.length > lim) {
      const m = mk('button', 'btn btn-2 btn-s', C.more(rows.length - lim)); m.type = 'button';
      m.addEventListener('click', () => { shown.set(sutta, lim + 40); draw(); });
      const d = mk('div', 'hv-row hv-more'); d.append(mk('span'), m, mk('span')); g.append(d);
    }
    return g;
  }
  function rowEl(it) {
    const C = L(), r = mk('div', 'hv-row'), mid = mk('div'), cell = mk('div', 'chg');
    r.append(mk('span', 'no', it.row));
    if (it.k === 'sua') {
      changes(it).forEach((c, i) => { if (i) cell.append('; '); cell.append(mk('del', '', c[0]), ' → ', mk('ins', '', c[1])); });
    } else { cell.textContent = itemText(it); if (it.k === 'dong_y') cell.classList.add('mut'); }
    const meta = [C.k[it.k], tstr(it.at)];
    if (it.note) meta.push(C.note_ret + '"' + it.note + '"');
    mid.append(cell, mk('div', 'meta', meta.join(' · ')));
    const act = mk('div', 'act'); act.append(badge(it), info('hv_st'));
    r.append(mid, act); return r;
  }

  // ---- CSV (bảng của riêng người dùng; ô bắt đầu bằng = + - @ được chặn để Excel không hiểu là công thức) ----
  const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  function downloadCsv() {
    const C = L(), out = [C.csv_h.map(cell).join(',')];
    visible().forEach((it) => {
      const ch = changes(it);
      out.push([H().code(it.sutta), it.row, C.k[it.k], ch.map((c) => c[0]).join('; '), ch.map((c) => c[1]).join('; ') || itemText(it), C.st[it.st],
        new Date(it.at).toISOString().slice(0, 10)].map(cell).join(','));
    });
    const blob = new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = mk('a'); a.href = URL.createObjectURL(blob); a.download = 'dhammapatha-viec-da-lam.csv'; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ---- Báo cáo riêng (in hoặc lưu PDF) ----
  function drawReport() {
    const C = L(), root = $('v-hist').firstChild, S = data.summary, items = data.items;
    root.replaceChildren();
    const bar = mk('div', 'hv-bar'); const back = mk('button', 'btn btn-2 btn-s', C.r_back); back.type = 'button'; back.addEventListener('click', () => { mode = 'list'; draw(); });
    const pr = mk('button', 'btn btn-s', C.print); pr.type = 'button'; pr.addEventListener('click', () => window.print());
    const csv = mk('button', 'btn btn-2 btn-s', C.csv); csv.type = 'button'; csv.addEventListener('click', downloadCsv);
    bar.append(back, mk('span', 'sp'), pr, info('hv_rep'), csv, info('hv_csv')); root.append(bar);
    const pg = mk('article', 'hv-page');
    pg.append(mk('h1', '', C.r_h));
    const times = items.map((x) => x.at), lo = Math.min(...times), hi = Math.max(...times);
    const per = items.length ? (days ? C['p' + days] + ' · ' : '') + C.r_per(dstr(lo), dstr(hi)) : C.r_all;
    pg.append(mk('p', 'sub', `${data.name} · ${per} · ${C.r_made(dstr(Date.now()))}`));
    const k = mk('div', 'hv-sum');
    [['sent', S.sent], ['kept', S.kept], ['pending', S.pending], ['ret', S.returned]].forEach(([key, n]) => { const d = mk('div'); d.append(mk('b', '', String(n)), C[key]); k.append(d); });
    pg.append(k);
    const table = (head, rows) => {
      const t = mk('table'), tr = mk('tr'); head.forEach((h) => tr.append(mk('th', '', h))); t.append(tr);
      rows.forEach((r) => { const x = mk('tr'); r.forEach((c) => { if (c instanceof Node) { const td = mk('td'); td.append(c); x.append(td); } else x.append(mk('td', '', c)); }); t.append(x); });
      return t;
    };
    pg.append(mk('h2', '', C.r_by_k), table([C.sua, C.dong_y, C.lech, C.suttas, C.days], [[S.sua, S.dong_y, S.lech, S.suttas, daysWorked()].map(String)]));
    const bySutta = new Map();
    items.forEach((x) => { const a = bySutta.get(x.sutta) || { n: 0, giu: 0, cho: 0, tra: 0, last: 0 }; a.n++; if (x.st === 'giu') a.giu++; else if (x.st === 'tra') a.tra++; else a.cho++; a.last = Math.max(a.last, x.at); bySutta.set(x.sutta, a); });
    pg.append(mk('h2', '', C.r_by_s), table([C.r_sutta, C.r_done, C.kept, C.r_wait, C.ret, C.r_last],
      [...bySutta].map(([s, a]) => [H().code(s), a.n, a.giu, a.cho, a.tra, dstr(a.last)].map(String))));
    const ch = items.filter((x) => x.k === 'sua'), cap = 60;
    if (ch.length) {
      pg.append(mk('h2', '', C.r_ch));
      const rows = ch.slice(0, cap).map((it) => {
        const c = mk('span'); changes(it).forEach((w, i) => { if (i) c.append('; '); c.append(mk('del', '', w[0]), ' → ', mk('ins', '', w[1])); });
        return [`${H().code(it.sutta)} · ${it.row}`, c, C.st[it.st], dstr(it.at)];
      });
      pg.append(table([`${C.r_sutta} · ${C.r_row}`, C.r_chg, C.r_res, C.r_day], rows));
      if (ch.length > cap) pg.append(mk('p', 'tnv-small', C.r_more(ch.length - cap) + ' (CSV)'));
    }
    pg.append(mk('p', 'foot', C.r_foot));
    root.append(pg);
  }

  // ---- Xem cả bài, tô việc của tôi ----
  const pageCache = new Map();
  async function pageRows(sutta) {
    if (pageCache.has(sutta)) return pageCache.get(sutta);
    const r = await fetch('/dpt/' + encodeURIComponent(sutta) + '/', { credentials: 'same-origin' });
    if (!r.ok) throw new Error('page');
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    const rows = Array.from(doc.querySelectorAll('.cols > .para.pali')).map((pali) => ({ pali, vi: pali.nextElementSibling }));
    pageCache.set(sutta, rows); return rows;
  }
  async function viewSutta(sutta) {
    const C = L(), root = $('v-hist').firstChild; mode = 'view';
    root.replaceChildren(mk('p', 'tnv-small', C.loading)); window.scrollTo(0, 0);
    let rows; try { rows = await pageRows(sutta); } catch (e) { root.replaceChildren(mk('p', 'notice', C.v_err)); mode = 'list'; return; }
    const mine = new Map();   // số hàng → việc mới nhất của hàng ấy (data.items đã xếp mới trước)
    data.items.filter((x) => x.sutta === sutta).forEach((x) => { if (!mine.has(x.no)) mine.set(x.no, x); });
    const bar = mk('div', 'hv-vbar'), nav = mk('span', 'hv-nav');
    bar.append(mk('b', '', C.v_h), mk('span', 'mut', `${H().code(sutta)} · ${C.v_sub(mine.size)}`), mk('span', 'sp'));
    const prev = mk('button', 'btn btn-2 btn-s', C.prev), next = mk('button', 'btn btn-2 btn-s', C.next); prev.type = next.type = 'button';
    nav.append(prev, next, info('hv_nav')); bar.append(nav);
    const lab = mk('label', 'only'), cb = document.createElement('input'); cb.type = 'checkbox'; lab.append(cb, ' ' + C.only, info('hv_only')); bar.append(lab);
    const toList = mk('a', 'hv-back', C.to_list); toList.href = '#history'; toList.addEventListener('click', (e) => { e.preventDefault(); mode = 'list'; draw(); });
    const pg = mk('a', 'hv-back', C.open_page); pg.href = '/dpt/' + encodeURIComponent(sutta) + '/';
    bar.append(toList, pg);
    const cols = mk('div', 'cols hv-cols');
    ['c1', 'c2', 'c3'].forEach((k) => cols.append(mk('div', 'col-h' + (k === 'c3' ? ' ok' : ''), C[k])));
    const els = [];
    rows.forEach((r, i) => {
      const it = mine.get(i + 1), no = i + 1;
      const a = document.importNode(r.pali, true), b = r.vi ? document.importNode(r.vi, true) : mk('p', 'para'), c = mk('p', 'para');
      if (it) {
        [a, b, c].forEach((e) => e.classList.add('toi'));
        c.append(mk('span', 'n', it.row));
        if (it.k === 'sua') {
          const old = W.split(it.old), nw = W.split(it.new);
          nw.forEach((part, j) => { if (j % 2 === 1 && old[j] !== part) c.append(mk('b', 'fx', part)); else c.append(part); });
        } else c.append(itemText(it));
        const meta = mk('div', 'hv-tag'); meta.append(mk('span', 'badge ' + ({ giu: 'ok', cho: 'wait', qt: 'wait', tra: 'ret' }[it.st] || ''), C.mine(C.st[it.st])), mk('span', 'badge', tstr(it.at)));
        c.append(meta); a.dataset.hvNo = String(no);
      } else { c.append(mk('span', 'ph', C.nope)); }
      cols.append(a, b, c); els.push({ no, mine: !!it, nodes: [a, b, c] });
    });
    const mineEls = els.filter((x) => x.mine);
    let at = -1;
    const go = (d) => {
      if (!mineEls.length) return; at = (at + d + mineEls.length) % mineEls.length;
      mineEls[at].nodes[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    cb.addEventListener('change', () => els.forEach((x) => x.nodes.forEach((n) => { n.hidden = cb.checked && !x.mine; })));
    root.replaceChildren(bar, cols);
    if (mineEls.length) { at = -1; go(1); }
  }

  function render() {
    mount(); setText($('hv-open'), L().btn);
    if (document.body.classList.contains('hv-on') && data) draw();
    if (location.hash === '#history' && !document.body.classList.contains('hv-on')) open();
  }
  window.dptViec = { render };
  // Trang có thể đã vẽ xong trước khi tệp này nạp xong (defer): vẽ nút ngay nếu đã đăng nhập và đang ở khung việc.
  if (H().me() && !$('v-work').hidden) render();
})();
