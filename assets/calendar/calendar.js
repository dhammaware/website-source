// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang Lịch (/calendar/): lịch Bố-tát cả năm và mốc An cư. Mọi thứ tính và lưu trên máy đang đọc.
(function () {
  "use strict";
  var VERSION = "20270101h", STORE = "dw-calendar", SHARED = "dw-today", YEAR = 2027;
  var CALENDARS = ["vietnam", "myanmar", "thailand", "cambodia"];
  var root = document.documentElement, lang = root.lang.toLowerCase(), skin = "";
  var LOCALE = { vi: "vi", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[lang];

  // Nền theo lựa chọn ở trang chủ; chạy trong <head> để trang không nháy màu
  try { skin = localStorage.getItem("dw-skin") || ""; } catch (e) {}
  var mode = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" }[skin];
  if (mode) { root.setAttribute("data-skin", skin); root.setAttribute("data-mode", mode); }

  var text, table, years, box, editing = false, magha = "tabodwe";
  var choice = { calendar: "", who: "lay" }, own = {};
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  // Truyền thống và đối tượng dùng chung với khay "Hôm nay"
  function restore() {
    var shared = read(SHARED), mine = read(STORE);
    choice.calendar = CALENDARS.indexOf(shared.calendar) >= 0 ? shared.calendar : "myanmar";
    if (shared.who === "sangha") choice.who = "sangha";
    magha = mine.v === 1 && mine.magha === "tabaung" ? "tabaung" : "tabodwe";
    own = mine.v === 1 && mine.adjust && typeof mine.adjust === "object" ? mine.adjust : {};
  }
  function save() { write(STORE, { v: 1, adjust: own, magha: magha }); }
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
  // Tuần trăng một sắc: rằm là vòng sáng, hắc nguyệt là đĩa tối; ngày mùng tám sáng nửa phải (thượng huyền) hoặc nửa trái (hạ huyền)
  function moon(phase) {
    var svg = shape("svg", { viewBox: "0 0 16 16", width: "16", height: "16", "class": "cal-moon " + phase, "aria-hidden": "true" });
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
      save();
    }
    draw(refused ? text.badDate : "");
    var f = box.querySelector("[name='" + key + "']"); if (f) f.focus();
  }
  function pali(word, cls) { var e = el("i", cls || "cal-p", word); e.lang = "pi"; return e; }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }
  // Năm Phật lịch đang dùng theo truyền thống đang chọn, kèm ngày đổi năm kế tiếp nếu bảng có
  function era() {
    var list = table.calendars[choice.calendar].yearBE, now = today(), cur = null, next = null;
    if (now > table.until) return [];
    list.forEach(function (x) { if (x[0] <= now) cur = x; else if (!next) next = x; });
    if (!cur) return [];
    return [el("strong", null, text.yearBE.replace("{n}", cur[1]))].concat(next ? [el("span", null, " · " + text.beNext.replace("{n}", next[1]).replace("{d}", full(next[0])))] : []);
  }
  function retreat(said) {
    var now = current(), d = now.dates, changed = Object.keys(now.changed).length > 0;
    function stage(mark, label, term, dates, own, sub) {
      return el("li", own ? "own" : null, [el("span", "cal-dot", icon(mark)), el("div", null, [
        el("h3", null, label), pali(term), el("p", "cal-d", dates.map(function (x) { return el("span", null, x); })),
        sub ? el("p", "cal-sub", sub) : "", own ? el("small", "cal-tag", text.own) : ""])]);
    }
    var line = el("ol", "cal-line", [
      stage("rains", text.enter1, "Purimikā", [full(d.enter1)], now.changed.enter1),
      stage("rains", text.enter2, "Pacchimikā", [full(d.enter2)], now.changed.enter2),
      stage("pavarana", text.pavarana, "Pavāraṇā", [full(d.pavarana1)], now.changed.pavarana1 || now.changed.pavarana2, text.second.replace("{d}", full(d.pavarana2))),
      stage("kathina", text.kathina, "Kaṭhina", [full(d.kathinaStart) + " –", full(d.kathinaEnd)], now.changed.pavarana1)
    ]);
    var toggle = el("button", "cal-b", editing ? text.closeAdjust : text.adjust);
    toggle.setAttribute("aria-expanded", String(editing)); toggle.dataset.act = "adjust";
    toggle.addEventListener("click", function () { editing = !editing; draw(); box.querySelector("[data-act=adjust]").focus(); });
    var bar = el("div", "cal-bar", [toggle]);
    if (changed) {
      var reset = el("button", "cal-b", text.reset); reset.dataset.act = "reset";
      reset.addEventListener("click", function () { delete own[choice.calendar + ":" + YEAR]; save(); draw(); box.querySelector("[data-act=adjust]").focus(); });
      bar.appendChild(el("span", "cal-tag", text.own)); bar.appendChild(reset);
    }
    var section = el("section", "cal-card", [el("div", "cal-h", [el("h2", null, text.retreat), info("tipRetreat", text.retreat)]), line, bar]);
    if (editing) {
      var fields = window.vassa.KEYS.map(function (key) {
        var input = el("input"); input.type = "date"; input.name = key; input.value = d[key]; input.min = YEAR + "-01-01"; input.max = YEAR + "-12-31";
        input.addEventListener("change", function () { adjust(key, input.value); });
        return el("label", null, [el("span", null, text[key]), input]);
      });
      var status = el("p", "cal-n", said || ""); status.setAttribute("role", "status");
      section.appendChild(el("div", "cal-adjust", [el("p", "cal-n", text.adjustNote), el("div", "cal-f", fields), status]));
    }
    return section;
  }

  // Nhãn đại lễ của một ngày trong năm
  function tags(iso) {
    var year = years[YEAR][choice.calendar], days = year.days, d = current().dates, out = [];
    if (iso === (magha === "tabaung" && year.maghaAlt ? year.maghaAlt : days.magha)) out.push("Māgha");
    if (iso === days.vesakha) out.push("Vesākha");
    if (iso === days.asalha) out.push("Āsāḷha");
    if (iso === d.pavarana1 || iso === d.pavarana2) out.push("Pavāraṇā");
    return out;
  }
  // Myanmar có hai cách ghi ngày Māgha: rằm Tabodwe (theo tháng Pāli) hay rằm Tabaung (theo lịch ngày lễ)
  function maghaPick() {
    var year = years[YEAR][choice.calendar];
    if (!year.maghaAlt) return "";
    var seg = el("div", "cal-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", text.magha);
    [["tabodwe", year.days.magha], ["tabaung", year.maghaAlt]].forEach(function (x) {
      var b = el("button", null, text[x[0]] + " " + (lang === "vi" ? full(x[1]).slice(0, 5) : date(x[1], { day: "numeric", month: "short" }))); b.dataset.magha = x[0]; b.setAttribute("aria-pressed", String(magha === x[0]));
      b.addEventListener("click", function () { magha = x[0]; save(); draw(); box.querySelector("[data-magha='" + x[0] + "']").focus(); });
      seg.appendChild(b);
    });
    return el("div", "cal-who cal-magha", [pali(text.magha, "cal-p"), seg, info("tipMagha", text.magha)]);
  }
  function legend() {
    var items = [["full", "legendFull", "Puṇṇamī"], ["new", "legendNew", "Amāvasī"]];
    if (choice.who !== "sangha") items.push(["waxing", "legendWaxing", "Aṭṭhamī"], ["waning", "legendWaning", "Aṭṭhamī"]);
    return el("div", "cal-legend", [el("strong", null, text.legend)].concat(items.map(function (x) {
      return el("span", null, [moon(x[0]), text[x[1]] + " ", pali(x[2])]);
    }), [info("tipLegend", text.legend)]));
  }
  function yearList() {
    var days = table.calendars[choice.calendar].days.filter(function (e) {
      return e[0].slice(0, 4) === String(YEAR) && (choice.who !== "sangha" || e[1] === "full" || e[1] === "new");
    });
    var now = today(), next = days.filter(function (e) { return e[0] >= now; })[0];
    var months = el("div", "cal-months"), list = null, month = "";
    days.forEach(function (e) {
      if (e[0].slice(0, 7) !== month) {
        month = e[0].slice(0, 7); list = el("ul");
        var here = month === now.slice(0, 7);
        months.appendChild(el("div", here ? "cal-m now" : "cal-m", [el("h3", null, [el("span", null, date(e[0], { month: "long" })), here ? el("small", null, text.thisMonth) : ""]), list]));
      }
      var marks = tags(e[0]).map(function (t) { return pali(t, "cal-tag"); });
      if (next && e[0] === next[0]) marks.unshift(el("small", "cal-tag soon", e[0] === now ? text.todayMark : text.next));
      list.appendChild(el("li", next && e[0] === next[0] ? "next" : null, [
        moon(e[1]), el("b", null, date(e[0], { day: "numeric" }).replace("日", "")), el("span", null, date(e[0], { weekday: "short" })),
        el("div", null, [el("small", null, lunar(e[1], e[2]))].concat(marks))]));
    });
    return el("section", null, [el("div", "cal-h", [el("h2", null, text.uposatha + " " + YEAR), info("tipUposatha", text.uposatha)]),
      el("div", "cal-who", [segment("who", ["lay", "sangha"], text.who), info("tipWho", text.who)]), maghaPick(), months, legend(),
      el("p", "cal-n", text.until.replace("{d}", full(table.until)))]);
  }

  function draw(said) {
    box.textContent = "";
    var be = document.getElementById("cal-be");
    be.textContent = ""; era().forEach(function (e) { be.appendChild(e); });
    box.appendChild(el("div", "cal-pick", segment("calendar", CALENDARS, text.tradition)));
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
