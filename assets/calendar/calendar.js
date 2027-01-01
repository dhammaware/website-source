// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang Lịch (/calendar/): lịch Bố-tát cả năm và mốc An cư. Mọi thứ tính và lưu trên máy đang đọc.
(function () {
  "use strict";
  var VERSION = "20270101b", STORE = "dw-calendar", SHARED = "dw-today", YEAR = 2027;
  var CALENDARS = ["vietnam", "myanmar", "thailand", "cambodia"];
  var root = document.documentElement, lang = root.lang.toLowerCase(), skin = "";
  var LOCALE = { vi: "vi", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[lang];

  // Nền theo lựa chọn ở trang chủ; chạy trong <head> để trang không nháy màu
  try { skin = localStorage.getItem("dw-skin") || ""; } catch (e) {}
  var mode = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" }[skin];
  if (mode) { root.setAttribute("data-skin", skin); root.setAttribute("data-mode", mode); }

  var text, table, years, box;
  var choice = { calendar: "", who: "lay" }, own = {};
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  // Truyền thống và đối tượng dùng chung với khay "Hôm nay"
  function restore() {
    var shared = read(SHARED), mine = read(STORE);
    choice.calendar = CALENDARS.indexOf(shared.calendar) >= 0 ? shared.calendar : "myanmar";
    if (shared.who === "sangha") choice.who = "sangha";
    own = mine.v === 1 && mine.adjust && typeof mine.adjust === "object" ? mine.adjust : {};
  }
  function choose(key, value) {
    var shared = read(SHARED);
    choice[key] = value; shared[key] = value; write(SHARED, shared);
    draw(); var f = box.querySelector("[data-" + key + "='" + value + "']"); if (f) f.focus();
  }

  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    [].concat(content == null ? [] : content).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function info(key, name) { var b = el("button", "cal-i", "i"); b.dataset.tip = key; b.setAttribute("aria-label", name + ": i"); return b; }
  function fill(s, n) { return s.replace("{n}", n); }
  // Hình nét mảnh, chỉ để nhìn nhanh; chữ đứng cạnh mới là nội dung nên ẩn với trình đọc màn hình
  var ICONS = {
    // Cốc lá dưới mưa: an cư
    rains: [["M4 12.5 12 7l8 5.5"], ["M6.5 11.5V20h11v-8.5"], ["M10.5 20v-4.5h3V20"], ["M6 3v2M12 2v2M18 3v2"]],
    // Chắp tay: Tự tứ
    pavarana: [["M12 3c-1.6 2.6-2.4 5.2-2.6 8.4L6 15.5 9.6 21 12 18.4V3"], ["M12 3c1.6 2.6 2.4 5.2 2.6 8.4l3.4 4.1L14.4 21 12 18.4"]],
    // Y may theo ô ruộng: Kaṭhina
    kathina: [["M3.5 5h17v14h-17z"], ["M9 5v14M15 5v14"], ["M3.5 10H9M15 10h5.5M9 14h6"]]
  };
  function shape(tag, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function icon(name) {
    var svg = shape("svg", { viewBox: "0 0 24 24", width: "20", height: "20", "class": "cal-ico", "aria-hidden": "true" });
    ICONS[name].forEach(function (d) { svg.appendChild(shape("path", { d: d[0] })); });
    return svg;
  }
  // Tuần trăng: sóc là đĩa tối, vọng là đĩa sáng, thượng huyền sáng nửa phải, hạ huyền sáng nửa trái
  function moon(phase) {
    var svg = shape("svg", { viewBox: "0 0 16 16", width: "15", height: "15", "class": "cal-moon " + phase, "aria-hidden": "true" });
    svg.appendChild(shape("circle", { cx: 8, cy: 8, r: 6.5 }));
    if (phase === "waxing" || phase === "waning") svg.appendChild(shape("path", { d: "M8 1.5a6.5 6.5 0 0 " + (phase === "waxing" ? 1 : 0) + " 0 13z" }));
    return svg;
  }
  function date(iso, options) { return new Intl.DateTimeFormat(LOCALE, Object.assign({ timeZone: "UTC" }, options)).format(new Date(iso + "T12:00:00Z")); }
  function full(iso) { return lang === "vi" ? iso.split("-").reverse().join("/") : date(iso, { day: "numeric", month: "short", year: "numeric" }); }
  function lunar(phase, day) {
    if (choice.calendar !== "vietnam") return fill(text[phase], day);
    if (phase === "full") return text.lunarFull;
    if (phase === "new") return fill(text.lunarEnd, day);
    return fill(day <= 10 ? text.lunarEarly : text.lunarDay, day);
  }
  function segment(key, ids, label) {
    var seg = el("div", "cal-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", label);
    ids.forEach(function (id) {
      var b = el("button", null, text[id]); b.dataset[key] = id; b.setAttribute("aria-pressed", String(id === choice[key]));
      b.addEventListener("click", function () { choose(key, id); });
      seg.appendChild(b);
    });
    return seg;
  }

  function current() { return window.vassa.merge(years[YEAR][choice.calendar], own[choice.calendar + ":" + YEAR], YEAR); }
  function adjust(key, value) {
    var id = choice.calendar + ":" + YEAR, mine = Object.assign({}, own[id]), base = years[YEAR][choice.calendar];
    if (value && value !== base[key]) mine[key] = value; else delete mine[key];
    var refused = value && !window.vassa.merge(base, mine, YEAR).changed[key] && value !== base[key];
    if (!refused) {
      if (Object.keys(mine).length) own[id] = mine; else delete own[id];
      write(STORE, { v: 1, adjust: own });
    }
    draw(refused ? text.badDate : "");
    var f = box.querySelector("[name='" + key + "']"); if (f) f.focus();
  }
  function retreat(said) {
    var now = current(), d = now.dates;
    function row(mark, label, value, changed) {
      return el("tr", changed ? "own" : null, [el("th", null, [icon(mark), el("span", null, label)]), el("td", null, value.concat(changed ? [el("small", null, text.own)] : []))]);
    }
    var t = el("table", "cal-t", el("tbody", null, [
      row("rains", text.enter1, [full(d.enter1)], now.changed.enter1),
      row("pavarana", text.pavarana1, [full(d.pavarana1)], now.changed.pavarana1),
      row("kathina", text.kathina, [full(d.kathinaStart) + " – " + full(d.kathinaEnd)], now.changed.pavarana1),
      row("rains", text.enter2, [full(d.enter2)], now.changed.enter2),
      row("pavarana", text.pavarana2, [full(d.pavarana2)], now.changed.pavarana2)
    ]));
    var fields = window.vassa.KEYS.map(function (key) {
      var input = el("input"); input.type = "date"; input.name = key; input.value = d[key]; input.min = YEAR + "-01-01"; input.max = YEAR + "-12-31";
      input.addEventListener("change", function () { adjust(key, input.value); });
      return el("label", null, [el("span", null, text[key]), input]);
    });
    var reset = el("button", "cal-b", text.reset);
    reset.addEventListener("click", function () { delete own[choice.calendar + ":" + YEAR]; write(STORE, { v: 1, adjust: own }); draw(); });
    var status = el("p", "cal-n", said || ""); status.setAttribute("role", "status");
    var details = el("details", "cal-adjust", [el("summary", null, text.adjust)].concat([el("p", "cal-n", text.adjustNote), el("div", "cal-f", fields), status, reset]));
    details.open = !!said || Object.keys(now.changed).length > 0;
    return el("section", null, [el("div", "cal-h", [el("h2", null, text.retreat), info("tipRetreat", text.retreat)]), t, details]);
  }

  function yearList() {
    var days = table.calendars[choice.calendar].days.filter(function (e) {
      return e[0].slice(0, 4) === String(YEAR) && (choice.who !== "sangha" || e[1] === "full" || e[1] === "new");
    });
    var months = el("div", "cal-months"), list = null, month = "";
    days.forEach(function (e) {
      if (e[0].slice(0, 7) !== month) {
        month = e[0].slice(0, 7); list = el("ul");
        months.appendChild(el("div", "cal-m", [el("h3", null, date(e[0], { month: "long" })), list]));
      }
      list.appendChild(el("li", e[1] === "full" ? "full" : e[1] === "new" ? "new" : null, [
        moon(e[1]), el("b", null, date(e[0], { day: "numeric" })), el("span", null, date(e[0], { weekday: "short" })), el("small", null, lunar(e[1], e[2]))]));
    });
    return el("section", null, [el("div", "cal-h", [el("h2", null, text.uposatha + " " + YEAR), info("tipUposatha", text.uposatha)]),
      el("div", "cal-who", [segment("who", ["lay", "sangha"], text.who), info("tipWho", text.who)]), months,
      el("p", "cal-n", text.until.replace("{d}", full(table.until)))]);
  }

  function draw(said) {
    box.textContent = "";
    box.appendChild(segment("calendar", CALENDARS, text.tradition));
    box.appendChild(retreat(said));
    box.appendChild(yearList());
  }

  function json(path) { return fetch(path + "?v=" + VERSION).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  (window.infoTips = window.infoTips || []).push([".cal-i", function (b) { return text[b.dataset.tip]; }]);
  document.addEventListener("DOMContentLoaded", function () {
    box = document.getElementById("cal");
    restore();
    Promise.all([json("/assets/i18n/today-" + lang + ".json"), json("/assets/i18n/calendar-" + lang + ".json"), json("/assets/today/uposatha-days.json"), json("/assets/calendar/vassa.json")])
      .then(function (r) {
        // Chữ chung (truyền thống, tuần trăng) lấy ở tệp của khay "Hôm nay"; tệp riêng của trang đè lên
        text = Object.assign({}, r[0], r[1]); table = r[2]; years = r[3].years; draw();
      }).catch(function () {
        box.textContent = "";
        box.appendChild(el("p", "cal-n", { vi: "Chưa tải được dữ liệu. Xin mở lại sau giây lát.", en: "The data could not be loaded. Please open this again in a moment.", "zh-hant": "資料未能載入，請稍後再開啟。", "zh-hans": "资料未能加载，请稍后再打开。" }[lang]));
      });
  });
})();
