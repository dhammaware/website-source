// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Tạo tệp Word (.docx) cho bản in tháng ngay trong trình duyệt, không thư viện ngoài. Chỉ nạp khi bấm "Tải Word".
(function (root) {
  "use strict";
  var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  var DRAW = "http://schemas.openxmlformats.org/drawingml/2006/";

  function esc(s) {
    return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function run(text, size, o) {
    o = o || {};
    return "<w:r><w:rPr>" + (o.b ? "<w:b/>" : "") + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") +
      '<w:sz w:val="' + size * 2 + '"/></w:rPr><w:t xml:space="preserve">' + esc(text) + "</w:t></w:r>";
  }
  function para(runs, align, extra) {
    return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>' + (extra || "") +
      (align ? '<w:jc w:val="' + align + '"/>' : "") + "</w:pPr>" + (runs || "") + "</w:p>";
  }
  function cell(width, body, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + (o.borders || "") +
      (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : "") + '<w:vAlign w:val="' + (o.v || "center") + '"/></w:tcPr>' + body + "</w:tc>";
  }
  function row(cells, height, head) {
    return "<w:tr><w:trPr><w:cantSplit/>" + (head ? "<w:tblHeader/>" : "") + '<w:trHeight w:val="' + height + '" w:hRule="atLeast"/></w:trPr>' + cells + "</w:tr>";
  }
  function edge(name, size, color) { return "<w:" + name + (size ? ' w:val="single" w:sz="' + size + '" w:color="' + color + '"' : ' w:val="nil"') + "/>"; }
  function table(widths, borders, rows) {
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    return '<w:tbl><w:tblPr><w:tblW w:w="' + total + '" w:type="dxa"/><w:tblBorders>' + borders +
      '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join("") + "</w:tblGrid>" + rows + "</w:tbl>";
  }
  function picture(cx, cy) {
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="1" name="Logo"/>' +
      '<a:graphic xmlns:a="' + DRAW + 'main"><a:graphicData uri="' + DRAW + 'picture"><pic:pic xmlns:pic="' + DRAW + 'picture">' +
      '<pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }

  function header(x, width) {
    var cells = "", widths = [], side = 2600;
    if (x.logo) {
      // 1 mm = 36000 EMU; logo nằm trong khung 28 x 22 mm
      var k = Math.min(28 * 36000 / x.logoW, 22 * 36000 / x.logoH), logoCol = 1800;
      widths.push(logoCol);
      cells += cell(logoCol, para(picture(Math.round(x.logoW * k), Math.round(x.logoH * k))));
    }
    var mid = width - side - (x.logo ? 1800 : 0);
    widths.push(mid, side);
    cells += cell(mid, para(run(x.title, 17, { b: true, color: "7E2C12" })) + (x.sub ? para(run(x.sub, 10, { color: "444444" })) : ""));
    cells += cell(side, para(run(x.month, 14, { color: "7E2C12" }), "right") + (x.be ? para(run(x.be, 9, { color: "444444" }), "right") : ""));
    var none = ["top", "left", "right", "insideH", "insideV"].map(function (n) { return edge(n); });
    return table(widths, none[0] + none[1] + edge("bottom", 14, "8A3214") + none[2] + none[3] + none[4], row(cells, 1200));
  }

  function list(x, width) {
    var s = x.strings, date = 1500, upo = x.upo ? 3600 : 0, n = x.cols.length, rest = width - date - upo;
    var widths = [date].concat(x.upo ? [n ? upo : width - date] : []), i;
    for (i = 0; i < n; i++) widths.push(Math.floor(rest / n));
    if (!x.upo && !n) widths[0] = width;
    var head = [s.date].concat(x.upo ? [s.uposatha] : [], x.cols.map(function (c) { return c.label; }));
    var rows = row(head.map(function (t, k) { return cell(widths[k], para(run(t, 10, { b: true, color: "7E2C12" }), k ? "center" : "left")); }).join(""), 360, true);
    x.rows.forEach(function (r) {
      var mark = r.season ? " · " + r.season : "";
      var line = [x.upo ? r.label : r.label + mark].concat(x.upo ? [r.u ? r.u.sym + " " + r.u.name + ", " + r.u.day + mark : ""] : [], r.values);
      rows += row(line.map(function (t, k) {
        return cell(widths[k], para(run(t, 9.5, { b: !!r.u }), k ? "center" : "left"), {
          fill: r.u ? "F5E4D8" : "", borders: r.u && !k ? "<w:tcBorders>" + edge("left", 36, "333333") + "</w:tcBorders>" : "" });
      }).join(""), 372);
    });
    return table(widths, edge("top") + edge("left") + edge("bottom", 2, "CCCCCC") + edge("right") + edge("insideH", 2, "CCCCCC") + edge("insideV"), rows);
  }

  function grid(x, width) {
    var s = x.strings, col = Math.floor(width / 7), widths = [col, col, col, col, col, col, col];
    var rows = row(s.long.map(function (w) { return cell(col, para(run(w, 11, { b: true, color: "7E2C12" }), "center")); }).join(""), 420, true);
    var slots = [], i;
    for (i = 0; i < x.rows[0].w; i++) slots.push(null);
    slots = slots.concat(x.rows);
    while (slots.length % 7) slots.push(null);
    var tall = Math.floor(12200 / (slots.length / 7));
    var tab = '<w:tabs><w:tab w:val="right" w:pos="' + (col - 200) + '"/></w:tabs>';
    function line(left, right, size, o) { return para(run(left, size, o) + "<w:r><w:tab/></w:r>" + run(right, size, { b: true }), "", tab); }
    for (i = 0; i < slots.length; i += 7) {
      rows += row(slots.slice(i, i + 7).map(function (r) {
        if (!r) return cell(col, para(""), { v: "top" });
        var body = line(String(r.d), r.u ? r.u.sym : "", 16, { b: true });
        if (r.u) body += para(run(s.uposatha + " • " + r.u.name + (r.season ? " · " + r.season : ""), r.season ? 8 : 9, { b: true, color: "7E2C12" }));
        r.values.forEach(function (v, k) { body += line(x.cols[k].label, v, 10.5, { color: "444444" }); });
        var frame = r.u ? "<w:tcBorders>" + ["top", "left", "bottom", "right"].map(function (n) { return edge(n, 18, "333333"); }).join("") + "</w:tcBorders>" : "";
        return cell(col, body, { v: "top", fill: r.u ? "F5E4D8" : "", borders: frame });
      }).join(""), tall);
    }
    var lines = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (n) { return edge(n, 4, "999999"); }).join("");
    return table(widths, lines, rows);
  }

  function documentXml(x) {
    var a3 = x.size === "a3", pageW = a3 ? 23811 : 11906, pageH = 16838, side = 794, width = pageW - side * 2;
    var foot = x.foot.concat(["dhammaware.org"]).map(function (f) { return para(run(f, 8.5, { color: "444444" })); }).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="' + W + '" xmlns:r="' + R + '" xmlns:wp="' + DRAW + 'wordprocessingDrawing"><w:body>' +
      header(x, width) + para("") + (a3 ? grid(x, width) : list(x, width)) + para("") + foot +
      '<w:sectPr><w:pgSz w:w="' + pageW + '" w:h="' + pageH + '"' + (a3 ? ' w:orient="landscape"' : "") + '/><w:pgMar w:top="567" w:right="' + side +
      '" w:bottom="454" w:left="' + side + '" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  }

  /* ---- Gói zip không nén ---- */
  var CRC = [];
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  function crc(bytes) { var c = 0xFFFFFFFF; for (var i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function words(list) {
    var out = [];
    list.forEach(function (p) { for (var i = 0; i < p[0]; i++) out.push((p[1] >>> (8 * i)) & 255); });
    return new Uint8Array(out);
  }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0, size = 0;
    files.forEach(function (f) {
      var name = enc.encode(f[0]), data = typeof f[1] === "string" ? enc.encode(f[1]) : f[1], sum = crc(data);
      var same = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, sum], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
      parts.push(words([[4, 0x04034b50]].concat(same)), name, data);
      var entry = words([[4, 0x02014b50], [2, 20]].concat(same, [[2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]));
      central.push(entry, name);
      size += entry.length + name.length;
      offset += 30 + name.length + data.length;
    });
    var end = words([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]]);
    return parts.concat(central, [end]);
  }

  function files(x) {
    var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
    var head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
    var rels = head + '<Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>';
    var links = head + '<Relationship Id="rIdStyles" Type="' + R + '/styles" Target="styles.xml"/>' +
      (x.logo ? '<Relationship Id="rIdLogo" Type="' + R + '/image" Target="media/logo.png"/>' : "") + "</Relationships>";
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="' + W + '"><w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="20"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>';
    var out = [["[Content_Types].xml", types], ["_rels/.rels", rels], ["word/document.xml", documentXml(x)], ["word/styles.xml", styles], ["word/_rels/document.xml.rels", links]];
    if (x.logo) out.push(["word/media/logo.png", Uint8Array.from(atob(x.logo.split(",")[1]), function (ch) { return ch.charCodeAt(0); })]);
    return out;
  }

  var api = { build: function (x) { return new Blob(zip(files(x)), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }); } };
  if (typeof module === "object" && module.exports) module.exports = api; else root.todayDocx = api;
})(this);
