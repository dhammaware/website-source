// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Sinh tệp .docx ngay trên máy: vài tệp XML gói vào zip không nén. Không thư viện ngoài, không mạng.
(function (root) {
  "use strict";
  var EMU = 12700; // một điểm (pt) tính bằng EMU

  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function run(text, o) {
    o = o || {};
    return "<w:r><w:rPr>" + (o.bold ? "<w:b/>" : "") + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") +
      '<w:sz w:val="' + (o.size || 11) * 2 + '"/></w:rPr><w:t xml:space="preserve">' + esc(text) + "</w:t></w:r>";
  }
  function para(runs, o) {
    o = o || {};
    return '<w:p><w:pPr><w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after === undefined ? 60 : o.after) + '"/>' +
      (o.align ? '<w:jc w:val="' + o.align + '"/>' : "") + "</w:pPr>" + runs + "</w:p>";
  }
  function picture(logo) {
    var h = 64, w = Math.min(220, h * logo.w / logo.h), cx = Math.round(w * EMU), cy = Math.round(w * logo.h / logo.w * EMU);
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="1" name="logo"/>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function table(block, width, size) {
    var n = block.head.length, col = Math.floor(width / n);
    var widths = block.head.map(function () { return col; });
    // Bảng chữ: cột đầu là ngày hay tên tháng, để hẹp hơn
    if (!block.grid && n > 1) { var first = Math.floor(width * (block.wide ? 0.4 : 0.2)); widths = widths.map(function (x, i) { return i ? Math.floor((width - first) / (n - 1)) : first; }); }
    function cell(c, i, head) {
      var body;
      if (typeof c === "string") body = para(run(c, { bold: head, size: size }), { after: 0, align: block.grid ? "center" : null });
      else body = para(run(c.day, { bold: true, size: size + 1, color: c.out ? "AAAAAA" : null }) + (c.lunar ? run("  " + c.lunar, { size: size - 3, color: "777777" }) : ""), { after: 0 }) +
        c.lines.map(function (l) { return para(run(l, { size: size - 2 }), { after: 0 }); }).join("");
      return '<w:tc><w:tcPr><w:tcW w:w="' + widths[i] + '" w:type="dxa"/>' + (head ? '<w:shd w:val="clear" w:color="auto" w:fill="F1E9D9"/>' : "") + "</w:tcPr>" + body + "</w:tc>";
    }
    var border = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (s) { return "<w:" + s + ' w:val="single" w:sz="4" w:color="999999"/>'; }).join("");
    return '<w:tbl><w:tblPr><w:tblW w:w="' + width + '" w:type="dxa"/><w:tblBorders>' + border + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' +
      widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join("") + "</w:tblGrid>" +
      [block.head].concat(block.rows).map(function (row, r) {
        return "<w:tr><w:trPr><w:cantSplit/>" + (block.grid && r ? '<w:trHeight w:val="900"/>' : "") + "</w:trPr>" + row.map(function (c, i) { return cell(c, i, r === 0); }).join("") + "</w:tr>";
      }).join("") + "</w:tbl>";
  }
  function documentXml(model, o) {
    var size = o.paper === "A3" ? [16838, 23811] : [11906, 16838], land = o.turn === "landscape";
    var page = land ? [size[1], size[0]] : size, width = page[0] - 1134, font = o.paper === "A3" ? 14 : 11;
    var body = "";
    if (o.logo) body += para(picture(o.logo), { align: "center" });
    if (o.name) body += para(run(o.name, { bold: true, size: font + 7, color: "7E2C12" }), { align: "center", after: 20 });
    if (o.address) body += para(run(o.address, { size: font - 1 }), { align: "center" });
    body += para(run(model.title, { bold: true, size: font + 4 }), { align: "center", before: 120, after: 20 });
    body += para(run(model.sub, { size: font - 1, color: "555555" }), { align: "center" });
    if (o.note) body += para(run(o.note, { size: font }), { align: "center" });
    model.blocks.forEach(function (b) {
      body += para(b.caption ? run(b.caption, { bold: true, size: font + 1 }) : "", { before: 120 }) + table(b, width, font);
    });
    body += para(run(model.source, { size: 8, color: "777777" }), { before: 120, after: 0 });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
      'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="' + page[0] + '" w:h="' + page[1] + '"' + (land ? ' w:orient="landscape"' : "") + '/><w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  }

  var CRC = [];
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  function crc(bytes) { var x = 0xffffffff; for (var i = 0; i < bytes.length; i++) x = CRC[(x ^ bytes[i]) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; }
  function le(values) {
    var out = [];
    values.forEach(function (v) { for (var i = 0; i < v[1]; i++) out.push((v[0] >>> (8 * i)) & 255); });
    return new Uint8Array(out);
  }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f[0]), data = typeof f[1] === "string" ? enc.encode(f[1]) : f[1];
      // Cờ 0x800: tên tệp UTF-8; ngày cố định 01/01/2027
      var common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5e21, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
      parts.push(le([[0x04034b50, 4]].concat(common)), name, data);
      central.push(le([[0x02014b50, 4], [20, 2]].concat(common, [[0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]])), name);
      offset += 30 + name.length + data.length;
    });
    var size = central.reduce(function (s, p) { return s + p.length; }, 0);
    return parts.concat(central, [le([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2]])]);
  }
  // Các phần của tệp: model là lịch cần in, o là khổ giấy và thông tin trú xứ
  function parts(model, o) {
    var rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
    var head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var files = [
      ["[Content_Types].xml", head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
      ["_rels/.rels", head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'officeDocument" Target="word/document.xml"/></Relationships>'],
      ["word/_rels/document.xml.rels", head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'styles" Target="styles.xml"/>' + (o.logo ? '<Relationship Id="rId2" Type="' + rel + 'image" Target="media/logo.png"/>' : "") + "</Relationships>"],
      // Times New Roman có đủ dấu Pāli và tiếng Việt
      ["word/styles.xml", head + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="SimSun"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>'],
      ["word/document.xml", documentXml(model, o)]
    ];
    if (o.logo) files.push(["word/media/logo.png", Uint8Array.from(atob(o.logo.url.split(",")[1]), function (ch) { return ch.charCodeAt(0); })]);
    return zip(files);
  }
  function build(model, o) { return new Blob(parts(model, o), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }); }

  var api = { build: build, parts: parts };
  if (typeof module === "object" && module.exports) module.exports = api; else root.calDocx = api;
})(this);
