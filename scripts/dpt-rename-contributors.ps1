# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
#
# Bản PowerShell của scripts/dpt-rename-contributors.sh (cùng 5 bước, dừng ngay khi có lỗi):
#   1. kiểm đã đăng nhập wrangler      2. sao lưu D1 "dpt" (tệp có ngày, không rỗng)
#   3. áp migration 0016               4. đưa Worker lên (npm run deploy)
#   5. kiểm /dpt/contribute/ và chuyển hướng /dpt/tinh-nguyen/
# Dùng:  .\scripts\dpt-rename-contributors.ps1 [-DryRun] [-Yes] [-Site URL] [-BackupDir THƯ_MỤC]
# Bản sao lưu chứa dữ liệu người dùng: mặc định để NGOÀI kho (~\dpt-backups), không bao giờ đưa vào git.
# Lưu ý: bước 4 (npm run deploy) gọi deploy.sh, cần sh (có trong Git for Windows); chạy từ PowerShell có Git trong PATH.
param(
  [switch]$DryRun,
  [switch]$Yes,
  [string]$Site = "https://dhammaware.org",
  [string]$BackupDir = (Join-Path $HOME "dpt-backups")
)
# "Continue": PowerShell 5.1 coi chữ ra stderr của lệnh ngoài là lỗi; ta tự kiểm mã thoát.
$ErrorActionPreference = "Continue"
$Tag = if ($DryRun) { "[chạy khô] " } else { "" }
function Say($m)  { Write-Host "$Tag$m" }
function Fail($m) { Write-Host "✗ LỖI: $m" -ForegroundColor Red; exit 1 }
# Chạy lệnh ngoài; dừng nếu mã thoát khác 0. Ở chế độ khô chỉ in ra.
function Run([string]$exe, [string[]]$a) {
  if ($DryRun) { Write-Host "[chạy khô] > $exe $($a -join ' ')"; return }
  & $exe @a
  if ($LASTEXITCODE -ne 0) { Fail "lệnh '$exe $($a -join ' ')' thoát với mã $LASTEXITCODE." }
}

$Root   = Split-Path -Parent $PSScriptRoot
$Worker = Join-Path $Root "workers\dpt-api"
$Stamp  = Get-Date -Format "yyyyMMdd-HHmmss"
$Backup = Join-Path $BackupDir "dpt-$Stamp.sql"

# ---- Điều kiện trước (chỉ đọc) ----
if (-not (Test-Path $Worker)) { Fail "không thấy $Worker (chạy trong kho website-source)." }
if (-not (Get-ChildItem (Join-Path $Worker "migrations") -Filter "0016_*.sql" -ErrorAction SilentlyContinue)) {
  Fail "chưa có migration 0016 trong kho này. Gộp lại PR đổi tên vào main, rồi 'git pull' trước khi chạy."
}
if (-not (Test-Path (Join-Path $Root "dpt\contribute\index.html"))) {
  Fail "chưa có trang dpt\contribute\ trong kho này; kho chưa ở trạng thái sau đổi tên."
}
# Dùng git grep (chắc chắn có trong máy đã clone kho); in ra dòng khớp để dễ tìm lỗi.
$old = (& git -C $Root grep -n -i -E "(from|join|into|update)[[:space:]]+volunteers" -- "workers/dpt-api/src" 2>$null | Out-String).Trim()
if ($old) { Write-Host $old; Fail "mã Worker còn dùng bảng 'volunteers' (các dòng ở trên); đưa lên cùng migration 0016 sẽ làm hỏng. Dừng." }
# Công cụ cần có: Node.js (npx, npm) và sh (Git for Windows, để deploy.sh chạy được).
foreach ($c in @("npx", "npm", "sh")) {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) {
    Fail "không tìm thấy '$c'. Cài Node.js LTS (https://nodejs.org) và Git for Windows, rồi MỞ LẠI cửa sổ PowerShell."
  }
}
$br = (git -C $Root rev-parse --abbrev-ref HEAD); $sha = (git -C $Root rev-parse --short HEAD)
Say "Kho: nhánh $br, commit $sha."

# ---- Xác nhận ----
if (-not $DryRun -and -not $Yes) {
  Write-Host "Sắp làm trên MÁY THẬT: sao lưu D1 'dpt', áp migration 0016, đưa Worker lên, rồi kiểm $Site."
  $ans = Read-Host "Gõ 'dong y' để tiếp tục"
  if ($ans -ne "dong y") { Fail "chưa xác nhận; không làm gì cả." }
}

Set-Location $Worker
if (-not $DryRun -and -not (Test-Path "node_modules")) {
  Say "Cài thư viện (npm ci)…"; Run "npm" @("ci", "--no-audit", "--no-fund")
}

# ---- 1. Đăng nhập wrangler ----
if ($DryRun) { Run "npx" @("wrangler", "whoami") }
else {
  $LASTEXITCODE = 0
  $out = (& npx wrangler whoami 2>&1 | Out-String)
  if (-not $?) { Fail "wrangler whoami không chạy được: $out" }
  if ($LASTEXITCODE -ne 0) { Fail "wrangler whoami lỗi: $out" }
  if ($out -match "(?i)not authenticated") { Fail "chưa đăng nhập wrangler. Chạy 'npx wrangler login' (hoặc đặt CLOUDFLARE_API_TOKEN) rồi thử lại." }
}
Say "✓ Bước 1/5: đã đăng nhập wrangler."

# ---- 2. Sao lưu D1 ----
if (-not $DryRun) {
  $full = [IO.Path]::GetFullPath($BackupDir)
  if ($full.StartsWith([IO.Path]::GetFullPath($Root), [StringComparison]::OrdinalIgnoreCase)) {
    Fail "thư mục sao lưu nằm trong kho; chọn nơi khác (kho công khai)."
  }
  New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
}
Run "npx" @("wrangler", "d1", "export", "dpt", "--remote", "--output", $Backup)
if (-not $DryRun) {
  if (-not (Test-Path $Backup) -or (Get-Item $Backup).Length -eq 0) { Fail "tệp sao lưu rỗng hoặc không tạo được: $Backup. Dừng, chưa đổi gì." }
  Say "✓ Bước 2/5: đã sao lưu D1 ($((Get-Item $Backup).Length) byte) vào $Backup"
  # Mốc Time Travel để hoàn tác nhanh (chỉ báo, không bắt buộc).
  try { & npx wrangler d1 time-travel info dpt 2>&1 | ForEach-Object { "   Time Travel: $_" } } catch {}
} else { Say "✓ Bước 2/5: sẽ sao lưu D1 vào $Backup (kiểm tệp không rỗng)." }

# ---- 3. Migration ----
Run "npx" @("wrangler", "d1", "migrations", "apply", "dpt", "--remote")
Say "✓ Bước 3/5: đã áp migration (0016 đổi volunteers → contributors)."

# ---- 4. Worker ----
Run "npm" @("run", "deploy")
Say "✓ Bước 4/5: đã đưa Worker dpt-api lên."

# ---- 5. Kiểm trang ----
if ($DryRun) {
  Say "✓ Bước 5/5: sẽ kiểm $Site/dpt/contribute/ (200) và /dpt/tinh-nguyen/ (chuyển hướng 301/308)."
  Say "Xong chế độ khô; chưa đổi gì."; exit 0
}
function Check([string]$path, [string]$codeRe, [string]$locPart) {
  $res = ""
  for ($i = 1; $i -le 6; $i++) {
    # curl.exe có sẵn trong Windows 10 trở lên; không đi theo chuyển hướng để đọc đúng mã và nơi đến.
    $res = (& curl.exe -sS -o NUL -w "%{http_code} %{redirect_url}" "$Site$path" 2>&1 | Out-String).Trim()
    $code = ($res -split " ")[0]
    if ($code -match $codeRe -and ((-not $locPart) -or $res.Contains($locPart))) { return }
    Start-Sleep -Seconds 10   # trang tĩnh do Cloudflare Pages dựng sau khi main đổi
  }
  Fail "$path trả '$res', mong đợi $codeRe $locPart. Worker và D1 đã xong; kiểm lại bản dựng Pages của main."
}
Check "/dpt/contribute/" '^200$' ""
Check "/dpt/tinh-nguyen/" '^30[18]$' "/dpt/contribute"
Say "✓ Bước 5/5: /dpt/contribute/ mở được; /dpt/tinh-nguyen/ chuyển hướng đúng."
Write-Host "Hoàn tất. Bản sao lưu: $Backup"
