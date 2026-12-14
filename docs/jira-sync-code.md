# JIRA CODE SYNC (`jira-sync-code`) — Tổng quan, Hướng dẫn & Rules

Tài liệu này mô tả kiến trúc, quy trình vận hành và các quy tắc bắt buộc khi dùng **Jira Cloud làm kho đồng bộ code (thay thế GitHub)** giữa **máy cá nhân (ở nhà)** và **máy công ty**.

---

## 1. Mục đích & Mô hình hoạt động

Do máy công ty không kết nối được GitHub/mạng ngoài để lấy code trực tiếp, hệ thống sử dụng Jira (truy cập được từ cả hai nơi) làm nơi trung chuyển code một cách có cấu trúc:

```text
[Máy cá nhân]  -- jira-commit (API) -->  [Jira Cloud: Project KAN]  -- jira-pull / Copy UI -->  [Máy công ty]
[Máy cá nhân]  <-- jira-pull (API)  ---  [Jira Cloud: Project KAN]  <-- Sửa UI / Upload / Push -- [Máy công ty]
```

Hệ thống hỗ trợ song song **2 cách lấy code** ở máy công ty:
1. **Tự động (`jira-pull`)**: Dùng script Node.js gọi Jira REST API v3 để đối chiếu SHA-256 và kéo về đúng các file thay đổi.
2. **Thủ công qua trình duyệt**: Mở Jira UI, bấm vào `[COMMIT]` mới nhất để mở từng link `[FILE]` và copy khối code (hoặc tải file đính kèm).

---

## 2. Cấu trúc Task trên Jira (Khoa học & Dễ tra cứu)

Toàn bộ dữ liệu trong project Jira (hiện tại: **`KAN`**) được tổ chức thành 4 loại issue phân biệt bằng tiêu đề và nhãn (`labels`):

| Loại Issue | Quy ước Summary | Issue Type | Labels chính | Vai trò |
| :--- | :--- | :--- | :--- | :--- |
| **Root Index** | `[MANIFEST] BG amend - Code Sync Index` | `Task` | `code-sync`, `code-sync-manifest` | Điểm neo duy nhất của repo. Đính kèm `jira-sync-manifest.json` chứa toàn bộ map `path -> issueKey, sha256` và lịch sử commit. |
| **Module Group** | `[MODULE] <tên-module>` | `Epic` *(fallback `Task`)* | `code-sync`, `code-sync-module`, `mod-<slug>` | Nhóm các file theo thư mục/tính năng (ví dụ: `src/app/tabs/overview`, `src/components`, `root`). |
| **File Node** | `[FILE] <relative-path>` | `Task` | `code-sync`, `code-sync-file`, `mod-<slug>`, `path-<slug>` | Lưu phiên bản mới nhất của 1 file kèm metadata (`Path`, `SHA256`, `LF-SHA256`, `EOL`, `Storage`) và lịch sử commit ở phần comment. |
| **Commit Log** | `[COMMIT] YYYY-MM-DD HH:mm \| <message>` | `Task` | `code-sync`, `code-sync-commit` | Ghi nhận 1 lần đẩy code (`ADDED / MODIFIED / DELETED`) và gắn `issueLink (Relates)` tới từng `[FILE]` liên quan. |

### Cách lưu nội dung file theo kích thước
- **`inline` (≤ 22.000 ký tự, text UTF-8)**: Toàn bộ code nằm trong 1 `codeBlock` có syntax highlighting ngay trong Description để copy 1 click.
- **`chunked` (> 22.000 ký tự, text UTF-8)**: Description ghi cảnh báo; nội dung được cắt theo ranh giới dòng thành nhiều comment `[PART 1/N] ... [PART N/N]` **và** đính kèm file gốc ở mục **Attachments**.
- **`attachment` (file nhị phân)**: Lưu trực tiếp ở mục **Attachments** của issue `[FILE]`.

---

## 3. Thành phần trong Repository

| Đường dẫn | Vai trò | Theo dõi Git |
| :--- | :--- | :--- |
| `.jira-sync.json` | Quy tắc gom module (`moduleRules`), danh sách `include` / `exclude`, giới hạn ký tự inline/chunk | Có |
| `.env.jira.example` | File mẫu khai báo 4 biến môi trường Jira | Có |
| `.env.jira.local` | Chứa `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_PROJECT_KEY`, `JIRA_API_TOKEN` thực tế | **Không** (bị ignore bởi `.env.*.local`) |
| `.agents/lib/jira-core.mjs` | Thư viện lõi (Jira REST API v3, ADF builder/parser, SHA-256, chunking, CRLF/LF) | Có |
| `.agents/lib/jira-core.test.mjs` | Unit tests cho thư viện lõi (`node --test`) | Có |
| `.agents/skills/jira-setup/` | Skill & script kiểm tra kết nối, liệt kê project, khởi tạo `[MANIFEST]` | Có |
| `.agents/skills/jira-commit/` | Skill & script đẩy file thay đổi lên Jira | Có |
| `.agents/skills/jira-pull/` | Skill & script kéo file từ Jira về local kèm backup an toàn | Có |
| `.jira-sync-backup/` | Thư mục lưu bản sao file local trước khi bị `pull` ghi đè | **Không** (đã thêm vào `.gitignore`) |

---

## 4. Hướng dẫn thao tác chuẩn

### A. Trên máy cá nhân (Home PC — dùng script tự động)

1. **Đầu buổi (nếu ở công ty có sửa/tạo tay task trên web Jira — thực hiện TRƯỚC khi code/push)**:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index --dry-run
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index
   ```
   > Vì máy công ty thao tác **thủ công trên Jira UI** (không tự cập nhật `jira-sync-manifest.json`), luôn dùng `--rebuild-index` khi pull ở nhà để không bỏ sót thay đổi từ công ty.

2. **Cuối buổi (sau khi code xong, đẩy lên Jira cho ngày mai)**:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --diff --dry-run
   node .agents/skills/jira-commit/scripts/commit.mjs --diff -m "feat: mô tả ngắn gọn nội dung vừa làm"
   ```
   > `--diff` so sánh SHA-256 từng file trên máy với `jira-sync-manifest.json` trên Jira, nên hoạt động chính xác kể cả khi bạn đã `git commit` ở local rồi. Không cần pull hay rebuild lại sau khi push.
3. **Các chế độ đẩy bổ sung**:
   - Chỉ đẩy file đang sửa chưa commit trong Git: `--changed`
   - Chỉ đẩy các file/thư mục chỉ định: `--files src/app/tabs/overview src/components/ui/SectionCard.jsx`
   - Ép đồng bộ lại toàn bộ repo: `--all` (thêm `--force` nếu muốn ghi đè cả file không đổi)
   - Luôn đính kèm file gốc bên cạnh `codeBlock` để tiện tải 1 click trên trình duyệt: `--attach always`

### B. Trên máy công ty (Company PC — mặc định thao tác thủ công trên Jira UI)

1. Mở Jira project **`KAN`**, lọc nhãn `code-sync-commit` (hoặc mở `KAN-51` mục *Recent Commits*) để tìm task `[COMMIT]` mới nhất.
2. Trong task `[COMMIT]`, bấm lần lượt vào các link `[FILE]` ở mục **Added Files** / **Modified Files** (hoặc **Linked Issues**).
3. Copy code về máy công ty:
   - Với file `inline`: Bấm nút Copy ở `codeBlock` trong Description và dán vào file tương ứng ở đường dẫn ghi ở dòng `Path:`.
   - Với file `chunked`: Tải trực tiếp file ở mục **Attachments** (nhanh và tránh lỗi ghép tay).
4. Sau khi copy xong hết các file của `[COMMIT]` đó, chuyển trạng thái issue `[COMMIT]` sang **Done** để đánh dấu đã đồng bộ xong lên máy công ty.

*(Tùy chọn: nếu sau này máy công ty chạy được Node & API, có thể dùng `pull.mjs --dry-run` / `pull.mjs --commit <KEY>` thay cho copy tay.)*

### C. Thêm file mới hoặc đẩy ngược thay đổi từ máy công ty về máy cá nhân

#### Trường hợp 1: Máy công ty chạy được script (`commit.mjs`)
1. Tạo file mới ở đúng thư mục dự án (ví dụ `src/app/tabs/overview/utils/new-helper.js`).
2. Chạy kiểm tra và đẩy lên Jira:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --diff --dry-run
   node .agents/skills/jira-commit/scripts/commit.mjs --diff -m "work: add new-helper.js"
   ```
   Script sẽ tự tạo `[MODULE]` (nếu là thư mục mới), tạo task `[FILE]`, tạo `[COMMIT]` và cập nhật `[MANIFEST]`.
3. Về máy cá nhân, chạy `pull.mjs --dry-run` rồi `pull.mjs` là nhận được file mới.

#### Trường hợp 2: Máy công ty chỉ mở được trình duyệt (tạo tay trên Jira UI)
1. **Tạo 1 Task mới** trong project **`KAN`** với định dạng chuẩn:
   - **Summary**: `[FILE] <đường-dẫn-tương-đối>` (ví dụ: `[FILE] src/app/tabs/overview/utils/new-helper.js`)
   - **Parent** *(nên gắn nếu có)*: chọn Epic `[MODULE] ...` tương ứng (ví dụ `[MODULE] src/app/tabs/overview`)
   - **Labels** *(nên thêm)*: `code-sync`, `code-sync-file`
   - **Nội dung code** (chọn 1 trong 2 cách):
     - **Cách nhanh nhất**: Kéo thả / đính kèm trực tiếp file code vào mục **Attachments** của Task (nên dùng nếu file dài hoặc muốn giữ nguyên format 100%).
     - **Hoặc** dán code vào khối **Code snippet** (` ``` `) trong **Description** (chỉ giữ 1 khối code chính trong Description).
2. Khi về máy cá nhân, chạy `--rebuild-index` để `jira-pull` tự quét tất cả task `[FILE]` mới tạo tay trên Jira, cập nhật lại `[MANIFEST]` và tải file về đúng thư mục:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index --dry-run
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index
   ```
   > **Lưu ý khi sửa file đã có sẵn trên Jira UI**: Chỉ sửa code trong `Code snippet` (hoặc upload attachment mới hơn thời điểm sửa Description), sau đó về nhà chạy `pull.mjs --rebuild-index`.

---

## 5. Bộ Rule bắt buộc (J1–J8)

| Mã | Tên Rule | Quy định bắt buộc |
| :--- | :--- | :--- |
| **J1** | **Không lộ Secret** | Tuyệt đối không đưa `.env.jira.local`, `.env.local`, API token hoặc password nội bộ lên Git hay lên Jira. File `.env.jira.local` phải luôn nằm trong `.gitignore` và danh sách `exclude` của `.jira-sync.json`. |
| **J2** | **Pull trước khi Code / Push** | Trước khi bắt đầu code hoặc đẩy code ở máy cá nhân, luôn kiểm tra thay đổi thủ công từ Jira bằng `pull.mjs --rebuild-index --dry-run` (và kéo về nếu có) để tránh đẩy code cũ đè lên phần vừa sửa ở công ty. |
| **J3** | **Dry-Run trước khi Ghi** | Luôn chạy `--dry-run` trước khi chạy thật `commit.mjs` hoặc `pull.mjs` để kiểm tra đúng danh sách `ADD / MOD / DEL / UPDATE`. |
| **J4** | **Commit Message rõ phạm vi** | Mọi lần đẩy code phải truyền `-m "<type>: <mô tả>"` (ví dụ `feat:`, `fix:`, `refactor:`). Không để message chung chung khiến sáng hôm sau khó nhận biết cần lấy commit nào. |
| **J5** | **Không phá vỡ Header Metadata trên Jira** | Nếu sửa tay trực tiếp trên Jira UI, chỉ chỉnh code bên trong `codeBlock`, giữ nguyên panel thông tin đầu bài (`Path`, `Module`, `EOL`). Khi kéo phần sửa tay về máy, dùng `--rebuild-index`. |
| **J6** | **Giữ nguyên Backup khi Pull** | Không dùng cờ `--no-backup` trong luồng làm việc bình thường. Nếu file local bị ghi đè, kiểm tra bản gốc tại `.jira-sync-backup/<timestamp>/` trước khi xóa. |
| **J7** | **Tôn trọng bộ lọc `exclude`** | Không đẩy `node_modules/`, `dist/`, `dist-embed/`, `coverage/`, `package-lock.json`, file log hoặc file > 2MB lên Jira để tránh làm phình issue và chậm tốc độ sync. |
| **J8** | **Chốt trạng thái `[COMMIT]` sau khi lấy code** | Sau khi copy hoặc pull xong toàn bộ file của một `[COMMIT]` trên máy công ty, chuyển task `[COMMIT]` đó sang **Done** để theo dõi rành mạch ranh giới đã sync. |

---

## 6. Xử lý sự cố thường gặp

- **Lỗi `Missing Jira configuration`**: Kiểm tra file `.env.jira.local` ở thư mục gốc repo đã điền đủ 4 biến `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_PROJECT_KEY`, `JIRA_API_TOKEN` chưa.
- **Lỗi mạng `fetch failed` trong môi trường sandbox**: Script cần truy cập mạng tới `*.atlassian.net`; chạy lệnh ngoài sandbox hoặc kiểm tra proxy/VPN nếu đang ở mạng công ty.
- **Báo khác nhau giữa Windows (`CRLF`) và Linux/macOS (`LF`)**: Hệ thống lưu cả `SHA256` (raw) và `LF-SHA256` cùng cờ `EOL`. Nếu file local bị đổi line-ending bởi editor, chạy `commit.mjs --diff` để đồng bộ lại hoặc `pull.mjs` để khôi phục đúng EOL từ Jira.
- **Sửa code trực tiếp trên Jira UI nhưng `pull.mjs` báo `unchanged`**: Do Manifest vẫn giữ SHA cũ trước khi sửa tay trên web; chạy lại với `--rebuild-index` để script đọc trực tiếp nội dung mới từ các `[FILE]` issue.
- **Lệnh kiểm tra nhanh thư viện core**:
  ```powershell
  node --test .agents/lib/jira-core.test.mjs
  ```
