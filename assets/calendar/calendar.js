// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang Lịch (/calendar/): lịch Bố-tát cả năm và mốc An cư. Mọi thứ tính và lưu trên máy đang đọc.
(function () {
  "use strict";
  var VERSION = "20270101x", STORE = "dw-calendar", SHARED = "dw-today", YEAR = 2027;
  var CALENDARS = ["vietnam", "myanmar", "thailand", "cambodia"];
  var root = document.documentElement, lang = root.lang.toLowerCase(), skin = "";
  var LOCALE = { vi: "vi", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[lang];

  // Nền theo lựa chọn ở trang chủ; chạy trong <head> để trang không nháy màu
  try { skin = localStorage.getItem("dw-skin") || ""; } catch (e) {}
  var mode = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" }[skin];
  if (mode) { root.setAttribute("data-skin", skin); root.setAttribute("data-mode", mode); }

  var text, table, years, box, said = "", tab = "month", month = 0, selected = "", expanded = false, picking = false;
  var choice = { calendar: "", who: "lay" }, own = {}, magha = "tabodwe", lunarOn = false;
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function save() { write(STORE, { v: 1, adjust: own, magha: magha, lunar: lunarOn }); }
  // Truyền thống và đối tượng dùng chung với khay "Hôm nay"
  function restore() {
    var shared = read(SHARED), mine = read(STORE);
    choice.calendar = CALENDARS.indexOf(shared.calendar) >= 0 ? shared.calendar : "myanmar";
    if (shared.who === "sangha") choice.who = "sangha";
    magha = mine.v === 1 && mine.magha === "tabaung" ? "tabaung" : "tabodwe";
    lunarOn = mine.v === 1 && mine.lunar === true;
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
    print: "M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z",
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
  // Vầng trăng lớn của ngày hôm nay, vẽ tại chỗ, không dùng ảnh
  function bigMoon() {
    var now = new Date(); now.setHours(12, 0, 0, 0);
    var p = window.moonPhase.phase(now.getTime());
    var svg = shape("svg", { viewBox: "0 0 200 200", "class": "cal-big", "aria-hidden": "true" });
    var defs = shape("defs", {}), glow = shape("radialGradient", { id: "cal-glow" });
    [["0.72", "0.55"], ["1", "0"]].forEach(function (s) { glow.appendChild(shape("stop", { offset: s[0], "stop-color": "#F1C96B", "stop-opacity": s[1] })); });
    var face = shape("radialGradient", { id: "cal-face", cx: ".4", cy: ".36", r: ".75" });
    [["0", "#FCF0CC"], ["0.7", "#EFD293"], ["1", "#D9AE62"]].forEach(function (s) { face.appendChild(shape("stop", { offset: s[0], "stop-color": s[1] })); });
    var clip = shape("clipPath", { id: "cal-lit" });
    clip.appendChild(shape("path", { d: window.moonPhase.litPath(p, 100, 72) }));
    defs.appendChild(glow); defs.appendChild(face); defs.appendChild(clip); svg.appendChild(defs);
    if (p.lit > 0.95) svg.appendChild(shape("circle", { cx: 100, cy: 100, r: 99, fill: "url(#cal-glow)" }));
    svg.appendChild(shape("circle", { cx: 100, cy: 100, r: 72, "class": "cal-dark" }));
    var craters = [[74, 72, 17], [112, 60, 10], [128, 92, 20], [86, 112, 13], [66, 104, 8], [118, 132, 9], [96, 90, 7], [140, 118, 6], [80, 140, 5]];
    function spots(into, color, opacity) {
      craters.forEach(function (c) { into.appendChild(shape("circle", { cx: c[0], cy: c[1], r: c[2], fill: color, "fill-opacity": opacity })); });
    }
    spots(svg, "#FCF0CC", ".07");
    var lit = shape("g", { "clip-path": "url(#cal-lit)" });
    lit.appendChild(shape("circle", { cx: 100, cy: 100, r: 72, fill: "url(#cal-face)" }));
    spots(lit, "#A87F3C", ".2");
    svg.appendChild(lit);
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
    if (e[1] === "full") return text.lunarMonths ? fill(text.fullOf, { m: text.lunarMonths[window.vnLunar.fromSolar(e[0]).month] }) : text.lunarFull;
    if (e[1] === "new") return fill(text.lunarEnd, { n: e[2] });
    return fill(e[2] <= 10 ? text.lunarEarly : text.lunarDay, { n: e[2] });
  }
  // Ngày âm lịch chỉ hiện khi người đọc bật và đang chọn lịch Việt Nam, không đắp sang lịch nước khác
  function lunarDate(iso) { return lunarOn && choice.calendar === "vietnam" ? window.vnLunar.fromSolar(iso) : null; }
  function lunarLine(x) { return fill(x.leap ? text.lunarLeap : text.lunarDate, { d: x.day, m: x.month }); }
  function lunarCell(x) { return el("small", "cal-am", x.day === 1 ? "1/" + x.month + (x.leap ? text.leapMark : "") : String(x.day)); }
  // Những gì rơi vào một ngày: kỳ Bố-tát, đại lễ, mốc An cư
  function events(iso) {
    var year = years[YEAR][choice.calendar], days = year.days, now = current(), d = now.dates, holidays = [];
    function add(name, term, note) { holidays.push({ name: name, term: term, note: note }); }
    if (iso === (magha === "tabaung" && year.maghaAlt ? year.maghaAlt : days.magha)) add(text.nameMagha, "Māgha", text.descMagha);
    if (iso === days.vesakha) add(text.nameVesakha, "Vesākha", text.descVesakha);
    if (iso === days.asalha) add(text.nameAsalha, "Āsāḷha", text.descAsalha);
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
    var out = [el("strong", null, weekday(iso) + ", " + full(iso))], am = lunarDate(iso);
    if (am) out.push(el("p", "cal-amline", lunarLine(am)));
    if (ev.day) out.push(el("p", "cal-line1", [moon(ev.day[1]), el("span", null, [lunar(ev.day) + " · ", pali(PALI[ev.day[1]])])]));
    ev.holidays.forEach(function (h) { out.push(el("p", null, [el("b", null, h.name), " ", h.name.indexOf(h.term) >= 0 ? "" : pali(h.term), el("br"), h.note])); });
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
    if (ev.day || ev.holidays.length) popTip(cell, describe(iso, ev)); else hideTip(true);
  }
  function popTip(cell, content, cls) {
    clearTimeout(timer); if (tip) tip.remove();
    tip = el("div", cls ? "cal-tip " + cls : "cal-tip", content); tip.id = "cal-tip"; tip.setAttribute("role", "tooltip");
    tip.addEventListener("pointerenter", function () { clearTimeout(timer); });
    tip.addEventListener("pointerleave", function () { hideTip(); });
    document.body.appendChild(tip);
    var r = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, view = document.documentElement.clientWidth;
    var left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, view - w - 8));
    var top = r.bottom + 6 + h > window.innerHeight - 8 && r.top - h - 6 > 8 ? r.top - h - 6 : r.bottom + 6;
    tip.style.left = left + window.scrollX + "px"; tip.style.top = top + window.scrollY + "px";
  }

  // Gắn khung nổi cho một phần tử: rê chuột hoặc đi tới bằng bàn phím
  function hoverTip(node, show) {
    node.addEventListener("pointerenter", function (p) { if (p.pointerType === "mouse") show(); });
    node.addEventListener("pointerleave", function () { if (node.isConnected) muted = ""; hideTip(); });
    node.addEventListener("focus", function () { if (node.matches(":focus-visible")) show(); });
    node.addEventListener("blur", function () { hideTip(); });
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
    var e = nextDay(), d = current().dates, parts = [el("p", "cal-be", era()),
      el("figure", "cal-sky", [bigMoon(), el("figcaption", null, fill(text.moonToday, { d: short(today()) }))])];
    if (e) {
      var left = window.vassa.toDay(e[0]) - window.vassa.toDay(today());
      var what = { p: text[PHASE[e[1]]], n: left };
      parts.push(el("div", "cal-count", [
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
    var now = today(), next = nextDay(), grid = el("div", lunarDate(first) ? "cal-grid am" : "cal-grid");
    for (var w = 0; w < 7; w++) grid.appendChild(el("span", w === 6 ? "cal-wd sun" : "cal-wd", date(addDays("2027-01-04", w), { weekday: lang === "en" ? "short" : "narrow" })));
    if (lang === "vi") [].forEach.call(grid.children, function (c, i) { c.textContent = i === 6 ? "CN" : "T" + (i + 2); });
    for (var i = 0; i < rows * 7; i++) {
      var iso = addDays(first, i - offset);
      var am = lunarDate(iso);
      if (iso.slice(0, 7) !== first.slice(0, 7)) { grid.appendChild(el("span", "cal-day out", [el("b", null, String(+iso.slice(8))), am ? lunarCell(am) : ""])); continue; }
      (function (iso, am) {
        var ev = events(iso), cls = "cal-day";
        if (ev.holidays.length) cls += " holy";
        if (next && next[0] === iso) cls += " next";
        if (iso === now) cls += " today";
        if (iso === selected) cls += " sel";
        var b = button(cls, [el("b", null, String(+iso.slice(8))), am ? lunarCell(am) : "", ev.day ? moon(ev.day[1]) : ""], function () { muted = iso; select(iso); });
        b.dataset.d = iso; b.setAttribute("aria-pressed", String(iso === selected));
        var name = title(ev); b.setAttribute("aria-label", full(iso) + (am ? ", " + lunarLine(am) : "") + (name ? ", " + name : ""));
        hoverTip(b, function () { showTip(b, iso); });
        grid.appendChild(b);
      })(iso, am);
    }
    return grid;
  }
  function detail() {
    var ev = events(selected), name = title(ev), parts = [];
    if (ev.day) parts.push(moon(ev.day[1]));
    var line = el("span", "cal-dl", [el("b", null, short(selected)), name ? " · " + name : " · " + weekday(selected)]);
    if (ev.day) { line.appendChild(document.createTextNode(" · ")); line.appendChild(pali(PALI[ev.day[1]])); }
    var am = lunarDate(selected);
    if (am) line.appendChild(el("span", "cal-amline", lunarLine(am)));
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
    function stage(mark, label, term, iso, value, own, sub) {
      var li = el("li", own ? "own" : null, [el("span", "cal-dot", icon(mark)), el("div", null, [
        el("h3", null, label), label.indexOf(term) < 0 ? pali(term) : "", el("p", "cal-d", value), sub ? el("p", "cal-sub", sub) : "", own ? el("small", "cal-tag", text.own) : ""])]);
      li.tabIndex = 0; hoverTip(li, function () { showTip(li, iso); });
      li.addEventListener("click", function () { muted = iso; jump(iso); });
      li.addEventListener("keydown", function (k) { if (k.key === "Enter") jump(iso); });
      return li;
    }
    var list = el("ol", "cal-stages", [
      stage("rains", text.enter1, "Purimikā", d.enter1, full(d.enter1), now.changed.enter1),
      stage("rains", text.enter2, "Pacchimikā", d.enter2, full(d.enter2), now.changed.enter2),
      stage("pavarana", text.pavarana, "Pavāraṇā", d.pavarana1, full(d.pavarana1), now.changed.pavarana1 || now.changed.pavarana2, fill(text.second, { d: full(d.pavarana2) })),
      stage("kathina", text.kathina, "Kaṭhina", d.kathinaStart, short(d.kathinaStart) + " – " + full(d.kathinaEnd), now.changed.pavarana1)]);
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
      var name = el("span", null, title(events(iso)));
      events(iso).holidays.forEach(function (h) { if (name.textContent.indexOf(h.term) < 0) { name.appendChild(document.createTextNode(" ")); name.appendChild(pali(h.term)); } });
      var b = button(null, [el("b", null, short(iso)), name], function () { muted = iso; jump(iso); });
      hoverTip(b, function () { showTip(b, iso); });
      return el("li", null, b);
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

  // ---- Nội dung để in và xuất tệp ----
  var MARK = { full: "○", "new": "●", waxing: "◐", waning: "◑" };
  function holidayNames(ev) { return ev.holidays.map(function (h) { return h.name + (h.name.indexOf(h.term) < 0 ? " (" + h.term + ")" : ""); }).join(", "); }
  function model(scope) {
    var year = years[YEAR][choice.calendar], now = current(), d = now.dates, blocks = [];
    var phases = ["full", "new", "waxing", "waning"].filter(function (p) { return choice.who !== "sangha" || p === "full" || p === "new"; });
    var legend = phases.map(function (p) { return MARK[p] + " " + text[PHASE[p]]; }).join(" · ");
    function majors() {
      return [magha === "tabaung" && year.maghaAlt ? year.maghaAlt : year.days.magha, year.days.vesakha, year.days.asalha, d.enter1, d.enter2, d.pavarana1, d.kathinaStart, d.pavarana2]
        .filter(function (x, i, all) { return x && all.indexOf(x) === i; }).sort();
    }
    var title = text.retreat;
    if (scope === "month") {
      var first = YEAR + "-" + pad(month) + "-01", offset = (new Date(first + "T12:00:00Z").getUTCDay() + 6) % 7;
      var count = new Date(Date.UTC(YEAR, month, 0)).getUTCDate(), weeks = [], list = [];
      for (var i = 0; i < Math.ceil((offset + count) / 7) * 7; i++) {
        var iso = addDays(first, i - offset), out = iso.slice(0, 7) !== first.slice(0, 7), ev = events(iso), am = lunarDate(iso);
        if (i % 7 === 0) weeks.push([]);
        var lines = [];
        if (!out && ev.day) lines.push(MARK[ev.day[1]] + " " + text[PHASE[ev.day[1]]]);
        if (!out) ev.holidays.forEach(function (h) { lines.push(h.name); });
        weeks[weeks.length - 1].push({ day: String(+iso.slice(8)), out: out, lunar: am ? (am.day === 1 || i === 0 ? am.day + "/" + am.month : String(am.day)) + (am.leap ? text.leapMark : "") : "", lines: lines });
        if (!out && ev.holidays.length) list.push([short(iso), holidayNames(ev)]);
      }
      var names = [0, 1, 2, 3, 4, 5, 6].map(function (w) { return lang === "vi" ? (w === 6 ? "CN" : "T" + (w + 2)) : date(addDays("2027-01-04", w), { weekday: "short" }); });
      title = monthName(month, true) + " · " + YEAR;
      blocks.push({ grid: true, head: names, rows: weeks });
      if (list.length) blocks.push({ caption: text.majors, head: [text.colDate, text.colName], rows: list });
    } else if (scope === "retreat") {
      blocks.push({ wide: true, head: [text.colName, "Pāli", text.colDate], rows: [
        [text.enter1, "Purimikā", full(d.enter1)], [text.enter2, "Pacchimikā", full(d.enter2)],
        [text.pavarana1, "Pavāraṇā", full(d.pavarana1)], [text.pavarana2, "Pavāraṇā", full(d.pavarana2)],
        [text.kathina, "Kaṭhina", short(d.kathinaStart) + " – " + full(d.kathinaEnd)]] });
    } else {
      title = text.tabYear + " " + YEAR;
      blocks.push({ caption: text.majors, head: [text.colDate, text.colName], rows: majors().map(function (iso) { return [short(iso), holidayNames(events(iso))]; }) });
      var rows = [];
      for (var m = 1; m <= 12; m++) {
        var here = uposathas().filter(function (e) { return +e[0].slice(5, 7) === m; });
        rows.push([monthName(m)].concat(phases.map(function (p) { return here.filter(function (e) { return e[1] === p; }).map(function (e) { return String(+e[0].slice(8)); }).join(", "); })));
      }
      blocks.push({ caption: text.uposathaList, head: [text.tabMonth].concat(phases.map(function (p) { return MARK[p] + " " + text[PHASE[p]]; })), rows: rows });
    }
    var sub = [fill(text.traditionIs, { t: text[choice.calendar] })];
    if (scope === "month") sub.push(legend);
    if (Object.keys(now.changed).length) sub.push(text.own);
    return { title: title, sub: sub.join("  ·  "), blocks: blocks, source: text.printSource };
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
    if (choice.calendar === "vietnam") {
      var box = el("input"); box.type = "checkbox"; box.name = "lunar"; box.checked = lunarOn;
      box.addEventListener("change", function () { lunarOn = box.checked; save(); draw(); focus("dialog [name='lunar']"); });
      out.push(el("h3", null, text.lunarTitle), el("label", "cal-switch", [box, el("span", null, text.lunarShow)]));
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
      el("p", null, text.aboutRing), el("p", null, text.tipRetreat), el("p", null, text.aboutMoon), el("p", null, text.aboutLunar), el("p", null, text.aboutSource), el("p", null, text.tipMagha)];
  }
  var dialog, opened = "";
  function fillDialog() {
    var close = button("cal-b", text.close, function () { dialog.close(); }); close.dataset.close = "1";
    dialog.textContent = "";
    dialog.setAttribute("aria-label", text[opened]);
    dialog.appendChild(el("div", "cal-dh", [el("h2", "cal-h2", text[opened]), close]));
    (opened === "settings" ? settings() : opened === "print" ? printForm() : about()).forEach(function (e) { dialog.appendChild(e); });
  }
  function printForm() {
    return window.calExport.form({ text: text, model: model, close: function () { dialog.close(); },
      refresh: function (next) { if (dialog.open && opened === "print") { var top = dialog.scrollTop; fillDialog(); dialog.scrollTop = top; if (next) focus("dialog " + next); } } });
  }
  // Mã in và xuất chỉ nạp khi người đọc mở hộp
  function openPrint() {
    if (window.calExport) return open("print");
    var s = document.createElement("script"); s.src = "/assets/calendar/export.js?v=" + VERSION;
    s.onload = function () { open("print"); }; s.onerror = function () { s.remove(); };
    document.head.appendChild(s);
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
        [["print", "print"], ["settings", "gear"], ["about", "info"]].forEach(function (x) {
          var b = document.getElementById("cal-" + x[0]); b.appendChild(icon(x[1])); b.setAttribute("aria-label", text[x[0]]); b.title = text[x[0]]; b.hidden = false;
          b.addEventListener("click", function () { hideTip(true); if (x[0] === "print") openPrint(); else open(x[0]); });
          // Chú thích hiện ngay khi rê chuột, không cần bấm
          if (x[0] === "about") hoverTip(b, function () { popTip(b, about(), "cal-tip-about"); });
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
