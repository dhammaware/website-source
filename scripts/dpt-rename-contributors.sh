#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
#
# Đưa việc đổi tên "volunteers -> contributors" (migration 0016, /dpt/contribute/) lên máy thật.
# Chạy trên máy của Sư, sau khi nội dung đổi tên đã nằm trong nhánh main (đã gộp lại PR đổi tên).
# Thứ tự, dừng ngay khi có lỗi:
#   1. kiểm đã đăng nhập wrangler      2. sao lưu D1 "dpt" (tệp có ngày, không rỗng)
#   3. áp migration 0016               4. đưa Worker lên (npm run deploy)
#   5. kiểm /dpt/contribute/ và chuyển hướng /dpt/tinh-nguyen/
#
# Dùng:   bash scripts/dpt-rename-contributors.sh [--dry-run] [--yes] [--site URL] [--backup-dir THƯ_MỤC]
#   --dry-run  chỉ in các lệnh sẽ chạy, không đổi gì (không đụng D1, Worker, mạng)
#   --yes      bỏ qua câu hỏi xác nhận
# Bản sao lưu chứa dữ liệu người dùng: mặc định để NGOÀI kho (~/dpt-backups), không bao giờ đưa vào git.
set -euo pipefail

DRY=0; YES=0
SITE="https://dhammaware.org"
BACKUP_DIR="${HOME}/dpt-backups"
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1 ;;
    --yes) YES=1 ;;
    --site) SITE="${2:?thiếu địa chỉ}"; shift ;;
    --backup-dir) BACKUP_DIR="${2:?thiếu thư mục}"; shift ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "Cờ không hợp lệ: $1" >&2; exit 2 ;;
  esac
  shift
done

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORKER="$ROOT/workers/dpt-api"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP="$BACKUP_DIR/dpt-$STAMP.sql"
TAG=""; [ "$DRY" = 1 ] && TAG="[chạy khô] "

say()  { echo "${TAG}$*"; }
fail() { echo "✗ LỖI: $*" >&2; exit 1; }
# Chạy lệnh; ở chế độ khô chỉ in ra.
run() {
  if [ "$DRY" = 1 ]; then echo "[chạy khô] \$ $*"; return 0; fi
  "$@"
}

# ---- Điều kiện trước (đọc thôi, an toàn cả khi chạy khô) ----
[ -d "$WORKER" ] || fail "không thấy $WORKER (chạy trong kho website-source)."
ls "$WORKER"/migrations/0016_*.sql >/dev/null 2>&1 \
  || fail "chưa có migration 0016 trong kho này. Gộp lại PR đổi tên vào main, rồi 'git pull' trước khi chạy."
[ -f "$ROOT/dpt/contribute/index.html" ] \
  || fail "chưa có trang dpt/contribute/ trong kho này; kho chưa ở trạng thái sau đổi tên."
if grep -rqE '(FROM|JOIN|INTO|UPDATE) +volunteers' "$WORKER/src"; then
  fail "mã Worker còn dùng bảng 'volunteers'; đưa lên cùng migration 0016 sẽ làm hỏng. Dừng."
fi
say "Kho: nhánh $(git -C "$ROOT" rev-parse --abbrev-ref HEAD), commit $(git -C "$ROOT" rev-parse --short HEAD)."

# ---- Xác nhận ----
if [ "$DRY" = 0 ] && [ "$YES" = 0 ]; then
  echo "Sắp làm trên MÁY THẬT: sao lưu D1 'dpt', áp migration 0016, đưa Worker lên, rồi kiểm $SITE."
  [ -t 0 ] || fail "không có bàn phím để hỏi; thêm --yes nếu chắc chắn."
  read -r -p "Gõ 'dong y' để tiếp tục: " ans
  [ "$ans" = "dong y" ] || fail "chưa xác nhận; không làm gì cả."
fi

cd "$WORKER"
if [ "$DRY" = 0 ] && [ ! -d node_modules ]; then
  say "Cài thư viện (npm ci)…"; npm ci --no-audit --no-fund >/dev/null || fail "npm ci lỗi."
fi

# ---- 1. Đăng nhập wrangler ----
if [ "$DRY" = 1 ]; then
  run npx wrangler whoami
else
  out="$(npx wrangler whoami 2>&1)" || fail "wrangler whoami lỗi: $out"
  echo "$out" | grep -qi 'not authenticated' \
    && fail "chưa đăng nhập wrangler. Chạy 'npx wrangler login' (hoặc đặt CLOUDFLARE_API_TOKEN) rồi thử lại."
fi
say "✓ Bước 1/5: đã đăng nhập wrangler."

# ---- 2. Sao lưu D1 ----
if [ "$DRY" = 0 ]; then
  mkdir -p "$BACKUP_DIR"; chmod 700 "$BACKUP_DIR"
  case "$BACKUP_DIR" in "$ROOT"|"$ROOT"/*) fail "thư mục sao lưu nằm trong kho; chọn nơi khác (kho công khai).";; esac
fi
run npx wrangler d1 export dpt --remote --output "$BACKUP"
if [ "$DRY" = 0 ]; then
  [ -s "$BACKUP" ] || fail "tệp sao lưu rỗng hoặc không tạo được: $BACKUP. Dừng, chưa đổi gì."
  chmod 600 "$BACKUP"
  say "✓ Bước 2/5: đã sao lưu D1 ($(wc -c < "$BACKUP") byte) vào $BACKUP"
  # Mốc Time Travel để hoàn tác nhanh (chỉ báo, không bắt buộc).
  npx wrangler d1 time-travel info dpt 2>&1 | sed 's/^/   Time Travel: /' || true
else
  say "✓ Bước 2/5: sẽ sao lưu D1 vào $BACKUP (kiểm tệp không rỗng)."
fi

# ---- 3. Migration ----
run npx wrangler d1 migrations apply dpt --remote
say "✓ Bước 3/5: đã áp migration (0016 đổi volunteers → contributors)."

# ---- 4. Worker ----
run npm run deploy
say "✓ Bước 4/5: đã đưa Worker dpt-api lên."

# ---- 5. Kiểm trang ----
if [ "$DRY" = 1 ]; then
  run curl -sS -o /dev/null -w '%{http_code}' "$SITE/dpt/contribute/"
  run curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "$SITE/dpt/tinh-nguyen/"
  say "✓ Bước 5/5: sẽ kiểm $SITE/dpt/contribute/ (200) và /dpt/tinh-nguyen/ (chuyển hướng 301/308)."
  say "Xong chế độ khô; chưa đổi gì."; exit 0
fi
check() {  # check <đường dẫn> <mã mong đợi: regex> <chuỗi phải có trong redirect hoặc rỗng>
  local i res code loc
  for i in 1 2 3 4 5 6; do
    res="$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "$SITE$1" || true)"
    code="${res%% *}"; loc="${res#* }"
    if [[ "$code" =~ $2 ]] && { [ -z "$3" ] || [[ "$loc" == *"$3"* ]]; }; then return 0; fi
    sleep 10   # trang tĩnh do Cloudflare Pages dựng sau khi main đổi; chờ một lúc
  done
  fail "$1 trả '$res', mong đợi $2 ${3:+→ $3}. Worker và D1 đã xong; kiểm lại bản dựng Pages của main."
}
check /dpt/contribute/ '^200$' ''
check /dpt/tinh-nguyen/ '^30[18]$' '/dpt/contribute'
say "✓ Bước 5/5: /dpt/contribute/ mở được; /dpt/tinh-nguyen/ chuyển hướng đúng."
echo "Hoàn tất. Bản sao lưu: $BACKUP"
