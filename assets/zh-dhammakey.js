/*
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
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

  // Chữ chỉ đúng với bản mới: đổi khi bản của chính hệ ấy đã đăng (cùng mốc với app.js). Chỉ thay chữ có sẵn của trang.
  const atLeast = (key, min) => {
    const v = String((builds[key] || {}).version || "");
    return !!v && v.localeCompare(min, "en", { numeric: true }) >= 0;
  };
  const linux = ["dhammakey-linux-x64", "dhammakey-linux-arm64"].some(k => atLeast(k, "0.4.0.10"));
  const mac = ["dhammakey-mac-x64", "dhammakey-mac-arm64"].some(k => atLeast(k, "0.4.1.46"));
  const swap = (id, pairs) => { const n = document.getElementById(id); let s = n.innerHTML; for(const [a, b] of pairs) s = s.split(a).join(b); n.innerHTML = s; };
  const k = x => `<kbd>${x}</kbd>`;
  const combo = c => `${k(c)}+${k("Shift")}+${k("Space")}`;
  if(han){
    swap("zh-lead", [["越南语、巴利语和梵语（拉丁转写）", "越南语、中文（拼音，Beta）、巴利语和梵语（拉丁转写）"]]);
    swap("use-windows", [
      ["左键点击图标可开启或关闭输入。", "左键点击图标可切换到下一种输入方式。"],
      [`开启或关闭越南语输入：${combo("Ctrl")}，再按一次恢复。`, `切换输入方式：${combo("Ctrl")}。切换到英语：${k("Ctrl")}+${k("`")}，再按一次恢复。`]
    ]);
  }
  if(mac) swap("use-macos", [
    [`用 ${combo("Control")}（⌃ ⇧ 空格）开启或关闭越南语输入。美式键盘上 ${k("Control")}+${k("`")} 也可以。`, `用 ${combo("Control")}（⌃ ⇧ 空格）按 越南语 → 巴利语 → 英语 的顺序切换。美式键盘上用 ${k("Control")}+${k("`")} 在当前输入方式和英语之间切换。`],
    [`开启或关闭越南语输入：${combo("Control")}，再按一次恢复。`, `切换输入方式：${combo("Control")}。`]
  ]);
  if(linux){
    swap("use-linux", [
      [`用 ${combo("Ctrl")} 开启或关闭越南语输入，${k("Ctrl")}+${k("`")} 也可以。`, `用 ${combo("Ctrl")} 切换输入方式；用 ${k("Ctrl")}+${k("`")} 在当前输入方式和英语之间切换。`],
      [`开启或关闭越南语输入：${combo("Ctrl")}，再按一次恢复。`, `切换输入方式：${combo("Ctrl")}。`]
    ]);
    if(han) swap("zh-han", [
      ["· Windows", "· Windows、Linux"],
      ["在 Windows 电脑上", "在 Windows 或 Linux 电脑上"],
      ["点击系统托盘中的 DhammaKey 图标切换", "Windows 上点击系统托盘中的 DhammaKey 图标切换"],
      ["或右键点击并选择“中文（拼音）· Beta”。", "或右键点击并选择“中文（拼音）· Beta”。Linux 上按 Ctrl+Shift+Space，或在系统栏的输入法菜单中选择。"]
    ]);
  }
  // Bản 0.4.1.25 / 0.4.0.11: gõ tắt, dấu câu, phím Shift; trang tiếng Hoa trong Bảng điều khiển chuyển vào mục Ngôn ngữ & Bộ gõ
  if(han && atLeast("dhammakey", "0.4.1.25")) swap("zh-han", [
    ["打开控制面板的“中文”（Chinese）栏", "打开控制面板的“语言和输入法”（Languages & input）栏中的中文部分"],
    ["例如 xi'an。</li>", `例如 xi'an。</li><li>首字母简拼（nh 得 你好）。标点自动转为中文标点；单按 ${k("Shift")} 切换中文与英文。</li>`]
  ]);
})();
