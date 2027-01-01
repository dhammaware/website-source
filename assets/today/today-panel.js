// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
//
// Nút "Hôm nay" ở đầu trang (Sư duyệt mẫu 31/12/2026): Rạng đông, Đứng bóng, Bố-tát.
// Tính trên máy, nhớ ở localStorage "dw-today". Chữ, bảng ngày, danh sách thành phố chỉ tải khi bấm nút.
// Thời tiết (Sư duyệt phương án B 01/01/2027): chỉ hỏi Open-Meteo sau khi bấm "Xem thời tiết", toạ độ làm tròn 1 số lẻ, đệm 30 phút.
(function () {
  "use strict";
  // Trang /today/ chỉ có khay này; các trang khác gắn nút vào đầu trang
  var page = document.getElementById("today-page");
  var bar = document.querySelector("header .bar"), anchor = bar && bar.querySelector(".lang-menu, .langs-switch");
  if (!(page || anchor) || !window.fetch || !window.Intl) return;
  var VERSION = "20270101k", STORE = "dw-today", NS = "http://www.w3.org/2000/svg";
  var LABELS = { vi: "Hôm nay", en: "Today", "zh-hant": "今日", "zh-hans": "今日" };
  var METHODS = { paauk: { minutes: 40 }, nauyana: { minutes: 30 }, deg6: { angle: 6 }, deg12: { angle: 12 }, custom: {} };
  var CALENDARS = ["vietnam", "myanmar", "thailand", "cambodia"];
  var ZONE_ALIAS = { "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Rangoon": "Asia/Yangon", "Asia/Calcutta": "Asia/Kolkata", "Asia/Katmandu": "Asia/Kathmandu" };
  var text = null, table = null, cities = null, heights = {}, view = "main", query = "", geoState = "", fix = null, textLang = "";
  // Chùa Theravāda: chỉ tải khi mở màn "Nơi ở"; nơi đã chọn được lưu kèm nên màn chính không cần tệp này
  var temples = null, templesState = "", kind = "places";
  // Tên tỉnh trước khi sáp nhập, để gõ tên cũ vẫn tìm ra
  var FORMER = { "Vĩnh Long": "tra vinh ben tre", "TP. Cần Thơ": "soc trang hau giang", "An Giang": "kien giang", "Cà Mau": "bac lieu", "Đồng Tháp": "tien giang", "Lâm Đồng": "binh thuan dak nong",
    "TP. Hồ Chí Minh": "sai gon hcm tphcm binh duong ba ria vung tau", "TP. Đà Nẵng": "quang nam", "TP. Huế": "thua thien", "Đồng Nai": "binh phuoc" };

  function lang() { var l = document.documentElement.lang.toLowerCase(); return LABELS[l] ? l : "en"; }
  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    [].concat(content == null ? [] : content).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function fill(s, n) { return s.replace("{n}", n); }
  function shape(d, size, filled) {
    var svg = document.createElementNS(NS, "svg"), path;
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("width", size); svg.setAttribute("height", size); svg.setAttribute("aria-hidden", "true");
    [].concat(d).forEach(function (one, i) {
      path = document.createElementNS(NS, "path"); path.setAttribute("d", one);
      if (filled && i) path.setAttribute("class", "lit");
      svg.appendChild(path);
    });
    return svg;
  }
  function triangle() { var s = el("span", "tri"); s.setAttribute("aria-hidden", "true"); return s; }
  function info(key, name) { var b = el("button", "today-i", "i"); b.dataset.tip = key; b.setAttribute("aria-label", name + ": i"); return b; }

  // Trăng vẽ theo tuổi trăng: 0 là trăng mới, 0.5 là trăng tròn
  function moon(phase, day, size) {
    var age = phase === "full" ? 0.5 : phase === "new" ? 0 : phase === "waxing" ? Math.min(day, 15) / 30 : (day > 15 ? day : 15 + day) / 30;
    var ring = "M12 2.5a9.5 9.5 0 1 1 0 19a9.5 9.5 0 1 1 0-19z", bend = (9.5 * Math.abs(Math.cos(2 * Math.PI * age))).toFixed(2), lit = null;
    if (phase === "full") lit = ring;
    else if (phase === "waxing") lit = "M12 2.5a9.5 9.5 0 0 1 0 19a" + bend + " 9.5 0 0 " + (age < 0.25 ? 0 : 1) + " 0-19z";
    else if (phase === "waning") lit = "M12 2.5a9.5 9.5 0 0 0 0 19a" + bend + " 9.5 0 0 " + (age > 0.75 ? 1 : 0) + " 0-19z";
    var svg = shape(lit ? [ring, lit] : ring, size, true); svg.setAttribute("class", "moon");
    return svg;
  }

  /* ---- Lựa chọn, giữ trên máy ---- */
  var choice = { city: "", geo: null, method: "paauk", minutes: 40, margin: 1, calendar: "", who: "lay", weather: false };
  var WEATHER_API = "https://api.open-meteo.com/v1/forecast", WEATHER_STORE = "dw-weather", WEATHER_TTL = 18e5, WEATHER_RETRY = 3e5;
  var weather = {}, asking = "";
  function whole(v, max, spare) { return typeof v === "number" && v >= 0 && v <= max && v % 1 === 0 ? v : spare; }
  function restore() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) {}
    if (typeof s.city === "string") choice.city = s.city;
    if (s.spot && typeof s.spot.n === "string" && Math.abs(s.spot.lat) <= 90 && Math.abs(s.spot.lon) <= 180) choice.spot = { id: String(s.spot.id), n: s.spot.n, p: String(s.spot.p), lat: +s.spot.lat, lon: +s.spot.lon, el: s.spot.el };
    if (Array.isArray(s.geo) && Math.abs(s.geo[0]) <= 90 && Math.abs(s.geo[1]) <= 180) choice.geo = [+s.geo[0], +s.geo[1]];
    if (Object.prototype.hasOwnProperty.call(METHODS, s.method)) choice.method = s.method;
    choice.minutes = whole(s.minutes, 120, 40); choice.margin = whole(s.margin, 10, 1);
    if (CALENDARS.indexOf(s.calendar) >= 0) choice.calendar = s.calendar;
    if (s.who === "sangha") choice.who = s.who;
    choice.weather = s.weather === true;
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(choice)); } catch (e) {} }
  function settle() {
    if (!choice.calendar) choice.calendar = { th: "thailand", km: "cambodia" }[document.documentElement.lang] || "myanmar";
    if (choice.geo || choice.spot || cities[choice.city]) return;
    // Chưa chọn nơi ở: lấy thành phố đầu tiên cùng múi giờ với máy
    var zone = Intl.DateTimeFormat().resolvedOptions().timeZone; zone = ZONE_ALIAS[zone] || zone;
    choice.city = Object.keys(cities).filter(function (id) { return cities[id][2] === zone; })[0] || "saigon";
  }

  /* ---- Tính và ghi ngày giờ ---- */
  function place() { return choice.geo ? { lat: choice.geo[0], lon: choice.geo[1] } : choice.spot ? { lat: choice.spot.lat, lon: choice.spot.lon, zone: "Asia/Ho_Chi_Minh" } : { lat: cities[choice.city][0], lon: cities[choice.city][1], zone: cities[choice.city][2] }; }
  // Tên trong dữ liệu có dạng "Tên (địa phương, nước)": tách làm dòng chính và dòng phụ
  function nameParts(id) { var s = text.cities[id], m = s.match(/^(.*?)\s*[(（]([^()（）]*)[)）]$/); return m ? [m[1], m[2]] : [s, ""]; }
  // Ở màn hình chính bỏ chữ loại nơi (Thiền viện, Chùa…) để phần phân biệt không bị cắt
  var KIND = /^(Thiền viện|Chùa|Trung tâm Thiền Quốc tế) | (Monastery|Pagoda|International Meditation Center|Meditation Centre|禅院|禪院|寺)(?= –|$)/g;
  function placeName() { return choice.geo ? text.myPlace : choice.spot ? choice.spot.n : nameParts(choice.city)[0].replace(KIND, ""); }
  function methodOf(id) { return id === "custom" ? { minutes: choice.minutes } : METHODS[id]; }
  function methodName(id) { var m = methodOf(id); return m.angle ? text[id] : id === "custom" ? fill(text.beforeSR, m.minutes) : text[id] + ": " + fill(text.beforeSR, m.minutes); }
  function clock(min) {
    if (min == null) return text.none;
    min = (min + 1440) % 1440;
    return ("0" + Math.floor(min / 60)).slice(-2) + ":" + ("0" + min % 60).slice(-2);
  }
  function isoOf(d) { return d.y + "-" + ("0" + d.m).slice(-2) + "-" + ("0" + d.d).slice(-2); }
  function longDate(iso, short) {
    var at = new Date(iso + "T12:00:00Z"), l = lang(), o = { weekday: short ? "short" : "long", timeZone: "UTC" };
    var week = new Intl.DateTimeFormat({ vi: "vi", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[l], o).format(at), p = iso.split("-");
    if (l === "vi") return week.charAt(0).toUpperCase() + week.slice(1) + " " + p[2] + "/" + p[1] + "/" + p[0];
    if (l === "en") return week + " " + +p[2] + " " + new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(at) + " " + p[0];
    return +p[0] + "/" + +p[1] + "/" + +p[2] + " " + week;
  }
  function lunar(phase, day) {
    if (choice.calendar !== "vietnam") return fill(text[phase], day);
    if (phase === "full") return text.lunarFull;
    if (phase === "new") return fill(text.lunarEnd, day);
    return fill(day <= 10 ? text.lunarEarly : text.lunarDay, day);
  }

  /* ---- Khung nổi ---- */
  var box = el("div", "today"), label = el("span", "today-label"), pop = el("div", "today-pop");
  var button = el("button", "today-btn", [shape("M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.9 10.9l1.8 1.8M19.1 10.9l-1.8 1.8", 18), label, triangle()]);
  button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-controls", "today-pop");
  pop.id = "today-pop"; pop.hidden = true; pop.setAttribute("role", "region");
  box.appendChild(button); box.appendChild(pop);
  if (page) { button.hidden = true; page.appendChild(box); } else bar.insertBefore(box, anchor);

  /* ---- Đưa ra màn hình ---- */
  var installer = null, showSteps = false;
  function installed() { return navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches); }
  // Ở trang chủ thì sang /today/ trước, vì trình duyệt chỉ cài đúng trang đang mở
  function screenRow() {
    if (installed()) return "";
    if (!page) { var a = el("a", "tp-geo", text.addScreen); a.href = "/today/"; return el("div", "tp-row", [a]); }
    var b = el("button", "tp-geo", text.addScreen); b.dataset.add = "";
    b.addEventListener("click", function () {
      if (installer) { var ask = installer; installer = null; ask.prompt(); return; }
      showSteps = !showSteps; draw(); var f = pop.querySelector("[data-add]"); if (f) f.focus();
    });
    var out = [el("div", "tp-row", [b])];
    if (showSteps) { var how = el("p", "tp-note", text.addScreenHow); how.setAttribute("role", "status"); out.push(how); }
    return el("div", null, out);
  }
  if (page) {
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installer = e; });
    window.addEventListener("appinstalled", function () { installer = null; showSteps = false; draw(); });
  }

  function go(next, focus) { if (next === "place") retryTemples(); view = next; draw(); pop.scrollTop = 0; var f = pop.querySelector(focus || "button"); if (f) f.focus(); }
  function change(key, value, focus) { choice[key] = value; save(); draw(); var f = focus && pop.querySelector(focus); if (f) f.focus(); }
  function head(title, right) { return el("div", "tp-h", [el("h2", null, title)].concat(right ? [right] : [])); }
  function link(content, act) { var b = el("button", "tp-lk", content); b.addEventListener("click", act); return b; }
  function stepper() {
    function step(sign, by, name) {
      var b = el("button", null, sign), v = choice.margin + by; b.setAttribute("aria-label", name); b.dataset.step = by; b.disabled = v < 0 || v > 10;
      b.addEventListener("click", function () { change("margin", v, "[data-step='" + by + "']:not(:disabled), [data-step]:not(:disabled)"); });
      return b;
    }
    return el("span", "tp-step", [step("−", -1, text.less), el("span", null, fill(text.minutes, choice.margin)), step("+", 1, text.more)]);
  }
  function eventRow(e, count) {
    var s = choice.who === "sangha" ? uposatha.season(table, choice.calendar, e.date) : null, mark = s && s.date === e.date ? " · " + s.pali + " " + s.no + "/" + s.total : "";
    var body = el("div", null, [el("b", null, longDate(e.date)), el("small", null, lunar(e.phase, e.day) + mark)]);
    return el("li", null, [moon(e.phase, e.day, 20), body].concat(count ? [el("span", "d", e.inDays === 0 ? text.dToday : e.inDays === 1 ? text.dTomorrow : fill(text.dIn, e.inDays))] : []));
  }
  function seasonLine(iso) {
    var s = uposatha.season(table, choice.calendar, iso);
    if (!s) return "";
    var words = text.seasonLine.replace("{s}", text[s.id]).replace("{n}", s.no).replace("{t}", s.total).replace("{p}", s.no - 1).replace("{l}", s.total - s.no);
    return el("p", "tp-season", [words + " ", info("tipSeason", words)]);
  }
  // Cư sĩ giữ bốn ngày mỗi tháng; chư Tăng tụng giới ngày rằm và ngày hết trăng
  function observed(u) { return choice.who === "sangha" ? u.next.filter(function (e) { return e.phase === "full" || e.phase === "new"; }) : u.next; }
  function audience() {
    var seg = el("div", "tp-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", text.who);
    ["lay", "sangha"].forEach(function (id) {
      var b = el("button", null, text[id]); b.dataset.who = id; b.setAttribute("aria-pressed", String(id === choice.who));
      b.addEventListener("click", function () { change("who", id, "[data-who='" + id + "']"); });
      seg.appendChild(b);
    });
    return el("div", "tp-who", [seg, info("tipWho", text.who)]);
  }
  function calendars() {
    var seg = el("div", "tp-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", text.uposatha);
    CALENDARS.forEach(function (id) {
      var b = el("button", null, text[id]); b.dataset.calendar = id; b.setAttribute("aria-pressed", String(id === choice.calendar));
      b.addEventListener("click", function () { change("calendar", id, "[data-calendar='" + id + "']"); });
      seg.appendChild(b);
    });
    return seg;
  }
  function missing() { return el("p", "tp-note", text.noData.replace("{a}", longDate(table.from)).replace("{b}", longDate(table.until))); }

  function placeHead(date) {
    var name = el("span", null, placeName()), b = link([name, triangle()], function () { go("place"); });
    b.title = choice.geo ? text.myPlace : choice.spot ? choice.spot.n + " (" + choice.spot.p + ")" : text.cities[choice.city];
    var h = head(date, b); h.className += " tp-where"; return h;
  }
  /* ---- Thời tiết: chỉ chạy khi người dùng đã bật ---- */
  function weatherKey() { var at = place(); return at.lat.toFixed(1) + "," + at.lon.toFixed(1); }
  // Mã thời tiết WMO sang khoá chữ
  function sky(code, day) {
    if (code === 0) return day ? "wxSunny" : "wxClear";
    if (code === 1) return day ? "wxFair" : "wxClear";
    if (code === 2) return "wxPartly";
    if (code === 3) return "wxCloudy";
    if (code === 45 || code === 48) return "wxFog";
    if (code >= 51 && code <= 57) return "wxDrizzle";
    if (code === 61 || code === 80) return "wxRainLight";
    if (code === 63 || code === 81) return "wxRain";
    if (code === 65 || code === 82) return "wxRainHeavy";
    if (code === 66 || code === 67) return "wxSleet";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "wxSnow";
    if (code >= 95 && code <= 99) return "wxStorm";
    return "";
  }
  function reading(key) {
    if (!weather[key]) {
      try { var kept = JSON.parse(sessionStorage.getItem(WEATHER_STORE)); if (kept && kept.key === key) weather[key] = kept; } catch (e) {}
    }
    var r = weather[key];
    return r && Date.now() - r.when < (r.failed ? WEATHER_RETRY : WEATHER_TTL) ? r : null;
  }
  function ask(key) {
    if (asking === key) return;
    asking = key;
    var at = key.split(","), stop = window.AbortController ? new AbortController() : null, timer = stop && setTimeout(function () { stop.abort(); }, 6000);
    fetch(WEATHER_API + "?latitude=" + at[0] + "&longitude=" + at[1] + "&current=temperature_2m,weather_code,is_day",
      { credentials: "omit", referrerPolicy: "no-referrer", signal: stop ? stop.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var c = d.current;
        if (typeof c.temperature_2m !== "number") throw new Error("weather");
        return { key: key, when: Date.now(), temp: Math.round(c.temperature_2m), elev: typeof d.elevation === "number" ? d.elevation : null, code: c.weather_code, day: c.is_day === 1 };
      })
      .catch(function () { return { key: key, when: Date.now(), failed: true }; })
      .then(function (r) {
        clearTimeout(timer); if (asking === key) asking = "";
        weather[key] = r; if (!r.failed) { try { sessionStorage.setItem(WEATHER_STORE, JSON.stringify(r)); } catch (e) {} }
        if (view === "main") redraw();
      });
  }
  // Giữ vị trí cuộn và nút đang chọn khi số liệu về
  function redraw() {
    var at = document.activeElement, mark = at && pop.contains(at) && at.getAttribute("data-wx"), top = pop.scrollTop;
    draw(); pop.scrollTop = top;
    var again = mark && pop.querySelector("[data-wx]"); if (again) again.focus();
  }
  function weatherSwitch(name, on) {
    var b = el("button", on ? "tp-geo" : "tp-lk", name); b.dataset.wx = on ? "show" : "off";
    b.addEventListener("click", function () {
      if (on) weather = {};
      else { try { sessionStorage.removeItem(WEATHER_STORE); } catch (e) {} }
      change("weather", on, "[data-wx]");
    });
    return b;
  }
  // Lỗi hay mất mạng thì ẩn dòng; nút tắt vẫn còn ở màn "Nơi ở"
  function weatherRow() {
    if (!choice.weather) return el("div", "tp-row tp-wx", [weatherSwitch(text.wxShow, true), info("tipWeather", text.wxShow)]);
    var key = weatherKey(), r = reading(key);
    if (!r) ask(key);
    if (r && r.failed) return "";
    var words = r ? [el("b", null, r.temp + "°C")].concat(sky(r.code, r.day) ? [" · " + text[sky(r.code, r.day)]] : []) : ["…"];
    var source = el("a", "tp-src", "Open-Meteo"); source.href = "https://open-meteo.com/"; source.target = "_blank"; source.rel = "noopener noreferrer";
    var off = weatherSwitch(text.wxOff, false); off.setAttribute("aria-label", text.wxOffLabel);
    return el("div", "tp-row tp-wx", [el("span", null, words), info("tipWeather", text.wxShow), el("span", "r tp-wxr", [source, off])]);
  }
  /* ---- Cao độ: nơi trong danh sách có sẵn số; vị trí của máy chỉ có số ước lượng khi đang xem thời tiết ---- */
  function metres(m) { return (Math.round(m / 10) * 10).toLocaleString({ vi: "vi-VN", en: "en-GB", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" }[lang()]); }
  function elevationLine(m, tip) { var words = text.elev.replace("{m}", metres(m)); return el("p", null, [words + " ", info(tip, words)]); }
  function elevationRow() {
    if (choice.spot && !choice.geo) return typeof choice.spot.el === "number" ? el("div", "tp-elev", elevationLine(choice.spot.el, "tipElevStored")) : "";
    if (!choice.geo) return typeof heights[choice.city] === "number" ? el("div", "tp-elev", elevationLine(heights[choice.city], "tipElevStored")) : "";
    var near = nearest(choice.geo[0], choice.geo[1]), lines = [el("p", null, text.nearPlace.replace("{name}", nameParts(near.id)[0]))];
    // Không tự gọi mạng: chỉ đọc số đã về cùng lượt xem thời tiết
    var r = choice.weather && reading(weatherKey());
    if (!choice.weather) lines.push(el("p", "tp-hint", text.elevHint));
    else if (r && typeof r.elev === "number") lines.push(elevationLine(r.elev, "tipElevRough"));
    return el("div", "tp-elev", lines);
  }
  function drawMain(today) {
    var iso = isoOf(today), times = sunTimes.dayTimes(today, place(), methodOf(choice.method), choice.margin), u = uposatha.describe(table, choice.calendar, iso);
    function tile(name, tip, value, sub) { return el("div", "tp-t", [el("small", null, [name, info(tip, name)]), el("b", null, clock(value)), el("em", null, sub)]); }
    var dawnSub = el("span", null, text.dawnPali); dawnSub.lang = "pi";
    var out = [el("section", "tp-s", [
      placeHead(longDate(iso)),
      weatherRow(),
      elevationRow(),
      el("div", "tp-two", [tile(text.dawn, "tipDawn", times.dawn, dawnSub), tile(text.noon, "tipNoon", times.noon, text.noonSub)]),
      el("div", "tp-row", [text.sunrise, el("span", "r", clock(times.sunrise))]),
      el("div", "tp-row", [text.method, info("tipMethod", text.method), (function () { var b = link([methodName(choice.method), triangle()], function () { go("place", "[name=today-method]:checked"); }); b.className = "tp-sel r"; return b; })()]),
      el("div", "tp-row", [text.margin, info("tipMargin", text.margin), (function () { var s = stepper(); s.className += " r"; return s; })()])
    ])];
    var days = u ? observed(u) : [], status = days.length ? days[0].inDays : null;
    out.push(el("section", "tp-s", [
      el("div", "tp-h", [el("h2", null, text.uposatha), info("tipUposatha", text.uposatha)].concat(u && u.yearBE ? [el("span", "r", fill(text.yearBE, u.yearBE))] : [])),
      calendars(),
      audience(),
      status == null ? missing() : el("div", "tp-st", [moon(u.now.phase, u.now.day, 34), el("div", null, [el("b", null, status === 0 ? text.isToday : status === 1 ? text.isEve : fill(text.inDays, status)), el("span", null, lunar(u.now.phase, u.now.day))])]),
      status == null || choice.who !== "sangha" ? "" : seasonLine(iso)
    ]));
    if (status != null) out.push(el("section", "tp-s", [head(text.next), el("ul", "tp-l", days.slice(0, 3).map(function (e) { return eventRow(e, true); }))]));
    var print = el("button", "tp-geo", text.print); print.addEventListener("click", printSheet);
    out.push(el("section", "tp-s tp-print", [el("div", "tp-row", [print, el("span", "r", "A4 · A3")]), screenRow()]));
    out.push(el("div", "tp-f", [el("span", null, choice.weather ? text.wxNote : text.onDevice), link(text.fullYear + " ›", function () { go("year"); })]));
    return out;
  }

  // Bản in tháng: mã, kiểu và chữ chỉ tải khi bấm; bản in đợt 1 có Việt và Anh
  function printSheet() {
    var l = textLang, today = isoOf(sunTimes.localDate(new Date(), place().zone));
    if (!document.querySelector("link[data-today-print]")) {
      var css = el("link"); css.rel = "stylesheet"; css.href = "/assets/today/today-print.css?v=" + VERSION; css.dataset.todayPrint = "";
      document.head.appendChild(css);
    }
    Promise.all([window.todayPrint || script("/assets/today/today-print.js"), json("/assets/i18n/today-print.json"), l === textLang ? text : json("/assets/i18n/today-" + l + ".json")])
      .then(function (r) {
        var words = r[2], name = choice.geo ? words.myPlace : choice.spot ? choice.spot.n : words.cities[choice.city], m = methodOf(choice.method);
        close();
        window.todayPrint.open({ strings: r[1][l], table: table, place: place(), placeName: name, method: m, margin: choice.margin,
          methodName: m.angle ? words[choice.method] : choice.method === "custom" ? words.custom : words[choice.method],
          calendar: choice.calendar, calendarName: words[choice.calendar], who: choice.who, whoNames: { lay: words.lay, sangha: words.sangha }, setWho: function (id) { choice.who = id; save(); }, today: today, opener: button, script: script });
      }).catch(function () { pop.textContent = ""; pop.appendChild(el("p", "tp-s", text.loadFail)); });
  }

  function cityList() {
    var key = foldKey(query).replace(/[()-]/g, " ").replace(/\s+/g, " ").trim(), words = key.split(" "), box = el("div", "tp-city");
    var found = Object.keys(cities).filter(function (id) {
      // Đủ mọi chữ đã gõ, tính từ đầu chữ, để "tukphok an giang" vẫn ra dù tên có dấu ngoặc xen giữa
      var name = " " + foldKey(text.cities[id]).replace(/[()-]/g, " ") + " " + id;
      if (name.indexOf(" pa auk ") >= 0) name += " paauk";
      if (id === "saigon") name += " ho chi minh tphcm hcm";
      return name.indexOf(key) >= 0 || words.every(function (w) { return name.indexOf(" " + w) >= 0; });
    });
    // Ba nhóm: thành phố (hai cột), chùa ở Việt Nam, rồi Pa-Auk và các nước (một cột, hai dòng)
    var shown = found.slice(0, key ? 12 : 200);
    function groupOf(id) { return cities[id][3] !== "monastery" ? 0 : cities[id][2] === "Asia/Ho_Chi_Minh" ? 1 : 2; }
    ["groupCities", "groupVietnam", "groupWorld"].forEach(function (title, n) {
      var ids = shown.filter(function (id) { return groupOf(id) === n; });
      if (!ids.length) return;
      box.appendChild(el("h3", null, text[title]));
      ids.forEach(function (id) {
        var p = nameParts(id), b = n ? el("button", "tp-home", [el("span", null, p[0]), el("small", null, p[1])]) : el("button", null, text.cities[id]);
        b.setAttribute("aria-pressed", String(!choice.geo && !choice.spot && id === choice.city));
        b.addEventListener("click", function () { choice.geo = null; choice.spot = null; fix = null; choice.city = id; query = ""; geoState = ""; save(); go("main"); });
        box.appendChild(b);
      });
    });
    if (!found.length) box.appendChild(el("p", "tp-note", text.noCity));
    return box;
  }
  function templeMatches() {
    var words = foldKey(query).split(" ");
    return (temples || []).filter(function (t) {
      var name = " " + foldKey(t.n + " " + t.a + " " + t.p + " " + (FORMER[t.p] || "")).replace(/[()·-]/g, " ");
      return words.every(function (w) { return !w || name.indexOf(" " + w) >= 0; });
    });
  }
  function templeList() {
    var box = el("div", "tp-city"), found = templeMatches();
    if (!temples) box.appendChild(el("p", "tp-note", templesState === "failed" ? text.loadFail : text.templesWait));
    else if (!found.length) box.appendChild(el("p", "tp-note", text.noCity));
    var province = "";
    found.forEach(function (t) {
      if (t.p !== province) { province = t.p; box.appendChild(el("h3", null, province)); }
      var b = el("button", "tp-home", [el("span", null, t.n), el("small", null, (t.t === "x" ? text.templeKhmer : text.templeKinh) + (t.a ? " · " + t.a : ""))]);
      b.setAttribute("aria-pressed", String(!choice.geo && !!choice.spot && choice.spot.id === t.id));
      b.addEventListener("click", function () {
        choice.spot = { id: t.id, n: t.n, p: t.p, lat: t.lat, lon: t.lon, el: t.el }; choice.geo = null; fix = null; choice.city = ""; query = ""; geoState = ""; save(); go("main");
      });
      box.appendChild(b);
    });
    return box;
  }
  function retryTemples() { if (templesState === "failed") templesState = ""; }
  function loadTemples() {
    // Tải hỏng thì không tự thử lại (draw gọi lại hàm này, sẽ thành vòng lặp); thử lại khi người dùng mở lại
    if (temples || templesState) return;
    templesState = "loading";
    json("/assets/today/temples-vn.json").then(function (d) { temples = d.items; templesState = ""; }, function () { templesState = "failed"; })
      .then(function () { if (view === "place" && kind === "temples") draw(); else if (view === "place" && query) draw(); });
  }
  function placeList() {
    var box = kind === "temples" ? templeList() : cityList();
    // Đang gõ mà bên còn lại cũng có kết quả: nêu một dòng để chuyển sang
    var other = !query ? 0 : kind === "temples" ? Object.keys(cities).filter(function (id) { return foldKey(text.cities[id]).indexOf(foldKey(query)) >= 0; }).length : templeMatches().length;
    if (other) {
      var to = kind === "temples" ? "places" : "temples", more = el("button", "tp-more", text[to] + " (" + other + ") ›");
      more.addEventListener("click", function () { kind = to; draw(); });
      box.appendChild(more);
    }
    return box;
  }
  function kinds() {
    var seg = el("div", "tp-seg tp-kind"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", text.place);
    ["places", "temples"].forEach(function (id) {
      var b = el("button", null, text[id]); b.dataset.kind = id; b.setAttribute("aria-pressed", String(id === kind));
      b.addEventListener("click", function () { kind = id; retryTemples(); draw(); var f = pop.querySelector("[data-kind='" + id + "']"); if (f) f.focus(); });
      seg.appendChild(b);
    });
    return seg;
  }
  function credits() {
    var osm = el("a", null, "© OpenStreetMap contributors"); osm.href = "https://www.openstreetmap.org/copyright"; osm.rel = "noopener";
    return el("p", "tp-credit", ["Overture Maps · ", osm, " · Copernicus ", info("tipTemples", text.temples)]);
  }
  function foldKey(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim(); }
  function locate() {
    geoState = text.geoWait; draw();
    navigator.geolocation.getCurrentPosition(function (p) {
      // Làm tròn hai số lẻ (khoảng 1 km): giờ lệch không quá vài giây, mà không giữ chỗ ở chính xác
      fix = [p.coords.latitude, p.coords.longitude];   // chỉ giữ trong lúc mở trang, để hiện cho người dùng xem lại
      choice.geo = [Math.round(p.coords.latitude * 100) / 100, Math.round(p.coords.longitude * 100) / 100]; choice.city = ""; choice.spot = null;
      geoState = ""; save(); draw();
      var shown = pop.querySelector(".tp-fix"); if (shown) shown.scrollIntoView({ block: "nearest" });
    }, function () { geoState = text.geoFail; draw(); }, { maximumAge: 6e5, timeout: 15e3 });
  }
  // Địa danh gần nhất trong danh sách có sẵn, tính ngay trên máy (không hỏi dịch vụ bản đồ)
  function nearest(lat, lon) {
    var rad = Math.PI / 180, best = null;
    Object.keys(cities).forEach(function (id) {
      var c = cities[id], a = Math.pow(Math.sin((c[0] - lat) * rad / 2), 2) +
        Math.cos(lat * rad) * Math.cos(c[0] * rad) * Math.pow(Math.sin((c[1] - lon) * rad / 2), 2);
      var km = 12742 * Math.asin(Math.sqrt(a));
      if (!best || km < best.km) best = { id: id, km: km };
    });
    return best;
  }
  function located() {
    var zone = Intl.DateTimeFormat().resolvedOptions().timeZone, at = fix || choice.geo, near = nearest(at[0], at[1]), places = fix ? 3 : 2;
    var drop = el("button", "tp-geo", text.geoClear);
    drop.addEventListener("click", function () { choice.geo = null; choice.spot = null; fix = null; settle(); save(); draw(); });
    return el("div", "tp-fix", [
      el("p", null, at[0].toFixed(places) + ", " + at[1].toFixed(places) + " · " + (ZONE_ALIAS[zone] || zone)),
      el("p", null, text.geoNear.replace("{name}", nameParts(near.id)[0]).replace("{km}", near.km < 1 ? "<1" : Math.round(near.km))),
      el("p", "tp-note", choice.weather ? text.wxGeoNote : text.geoLocal), drop]);
  }
  function drawPlace(today) {
    loadTemples();
    var input = el("input", "tp-in"), list = placeList(), here = place();
    input.type = "search"; input.placeholder = text.search; input.setAttribute("aria-label", text.search); input.value = query; input.autocomplete = "off";
    input.addEventListener("input", function () { query = input.value; var fresh = placeList(); list.replaceWith(fresh); list = fresh; });
    var where = [head(text.place, link("‹ " + text.back, function () { go("main"); })), kinds(), input, list];
    if (kind === "temples") where.push(credits());
    if (navigator.geolocation) {
      var g = el("button", "tp-geo", text.geo); g.addEventListener("click", locate);
      where.push(el("div", "tp-row", [g, info("tipGeo", text.geo)]));
      var said = el("p", "tp-note", geoState); said.setAttribute("role", "status"); if (geoState) where.push(said);
    }
    if (choice.geo) where.push(located());
    var options = el("div", "tp-ops"); options.setAttribute("role", "radiogroup"); options.setAttribute("aria-label", text.methodTitle);
    Object.keys(METHODS).forEach(function (id) {
      var r = el("input"), m = methodOf(id), at = clock(sunTimes.dayTimes(today, here, m, choice.margin).dawn);
      r.type = "radio"; r.name = "today-method"; r.value = id; r.checked = id === choice.method;
      r.addEventListener("change", function () { change("method", id, "[name=today-method]:checked"); });
      options.appendChild(el("label", "tp-op", [r, el("span", null, text[id]), el("small", null, (m.angle ? "" : fill(text.beforeSR, m.minutes) + " · ") + at)]));
    });
    if (choice.method === "custom") {
      var n = el("input", "tp-num"); n.type = "number"; n.min = 0; n.max = 120; n.value = choice.minutes; n.inputMode = "numeric";
      n.addEventListener("change", function () { change("minutes", Math.max(0, Math.min(120, Math.round(+n.value) || 0)), ".tp-num"); });
      options.appendChild(el("label", "tp-row", [text.customLabel, (function () { n.className += " r"; return n; })()]));
    }
    if (choice.weather) where.push(el("div", "tp-row", [text.wxShow, el("span", "r", weatherSwitch(text.wxOff, false))]));
    return [el("section", "tp-s", where),
      el("section", "tp-s", [el("div", "tp-h", [el("h2", null, text.methodTitle), info("tipMethod", text.methodTitle)]), options]),
      el("section", "tp-s", [el("div", "tp-h", [el("h2", null, text.margin), info("tipMargin", text.margin), (function () { var s = stepper(); s.className += " r"; return s; })()]), el("p", "tp-note", text.marginNote)]),
      el("div", "tp-f", [el("span", null, choice.weather ? text.wxKept : text.kept)])];
  }
  function drawYear(today) {
    var iso = isoOf(today), u = uposatha.describe(table, choice.calendar, iso < table.from ? table.from : iso);
    return [el("section", "tp-s", [head(text.fullYear, link("‹ " + text.back, function () { go("main"); })), calendars(), audience()]),
      el("section", "tp-s", [u ? el("ul", "tp-l", observed(u).map(function (e) { return eventRow(e, false); })) : missing()].concat(u ? [missing()] : []))];
  }
  function draw() {
    if (pop.hidden || !text) return;
    var today = sunTimes.localDate(new Date(), place().zone), parts = { main: drawMain, place: drawPlace, year: drawYear }[view](today);
    pop.textContent = ""; parts.forEach(function (p) { pop.appendChild(p); });
  }

  /* ---- Tải, mở, đóng ---- */
  function json(path) { return fetch(path + "?v=" + VERSION).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function script(path) {
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = path + "?v=" + VERSION; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function load() {
    var l = lang();
    if (text && textLang === l) return Promise.resolve();
    return Promise.all([json("/assets/i18n/today-" + l + ".json"), table || json("/assets/today/uposatha-days.json"), cities || json("/assets/today/cities.json"),
      window.sunTimes || script("/assets/today/sun-times.js"), window.uposatha || script("/assets/today/uposatha.js"),
      // Thiếu tệp cao độ thì chỉ ẩn dòng ấy, khay vẫn mở
      json("/assets/today/elevation.json").catch(function () { return { elevation_m: {} }; })])
      .then(function (r) { text = r[0]; table = r[1]; cities = r[2]; heights = r[5].elevation_m; textLang = l; settle(); });
  }
  function open() {
    pop.hidden = false; view = "main"; query = ""; geoState = ""; button.setAttribute("aria-expanded", "true"); fit();
    load().then(draw).then(fit).catch(function () { pop.textContent = ""; pop.appendChild(el("p", "tp-s", text ? text.loadFail : lang() === "vi" ? "Chưa tải được dữ liệu. Xin mở lại sau giây lát." : lang() === "en" ? "The data could not be loaded. Please open this again in a moment." : "資料未能載入，請稍後再開啟。")); });
  }
  function close() { pop.hidden = true; button.setAttribute("aria-expanded", "false"); }
  function fit() { if (!pop.hidden && !page) pop.style.maxHeight = Math.max(240, window.innerHeight - Math.max(0, pop.getBoundingClientRect().top) - 8) + "px"; }
  function relabel() { label.textContent = LABELS[lang()]; pop.setAttribute("aria-label", LABELS[lang()]); if (!pop.hidden && textLang !== lang()) load().then(draw); }

  button.addEventListener("click", function () { if (pop.hidden) open(); else close(); });
  // Vẽ lại làm mất phần tử vừa bấm, nên xét đường đi của cú bấm thay vì hỏi cha con
  document.addEventListener("click", function (e) {
    var way = e.composedPath ? e.composedPath() : [];
    if (!page && !pop.hidden && way.indexOf(box) < 0 && !way.some(function (n) { return n.id === "info-tip"; })) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !page && !pop.hidden) { close(); button.focus(); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && view !== "place") draw(); });   // qua ngày thì giờ mới
  window.addEventListener("resize", fit);
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  (window.infoTips = window.infoTips || []).push([".today-i", function (b) { return text[b.dataset.tip]; }]);
  restore(); relabel();
  if (page) open();
})();
