# Identity Verification

Django App Plugin và Open edX MFE mở rộng chức năng xác thực danh tính người học. Hồ sơ được lưu trong model chuẩn Open edX, ảnh được lưu riêng tư, nhân viên xét duyệt qua Academic Management.

> Trạng thái: development, chưa nghiệm thu production. Chỉ sử dụng dữ liệu giả lập. Mốc tài liệu: 17/12/2026.

## Chức năng

- Tải ảnh mặt trước/mặt sau giấy tờ, đọc QR, chụp ảnh khuôn mặt bằng camera, xác nhận đồng ý trước khi gửi.
- Gửi hồ sơ thật bằng POST có CSRF và session LMS; xem trạng thái, lịch sử, lý do từ chối và gửi lại khi đủ điều kiện.
- Nhân viên có quyền xét duyệt xem ba ảnh, phê duyệt hoặc từ chối; lý do từ chối bắt buộc, tối đa 1.000 ký tự. Không tự xét duyệt hồ sơ của mình.
- QR chỉ trích xuất dữ liệu, không chứng minh giấy tờ thật hay danh tính. Đối chiếu khuôn mặt hiện là thủ công, không phải sinh trắc học tự động.
- Nút Chi tiết dạng modal và các cải tiến UI mới nhất cần kiểm thử lại trên trình duyệt.

## Công nghệ và cấu trúc

Môi trường mục tiêu: Tutor 22.0.5, tutor-mfe 22.1.2, Indigo 22.1.0, Open edX Frontend Base 1.0.1, React 18, TypeScript, ESLint, Python/Django, MySQL, Pillow/OpenCV, boto3, Docker Node 24. Tận dụng OEP-65 và plugin hooks; không sửa core Open edX.

```text
~/src/openedx/
├── identity-verification/
│   ├── extension.yaml
│   ├── frontend-app-identity-verification/
│   │   └── src/  # app, API, components, hooks, pages, styles, types
│   ├── openedx-identity-verification/
│   │   ├── pyproject.toml
│   │   └── identity_verification/
│   │       ├── models.py, migrations/
│   │       ├── views.py, urls.py, services.py
│   │       ├── review.py, review_api.py, review_detail_api.py
│   │       ├── review_views.py, evidence_views.py
│   │       └── evidence.py, storage/
│   └── preview/  # Webpack, Shell, scripts/node.sh, sync-shell.sh
├── academic-management/
└── tutor-platform/plugins/platform_config.py
```

Package frontend: `@organization/identity-verification`; export `identityVerificationApp`; route `/verify-identity/`. Backend: `identity_verification`, entry point `lms.djangoapp`. Preview service `identity-verification`, port nội bộ 5173.

## Kiến trúc và dữ liệu

Browser → HTTPS receiver → Tutor Caddy → MFE/Preview và LMS → MySQL + Private Storage. Academic Management chỉ gọi API IDV, không sở hữu dữ liệu xác thực. API tùy chỉnh chỉ dùng GET/POST để phù hợp receiver chặn PUT/PATCH/DELETE.

| Bảng | Vai trò |
|---|---|
| `verify_student_verificationattempt` | Model gốc, trạng thái và thời hạn xác thực |
| `identity_verification_review` | One-to-one với attempt; reviewer, reviewed_at, review_notes, rejection_reason |

Trạng thái: `created` → `pending` → `approved` hoặc `denied`. Hồ sơ đang xử lý hoặc còn hiệu lực chặn yêu cầu mới theo logic Backend. Không thay đổi schema bảng gốc. Migration `identity_verification.0001_initial` đã được áp dụng trên môi trường thử nghiệm.

Ảnh: `evidence/v1/attempts/<attempt_id>/front.jpg`, `back.jpg`, `face.jpg`. Không cần bảng file riêng. Local root `/openedx/data/identity-verification` ánh xạ vào `$(tutor config printroot)/data/lms/identity-verification`. Thư mục 0700, file 0600; không dùng public media. Local ghi/đọc/xóa đã kiểm thử. Có backend S3 và dual; RustFS/S3 chưa nghiệm thu tương thích, kể cả conditional write. SHA256 kiểm tra ghi/đọc không đồng nghĩa có kiểm toán toàn vẹn lâu dài.

## Chuẩn bị và development

Yêu cầu Ubuntu/Linux, Docker Compose, Tutor và plugin MFE/Indigo cài qua pipx; source hai repo và platform plugin tại `~/src/openedx/`. Dùng source local nếu có. Cài dependencies từ từng package theo lockfile (`npm ci` nếu lockfile phù hợp, nếu chưa có dùng `npm install`). Không dùng npm audit fix --force.

```sh
cd "$HOME/src/openedx/identity-verification"
echo "===== CHECK FRONTEND ====="
./preview/scripts/node.sh npm --prefix ../frontend-app-identity-verification run typecheck
./preview/scripts/node.sh npm --prefix ../frontend-app-identity-verification run lint

echo "===== BUILD PACKAGE ONLY ====="
./preview/scripts/node.sh npm --prefix ../frontend-app-identity-verification run build

echo "===== CHECK BACKEND ====="
tutor local exec lms ./manage.py lms check
tutor local exec lms ./manage.py lms showmigrations identity_verification
```

Backend cần được cài vào image Open edX qua cơ chế Tutor/mount hiện có; lần đầu hoặc đổi Python dependencies cần build image và áp dụng migration. Bind mount source đang dùng `/mnt/openedx-identity-verification`. Sửa Python thông thường chỉ cần restart LMS. Preview dùng Webpack HMR, không cần full build MFE. Đồng bộ Shell bằng `preview/scripts/sync-shell.sh` sau khi kiểm tra script và cấu hình Tutor hiện hành.

## Cấu hình Tutor

Nguồn cấu hình duy nhất cho ứng dụng: `~/src/openedx/tutor-platform/plugins/platform_config.py`. Không chỉnh file sinh ra. Plugin phải đăng ký backend/package, Compose preview và route Caddy tương ứng; các mount và package production cần được chuẩn bị khi tái triển khai.

```sh
echo "===== INSTALL PLATFORM PLUGIN ====="
cp "$HOME/src/openedx/tutor-platform/plugins/platform_config.py" "$(tutor plugins printroot)/platform_config.py"
tutor plugins enable platform_config

echo "===== CONFIGURE INTERNAL DEVELOPMENT ====="
tutor config save --set PLATFORM_PREVIEW_ENABLED=true \
  --set PLATFORM_PREVIEW_SOURCE_ROOT="$HOME/src/openedx" \
  --set PLATFORM_PREVIEW_UID="$(id -u)" \
  --set PLATFORM_PREVIEW_GID="$(id -g)" \
  --set PLATFORM_IDV_STORAGE_MODE=local \
  --set PLATFORM_IDV_SUBMISSION_ENABLED=false

echo "===== APPLY MIGRATION ====="
tutor local exec lms ./manage.py lms migrate identity_verification

echo "===== START PREVIEW ====="
tutor local start -d identity-verification
tutor local restart lms
```

Các lệnh trên giả định LMS/image, dependencies, mount và Caddy đã được thiết lập; không phải bootstrap server hoàn chỉnh. Validate/reload Caddy khi route thay đổi. Chỉ bật `PLATFORM_IDV_SUBMISSION_ENABLED=true` sau kiểm thử recovery, quyền và storage; restart LMS sau config save. Mock replacement phải được bỏ khỏi Webpack khi kiểm thử thật. Không công khai dev server. MFE production cần package phát hành/build và cấu hình build-time/runtime đúng, đặc biệt LMS/auth endpoints.

Storage config: `PLATFORM_IDV_STORAGE_LOCAL_ROOT`, `PLATFORM_IDV_STORAGE_MAX_FILE_SIZE` (5242880), `PLATFORM_IDV_STORAGE_S3_ENDPOINT`, `..._BUCKET`, `..._REGION`, `..._ACCESS_KEY`, `..._SECRET_KEY` (cùng prefix `PLATFORM_IDV_STORAGE_S3`). Không đưa secrets vào source/README.

## API Contract

Prefix `/identity-verification/api/v1/`. Lấy LMS URL từ `getSiteConfig().lmsBaseUrl`. Session cookies, CSRF cho POST, no-store; kiểm tra quyền ở server.

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `health/` | Health |
| GET | `csrf/` | Token CSRF |
| POST | `scan/` | FormData ảnh đơn (`image`, `mode=single`) hoặc cặp `front_image`, `back_image` |
| POST | `submit/` | `front_image`, `back_image`, `face_image`, `consent=yes` |
| GET | `status/` | Hồ sơ của chính người học, can_create, requests, rejection_reason |
| GET | `reviews/?status=pending&search=&page=1` | Queue nhân viên, summary, pagination |
| GET | `reviews/<id>/` | Chi tiết xét duyệt |
| POST | `reviews/<id>/` | decision=approve/deny, confirmed=yes, verified_name, rejection_reason |
| GET | `review/<id>/evidence/<kind>/` | Ảnh riêng tư front/back/face, giới hạn quyền và trạng thái pending |

Django fallback: `/identity-verification/review/<id>/`. Review chính nằm trong Giáo vụ. Không gửi ảnh hoặc reviewer nội bộ trong status người học. Lịch sử hiện giới hạn 50 hồ sơ hiển thị; reviewed_at hiện chủ yếu trả cho hồ sơ denied.

## Kiểm thử, vận hành và bảo mật

```sh
echo "===== LOGS ====="
tutor local logs --tail 50 identity-verification
tutor local logs --tail 50 lms
```

Kiểm thử sinh viên giả lập → gửi → kiểm tra pending và đủ ba ảnh → staff xét duyệt → kiểm tra lý do hoặc hiệu lực → sinh viên làm mới và xem chi tiết. Kiểm thử 401/403, tự xét duyệt, truy cập hồ sơ người khác, CSRF, lý do trống, gửi trùng, storage failure và đồng thời. Lỗi Origin null ở form Django: kiểm tra Referrer-Policy same-origin và logs, không tắt CSRF. Không ghi token/ảnh/dữ liệu cá nhân vào log.

Còn cần nghiệm thu: recovery khi crash/mất DB sau lưu ảnh, phân biệt nguồn hồ sơ native, quyền staff, phê duyệt, bảo mật dependencies (audit còn high/critical), chứng chỉ TLS tin cậy, retention/xóa ảnh và backup/restore đồng bộ MySQL + private storage. Thông báo kết quả tự động và CI/CD production chưa xác nhận. Không dùng dữ liệu cá nhân thật trước khi hoàn thành các điều kiện này.
