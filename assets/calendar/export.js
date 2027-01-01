// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Hộp "In / Xuất lịch": tờ in (PDF qua trình duyệt) và tệp Word. Chỉ nạp khi người đọc mở hộp.
// Logo và thông tin trú xứ chỉ xử lý trên máy đang đọc, không gửi đi đâu.
(function () {
  "use strict";
  var STORE = "dw-calendar-print", WORD = "/assets/calendar/docx.js?v=20270101a";
  var state = null, said = "";

  function saved() { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch (e) { return null; } }
  function start() {
    var kept = saved() || {};
    state = { paper: "A4", turn: "portrait", scope: "month", name: kept.name || "", address: kept.address || "", note: kept.note || "", logo: kept.logo || null };
  }
  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    [].concat(content == null ? [] : content).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  // ---- Tờ in ----
  function table(block) {
    var t = el("table", block.grid ? "ps-grid" : "ps-table");
    t.appendChild(el("tr", null, block.head.map(function (h) { return el("th", null, h); })));
    block.rows.forEach(function (row) {
      t.appendChild(el("tr", null, row.map(function (c) {
        if (typeof c === "string") return el("td", null, c);
        return el("td", c.out ? "out" : null, [el("b", null, c.day), c.lunar ? el("small", null, c.lunar) : ""].concat(c.lines.map(function (l) { return el("span", null, l); })));
      })));
    });
    return t;
  }
  function sheet(model) {
    var old = document.getElementById("cal-sheet"); if (old) old.remove();
    var head = el("header", "ps-head");
    if (state.logo) { var img = el("img"); img.src = state.logo.url; img.alt = ""; head.appendChild(img); }
    head.appendChild(el("div", null, [state.name ? el("h1", null, state.name) : "", state.address ? el("p", null, state.address) : ""]));
    var out = el("div", "ps-" + state.paper.toLowerCase() + " ps-" + state.turn, [head, el("h2", null, model.title), el("p", "ps-sub", model.sub),
      state.note ? el("p", "ps-note", state.note) : ""]);
    out.id = "cal-sheet";
    out.className += " ps-" + state.scope;
    out.appendChild(el("div", "ps-blocks", model.blocks.map(function (b) { return el("div", null, [b.caption ? el("h3", null, b.caption) : "", table(b)]); })));
    out.appendChild(el("footer", null, model.source));
    document.body.appendChild(out);
    var page = document.getElementById("cal-page-size") || document.head.appendChild(el("style"));
    page.id = "cal-page-size"; page.textContent = "@page{size:" + state.paper + " " + state.turn + ";margin:10mm}";
    return out;
  }
  function print(api) {
    var s = sheet(api.model(state.scope));
    api.close();
    var img = s.querySelector("img");
    (img && img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(function () { window.print(); });
  }

  // ---- Tệp Word ----
  function script(url) {
    return new Promise(function (ok, fail) {
      var s = el("script"); s.src = url; s.onload = ok; s.onerror = function () { s.remove(); fail(); }; document.head.appendChild(s);
    });
  }
  function word(api) {
    (window.calDocx ? Promise.resolve() : script(WORD)).then(function () {
      var blob = window.calDocx.build(api.model(state.scope), state);
      var a = el("a"); a.href = URL.createObjectURL(blob); a.download = "dhammacalendar-" + state.scope + "-" + state.paper.toLowerCase() + ".docx";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    }).catch(function () { said = api.text.wordFailed; api.refresh(); });
  }

  // Đổi mọi ảnh logo thành PNG cỡ vừa, để tờ in và tệp Word dùng chung
  function readLogo(file, api) {
    var fail = function () { said = api.text.logoFailed; api.refresh(); };
    if (!file || !/^image\/(png|jpeg|svg\+xml)$/.test(file.type) || file.size > 5e6) return fail();
    var reader = new FileReader();
    reader.onerror = fail;
    reader.onload = function () {
      var img = new Image();
      img.onerror = fail;
      img.onload = function () {
        var w = img.naturalWidth || 600, h = img.naturalHeight || 600, k = Math.min(1, 600 / Math.max(w, h));
        var canvas = el("canvas"); canvas.width = Math.round(w * k) || 1; canvas.height = Math.round(h * k) || 1;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        state.logo = { url: canvas.toDataURL("image/png"), w: canvas.width, h: canvas.height }; said = ""; api.refresh();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function form(api) {
    if (!state) start();
    var text = api.text;
    function choice(key, options, label) {
      var seg = el("div", "cal-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", label);
      options.forEach(function (o) {
        var b = el("button", null, o[1]); b.setAttribute("aria-pressed", String(state[key] === o[0])); b.dataset[key] = o[0];
        b.addEventListener("click", function () { state[key] = o[0]; api.refresh("[data-" + key + "='" + o[0] + "']"); });
        seg.appendChild(b);
      });
      return seg;
    }
    function field(key, label, max) {
      var input = el("input"); input.type = "text"; input.name = key; input.maxLength = max; input.value = state[key];
      input.addEventListener("input", function () { state[key] = input.value; });
      return el("label", null, [el("span", null, label), input]);
    }
    function button(cls, label, act) { var b = el("button", cls, label); b.addEventListener("click", act); return b; }
    var file = el("input"); file.type = "file"; file.name = "logo"; file.accept = "image/png,image/jpeg,image/svg+xml";
    file.addEventListener("change", function () { readLogo(file.files[0], api); });
    var logo = [el("label", null, [el("span", null, text.logo), file])];
    if (state.logo) {
      var img = el("img", "cal-logo"); img.src = state.logo.url; img.alt = text.logo;
      logo.push(el("div", "cal-bar", [img, button("cal-b", text.logoRemove, function () { state.logo = null; api.refresh(); })]));
    }
    var status = el("p", "cal-n", said); status.setAttribute("role", "status");
    var keep = button("cal-b", text.keep, function () {
      try { localStorage.setItem(STORE, JSON.stringify({ name: state.name, address: state.address, note: state.note, logo: state.logo })); said = text.kept; }
      catch (e) { said = text.keepFailed; }
      api.refresh("[data-act=keep]");
    });
    keep.dataset.act = "keep";
    var bar = [keep];
    if (saved()) bar.push(button("cal-b", text.forget, function () { try { localStorage.removeItem(STORE); } catch (e) {} said = text.forgotten; api.refresh("[data-act=keep]"); }));
    var pdf = button("cal-b cal-go", text.pdf, function () { print(api); }), doc = button("cal-b cal-go", text.word, function () { word(api); });
    pdf.dataset.act = "pdf"; doc.dataset.act = "word";
    return [el("h3", null, text.paper), choice("paper", [["A4", "A4"], ["A3", "A3"]], text.paper),
      choice("turn", [["portrait", text.portrait], ["landscape", text.landscape]], text.turn),
      el("h3", null, text.scope), choice("scope", [["month", text.scopeMonth], ["retreat", text.scopeRetreat], ["year", text.scopeYear]], text.scope),
      el("h3", null, text.house), el("p", "cal-n", text.houseNote),
      el("div", "cal-house", logo.concat([field("name", text.houseName, 120), field("address", text.houseAddress, 200), field("note", text.houseExtra, 300)])),
      el("div", "cal-bar", bar), status, el("div", "cal-export", [pdf, doc]), el("p", "cal-n", text.exportNote)];
  }

  window.calExport = { form: form };
})();
