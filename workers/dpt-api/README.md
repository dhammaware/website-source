<!-- SPDX-FileCopyrightText: 2026 Ujudhammo
     SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# dpt-api — tài khoản tình nguyện viên DhammaPāṭha

Một Cloudflare Worker nhỏ cùng cơ sở dữ liệu D1. Worker chỉ chạy ở `dhammaware.org/api/dpt/*`. Trên cùng một tên miền, route của Worker được ưu tiên hơn Custom Domain của dự án website, nên trang web không bị đụng tới. Mọi dịch vụ dùng đều nằm trong gói miễn phí: Workers, D1, Turnstile, Brevo.

- Trang dùng: `/dpt/contribute/` (`dpt/contribute/index.html`, `assets/dpt-tnv.js`, `assets/dpt-tnv.css`).
- Hàng việc dựng từ chính các trang `/dpt/<bài>/` bằng `tools/dpt_tasks.py`.
- Đính chính đã chấp nhận được kéo về `data/dpt/dinh-chinh/` qua `.github/workflows/dpt-dinh-chinh.yml`. Việc này không cần khoá bí mật nào.
- Tài liệu: `dhammapatha-xac-thuc-tinh-nguyen-vien-1.3` và `dhammapatha-ke-hoach-dang-ky-tinh-nguyen-vien-1.2` (Project DhammaWare).

## Dữ liệu
Bảng `volunteers` chỉ giữ tên hiển thị và email. Không có mật khẩu. Mã đăng nhập và phiên đăng nhập chỉ lưu bản băm. Khoá đếm số lần thử là bản băm HMAC và tự xoá sau 2 ngày.

Khi khoá một tài khoản, email bị xoá; tên trong lịch sử công khai vẫn giữ.

Đường công khai `/api/dpt/corrections` chỉ trả về các đính chính đã chấp nhận, kèm tên hiển thị của người rà soát. Tên người kiểm lượt hai không công khai.

## Bật lần đầu (Tổng Biên tập làm trên Cloudflare, một lần)
1. **D1:** Storage & Databases → D1 → Create, đặt tên `dpt`. Gửi mã cơ sở dữ liệu (Database ID) cho TK1 để ghi vào `wrangler.jsonc`. Mã này không phải bí mật.
2. **Turnstile:** Turnstile → Add widget, tên miền `dhammaware.org`, chế độ Managed. Gửi TK1 **Site Key** (công khai, sẽ ghi vào `TURNSTILE_SITE_KEY`). Giữ riêng **Secret Key** cho bước 4.
3. **Worker:** Workers & Pages → Create → Import a repository → `dhammaware/website-source`. Điền:
   - Root directory: `workers/dpt-api`
   - Build command: để trống
   - Deploy command: `npm run deploy`
   - Production branch: `main`

   Mỗi lần `main` đổi, Cloudflare tự chạy ba bước: áp lược đồ D1, đưa Worker lên, nạp các hàng việc mới.
4. **Khoá bí mật:** vào Worker `dpt-api` → Settings → Variables and Secrets, thêm ba khoá loại Secret:
   - `TURNSTILE_SECRET`: Secret Key ở bước 2.
   - `BREVO_API_KEY`: khoá API Brevo. Địa chỉ gửi `noreply@dhammaware.org` phải được xác minh trong Brevo.
   - `RATE_PEPPER`: một chuỗi ngẫu nhiên dài, tự đặt, không cần nhớ.
5. **Quản trị đầu tiên:** D1 → `dpt` → Console, dán một dòng:
   ```sql
   INSERT INTO volunteers (display_name, email, role, status, created_at, activated_at) VALUES ('Quản trị 1', 'EMAIL-CỦA-SƯ', 'quan_tri', 'active', unixepoch()*1000, unixepoch()*1000);
   ```
   Tên hiển thị của Quản trị nên là tên chung (ví dụ "Quản trị 1"). Nếu Quản trị gửi bản sửa thì tên này hiện công khai cùng bản sửa, mà người sáng lập thì không công khai. Quản trị thứ hai làm như trên, hoặc nhận lời mời rồi được nâng lên.
6. Mở `https://dhammaware.org/dpt/contribute/` và đăng nhập bằng email ở bước 5.

## Đăng nhập bằng Google, Microsoft, Yahoo, Facebook (Sư chọn 30/11/2026; Facebook thêm 01/12/2026)

Mỗi hãng cần một "ứng dụng đăng nhập" miễn phí. Hãng nào chưa tạo thì nút của hãng ấy tự ẩn; đăng nhập bằng email vẫn chạy.
Mã khách (`*_CLIENT_ID`) không bí mật, ghi vào `vars` của `wrangler.jsonc`; khoá (`*_CLIENT_SECRET`) đặt bằng Secret trên Cloudflare
(Workers & Pages → `dpt-api` → Settings → Variables and Secrets), KHÔNG để trong kho.

Lưu ý (rút từ lần đặt khoá 01/12/2026): ô Type phải chọn **Secret**, không để Text (Text hiện rõ giá trị, coi như lộ khoá; lộ thì đổi khoá ở hãng ngay). Thêm hay sửa biến trên bảng điều khiển Cloudflare sẽ dựng lại máy chủ từ bản đang chạy, có thể làm mất các `vars` vừa đổi trong kho; sau đó dựng lại từ GitHub (đẩy một thay đổi trong `workers/dpt-api/` lên `main`). Secret giữ nguyên qua các lần dựng.

Địa chỉ quay về (redirect URI) phải gõ đúng từng chữ:
- Google: `https://dhammaware.org/api/dpt/oauth/callback/google`
- Microsoft: `https://dhammaware.org/api/dpt/oauth/callback/microsoft`
- Yahoo: `https://dhammaware.org/api/dpt/oauth/callback/yahoo`
- Facebook: `https://dhammaware.org/api/dpt/oauth/callback/facebook`

1. **Google** — console.cloud.google.com → tạo dự án "DhammaWare" → APIs & Services → OAuth consent screen: loại External, tên "DhammaWare",
   email hỗ trợ `contact@dhammaware.org`, tên miền `dhammaware.org`, đường dẫn Chính sách `https://dhammaware.org/privacy`; phạm vi chỉ
   `openid`, `email` → Publish. Credentials → Create credentials → OAuth client ID → Web application → thêm redirect URI ở trên.
   Được `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`.
2. **Microsoft** — entra.microsoft.com (đăng nhập bằng tài khoản Microsoft) → App registrations → New registration: tên "DhammaWare",
   loại tài khoản "Accounts in any organizational directory and personal Microsoft accounts", redirect URI loại Web ở trên.
   Được `MICROSOFT_CLIENT_ID` (Application (client) ID). Certificates & secrets → New client secret (hạn dài nhất, ghi lịch thay trước hạn)
   → `MICROSOFT_CLIENT_SECRET`.
3. **Yahoo** — developer.yahoo.com/apps/create → tên "DhammaWare", Web application, redirect URI ở trên, OpenID Connect Permissions:
   chọn Email → được `YAHOO_CLIENT_ID` (Client ID) và `YAHOO_CLIENT_SECRET`.
4. **Facebook** — developers.facebook.com → My Apps → Create app → mục đích "Authenticate and request data from users with Facebook
   Login" → tên "DhammaWare". Use cases → Facebook Login → Settings: "Valid OAuth Redirect URIs" gõ địa chỉ ở trên; bật "Use Strict Mode".
   Chỉ giữ quyền `public_profile` (không thêm email). App settings → Basic: Privacy Policy URL `https://dhammaware.org/privacy`,
   User data deletion → Data deletion instructions URL `https://dhammaware.org/#privacy` (mục 4 "Rút lui"), App domains `dhammaware.org`,
   biểu tượng ứng dụng. Chuyển App Mode sang **Live**. Được `FACEBOOK_CLIENT_ID` (App ID) và `FACEBOOK_CLIENT_SECRET` (App Secret).
   Facebook không có ID token trên web: máy chủ đổi code lấy access token, hỏi Graph API `me?fields=id` kèm `appsecret_proof`,
   rồi bỏ token. Không có email nên tài khoản Facebook không tự nối với tài khoản email cũ.

Máy chủ chỉ giữ bản băm HMAC (khoá `RATE_PEPPER`) của (hãng, mã "sub"); không giữ email, tên hay ảnh của hãng. Email đã xác minh do
hãng trả về chỉ dùng ngay lúc ấy để nối với tài khoản cũ đăng ký bằng email. Đổi `RATE_PEPPER` thì mọi người phải nối lại một lần
(đăng nhập bằng email, rồi bấm nút của hãng). Mã: `src/oidc.js`, bảng `identities`, `oauth_states` (migration 0003).

## Giai đoạn
Biến `PHASE` trong `wrangler.jsonc`:
- `A`: nội bộ.
- `B`: Sư mời.
- `C`: người kiểm duyệt mời tiếp.
- `D`: mở tự đăng ký (làm quen 3 hàng rồi vào việc; 10 hàng thật đầu được xem kỹ).

Ở A và B, chỉ Quản trị tạo được lời mời. Đổi giai đoạn bằng một commit, theo cổng số liệu trong kế hoạch.

## Kiểm thử cục bộ
```sh
cd workers/dpt-api && npm install && npm test && bash test/run-local.sh A && bash test/run-local.sh D
```
Chế độ thử (`DEV_MODE=1`) không gửi thư, không gọi Turnstile; link đăng nhập trả thẳng về trong câu trả lời. Máy chủ thật luôn để `DEV_MODE` là `"0"`.

## Thư thông báo (Chính sách mục 4, áp dụng từ 20/12/2026)

- Mã ở `src/notify.js`, chạy trong cron hằng ngày `NOTIFY_CRON` (01:20 giờ Việt Nam). Chỉ chạy khi `NOTIFY_FROM` (ngày, giờ Việt Nam) đã tới; để trống thì tắt hẳn.
- Trước khi gộp: Sư chạy migration `0022_notify_mail.sql` trên D1 thật, rồi mới đẩy Worker. Đặt địa chỉ nhận thư vận hành bằng Secret: `npx wrangler secret put NOTIFY_TO` (một hay nhiều địa chỉ, cách nhau dấu phẩy). Không ghi địa chỉ ấy vào `wrangler.jsonc`.
- Trần `NOTIFY_DAILY_CAP` (mặc định 100 thư mỗi ngày) chỉ tính thư thông báo; thư đăng nhập không qua bộ đếm này. Gói Brevo miễn phí ghi 300 thư mỗi ngày (kiểm lại ở bảng điều khiển Brevo trước khi bật).
- Liên kết tắt: `GET /api/dpt/notify/off?t=…` chỉ hiện trang một nút; `POST` cùng địa chỉ mới tắt (cũng là đích của `List-Unsubscribe-Post`).

## Xác thực tại chỗ và nhận đúng hàng (B2, 17/12/2026)
- Mã ở `src/inline-auth.js`, `src/session.js`; migration `0023_inline_auth.sql` (bảng `otp_codes`, chỉ bản băm, tự xoá sau 2 ngày).
- Cổng: biến `INLINE_AUTH_FROM` (ngày, giờ Việt Nam). Để trống thì `/otp/*` và `/gis/*` trả 404 `not_available`: gộp mã không đổi gì cho người dùng. Không có giao diện nào gọi chúng cho tới B4.
- `POST /otp/send` (Turnstile bắt buộc), `POST /otp/verify`: mã 6 số, hạn 10 phút, khoá sau 5 lần sai (mỗi lần nhập tính trước khi so), gửi mã mới huỷ mã cũ; giới hạn theo email (3 mỗi giờ, 8 mỗi ngày), theo mạng (10 và 30) và trần cứng `OTP_DAILY_CAP` (mặc định 100 mỗi 24 giờ) để giữ hạn mức Brevo; KHÔNG dùng `mail_counter` của thư thông báo. Người mới nhận thẻ `token`, trang hỏi tên hiển thị rồi gọi `/signup`.
- `POST /gis/nonce`, `POST /gis/token`: Google một chạm. Nonce mới mỗi lần, gắn cookie `__Host-dpt-gis` (10 phút), dùng một lần; `verifyIdToken` kiểm chữ ký, iss, aud, hạn, nonce. Không lấy tên từ Google. Cần thêm `https://dhammaware.org` vào "Authorized JavaScript origins" của OAuth client Google (cùng client ID với nút đăng nhập hiện có).
- `POST /tasks/claim-row` {sutta, row_label, row_no?}: nhận đúng hàng, dùng lại giữ chỗ 30 phút, trần người mới, trần mỗi ngày; lỗi `row_not_found`, `row_ambiguous`, `row_taken`, `row_done`, `row_flagged`, `already_submitted`.
- Trước khi gộp vào `main`: gộp là tự áp migration 0023 và đẩy Worker. Chỉ gộp khi Chính sách đã có hiệu lực và Sư sẵn sàng; route vẫn đóng cho tới khi Sư đặt `INLINE_AUTH_FROM`.

## Passkey (B6 P2)
- Mã ở `src/passkey.js`, dùng `@simplewebauthn/server` (ghim đúng một phiên bản trong `package.json`). `rpID` = `dhammaware.org` (đổi được bằng `PASSKEY_RP_ID`, chỉ để thử), attestation "none", chấp nhận signCount 0 (chỉ ghi lại, không dùng để từ chối).
- Route: `POST /passkey/register/options|verify` (đang đăng nhập), `/passkey/login/options|verify` (không cần email), `/passkey/list`, `/passkey/remove`. Mã thử lưu bản băm ở `webauthn_challenges`, dùng một lần, hạn 5 phút; dọn mỗi ngày.
- Cổng: biến `PASSKEY_FROM` (ngày, giờ Việt Nam). Để trống thì mọi route trả 404 `not_available`; `/me` có `passkey_open`. Chưa có giao diện nào gọi (P3).
- Lỗi trước khi kiểm chữ ký đều trả cùng `passkey_failed`; `locked` chỉ báo sau khi chữ ký đúng.
- Trước khi gộp vào `main`: không có migration mới (0024 đã áp ở P1), nhưng gộp là đẩy Worker. Route vẫn đóng cho tới khi Sư đặt `PASSKEY_FROM`.
- Tài khoản khoá: không xoá dòng `volunteers`, nên dòng `passkeys` (và `cred_id` duy nhất) còn nguyên và không ai đăng ký lại cùng khoá (409 `passkey_exists`). Tài khoản khoá không có phiên hợp lệ (401), nên không xem hay xoá được Passkey; chỉ tài khoản `active` xoá được (Chính sách mục 4 ghi đúng như vậy).
- Cho giao diện (P3): khi cổng rà soát tại chỗ đã mở, tài khoản mới vào thẳng `active`, nên đăng ký Passkey chạy ngay sau lần xác nhận đầu. Ngoại lệ: tài khoản `paused` (từ tài khoản thứ ba cùng mạng trong ngày) và `trial` (lập trước khi cổng mở) nhận 403; giao diện coi là "chưa lưu được" và không thử lại.
