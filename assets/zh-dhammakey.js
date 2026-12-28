/*
 SPDX-FileCopyrightText: 2026 Ujudhammo
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
*/
// Trang tiếng Hoa của DhammaKey: thẻ tải dựng từ config.js (cùng nguồn với trang Tải về), chữ đưa vào bằng textContent.
(function(){
  const S = window.SITE || {};
  const builds = Object.assign({}, S.dhammakeyBuilds);
  if(S.macPaused) for(const k in builds) if(/^dhammakey-mac-/.test(k)) delete builds[k];
  const rows = [
    ["dhammakey", "Windows（32 位和 64 位）", "Windows 7 SP1 或更高版本"],
    ["dhammakey-win-arm64", "Windows ARM", "Windows 11"],
    ["dhammakey-mac-x64", "macOS（Intel 芯片）", "macOS 10.13 或更高版本"],
    ["dhammakey-mac-arm64", "macOS（Apple 芯片）", "macOS 11 或更高版本"],
    ["dhammakey-linux-x64", "Linux x64", "IBus 和 Qt 5"],
    ["dhammakey-linux-arm64", "Linux ARM64", "IBus 和 Qt 5"]
  ];
  const el = (tag, text, cls) => { const e = document.createElement(tag); if(text) e.textContent = text; if(cls) e.className = cls; return e; };
  const url = b => `${S.downloadBase || "/download/"}dhammakey/${b.version}/${b.file}`;
  const box = document.getElementById("zh-downloads");
  for(const [key, name, req] of rows){
    const b = builds[key]; if(!b) continue;
    const card = el("div", "", "dl-card");
    card.appendChild(el("h3", name + (b.beta ? " · Beta" : "")));
    const dl = el("dl", "", "facts");
    for(const [t, v, c] of [["版本", b.version], ["发布日期", b.released], ["文件", b.file], ["大小", b.size], ["系统要求", req], ["SHA-256", b.sha256, "sha"]]){
      if(!v) continue;
      dl.appendChild(el("dt", t)); dl.appendChild(el("dd", v, c));
    }
    card.appendChild(dl);
    const a = el("a", "下载 " + b.version, "btn ghost"); a.href = url(b); a.rel = "noopener";
    card.appendChild(a);
    const prev = (S.dhammakeyPrevious || {})[key] || [];
    if(prev.length){
      const d = el("details", "", "zh-prev"); d.appendChild(el("summary", "旧版本"));
      for(const p of prev){
        const line = el("p"), link = el("a", p.file); link.href = url(p); line.appendChild(link);
        line.appendChild(el("span", "SHA-256 " + p.sha256, "sha"));
        d.appendChild(line);
      }
      card.appendChild(d);
    }
    box.appendChild(card);
  }
  // Phần gõ tiếng Hoa chỉ hiện khi bản Windows đã đăng có tính năng này (cùng mốc HAN_FIRST của app.js)
  const win = (builds.dhammakey || S.dhammakey || {}).version || "";
  const a = win.split(".").map(Number), m = [0, 4, 1, 24];
  let han = !!win;
  for(let i = 0; i < m.length; i++){ const x = a[i] || 0; if(x !== m[i]){ han = han && x > m[i]; break; } }
  document.getElementById("zh-han").hidden = !han;
})();
