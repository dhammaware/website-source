// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Bản in tháng A4 dọc, A3 ngang từ khung "Hôm nay" (Sư duyệt mẫu 31/12/2026).
// Logo và thông tin trú xứ chỉ xử lý trong trình duyệt; chỉ lưu (localStorage "dw-today-print") khi được đánh dấu ghi nhớ.
(function () {
  "use strict";
  var STORE = "dw-today-print", SYM = { waxing: "◐", full: "○", waning: "◑", new: "●" };
  var strings = null, ctx = null, root = null, paper = null, holder = null, pageStyle = null, status = null, opener = null;
  var opts = { size: "a4", month: "", cols: { dawn: true, sunrise: true, noon: true, uposatha: true, season: true, formula: true } };
  var who = { name: "", addr: "", note: "", logo: "", w: 0, h: 0, remember: false };

  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    [].concat(content == null ? [] : content).forEach(function (c) { e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(c) : c); });
    return e;
  }
  function fill(s, n) { return s.replace(/\{(\w+)\}/g, function (all, k) { return k in n ? n[k] : all; }); }
  function pad(n) { return ("0" + n).slice(-2); }
  function clock(min) { if (min == null) return "–"; min = (min + 1440) % 1440; return pad(Math.floor(min / 60)) + ":" + pad(min % 60); }
  function tip(key, label) { var b = el("button", "tpr-i", "i"); b.dataset.tip = key; b.setAttribute("aria-label", label + ": i"); return b; }

  function restore() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE));
      if (!s || s.v !== 1) return;
      ["name", "addr", "note"].forEach(function (k) { if (typeof s[k] === "string") who[k] = s[k].slice(0, 200); });
      if (typeof s.logo === "string" && s.logo.indexOf("data:image/png;base64,") === 0) { who.logo = s.logo; who.w = +s.w || 1; who.h = +s.h || 1; }
      who.remember = true;
    } catch (e) {}
  }
  function keep() {
    try {
      if (!who.remember) localStorage.removeItem(STORE);
      else localStorage.setItem(STORE, JSON.stringify({ v: 1, name: who.name, addr: who.addr, note: who.note, logo: who.logo, w: who.w, h: who.h }));
      say("");
    } catch (e) { say(strings.full); }
  }
  function say(s) { if (status) status.textContent = s; }

  // Mọi ảnh, kể cả SVG, được vẽ lại thành PNG không quá 600 điểm: gọn để lưu và đưa được vào Word
  function takeLogo(file) {
    var reader = new FileReader();
    reader.onerror = function () { say(strings.badLogo); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { say(strings.badLogo); };
      img.onload = function () {
        var w = img.naturalWidth || 300, h = img.naturalHeight || 300, k = Math.min(1, 600 / Math.max(w, h));
        if (/svg/.test(file.type)) k = 600 / Math.max(w, h);
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        who.logo = c.toDataURL("image/png"); who.w = c.width; who.h = c.height; say(""); keep(); draw();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function months() {
    var out = [], y = +ctx.table.from.slice(0, 4), m = +ctx.table.from.slice(5, 7);
    for (;;) {
      var key = y + "-" + pad(m);
      if (key > ctx.table.until.slice(0, 7)) return out;
      if (key + "-01" >= ctx.table.from) out.push(key);
      if (++m > 12) { m = 1; y++; }
    }
  }
  function monthLabel(key) {
    var y = +key.slice(0, 4), m = +key.slice(5);
    var name = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
    return fill(strings.monthName, { m: m, y: y, month: name });
  }

  // Một mô hình dữ liệu cho cả bản xem, bản in và tệp Word
  function sheet() {
    var s = strings, y = +opts.month.slice(0, 4), m = +opts.month.slice(5), place = ctx.place, rows = [], cols = [];
    ["dawn", "sunrise", "noon"].forEach(function (k) { if (opts.cols[k]) cols.push({ key: k, label: s[k] }); });
    var last = new Date(Date.UTC(y, m, 0)).getUTCDate(), events = {};
    var monks = ctx.who === "sangha";
    ctx.table.calendars[ctx.calendar].days.forEach(function (e) { if (!monks || e[1] === "full" || e[1] === "new") events[e[0]] = e; });
    for (var d = 1; d <= last; d++) {
      var at = sunTimes.localDate(new Date(Date.UTC(y, m - 1, d, 12)), place.zone);
      var t = sunTimes.dayTimes({ y: y, m: m, d: d, offset: at.offset }, place, ctx.method, ctx.margin);
      var iso = opts.month + "-" + pad(d), e = opts.cols.uposatha ? events[iso] : null, w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      var at2 = monks && opts.cols.season ? uposatha.season(ctx.table, ctx.calendar, iso) : null, mark = at2 && at2.date === iso ? at2.pali + " " + at2.no + "/" + at2.total : "";
      rows.push({ d: d, w: w, season: mark, label: s.wd[w] + " " + pad(d) + "/" + pad(m), values: cols.map(function (c) { return clock(t[c.key]); }),
        u: e ? { sym: SYM[e[1]], name: e[1] === "full" ? s.full_moon : s[e[1]], day: fill(s.day, { n: e[2] }) } : null });
    }
    var year = null;
    ctx.table.calendars[ctx.calendar].yearBE.forEach(function (b) { if (b[0] <= opts.month + "-01") year = b[1]; });
    var foot = [];
    if (who.note) foot.push(who.note);
    if (opts.cols.formula) {
      var how = [ctx.method.angle ? ctx.methodName : ctx.methodName.split(":")[0] + ": " + fill(s.beforeSR, { n: ctx.method.minutes }), fill(s.margin, { n: ctx.margin })];
      if (opts.cols.uposatha) how.push(fill(s.calendar, { name: ctx.calendarName }) + " (" + ctx.whoNames[ctx.who] + ")");
      how.push(ctx.placeName);
      foot.push(how.join(" • "));
    }
    if (opts.cols.uposatha && opts.month + "-" + pad(last) > ctx.table.until) foot.push(fill(s.until, { d: ctx.table.until.split("-").reverse().join("/") }));
    return { size: opts.size, title: who.name || s.sheet, sub: who.addr, logo: who.logo, logoW: who.w, logoH: who.h, month: monthLabel(opts.month),
      be: year ? fill(s.be, { n: year }) : "", cols: cols, rows: rows, upo: opts.cols.uposatha, strings: s, foot: foot, file: (opts.size + "-" + opts.month) };
  }

  function render(x) {
    paper.className = "tpr-paper tpr-" + x.size; paper.textContent = "";
    var head = el("div", "tpr-hd");
    if (x.logo) { var img = el("img"); img.src = x.logo; img.alt = ""; head.appendChild(img); }
    head.appendChild(el("div", "tpr-t", [el("b", null, x.title), el("div", null, x.sub)]));
    head.appendChild(el("div", "tpr-m", [x.month, el("small", null, x.be)]));
    paper.appendChild(head);
    var s = x.strings;
    if (x.size === "a4") {
      var table = el("table"), tr = el("tr", null, [el("th", null, s.date)]);
      if (x.upo) tr.appendChild(el("th", null, s.uposatha));
      x.cols.forEach(function (c) { tr.appendChild(el("th", null, c.label)); });
      table.appendChild(tr);
      x.rows.forEach(function (r) {
        var line = el("tr", r.u ? "tpr-u" : null, [el("td", null, r.label)]);
        if (x.upo) line.appendChild(el("td", null, r.u ? r.u.sym + " " + r.u.name + ", " + r.u.day + (r.season ? " · " + r.season : "") : ""));
        else if (r.season) line.firstChild.textContent += " · " + r.season;
        r.values.forEach(function (v) { line.appendChild(el("td", null, v)); });
        table.appendChild(line);
      });
      paper.appendChild(table);
    } else {
      var grid = el("div", "tpr-grid"), i;
      s.long.forEach(function (w) { grid.appendChild(el("div", "tpr-wd", w)); });
      for (i = 0; i < x.rows[0].w; i++) grid.appendChild(el("div"));
      x.rows.forEach(function (r) {
        var cell = el("div", r.u ? "tpr-cell tpr-u" : "tpr-cell", [el("div", "tpr-n", [el("b", null, r.d)].concat(r.u ? [el("span", null, r.u.sym)] : []))]);
        if (r.u) cell.appendChild(el("div", "tpr-p", s.uposatha + " • " + r.u.name + (r.season ? " · " + r.season : "")));
        r.values.forEach(function (v, k) { cell.appendChild(el("div", "tpr-v", [el("span", null, x.cols[k].label), el("b", null, v)])); });
        grid.appendChild(cell);
      });
      for (i = (x.rows[0].w + x.rows.length) % 7; i && i < 7; i++) grid.appendChild(el("div"));
      paper.appendChild(grid);
    }
    paper.appendChild(el("div", "tpr-ft", [el("div", null, x.foot.map(function (f) { return el("div", null, f); })), el("div", null, "dhammaware.org")]));
  }
  function fit() {
    if (!root || root.hidden) return;
    paper.style.transform = "none";
    var k = Math.min(1, holder.clientWidth / paper.offsetWidth);
    paper.style.transform = "scale(" + k + ")";
    holder.style.height = Math.ceil(paper.offsetHeight * k) + 4 + "px";
  }
  function draw() {
    pageStyle.textContent = "@page{size:" + (opts.size === "a4" ? "A4 portrait" : "A3 landscape") + ";margin:0}";
    render(sheet()); fit();
  }

  function word(button) {
    button.disabled = true; say(strings.making);
    var ready = window.todayDocx ? Promise.resolve() : ctx.script("/assets/today/today-docx.js");
    ready.then(function () {
      var x = sheet(), a = el("a");
      a.href = URL.createObjectURL(window.todayDocx.build(x)); a.download = "rang-dong-" + x.file + ".docx";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      say("");
    }).catch(function () { say(strings.failed); }).then(function () { button.disabled = false; });
  }

  function field(key, max) {
    var i = el("input"); i.type = "text"; i.maxLength = max; i.value = who[key];
    i.addEventListener("input", function () { who[key] = i.value; keep(); draw(); });
    return el("label", "tpr-f", [strings[key], i]);
  }
  function check(label, on, act) {
    var c = el("input"); c.type = "checkbox"; c.checked = on;
    c.addEventListener("change", function () { act(c.checked); });
    return el("label", "tpr-c", [c, label]);
  }
  function heading(text, key) { return el("div", "tpr-h", [el("h2", null, text), tip(key, text)]); }

  function build() {
    var s = strings;
    root.textContent = ""; root.setAttribute("aria-label", s.title);
    var close = el("button", "tpr-close", s.close); close.addEventListener("click", shut);
    var file = el("input"); file.type = "file"; file.accept = ".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml";
    file.addEventListener("change", function () { if (file.files[0]) takeLogo(file.files[0]); });
    var drop = el("button", null, s.removeLogo);
    drop.addEventListener("click", function () { who.logo = ""; who.w = who.h = 0; file.value = ""; keep(); draw(); });
    var one = el("section", null, [heading(s.identity, "tipIdentity"), el("label", "tpr-f", [s.logo, file]), drop,
      field("name", 80), field("addr", 120), field("note", 160),
      el("div", "tpr-row", [check(s.remember, who.remember, function (v) { who.remember = v; keep(); }), tip("tipRemember", s.remember)])]);

    var month = el("select");
    months().forEach(function (k) { var o = el("option", null, monthLabel(k)); o.value = k; month.appendChild(o); });
    month.value = opts.month;
    month.addEventListener("change", function () { opts.month = month.value; draw(); });
    var sizes = el("div", "tpr-row");
    ["a4", "a3"].forEach(function (id) {
      var b = el("button", null, s[id]); b.setAttribute("aria-pressed", String(opts.size === id));
      b.addEventListener("click", function () {
        opts.size = id;
        [].forEach.call(sizes.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); });
        draw();
      });
      sizes.appendChild(b);
    });
    var who2 = el("div", "tpr-row");
    ["lay", "sangha"].forEach(function (id) {
      var b = el("button", null, ctx.whoNames[id]); b.dataset.who = id; b.setAttribute("aria-pressed", String(ctx.who === id));
      // Đổi ở đây thì khung "Hôm nay" đổi theo; dựng lại để ô "Kỳ tụng giới" hiện đúng chế độ
      b.addEventListener("click", function () { ctx.who = id; ctx.setWho(id); build(); root.querySelector("[data-who=" + id + "]").focus(); });
      who2.appendChild(b);
    });
    var cols = el("div", "tpr-cols");
    Object.keys(opts.cols).forEach(function (k) {
      if (k === "season" && ctx.who !== "sangha") return; cols.appendChild(check(s[k], opts.cols[k], function (v) { opts.cols[k] = v; draw(); })); });
    var pdf = el("button", "tpr-go", s.pdf); pdf.addEventListener("click", function () { window.print(); });
    var docx = el("button", "tpr-go", s.docx); docx.addEventListener("click", function () { word(docx); });
    status = el("p", "tpr-status"); status.setAttribute("role", "status");
    var two = el("section", null, [heading(s.output, "tipFile"), el("label", "tpr-f", [s.month, month]), sizes,
      who2, heading(s.columns, "tipColumns"), cols, el("div", "tpr-row", [pdf, docx]), status]);

    paper = el("div"); holder = el("div", "tpr-holder", paper); holder.setAttribute("aria-label", s.preview);
    root.appendChild(el("div", "tpr-box", [el("div", "tpr-bar", [el("h1", null, s.title), close]), el("div", "tpr-panel", [one, two]), holder]));
    draw();
  }

  function shut() {
    if (!root || root.hidden) return;
    root.hidden = true; document.documentElement.classList.remove("tpr-open");
    if (opener) opener.focus();
  }
  function open(context) {
    ctx = context; strings = context.strings; opener = context.opener;
    if (!root) {
      restore();
      root = el("div", "tpr"); root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true");
      pageStyle = el("style"); document.head.appendChild(pageStyle);
      document.body.appendChild(root);
      window.addEventListener("resize", fit);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
      (window.infoTips = window.infoTips || []).push([".tpr-i", function (b) { return strings[b.dataset.tip]; }]);
    }
    var all = months();
    if (all.indexOf(opts.month) < 0) opts.month = all.indexOf(context.today.slice(0, 7)) >= 0 ? context.today.slice(0, 7) : all[0];
    root.hidden = false; document.documentElement.classList.add("tpr-open");
    build(); root.querySelector(".tpr-close").focus();
  }
  window.todayPrint = { open: open };
})();
