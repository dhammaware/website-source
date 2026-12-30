/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   Danh sách từ riêng của DhammaSadda (Đợt 2, bước S2b): khối "Danh sách từ của quý vị" ở trang chỉ mục.
   Chỉ đọc trạng thái do assets/sadda-saved.js giữ trong trình duyệt; nghĩa ngắn lấy ngay từ danh sách .wordlist của trang;
   chủ đề đọc từ /sadda/clusters.json (tệp tĩnh, chỉ gồm mục đã đăng). Bộ lọc chỉ nằm trong bộ nhớ trang, không lưu, không gửi đi. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwSaddaList = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Dựng mô hình hiển thị: chỉ tính các từ vừa được lưu vừa có trong danh sách đã đăng của trang (mã lạ hoặc chưa đăng thì bỏ qua)
  function buildModel(saved, words, clusters, filter) {
    var counts = { all: 0, review: 0, known: 0 };
    var inTopic = null;
    if (filter.topic && filter.topic !== "all") {
      var c = (clusters || []).filter(function (x) { return x.id === filter.topic; })[0];
      inTopic = {};
      (c ? c.entries : []).forEach(function (id) { inTopic[id] = true; });
    }
    var rows = [];
    words.forEach(function (w) {
      if (!Object.prototype.hasOwnProperty.call(saved, w.id)) return;
      var st = saved[w.id];
      counts.all++; counts[st]++;
      if (filter.status && filter.status !== "all" && st !== filter.status) return;
      if (inTopic && !inTopic[w.id]) return;
      rows.push({ word: w, state: st });
    });
    return { counts: counts, rows: rows };
  }

  // Đọc mã, chữ Pāli, IPA và nghĩa ngắn từ <ul class="wordlist"> của trang chỉ mục
  function readWords(doc) {
    var out = [];
    Array.prototype.forEach.call(doc.querySelectorAll("ul.wordlist li"), function (li) {
      var a = li.querySelector("a"), sp = li.querySelector("span");
      if (!a) return;
      var parts = (a.getAttribute("href") || "").split("/").filter(Boolean);
      var id = parts[parts.length - 1];
      if (id) out.push({ id: id, lemma: a.textContent, meaning: sp ? sp.textContent : "", ipa: li.getAttribute("data-ipa") || "", url: a.getAttribute("href") });
    });
    return out;
  }

  // Một lượt ôn (S2c): danh sách mã chốt lúc bắt đầu, mỗi từ đúng một thẻ trong lượt, không lặp lại; chỉ nằm trong bộ nhớ trang.
  // Không điểm, không tỉ lệ, không đếm đúng sai: chỉ biết đang ở thẻ nào.
  function createSession(ids) {
    var queue = ids.slice(), i = 0, flipped = false;
    return {
      total: function () { return queue.length; },
      position: function () { return i + 1; },
      done: function () { return i >= queue.length; },
      current: function () { return i < queue.length ? queue[i] : null; },
      isFlipped: function () { return flipped; },
      flip: function () { if (i < queue.length) flipped = true; },
      // Sang thẻ kế; thẻ vừa trả lời không quay lại trong lượt này
      answer: function () { if (i < queue.length) { i++; flipped = false; } },
      // Từ đã bị bỏ lưu (ví dụ ở thẻ tab khác) thì bỏ khỏi phần thẻ chưa xem
      prune: function (isSaved) {
        var rest = queue.slice(i).filter(isSaved);
        if (rest.length !== queue.length - i) flipped = false;
        queue = queue.slice(0, i).concat(rest);
      },
      ids: function () { return queue.slice(); }
    };
  }

  // Chỉ nhận cụm đúng dạng; mọi chữ đưa vào trang bằng textContent
  function cleanClusters(data, lang) {
    if (!data || data.version !== 1 || !Array.isArray(data.clusters)) return [];
    return data.clusters.filter(function (c) {
      return c && typeof c.id === "string" && c.title && typeof c.title[lang] === "string" && Array.isArray(c.entries);
    }).map(function (c) { return { id: c.id, title: c.title[lang], entries: c.entries.filter(function (e) { return typeof e === "string"; }) }; });
  }

  function mount(doc, panel, store, fetchFn) {
    var lang = panel.getAttribute("data-lang") === "en" ? "en" : "vi";
    var s;
    try { s = JSON.parse(panel.getAttribute("data-i18n") || "{}"); } catch (e) { return; }
    var words = readWords(doc);
    var filter = { status: "all", topic: "all" };
    var clusters = null, asked = false, focusKey = null;
    var session = null, lastIds = [], busy = false;
    var byId = {};
    words.forEach(function (w) { byId[w.id] = w; });

    function el(tag, cls, text) {
      var n = doc.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function info(text) {
      var w = el("span", "sd-i"), b = el("span", "sd-b", "i"), t = el("span", "sd-tip", text);
      b.tabIndex = 0; b.setAttribute("role", "button"); b.setAttribute("aria-label", s.tip_label);
      t.setAttribute("role", "tooltip");
      w.appendChild(b); w.appendChild(t); return w;
    }
    function btn(label, key, pressed, extra, aria) {
      var b = el("button", "sl-btn" + (extra ? " " + extra : "") + (pressed ? " on" : ""), label);
      b.type = "button"; b.setAttribute("data-key", key);
      if (pressed != null && key.indexOf("f:") === 0) b.setAttribute("aria-pressed", pressed ? "true" : "false");
      if (aria) b.setAttribute("aria-label", aria);
      return b;
    }

    function fmt(t, x, y) { return t.replace("{x}", x).replace("{y}", y); }
    function backBtn() { return btn(s.back, "x:back", null, "sl-sm"); }

    // Thẻ ôn (S2c): mặt trước chữ Pāli và IPA; mặt sau nghĩa, liên kết tới trang từ và đúng hai nút trung tính
    function renderReview() {
      var h = el("h2", null, s.title + " "); h.id = "sl-h"; h.tabIndex = -1; h.appendChild(info(s.tip_list));
      panel.appendChild(h);
      var card = el("div", "sl-card");
      if (session.done()) {
        card.appendChild(el("p", "sl-mean", s.end));
        panel.appendChild(card);
        var end = el("div", "sl-row");
        end.appendChild(btn(s.back, "x:back", null)); end.appendChild(btn(s.again, "x:again", null));
        panel.appendChild(end);
        return;
      }
      var w = byId[session.current()];
      var big = el("p", "sl-big", w.lemma); big.lang = "pi"; card.appendChild(big);
      if (!session.isFlipped()) {
        if (w.ipa) card.appendChild(el("span", "sl-ipa", w.ipa));
        panel.appendChild(card);
        var r1 = el("div", "sl-row"); r1.appendChild(btn(s.flip, "x:flip", null)); panel.appendChild(r1);
      } else {
        card.appendChild(el("p", "sl-mean", w.meaning));
        var a = el("a", "sl-open", s.open); a.href = w.url; card.appendChild(a);
        panel.appendChild(card);
        var two = el("div", "sl-two");
        two.appendChild(btn(s.review, "x:review", null)); two.appendChild(btn(s.known, "x:known", null));
        panel.appendChild(two);
      }
      var pos = el("p", "sl-pos", fmt(s.pos, session.position(), session.total()) + " "); pos.appendChild(info(s.tip_pos)); panel.appendChild(pos);
      var bk = el("p", "sl-pos"); bk.appendChild(backBtn()); panel.appendChild(bk);
    }

    function render() {
      var m = buildModel(store.all(), words, clusters, filter);
      panel.textContent = "";
      if (session) {
        session.prune(function (id) { return store.has(id) && !!byId[id]; });
        renderReview(); panel.hidden = false; restoreFocus(); return;
      }
      var h = el("h2", null, s.title + " "); h.id = "sl-h"; h.tabIndex = -1; h.appendChild(info(s.tip_list));
      panel.appendChild(h);
      if (!m.counts.all) {
        panel.appendChild(el("p", "sl-note", s.empty));
      } else {
        var l1 = el("p", "sl-lbl", s.status + " "); l1.appendChild(info(s.tip_status)); panel.appendChild(l1);
        var seg1 = el("div", "sl-seg");
        [["all", s.all], ["review", s.review], ["known", s.known]].forEach(function (p) {
          seg1.appendChild(btn(p[1] + " (" + m.counts[p[0]] + ")", "f:status:" + p[0], filter.status === p[0], "sl-sm"));
        });
        panel.appendChild(seg1);
        if (clusters && clusters.length) {
          var l2 = el("p", "sl-lbl", s.topic + " "); l2.appendChild(info(s.tip_topic)); panel.appendChild(l2);
          var seg2 = el("div", "sl-seg");
          seg2.appendChild(btn(s.alltopics, "f:topic:all", filter.topic === "all", "sl-sm"));
          clusters.forEach(function (c) { seg2.appendChild(btn(c.title, "f:topic:" + c.id, filter.topic === c.id, "sl-sm")); });
          panel.appendChild(seg2);
        }
        if (m.rows.length) {
          var rv = el("div", "sl-row");
          rv.appendChild(btn(s.review_btn, "x:start", null)); rv.appendChild(info(s.tip_review)); panel.appendChild(rv);
        }
        if (!m.rows.length) {
          var nm = el("p", "sl-note", s.nomatch); nm.setAttribute("role", "status"); panel.appendChild(nm);
        } else {
          var ul = el("ul", "sl-items");
          m.rows.forEach(function (r) {
            var li = el("li"), left = el("div"), acts = el("div", "sl-acts");
            var a = el("a", "sl-w", r.word.lemma); a.href = r.word.url; a.lang = "pi";
            left.appendChild(a); left.appendChild(el("span", "sl-m", r.word.meaning));
            acts.appendChild(el("span", "sl-tag" + (r.state === "known" ? " k" : ""), r.state === "known" ? s.known : s.review));
            var other = r.state === "known" ? "review" : "known";
            acts.appendChild(btn(other === "known" ? s.known : s.review, "t:" + r.word.id + ":" + other, null, "sl-sm", (other === "known" ? s.known : s.review) + ": " + r.word.lemma));
            acts.appendChild(btn(s.remove, "r:" + r.word.id, null, "sl-sm", s.remove + ": " + r.word.lemma));
            li.appendChild(left); li.appendChild(acts); ul.appendChild(li);
          });
          panel.appendChild(ul);
        }
      }
      panel.hidden = false;
      restoreFocus();
      if (m.counts.all && !asked) loadClusters();
    }

    // Giữ tiêu điểm bàn phím sau khi vẽ lại; nút đã biến mất (bỏ lưu) thì về tiêu đề khối
    function restoreFocus() {
      if (!focusKey) return;
      var target = Array.prototype.filter.call(panel.querySelectorAll("button[data-key]"), function (b) { return b.getAttribute("data-key") === focusKey; })[0] || panel.querySelector("#sl-h");
      if (target) target.focus();
      focusKey = null;
    }

    function loadClusters() {
      asked = true;
      if (typeof fetchFn !== "function") return;
      fetchFn("/sadda/clusters.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var c = cleanClusters(d, lang);
        if (c.length) { clusters = c; render(); }
      }).catch(function () { /* không tải được chủ đề thì chỉ còn bộ lọc trạng thái */ });
    }

    // Thao tác trên thẻ ôn. Trả lời thì ghi trạng thái ngay vào kho rồi sang thẻ kế (busy: bỏ qua lần vẽ lại do chính việc ghi gây ra)
    function act(what) {
      if (what === "start") {
        var ids = buildModel(store.all(), words, clusters, filter).rows.map(function (r) { return r.word.id; });
        if (!ids.length) return;
        lastIds = ids; session = createSession(ids); focusKey = "x:flip"; render();
      } else if (what === "again") {
        var again = lastIds.filter(function (id) { return store.has(id); });
        if (!again.length) { session = null; focusKey = "x:start"; render(); return; }
        session = createSession(again); focusKey = "x:flip"; render();
      } else if (what === "back") {
        session = null; focusKey = "x:start"; render();
      } else if (session && what === "flip") {
        session.flip(); focusKey = "x:review"; render();
      } else if (session && (what === "review" || what === "known")) {
        var id = session.current();
        if (id) { busy = true; store.setState(id, what); busy = false; }
        session.answer(); focusKey = session.done() ? "x:back" : "x:flip"; render();
      }
    }

    panel.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-key]") : null;
      if (!b || !panel.contains(b)) return;
      var k = b.getAttribute("data-key").split(":");
      if (k[0] === "x") { act(k[1]); return; }
      if (k[0] === "f") { filter[k[1]] = k[2]; focusKey = b.getAttribute("data-key"); render(); }
      // Đổi trạng thái: tiêu điểm theo nút đổi ngược lại của cùng dòng; bỏ lưu: dòng mất nên tiêu điểm về tiêu đề khối
      else if (k[0] === "t") { focusKey = "t:" + k[1] + ":" + (k[2] === "known" ? "review" : "known"); store.setState(k[1], k[2]); }
      else if (k[0] === "r") { focusKey = "r:" + k[1]; store.remove(k[1]); }
    });
    store.subscribe(function () { if (!busy) render(); });
    render();
    // Đến từ liên kết #saved-list khi khối còn đang ẩn: cuộn lại sau khi khối hiện ra
    if (doc.defaultView && doc.defaultView.location.hash === "#saved-list") panel.scrollIntoView();
  }

  var api = { createSession: createSession, buildModel: buildModel, readWords: readWords, cleanClusters: cleanClusters, mount: mount };
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    var go = function () {
      var panel = document.getElementById("saved-list");
      var core = window.dwSaddaSaved;
      if (!panel || !core || !core.store) return;
      mount(document, panel, core.store, window.fetch ? window.fetch.bind(window) : null);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
  return api;
});
