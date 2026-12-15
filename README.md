# Identity Verification

Ứng dụng mở rộng chức năng xác thực danh tính cho nền tảng Open edX.

## 1. Architecture

Multi-repo + Feature Monorepo + OEP-65 + NPM Workspaces + Django App Plugin + Centralized Tutor Plugin + Bind Mount + API Contract + CI/CD.

## 2. Project Structure

```text
identity-verification/
├── apps/
│   └── frontend-app-idv-management/
├── services/
│   └── identity-backend/
├── packages/
├── contracts/
│   └── openapi.yaml
├── scripts/
│   └── verify.sh
├── .github/
│   └── workflows/
├── .gitignore
├── .editorconfig
├── .nvmrc
├── eslint.config.mjs
├── extension.yaml
├── install.sh
├── package.json
├── package-lock.json
└── README.md
```

- `apps/`: Các ứng dụng frontend theo kiến trúc Open edX.
- `services/`: Các Django App Plugin xử lý nghiệp vụ backend.
- `packages/`: Các package JavaScript dùng chung nếu cần.
- `contracts/`: API Contract giữa frontend và backend.
- `scripts/`: Công cụ kiểm tra và hỗ trợ phát triển.
- `extension.yaml`: Thông tin đăng ký chức năng.
- `install.sh`: Điểm khởi đầu cài đặt và cập nhật.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Platform | Open edX |
| Deployment | Tutor 22.0.5 |
| Frontend Architecture | OEP-65 |
| Frontend Framework | frontend-base |
| Frontend | React, TypeScript |
| UI Components | Open edX Paragon |
| Package Manager | NPM Workspaces |
| Backend | Django App Plugin |
| API | Django REST Framework |
| API Contract | OpenAPI |
| Development | Bind Mount |
| Production | Docker Image |
| Configuration | Centralized Tutor Plugin |
| Tutor Installation | pipx |
| ESLint | node:24-bookworm |
| CI/CD | GitHub Actions |

## 4. Source Code Location

Toàn bộ mã nguồn phát triển Open edX được quản lý tại:

```text
~/src/openedx/
├── tutor-platform/
├── frontend-site/
├── identity-verification/
└── other-extensions/
```

Mỗi chức năng được quản lý trong một repository độc lập.

Không sao chép mã nguồn nghiệp vụ trực tiếp vào mã nguồn lõi Open edX hoặc thư mục môi trường do Tutor sinh ra.

## 5. Clone Repository

```bash
mkdir -p "$HOME/src/openedx"

git clone \
  https://github.com/HuuThoCSE/academycusc-identity-verification.git \
  "$HOME/src/openedx/identity-verification"

cd "$HOME/src/openedx/identity-verification"
```

Nếu mã nguồn đã tồn tại trên máy, sử dụng thư mục hiện có thay vì clone lại.

## 6. Frontend Development

### 6.1. Frontend Application

Mã nguồn frontend được đặt tại:

```text
apps/frontend-app-idv-management/
```

Tên package và cấu trúc ứng dụng phải tương thích với Open edX frontend-base và OEP-65.

Frontend được tích hợp vào frontend-site thông qua cơ chế đăng ký ứng dụng của Tutor MFE.

### 6.2. Bind Mount vs. Symbolic Link

Sử dụng Bind Mount để đưa mã nguồn frontend vào môi trường phát triển Open edX.

Không sử dụng symbolic link (`ln -s`) làm cơ chế tích hợp mã nguồn mặc định.

Node.js có thể phân giải symbolic link về đường dẫn thực, dẫn đến lỗi tìm kiếm dependencies trong NPM Workspaces và hoisted node_modules.

| Method | Usage |
|---|---|
| Tutor Bind Mount | Recommended |
| Linux Bind Mount | Supported |
| Docker Bind Mount | Supported |
| Symbolic Link | Not recommended |
| Copy Source Code | Not recommended for development |
| Docker Image | Production |

NPM Workspaces có thể tự tạo symbolic link nội bộ khi cài dependencies. Không cần can thiệp vào các liên kết do NPM quản lý.

### 6.3. Tutor-managed Bind Mount

Đây là phương pháp ưu tiên khi phát triển bằng Tutor.

Yêu cầu: ứng dụng phải được đăng ký trước trong cấu hình frontend apps thông qua Tutor Plugin trung tâm.

```bash
echo "===== MOUNT FRONTEND APPLICATION ====="

tutor mounts add \
  "$HOME/src/openedx/identity-verification/apps/frontend-app-idv-management"

echo "===== CHECK MOUNTS ====="

tutor mounts list
```

Tutor quản lý việc đưa source vào môi trường build và development tương ứng.

Không mount toàn bộ repository nghiệp vụ thay cho thư mục frontend application.

### 6.4. Manual Bind Mount

Chỉ sử dụng khi phát triển trực tiếp với frontend-site trên Linux và không sử dụng Tutor-managed mount cho cùng thư mục đích.

```bash
SOURCE_DIR="$HOME/src/openedx/identity-verification/apps/frontend-app-idv-management"

TARGET_DIR="$HOME/src/openedx/frontend-site/packages/frontend-app-idv-management"

echo "===== CREATE MOUNT TARGET ====="

mkdir -p "$TARGET_DIR"

echo "===== BIND MOUNT FRONTEND ====="

sudo mount --bind "$SOURCE_DIR" "$TARGET_DIR"

echo "===== CHECK MOUNT ====="

mountpoint "$TARGET_DIR"
```

Sau khi mount:

```text
frontend-site/
└── packages/
    └── frontend-app-idv-management/
```

Thư mục trên trỏ đến cùng mã nguồn vật lý với:

```text
identity-verification/
└── apps/
    └── frontend-app-idv-management/
```

Không cần sao chép source khi chỉnh sửa.

Lưu ý:

- Không mount chồng lên thư mục đang chứa mã nguồn cần sử dụng.
- Bind Mount thủ công không tự tồn tại sau khi khởi động lại máy nếu chưa cấu hình cơ chế mount lâu dài.
- Bind Mount không thay thế việc đăng ký ứng dụng trong frontend-site.
- Frontend-site phải sử dụng đúng workspace và dependency configuration.

### 6.5. Remove Manual Bind Mount

```bash
sudo umount \
  "$HOME/src/openedx/frontend-site/packages/frontend-app-idv-management"
```

Việc unmount không xóa mã nguồn gốc.

### 6.6. Remove Tutor-managed Mount

```bash
tutor mounts remove \
  "$HOME/src/openedx/identity-verification/apps/frontend-app-idv-management"
```

## 7. NPM Workspaces

NPM Workspaces được quản lý tại thư mục gốc của repository.

Ví dụ `package.json`:

```json
{
  "name": "identity-verification",
  "version": "0.1.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ]
}
```

Quy định:

- Quản lý package-lock.json của workspace tại root.
- Không đưa node_modules lên GitHub.
- Không chia sẻ node_modules trực tiếp giữa Monorepo nghiệp vụ và frontend-site.
- frontend-site quản lý dependencies riêng khi tích hợp và build ứng dụng.
- Các package nội bộ phải được cung cấp đầy đủ khi tích hợp ứng dụng vào frontend-site.

## 8. ESLint

Chạy ESLint bằng Docker để không phụ thuộc Node.js cài đặt trực tiếp trên máy chủ.

```bash
cd "$HOME/src/openedx/identity-verification"

docker run --rm \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp \
  -v "$PWD:/workspace" \
  -w /workspace \
  node:24-bookworm \
  sh -c 'npm ci && npm run lint'
```

Yêu cầu root package.json có khai báo script `lint` và package-lock.json đã được đồng bộ.

Phiên bản Node.js sử dụng cho production build phải tương thích với phiên bản frontend-base và Tutor MFE đang sử dụng.

## 9. Backend Development

Backend được phát triển dưới dạng Django App Plugin.

```text
services/
└── identity-backend/
    ├── identity_verification/
    └── pyproject.toml
```

Quy định:

- Sử dụng Django App Plugin và Python package entry points.
- Tích hợp vào LMS hoặc CMS theo nhu cầu nghiệp vụ.
- Không xây dựng Django project độc lập nếu không cần thiết.
- Không thay đổi trực tiếp mã nguồn lõi Open edX.
- Ưu tiên sử dụng model và API có sẵn.
- Không thay đổi sâu cấu trúc các bảng database hiện có.
- Không tự tạo bảng trùng chức năng với Open edX.

Trong development, sử dụng Bind Mount kết hợp editable installation (`pip install -e`) trong môi trường Python của container tương ứng.

Trong production, backend package được cài đặt vào Open edX Docker Image thông qua Tutor Plugin.

## 10. Tutor Integration

Tất cả cấu hình triển khai được quản lý tập trung tại:

```text
~/src/openedx/tutor-platform/
```

Tutor Plugin trung tâm chịu trách nhiệm:

- Đăng ký frontend application.
- Cài đặt Django App Plugin.
- Quản lý Bind Mount.
- Quản lý build-time và runtime configuration.
- Quản lý Caddy và URL routing.
- Quản lý domain và authentication endpoints.
- Build và triển khai Docker Images.

Không chỉnh sửa trực tiếp các file do Tutor sinh ra.

### Extension Metadata

File `extension.yaml`:

```yaml
schema_version: 1

name: identity-verification
version: "0.1.0"

compatibility:
  tutor: "22.0.5"

frontend:
  name: frontend-app-idv-management
  source: apps/frontend-app-idv-management

backend:
  name: openedx-identity-verification
  source: services/identity-backend
  targets:
    - lms
```

Manifest này được sử dụng bởi trình cài đặt mở rộng của dự án, không phải cấu hình mặc định của Tutor.

## 11. API Contract

API Contract được quản lý tại:

```text
contracts/openapi.yaml
```

Quy định:

- Frontend và backend giao tiếp thông qua API.
- Không truy cập trực tiếp database từ frontend.
- Không ghi cứng domain trong mã nguồn.
- Sử dụng authentication và authorization của Open edX.
- Sử dụng GET để truy vấn.
- Sử dụng POST cho các hành động nghiệp vụ tương thích với giới hạn HTTP method của receiver.
- Kiểm tra CSRF đối với các request thay đổi dữ liệu.

Không tự động chuyển đổi HTTP method của các API Open edX có sẵn.

## 12. Build-time and Runtime Configuration

Trước khi build và triển khai frontend, kiểm tra:

- LMS Base URL.
- Login URL.
- Logout URL.
- Authentication endpoints.
- API Base URL.
- OAuth configuration.
- Public path.
- Cookie configuration.
- CSRF configuration.
- CORS configuration.
- Redirect URLs.

Không ghi cứng domain hoặc secrets trong frontend source.

Cấu hình build-time và runtime phải tương thích với cùng môi trường triển khai.

## 13. Installation

Sau khi Tutor Plugin trung tâm và trình cài đặt extension đã được thiết lập:

```bash
cd "$HOME/src/openedx/identity-verification"

sh install.sh
```

Quy trình mục tiêu:

1. Kiểm tra môi trường.
2. Đọc extension.yaml.
3. Đăng ký frontend và backend.
4. Nạp cấu hình Tutor.
5. Build Docker Images cần thiết.
6. Cập nhật dịch vụ.
7. Kiểm tra kết quả.

## 14. Update

```bash
cd "$HOME/src/openedx/identity-verification"

echo "===== UPDATE SOURCE ====="

git pull

echo "===== INSTALL EXTENSION ====="

sh install.sh
```

## 15. Development vs. Production

| Component | Development | Production |
|---|---|---|
| Frontend | Bind Mount | MFE Docker Image |
| Backend | Editable Install | Open edX Docker Image |
| Source Code | Local Repository | Packaged Application |
| Configuration | Tutor Plugin | Tutor Plugin |
| Runtime | Tutor Dev | Tutor Local |
| Dependencies | Development Workspace | Image Dependencies |
| CI/CD | Testing | Build and Deploy |

Không phụ thuộc vào host source Bind Mount khi chạy production.

## 16. Security

Không đưa các thông tin sau lên GitHub:

- Database production.
- Dữ liệu xác thực danh tính.
- Ảnh CCCD và ảnh chân dung.
- Access tokens.
- OAuth secrets.
- RustFS credentials.
- SMTP credentials.
- Private keys.
- File cấu hình chứa secrets.

Dữ liệu xác thực danh tính phải được lưu bên ngoài repository và kiểm soát quyền truy cập.

## 17. Development Rules

- Sử dụng Feature Monorepo.
- Tuân thủ OEP-65 đối với frontend.
- Sử dụng Django App Plugin đối với backend.
- Sử dụng NPM Workspaces.
- Ưu tiên Bind Mount thay cho symbolic link khi tích hợp source.
- Sử dụng Tutor Plugin để quản lý cấu hình.
- Không chỉnh sửa file do Tutor sinh ra.
- Không sửa trực tiếp Open edX core.
- Sử dụng tên trung tính, không phụ thuộc thương hiệu.
- Sử dụng POSIX Shell tương thích BusyBox.
- Đảm bảo khả năng tái triển khai trên server mới.

## 18. References

- [Open edX OEP-65](https://docs.openedx.org/projects/openedx-proposals/en/latest/architectural-decisions/oep-0065/decisions/0002-frontend-apps.html)
- [Open edX Frontend Template Application](https://github.com/openedx/frontend-template-application)
- [Open edX Frontend Template Site](https://github.com/openedx/frontend-template-site)
- [Tutor MFE](https://github.com/overhangio/tutor-mfe)
- [Tutor Development](https://docs.tutor.edly.io/dev.html)
- [Tutor Plugins](https://docs.tutor.edly.io/plugins/)

## 19. Project Status

Under development.

The centralized installation workflow must be completed and verified before production deployment.