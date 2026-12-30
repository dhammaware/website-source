// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Kiểm _redirects: đích trong website phải là trang hoặc tệp có thật. Dùng: node tools/test-redirects.mjs
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const root = join(import.meta.dirname, "..");
const isFile = p => existsSync(p) && statSync(p).isFile();
let count = 0, bad = 0;
for (const line of readFileSync(join(root, "_redirects"), "utf8").split("\n")) {
  const [from, to] = line.trim().split(/\s+/);
  // Bỏ chú thích, địa chỉ ngoài và đích có biến (:splat, :slug)
  if (!from || from.startsWith("#") || !to || !to.startsWith("/") || /\/:|\*/.test(to)) continue;
  const path = join(root, to.split(/[?#]/)[0]);
  count++;
  if (!isFile(path) && !isFile(join(path, "index.html"))) { bad++; console.log(`LỖI ${from} -> ${to}: không có trang`); }
}
// Đường dẫn lạ được trả index.html ở gốc, nên tệp kiểu dáng và mã phải là đường dẫn tuyệt đối
for (const m of readFileSync(join(root, "index.html"), "utf8").matchAll(/(?:href|src)="(?![/#]|[a-z]+:)([^"]+)"/g)) { bad++; console.log(`LỖI index.html: đường dẫn tương đối ${m[1]}`); }
console.log(`Đã kiểm ${count} chuyển hướng${bad ? `, ${bad} lỗi.` : ", đạt."}`);
process.exit(bad ? 1 : 0);
