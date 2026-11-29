#!/usr/bin/env sh
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Lệnh triển khai (Cloudflare Workers Builds chạy "npm run deploy" mỗi khi main đổi):
#  1. áp lược đồ D1 mới (nếu có); 2. đưa Worker lên; 3. nạp hàng việc từ các trang /dpt/ hiện có.
# Bước 3 chạy lại được: hàng đã có giữ nguyên (ON CONFLICT DO NOTHING), chỉ thêm hàng của bài mới nạp.
set -eu
npx wrangler d1 migrations apply dpt --remote
npx wrangler deploy
if command -v python3 >/dev/null 2>&1; then
  python3 ../../tools/dpt_tasks.py > /tmp/dpt-tasks.sql
  npx wrangler d1 execute dpt --remote --yes --file /tmp/dpt-tasks.sql
else
  echo "Không có python3: bỏ qua bước nạp hàng việc (chạy tay theo README)."
fi
