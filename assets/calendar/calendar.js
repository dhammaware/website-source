// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang Lịch (/calendar/): lịch Bố-tát cả năm và mốc An cư. Mọi thứ tính và lưu trên máy đang đọc.
(function () {
  "use strict";
  var VERSION = "20270101j", STORE = "dw-calendar", SHARED = "dw-today", YEAR = 2027;
  var CALENDARS = ["vietnam", "myanmar", "thailand", "cambodia"];
  var root = document.documentElement, lang = root.lang.toLowerCase(), skin = "";
  var LOCALE = { vi: "vi", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[lang];

  // Nền theo lựa chọn ở trang chủ; chạy trong <head> để trang không nháy màu
  try { skin = localStorage.getItem("dw-skin") || ""; } catch (e) {}
  var mode = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" }[skin];
  if (mode) { root.setAttribute("data-skin", skin); root.setAttribute("data-mode", mode); }

  var text, table, years, box, said = "", tab = "month", month = 0, selected = "", expanded = false, picking = false;
  var choice = { calendar: "", who: "lay" }, own = {}, magha = "tabodwe";
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function save() { write(STORE, { v: 1, adjust: own, magha: magha }); }
  // Truyền thống và đối tượng dùng chung với khay "Hôm nay"
  function restore() {
    var shared = read(SHARED), mine = read(STORE);
    choice.calendar = CALENDARS.indexOf(shared.calendar) >= 0 ? shared.calendar : "myanmar";
    if (shared.who === "sangha") choice.who = "sangha";
    magha = mine.v === 1 && mine.magha === "tabaung" ? "tabaung" : "tabodwe";
    own = mine.v === 1 && mine.adjust && typeof mine.adjust === "object" ? mine.adjust : {};
  }
  function choose(key, value) {
    var shared = read(SHARED);
    choice[key] = value; shared[key] = value; write(SHARED, shared);
    selected = ""; expanded = false; draw(); focus("[data-" + key + "='" + value + "']");
  }

  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    [].concat(content == null ? [] : content).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function button(cls, content, act) { var b = el("button", cls, content); b.addEventListener("click", act); return b; }
  function focus(selector) { var f = document.querySelector(selector); if (f) f.focus(); }
  function fill(s, values) { return s.replace(/\{(\w)\}/g, function (all, k) { return k in values ? values[k] : all; }); }
  function pali(word, cls) { var e = el("i", cls || "cal-p", word); e.lang = "pi"; return e; }
  function date(iso, options) { return new Intl.DateTimeFormat(LOCALE, Object.assign({ timeZone: "UTC" }, options)).format(new Date(iso + "T12:00:00Z")); }
  function full(iso) { return lang === "vi" ? iso.split("-").reverse().join("/") : date(iso, { day: "numeric", month: "short", year: "numeric" }); }
  function short(iso) { return lang === "vi" ? iso.slice(8) + "/" + iso.slice(5, 7) : date(iso, { day: "numeric", month: "short" }); }
  function weekday(iso) { var w = date(iso, { weekday: "long" }); return w.charAt(0).toUpperCase() + w.slice(1); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }
  function addDays(iso, n) { return window.vassa.toIso(window.vassa.toDay(iso) + n); }

  function shape(tag, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  var ICONS = {
    gear: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10.3 3h3.4l.5 2.4 1.7 1 2.3-.8 1.700 3-1.800 1.600v2l1.800 1.600-1.700 3-2.300-.8-1.700 1-.5 2.400h-3.400l-.5-2.400-1.700-1-2.300.8-1.700-3 1.800-1.600v-2L4.100 8.600l1.700-3 2.300.8 1.700-1z",
    info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.500v.1",
    prev: "M14.500 6l-6 6 6 6", next: "M9.500 6l6 6-6 6",
    // Cốc lá dưới mưa: an cư; chắp tay: Tự tứ; y may theo ô ruộng: Kaṭhina
    rains: "M4 12.500 12 7l8 5.500M6.500 11.500V20h11v-8.500M10.500 20v-4.500h3V20M6 3v2M12 2v2M18 3v2",
    pavarana: "M12 3c-1.600 2.600-2.400 5.200-2.600 8.400L6 15.500 9.600 21 12 18.400V3M12 3c1.600 2.600 2.400 5.200 2.600 8.400l3.400 4.100L14.400 21 12 18.400",
    kathina: "M3.500 5h17v14h-17zM9 5v14M15 5v14M3.500 10H9M15 10h5.500M9 14h6"
  };
  function icon(name) {
    var svg = shape("svg", { viewBox: "0 0 24 24", width: "20", height: "20", "class": "cal-ico", "aria-hidden": "true" });
    svg.appendChild(shape("path", { d: ICONS[name] }));
    return svg;
  }
  // Nửa sáng của trăng mùng tám: bên phải là thượng huyền, bên trái là hạ huyền
  function half(c, r, phase) { return "M" + c + " " + (c - r) + "a" + r + " " + r + " 0 0 " + (phase === "waxing" ? 1 : 0) + " 0 " + 2 * r + "z"; }
  function moon(phase) {
    var svg = shape("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "class": "cal-moon " + phase, "aria-hidden": "true" });
    svg.appendChild(shape("circle", { cx: 8, cy: 8, r: 6.5 }));
    if (phase === "waxing" || phase === "waning") svg.appendChild(shape("path", { d: half(8, 6.5, phase) }));
    return svg;
  }
  // Vầng trăng lớn vẽ tại chỗ, không dùng ảnh
  function bigMoon(phase) {
    var svg = shape("svg", { viewBox: "0 0 200 200", "class": "cal-big " + phase, "aria-hidden": "true" });
    var defs = shape("defs", {}), glow = shape("radialGradient", { id: "cal-glow" });
    [["0.72", "0.55"], ["1", "0"]].forEach(function (s) { glow.appendChild(shape("stop", { offset: s[0], "stop-color": "#F1C96B", "stop-opacity": s[1] })); });
    var face = shape("radialGradient", { id: "cal-face", cx: ".4", cy: ".36", r: ".75" });
    [["0", "#FCF0CC"], ["0.7", "#EFD293"], ["1", "#D9AE62"]].forEach(function (s) { face.appendChild(shape("stop", { offset: s[0], "stop-color": s[1] })); });
    var clip = shape("clipPath", { id: "cal-lit" });
    clip.appendChild(phase === "full" ? shape("circle", { cx: 100, cy: 100, r: 72 }) : shape("path", { d: phase === "new" ? "M0 0z" : half(100, 72, phase) }));
    defs.appendChild(glow); defs.appendChild(face); defs.appendChild(clip); svg.appendChild(defs);
    if (phase === "full") svg.appendChild(shape("circle", { cx: 100, cy: 100, r: 99, fill: "url(#cal-glow)" }));
    svg.appendChild(shape("circle", { cx: 100, cy: 100, r: 72, "class": "cal-dark" }));
    var lit = shape("g", { "clip-path": "url(#cal-lit)" });
    lit.appendChild(shape("circle", { cx: 100, cy: 100, r: 72, fill: "url(#cal-face)" }));
    [[74, 72, 17], [112, 60, 10], [128, 92, 20], [86, 112, 13], [66, 104, 8], [118, 132, 9], [96, 90, 7], [140, 118, 6], [80, 140, 5]].forEach(function (c) {
      lit.appendChild(shape("circle", { cx: c[0], cy: c[1], r: c[2], fill: "#A87F3C", "fill-opacity": ".2" }));
    });
    svg.appendChild(lit);
    // Trăng hắc nguyệt: giữ một viền sáng mảnh và vài vệt mờ để vẫn nhận ra vầng trăng
    if (phase === "new") {
      [[74, 72, 17], [128, 92, 20], [86, 112, 13], [118, 132, 9]].forEach(function (c) { svg.appendChild(shape("circle", { cx: c[0], cy: c[1], r: c[2], fill: "#FCF0CC", "fill-opacity": ".07" })); });
      svg.appendChild(shape("path", { d: "M100 28a72 72 0 0 1 0 144a73 73 0 0 0 0-144z", fill: "#EFD293" }));
    }
    return svg;
  }

  function current() { return window.vassa.merge(years[YEAR][choice.calendar], own[choice.calendar + ":" + YEAR], YEAR); }
  function uposathas() {
    return table.calendars[choice.calendar].days.filter(function (e) {
      return e[0].slice(0, 4) === String(YEAR) && (choice.who !== "sangha" || e[1] === "full" || e[1] === "new");
    });
  }
  function nextDay() { var now = today(); return uposathas().filter(function (e) { return e[0] >= now; })[0]; }
  var PALI = { full: "Puṇṇamī", "new": "Amāvasī", waxing: "Aṭṭhamī", waning: "Aṭṭhamī" };
  var PHASE = { full: "legendFull", "new": "legendNew", waxing: "legendWaxing", waning: "legendWaning" };
  // Cách gọi ngày theo từng truyền thống; lịch Việt Nam gọi theo âm lịch
  function lunar(e) {
    if (choice.calendar !== "vietnam") return fill(text[e[1]], { n: e[2] });
    // Năm 2027 không nhuận: rằm tháng 1 dương là rằm tháng Chạp, từ tháng 2 là rằm tháng Giêng trở đi
    if (e[1] === "full") return text.lunarMonths ? fill(text.fullOf, { m: text.lunarMonths[(+e[0].slice(5, 7) + 10) % 12 + 1] }) : text.lunarFull;
    if (e[1] === "new") return fill(text.lunarEnd, { n: e[2] });
    return fill(e[2] <= 10 ? text.lunarEarly : text.lunarDay, { n: e[2] });
  }
  // Những gì rơi vào một ngày: kỳ Bố-tát, đại lễ, mốc An cư
  function events(iso) {
    var year = years[YEAR][choice.calendar], days = year.days, now = current(), d = now.dates, holidays = [];
    function add(name, term, note) { holidays.push({ name: name, term: term, note: note }); }
    if (iso === (magha === "tabaung" && year.maghaAlt ? year.maghaAlt : days.magha)) add("Māgha", "Māgha", text.descMagha);
    if (iso === days.vesakha) add("Vesākha", "Vesākha", text.descVesakha);
    if (iso === days.asalha) add("Āsāḷha", "Āsāḷha", text.descAsalha);
    if (iso === d.enter1) add(text.enter1, "Purimikā", text.descEnter1);
    if (iso === d.enter2) add(text.enter2, "Pacchimikā", text.descEnter2);
    if (iso === d.pavarana1) add(text.pavarana1, "Pavāraṇā", text.descPavarana);
    if (iso === d.pavarana2) add(text.pavarana2, "Pavāraṇā", text.descPavarana);
    if (iso === d.kathinaStart) add(text.kathina, "Kaṭhina", fill(text.descKathina, { d: full(d.kathinaEnd) }));
    return { day: uposathas().filter(function (e) { return e[0] === iso; })[0], holidays: holidays };
  }
  function title(ev) {
    return (ev.holidays.length ? ev.holidays.map(function (h) { return h.name; }) : ev.day ? [text[PHASE[ev.day[1]]]] : []).join(" · ");
  }
  // Nội dung mô tả một ngày, dùng cho khung nổi và cho phần mở rộng ở đáy
  function describe(iso, ev) {
    var out = [el("strong", null, weekday(iso) + ", " + full(iso))];
    if (ev.day) out.push(el("p", "cal-line1", [moon(ev.day[1]), el("span", null, [lunar(ev.day) + " · ", pali(PALI[ev.day[1]])])]));
    ev.holidays.forEach(function (h) { out.push(el("p", null, [el("b", null, h.name), " ", h.term === h.name ? "" : pali(h.term), el("br"), h.note])); });
    return out;
  }

  // ---- Khung nổi khi rê chuột hoặc đi bằng bàn phím ----
  var tip = null, timer = 0, muted = "";
  function hideTip(now) {
    clearTimeout(timer);
    timer = setTimeout(function () { if (tip) { tip.remove(); tip = null; } }, now ? 0 : 180);
  }
  function showTip(cell, iso) {
    if (iso === muted) return;
    var ev = events(iso);
    clearTimeout(timer); if (tip) { tip.remove(); tip = null; }
    if (!ev.day && !ev.holidays.length) return;
    tip = el("div", "cal-tip", describe(iso, ev)); tip.id = "cal-tip"; tip.setAttribute("role", "tooltip");
    tip.addEventListener("pointerenter", function () { clearTimeout(timer); });
    tip.addEventListener("pointerleave", function () { hideTip(); });
    document.body.appendChild(tip);
    var r = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, view = document.documentElement.clientWidth;
    var left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, view - w - 8));
    var top = r.bottom + 6 + h > window.innerHeight - 8 && r.top - h - 6 > 8 ? r.top - h - 6 : r.bottom + 6;
    tip.style.left = left + window.scrollX + "px"; tip.style.top = top + window.scrollY + "px";
  }

  function segment(key, ids, label) {
    var seg = el("div", "cal-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", label);
    ids.forEach(function (id) {
      var b = button(null, text[id], function () { choose(key, id); });
      b.dataset[key] = id; b.setAttribute("aria-pressed", String(id === choice[key]));
      seg.appendChild(b);
    });
    return seg;
  }

  // ---- Thẻ tâm điểm tuần trăng ----
  function era() {
    var now = today(), cur = null;
    if (now > table.until) return "";
    table.calendars[choice.calendar].yearBE.forEach(function (x) { if (x[0] <= now) cur = x; });
    return cur ? text.yearBE.replace("{n}", cur[1]) : "";
  }
  function hero() {
    var e = nextDay(), d = current().dates, parts = [el("p", "cal-be", era())];
    if (e) {
      var left = window.vassa.toDay(e[0]) - window.vassa.toDay(today());
      var what = { p: text[PHASE[e[1]]], n: left };
      parts.push(bigMoon(e[1]), el("div", "cal-count", [
        el("p", "cal-label", text.nextLabel),
        el("h2", null, fill(left === 0 ? text.todayIs : left === 1 ? text.countOne : text.countdown, what)),
        el("p", "cal-term", [pali(PALI[e[1]]), " · " + full(e[0])]),
        el("p", "cal-sub", lunar(e))]));
    }
    parts.push(el("p", "cal-summary", [
      el("span", null, fill(text.summary, { y: YEAR, a: short(d.enter1), b: short(d.pavarana1) })),
      el("span", null, fill(text.traditionIs, { t: text[choice.calendar] }))]));
    return el("section", "cal-card cal-hero", parts);
  }

  // ---- Thẻ "Lịch tháng" ----
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function go(m) { month = Math.max(1, Math.min(12, m)); selected = ""; expanded = false; picking = false; draw(); }
  function monthName(m, long) { return date(YEAR + "-" + pad(m) + "-01", { month: long ? "long" : "short" }); }
  function monthHead() {
    var prev = button("cal-arrow", icon("prev"), function () { go(month - 1); focus("[data-act=prev]"); });
    var next = button("cal-arrow", icon("next"), function () { go(month + 1); focus("[data-act=next]"); });
    prev.dataset.act = "prev"; next.dataset.act = "next"; prev.disabled = month === 1; next.disabled = month === 12;
    prev.setAttribute("aria-label", text.prevMonth); next.setAttribute("aria-label", text.nextMonth);
    var head = button("cal-month", monthName(month, true) + " · " + YEAR, function () { picking = !picking; draw(); focus("[data-act=pick]"); });
    head.dataset.act = "pick"; head.setAttribute("aria-expanded", String(picking)); head.title = text.pickMonth;
    return el("div", "cal-mh", [prev, head, next]);
  }
  function monthPicker() {
    var grid = el("div", "cal-pickm");
    for (var m = 1; m <= 12; m++) (function (n) {
      var b = button(null, monthName(n), function () { go(n); focus("[data-act=pick]"); });
      b.setAttribute("aria-pressed", String(n === month)); b.dataset.m = n; grid.appendChild(b);
    })(m);
    return grid;
  }
  function select(iso) { selected = iso; expanded = false; draw(); focus("[data-d='" + iso + "']"); }
  function monthGrid() {
    var first = YEAR + "-" + pad(month) + "-01", offset = (new Date(first + "T12:00:00Z").getUTCDay() + 6) % 7;
    var count = new Date(Date.UTC(YEAR, month, 0)).getUTCDate(), rows = Math.ceil((offset + count) / 7);
    var now = today(), next = nextDay(), grid = el("div", "cal-grid");
    for (var w = 0; w < 7; w++) grid.appendChild(el("span", w === 6 ? "cal-wd sun" : "cal-wd", date(addDays("2027-01-04", w), { weekday: lang === "en" ? "short" : "narrow" })));
    if (lang === "vi") [].forEach.call(grid.children, function (c, i) { c.textContent = i === 6 ? "CN" : "T" + (i + 2); });
    for (var i = 0; i < rows * 7; i++) {
      var iso = addDays(first, i - offset);
      if (iso.slice(0, 7) !== first.slice(0, 7)) { grid.appendChild(el("span", "cal-day out", el("b", null, String(+iso.slice(8))))); continue; }
      (function (iso) {
        var ev = events(iso), cls = "cal-day";
        if (ev.holidays.length) cls += " holy";
        if (next && next[0] === iso) cls += " next";
        if (iso === now) cls += " today";
        if (iso === selected) cls += " sel";
        var b = button(cls, [el("b", null, String(+iso.slice(8))), ev.day ? moon(ev.day[1]) : ""], function () { muted = iso; select(iso); });
        b.dataset.d = iso; b.setAttribute("aria-pressed", String(iso === selected));
        var name = title(ev); b.setAttribute("aria-label", full(iso) + (name ? ", " + name : ""));
        b.addEventListener("pointerenter", function (p) { if (p.pointerType === "mouse") showTip(b, iso); });
        b.addEventListener("pointerleave", function () { if (b.isConnected) muted = ""; hideTip(); });
        b.addEventListener("focus", function () { if (b.matches(":focus-visible")) showTip(b, iso); });
        b.addEventListener("blur", function () { hideTip(); });
        grid.appendChild(b);
      })(iso);
    }
    return grid;
  }
  function detail() {
    var ev = events(selected), name = title(ev), parts = [];
    if (ev.day) parts.push(moon(ev.day[1]));
    var line = el("span", "cal-dl", [el("b", null, short(selected)), name ? " · " + name : " · " + weekday(selected)]);
    if (ev.day) { line.appendChild(document.createTextNode(" · ")); line.appendChild(pali(PALI[ev.day[1]])); }
    parts.push(line);
    if (ev.holidays.length) {
      var more = button("cal-more", expanded ? text.less : text.details, function () { expanded = !expanded; draw(); focus("[data-act=more]"); });
      more.dataset.act = "more"; more.setAttribute("aria-expanded", String(expanded)); parts.push(more);
    }
    var out = [el("div", "cal-detail", parts)];
    if (expanded && ev.holidays.length) out.push(el("div", "cal-open", describe(selected, ev)));
    var wrap = el("div", null, out); wrap.setAttribute("aria-live", "polite");
    return wrap;
  }
  function monthPanel() {
    var next = nextDay();
    if (!selected || +selected.slice(5, 7) !== month) {
      var here = uposathas().filter(function (e) { return +e[0].slice(5, 7) === month; });
      selected = next && +next[0].slice(5, 7) === month ? next[0] : here[0][0];
    }
    return [monthHead(), picking ? monthPicker() : monthGrid(), detail()];
  }

  // ---- Thẻ "An cư" ----
  function reset() { delete own[choice.calendar + ":" + YEAR]; save(); said = ""; draw(); }
  function retreatPanel() {
    var now = current(), d = now.dates, changed = Object.keys(now.changed).length > 0;
    function stage(mark, label, term, value, own, sub) {
      return el("li", own ? "own" : null, [el("span", "cal-dot", icon(mark)), el("div", null, [
        el("h3", null, label), pali(term), el("p", "cal-d", value), sub ? el("p", "cal-sub", sub) : "", own ? el("small", "cal-tag", text.own) : ""])]);
    }
    var list = el("ol", "cal-stages", [
      stage("rains", text.enter1, "Purimikā", full(d.enter1), now.changed.enter1),
      stage("rains", text.enter2, "Pacchimikā", full(d.enter2), now.changed.enter2),
      stage("pavarana", text.pavarana, "Pavāraṇā", full(d.pavarana1), now.changed.pavarana1 || now.changed.pavarana2, fill(text.second, { d: full(d.pavarana2) })),
      stage("kathina", text.kathina, "Kaṭhina", short(d.kathinaStart) + " – " + full(d.kathinaEnd), now.changed.pavarana1)]);
    var out = [el("h2", "cal-h2", text.retreat), list];
    if (changed) {
      var b = button("cal-b", text.reset, function () { reset(); focus("[data-tab=retreat]"); }); b.dataset.act = "reset";
      out.push(el("div", "cal-bar", [el("span", "cal-tag", text.own), b]));
    }
    return out;
  }

  // ---- Thẻ "Cả năm" ----
  function jump(iso) { tab = "month"; month = +iso.slice(5, 7); selected = iso; expanded = false; picking = false; draw(); focus("[data-d='" + iso + "']"); }
  function yearPanel() {
    var year = years[YEAR][choice.calendar], days = year.days, d = current().dates;
    var majors = [magha === "tabaung" && year.maghaAlt ? year.maghaAlt : days.magha, days.vesakha, days.asalha, d.enter1, d.enter2, d.pavarana1, d.kathinaStart, d.pavarana2]
      .filter(function (x, i, all) { return x && all.indexOf(x) === i; }).sort();
    var big = el("ul", "cal-majors", majors.map(function (iso) {
      return el("li", null, button(null, [el("b", null, short(iso)), el("span", null, title(events(iso)))], function () { jump(iso); }));
    }));
    var rows = el("ul", "cal-yr");
    for (var m = 1; m <= 12; m++) {
      var list = uposathas().filter(function (e) { return +e[0].slice(5, 7) === m; });
      rows.appendChild(el("li", null, [el("span", null, monthName(m))].concat(list.map(function (e) {
        var b = button(null, [moon(e[1]), String(+e[0].slice(8))], function () { jump(e[0]); });
        b.setAttribute("aria-label", full(e[0]) + ", " + text[PHASE[e[1]]]); return b;
      }))));
    }
    return [el("div", "cal-scroll", [el("h2", "cal-h2", text.majors), big, el("h2", "cal-h2", text.uposathaList), rows,
      el("p", "cal-n", fill(text.until, { d: full(table.until) }))])];
  }

  // ---- Hộp Cài đặt và Chú thích ----
  function adjust(key, value) {
    var id = choice.calendar + ":" + YEAR, mine = Object.assign({}, own[id]), base = years[YEAR][choice.calendar];
    if (value && value !== base[key]) mine[key] = value; else delete mine[key];
    var refused = value && !window.vassa.merge(base, mine, YEAR).changed[key] && value !== base[key];
    if (!refused) { if (Object.keys(mine).length) own[id] = mine; else delete own[id]; save(); }
    said = refused ? text.badDate : ""; draw(); focus("dialog [name='" + key + "']");
  }
  function settings() {
    var now = current(), d = now.dates, year = years[YEAR][choice.calendar];
    var fields = window.vassa.KEYS.map(function (key) {
      var input = el("input"); input.type = "date"; input.name = key; input.value = d[key]; input.min = YEAR + "-01-01"; input.max = YEAR + "-12-31";
      input.addEventListener("change", function () { adjust(key, input.value); });
      return el("label", null, [el("span", null, text[key]), input]);
    });
    var status = el("p", "cal-n", said); status.setAttribute("role", "status");
    var out = [el("h3", null, text.who), segment("who", ["lay", "sangha"], text.who), el("p", "cal-n", text.whoNote),
      el("h3", null, text.adjust), el("p", "cal-n", text.adjustNote), el("div", "cal-f", fields), status];
    if (Object.keys(now.changed).length) { var r = button("cal-b", text.reset, function () { reset(); focus("dialog [data-close]"); }); r.dataset.act = "reset"; out.push(r); }
    if (year.maghaAlt) {
      var seg = el("div", "cal-seg cal-magha"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Māgha");
      [["tabodwe", year.days.magha], ["tabaung", year.maghaAlt]].forEach(function (x) {
        var b = button(null, text[x[0]] + " " + short(x[1]), function () { magha = x[0]; save(); draw(); focus("dialog [data-magha='" + x[0] + "']"); });
        b.dataset.magha = x[0]; b.setAttribute("aria-pressed", String(magha === x[0])); seg.appendChild(b);
      });
      out.push(el("h3", null, "Māgha"), seg, el("p", "cal-n", text.tipMagha));
    }
    out.push(el("h3", null, text.language), languages());
    return out;
  }
  function languages() {
    var nav = el("nav", "cal-lang");
    [["vi", "/calendar/", "Tiếng Việt", "vi"], ["en", "/en/calendar/", "English", "en"], ["zh-hant", "/zh-hant/calendar/", "繁體中文", "zh-Hant"], ["zh-hans", "/zh-hans/calendar/", "简体中文", "zh-Hans"]].forEach(function (x) {
      var a = el("a", null, x[2]); a.href = x[1]; a.lang = x[3]; if (x[0] === lang) a.setAttribute("aria-current", "page"); nav.appendChild(a);
    });
    return nav;
  }
  function about() {
    var items = [["full", "Puṇṇamī"], ["new", "Amāvasī"], ["waxing", "Aṭṭhamī"], ["waning", "Aṭṭhamī"]];
    return [el("ul", "cal-legend", items.map(function (x) { return el("li", null, [moon(x[0]), el("span", null, [text[PHASE[x[0]]] + " · ", pali(x[1])])]); })),
      el("p", null, text.aboutRing), el("p", null, text.tipRetreat), el("p", null, text.aboutSource), el("p", null, text.tipMagha)];
  }
  var dialog, opened = "";
  function fillDialog() {
    var close = button("cal-b", text.close, function () { dialog.close(); }); close.dataset.close = "1";
    dialog.textContent = "";
    dialog.setAttribute("aria-label", text[opened]);
    dialog.appendChild(el("div", "cal-dh", [el("h2", "cal-h2", text[opened]), close]));
    (opened === "settings" ? settings() : about()).forEach(function (e) { dialog.appendChild(e); });
  }
  function open(which) { opened = which; said = ""; fillDialog(); dialog.showModal(); }

  function draw() {
    hideTip(true);
    box.textContent = "";
    var bar = document.getElementById("cal-pick"); bar.textContent = ""; bar.appendChild(segment("calendar", CALENDARS, text.tradition));
    var tabs = el("div", "cal-tabs"); tabs.setAttribute("role", "tablist");
    [["month", "tabMonth"], ["retreat", "tabRetreat"], ["year", "tabYear"]].forEach(function (x) {
      var b = button(null, text[x[1]], function () { tab = x[0]; picking = false; draw(); focus("[data-tab=" + x[0] + "]"); });
      b.dataset.tab = x[0]; b.id = "cal-tab-" + x[0]; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === x[0])); b.setAttribute("aria-controls", "cal-panel");
      tabs.appendChild(b);
    });
    var panel = el("div", "cal-panel", tab === "month" ? monthPanel() : tab === "retreat" ? retreatPanel() : yearPanel());
    panel.id = "cal-panel"; panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", "cal-tab-" + tab);
    box.appendChild(hero());
    box.appendChild(el("section", "cal-card cal-main", [tabs, panel]));
    if (dialog.open) fillDialog();
  }

  function json(path) { return fetch(path + "?v=" + VERSION).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideTip(true); });
  document.addEventListener("DOMContentLoaded", function () {
    box = document.getElementById("cal");
    dialog = document.getElementById("cal-dialog");
    restore();
    Promise.all([json("/assets/i18n/today-" + lang + ".json"), json("/assets/i18n/calendar-" + lang + ".json"), json("/assets/today/uposatha-days.json"), json("/assets/calendar/vassa.json")])
      .then(function (r) {
        // Chữ chung (truyền thống, tuần trăng) lấy ở tệp của khay "Hôm nay"; tệp riêng của trang đè lên
        text = Object.assign({}, r[0], r[1]); table = r[2]; years = r[3].years;
        var now = today();
        month = now.slice(0, 4) === String(YEAR) ? +now.slice(5, 7) : now < String(YEAR) ? 1 : 12;
        [["settings", "gear"], ["about", "info"]].forEach(function (x) {
          var b = document.getElementById("cal-" + x[0]); b.appendChild(icon(x[1])); b.setAttribute("aria-label", text[x[0]]); b.title = text[x[0]]; b.hidden = false;
          b.addEventListener("click", function () { open(x[0]); });
        });
        dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
        document.documentElement.classList.add("cal-ready");
        draw();
      }).catch(function () {
        // Không tải được dữ liệu thì nói rõ để người đọc mở lại
        box.textContent = "";
        box.appendChild(el("p", "cal-n", { vi: "Chưa tải được dữ liệu. Xin mở lại sau giây lát.", en: "The data could not be loaded. Please open this again in a moment.", "zh-hant": "資料未能載入，請稍後再開啟。", "zh-hans": "资料未能加载，请稍后再打开。" }[lang]));
      });
  });
})();
