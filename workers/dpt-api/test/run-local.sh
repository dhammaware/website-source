#!/usr/bin/env bash
# Chạy kiểm thử cả luồng trên máy cục bộ: bash test/run-local.sh [A|D]
set -euo pipefail
cd "$(dirname "$0")/.."
PHASE="${1:-A}"; DIR="$(mktemp -d)"; PORT=$((8700 + RANDOM % 200)); OIDC_PORT=$((PORT + 1000))
npx wrangler d1 migrations apply dpt --local --persist-to "$DIR" >/dev/null
npx wrangler d1 execute dpt --local --persist-to "$DIR" --file test/seed.sql >/dev/null
# --all-kinds: có cả hàng ghép đoạn để kiểm tra máy chủ KHÔNG đưa chúng cho tình nguyện viên; hàng "chưa rà soát"
# đổi thành chinh_ta để có đủ việc chạy thử (thật thì chỉ hàng có chữ nghi).
python3 ../../tools/dpt_tasks.py --only dn1,dn2 --all-kinds | sed "s/'ra_soat'/'chinh_ta'/" > "$DIR/tasks.sql"
# Lô 1 đã sửa hết chữ nghi của DN 1 và DN 2; hai hàng DN 2 dưới đây được dựng lại thành "máy còn nghi" trong
# dữ liệu thử để vẫn kiểm được lối phát hàng cho người mới.
for r in "8 39999989992 529" "60 39999989940 437"; do set -- $r
  echo "UPDATE tasks SET priority = $2, ease = $3, machine_note = 'Máy nghi có chữ viết chưa đúng ở hàng này (chữ gạch sóng ở cột 3).' WHERE sutta = 'dn2' AND row_no = $1;" >> "$DIR/tasks.sql"
done
npx wrangler d1 execute dpt --local --persist-to "$DIR" --file "$DIR/tasks.sql" >/dev/null
# Các ca ở flow.mjs kiểm đường cũ (tài khoản mới ở 'trial'), nên đặt cổng tại chỗ là chưa mở, không lấy ngày trong wrangler.jsonc.
# Đường đã mở cổng do test/inline-auth.test.js kiểm.
PAGE_PORT=$((PORT + 2000))
python3 -m http.server $PAGE_PORT --bind 127.0.0.1 --directory "$(cd ../.. && pwd)" >/dev/null 2>&1 & PAGE_PID=$!
npx wrangler dev --var PAGE_ORIGIN:http://127.0.0.1:$PAGE_PORT --local --persist-to "$DIR" --port $PORT --var DEV_MODE:1 --var PHASE:$PHASE --var INLINE_AUTH_FROM:2999-01-01 --var PASSKEY_FROM:2026-01-01 --var 'TU_DIEN_DEV:Brahmadatta|Brahmadatta|duyet|may' --var OIDC_DEV_BASE:http://127.0.0.1:$OIDC_PORT --test-scheduled >"$DIR/dev.log" 2>&1 &
PID=$!; trap 'kill $PID $PAGE_PID 2>/dev/null || true; pkill -f "$DIR" 2>/dev/null || true' EXIT
for i in $(seq 1 60); do curl -s "http://127.0.0.1:$PORT/api/dpt/health" >/dev/null && break; sleep 1; done
DB_DIR="$DIR" PHASE=$PHASE OIDC_PORT=$OIDC_PORT BASE="http://127.0.0.1:$PORT" node test/flow.mjs
if [ "$PHASE" = A ]; then
  curl -s "http://127.0.0.1:$PORT/__scheduled?cron=15+1+*+*+1" >/dev/null && echo "ok - chạy thử tóm tắt tuần"
  curl -s "http://127.0.0.1:$PORT/__scheduled?cron=20+18+*+*+*" >/dev/null && echo "ok - chạy thử dọn dẹp hằng ngày"
  if grep -v "ghep-loi" "$DIR/dev.log" | grep -qiE "loi|server_error"; then echo "not ok - nhật ký có lỗi"; grep -v "ghep-loi" "$DIR/dev.log" | grep -iE "loi|error" | head -30; exit 1; fi
  if grep -q "@vi-du.org" "$DIR/dev.log"; then echo "not ok - nhật ký lộ email"; exit 1; fi
  echo "ok - nhật ký không có lỗi, không có email"
fi
