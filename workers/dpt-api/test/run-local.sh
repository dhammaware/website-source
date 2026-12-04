#!/usr/bin/env bash
# Chạy kiểm thử cả luồng trên máy cục bộ: bash test/run-local.sh [A|D]
set -euo pipefail
cd "$(dirname "$0")/.."
PHASE="${1:-A}"; DIR="$(mktemp -d)"; PORT=$((8700 + RANDOM % 200)); OIDC_PORT=$((PORT + 1000))
npx wrangler d1 migrations apply dpt --local --persist-to "$DIR" >/dev/null
npx wrangler d1 execute dpt --local --persist-to "$DIR" --file test/seed.sql >/dev/null
python3 ../../tools/dpt_tasks.py --only dn1,dn2 > "$DIR/tasks.sql"
npx wrangler d1 execute dpt --local --persist-to "$DIR" --file "$DIR/tasks.sql" >/dev/null
npx wrangler dev --local --persist-to "$DIR" --port $PORT --var DEV_MODE:1 --var PHASE:$PHASE --var 'TU_DIEN_DEV:Brahmadatta|Brahmadatta|duyet|may' --var OIDC_DEV_BASE:http://127.0.0.1:$OIDC_PORT --test-scheduled >"$DIR/dev.log" 2>&1 &
PID=$!; trap 'kill $PID 2>/dev/null || true; pkill -f "$DIR" 2>/dev/null || true' EXIT
for i in $(seq 1 60); do curl -s "http://127.0.0.1:$PORT/api/dpt/health" >/dev/null && break; sleep 1; done
PHASE=$PHASE OIDC_PORT=$OIDC_PORT BASE="http://127.0.0.1:$PORT" node test/flow.mjs
if [ "$PHASE" = A ]; then
  curl -s "http://127.0.0.1:$PORT/__scheduled?cron=15+1+*+*+1" >/dev/null && echo "ok - chạy thử tóm tắt tuần"
  curl -s "http://127.0.0.1:$PORT/__scheduled?cron=20+18+*+*+*" >/dev/null && echo "ok - chạy thử dọn dẹp hằng ngày"
  if grep -qiE "loi|server_error" "$DIR/dev.log"; then echo "not ok - nhật ký có lỗi"; grep -iE "loi|error" "$DIR/dev.log" | head; exit 1; fi
  if grep -q "@vi-du.org" "$DIR/dev.log"; then echo "not ok - nhật ký lộ email"; exit 1; fi
  echo "ok - nhật ký không có lỗi, không có email"
fi
