CẤU TRÚC THƯ MỤC — bpm-gtee-amend-v2

Đọc file này TRƯỚC khi tạo bất kỳ file mới nào. Áp dụng cho cả dev thành
viên và AI coding agent. Quy ước enforce bằng máy (ESLint + gate G4 — xem §7);
code đặt sai chỗ sẽ bị chặn ở npm run lint, không phải lỗi review.

Quy tắc viết code chi tiết: .ai/conventions.md (N1–N9).
Kiến trúc runtime (context, gateway, embed): README.md.

1. Bốn nguyên tắc nền

#

Nguyên tắc

Hệ quả thực tế

T1 

Mỗi tab = một folder. Màn hình con của tab sống cô lập trong src/app/tabs/<tab>/. 

Dev làm song song 5 tab không đụng file nhau, không conflict Git. 

T2 

Dùng chung thì KHÔNG nằm trong tab. Code có ≥2 tab dùng → phải ở tầng shared (src/components, src/hooks, src/store, src/services, src/constants, src/utils). 

Không có cảnh "mượn component của tab khác". 

T3 

Một chiều phụ thuộc. app/ → components/ → components/ui/; chiều ngược lại bị cấm. components/ không được biết gì về tab/màn hình. 

Shared component không bị hỏng khi refactor một tab. 

T4 

Public API của folder = index.jsx. Bên ngoài chỉ import từ đó, cấm deep-import. 

Đổi cấu trúc bên trong tab không làm vỡ nơi khác. 

graph TD
    subgraph app["src/app — lớp ứng dụng (biết mọi tầng dưới)"]
        SC[AmendScreen.jsx]
        RG[tabs/index.js registry]
        TB["tabs/<tab>/ (private: components, hooks, store, services, constants, utils)"]
    end
    subgraph shared["Tầng dùng chung"]
        CB[components/business]
        CL[components/layout]
        CU[components/ui]
        HS[hooks · store · services · constants · utils · context · config]
    end
    SC --> RG --> TB
    TB --> CB --> CU
    TB --> CL
    TB --> HS
    CB -.->|CẤM| TB
    TB -.->|CẤM import tab khác| TB

2. Cây thư mục

bpm-gtee-amend-v2/
├─ src/
│  ├─ main.jsx                  # entry LOCAL SPA (npm run dev)
│  ├─ embed.jsx                 # entry EMBED → window.BgAmendApp (mount/unmount API)
│  ├─ bootstrap.jsx             # trình tự mount: context → config → stores → React root
│  ├─ vendor.js                 # vendor bundle (react/zustand/axios) cho embed
│  ├─ App.jsx                   # Provider shell: ErrorBoundary > AntdProvider > ToastProvider > AmendScreen + GlobalLoading
│  ├─ index.css / embed.css     # Tailwind entry (LOCAL / EMBED scope)
│  │
│  ├─ app/                      # ★ LỚP ỨNG DỤNG — màn hình & tab
│  │  ├─ AmendScreen.jsx        #   component cha: thanh tab config động + GeneralInfoBar + panel
│  │  └─ tabs/
│  │     ├─ index.js            #   REGISTRY tab id → component (điểm đăng ký DUY NHẤT)
│  │     ├─ overview/           #   tab 1 — Tổng quan
│  │     ├─ customer-request/   #   tab 2 — Đề nghị của khách hàng
│  │     ├─ proposal/           #   tab 3 — Dự thảo Tờ trình đề xuất
│  │     ├─ feedback/           #   tab 4 — Ý kiến của các bên liên quan
│  │     └─ notes/              #   tab 6 — Ghi chú
│  │
│  ├─ components/               # ★ TẦNG DÙNG CHUNG — cấm import src/app (T3)
│  │  ├─ ErrorBoundary.jsx      #   hạ tầng UI mount 1 lần ở App.jsx
│  │  ├─ ToastProvider.jsx      #   "
│  │  ├─ GlobalLoading.jsx      #   "
│  │  ├─ AntdProvider.jsx       #   "
│  │  ├─ ui/                    #   primitive KHÔNG có nghiệp vụ: Button, Input, Card,
│  │  │                         #     Badge, Loader, ErrorPanel
│  │  ├─ layout/                #   khung hiển thị tái sử dụng: TabPlaceholder, …
│  │  └─ business/              #   component nghiệp vụ dùng bởi ≥2 tab
│  │     └─ general-info-bar/   #     GeneralInfoBar — thông tin chung, hiện mọi tab
│  │        ├─ index.js         #       public API
│  │        ├─ GeneralInfoBar.jsx
│  │        └─ general-info.resolve.js
│  │
│  ├─ constants/                # config object toàn cục (Object.freeze)
│  │  ├─ tabs.config.js         #   ★ AMEND_TABS — nguồn sự thật của danh sách tab
│  │  └─ general-info.config.js #   nhãn field + danh mục trạng thái/radio của GeneralInfoBar
│  │
│  ├─ context/                  # BPM context: schema/validate, vanilla store, factory, fixture dev
│  ├─ config/                   # env.js (LOCAL|EMBED) + app.config.js + antd.config.js
│  ├─ services/                 # gateway.js (transport DUY NHẤT) + service DÙNG CHUNG mọi tab
│  ├─ store/                    # zustand store TOÀN CỤC: ui (activeTab), app, toast, loading
│  ├─ hooks/                    # hook dùng chung (useForm, useIsTabActive, …) — hiện đang trống
│  ├─ utils/                    # helpers, validators, logger/
│  └─ test/                     # setup vitest (jsdom)
│
├─ apps/                        # trang test tĩnh, chạy trên bundle đã build
│  ├─ _verify.html              #   harness tự động (check PASS/FAIL)
│  └─ embed-test.html           #   fixture giả lập parent BPM Coach
├─ scripts/                     # gate.mjs (G0–G5), new-story.mjs
├─ docs/                        # tài liệu kỹ thuật (file này, onLoad-integration, antd-embed-css-isolation)
├─ .ai/                         # pipeline AI-native: conventions, lessons, roadmap, stories/<ID>/
└─ vite.*.config.js             # 3 config build: LOCAL / EMBED / VENDOR

Không có src/pages/, src/layouts/, src/features/, src/lib/, src/assets/:
app chỉ có MỘT màn hình (tab, không router) nên các tầng đó không tồn tại — alias
tương ứng đã bị xóa khỏi vite.alias.js và jsconfig.json.
Đừng tạo lại, trừ khi kiến trúc đổi và có PR cập nhật cả 2 file alias.

3. Bên trong một folder tab

src/app/tabs/customer-request/
├─ index.jsx                    # ★ PUBLIC API duy nhất — re-export những gì tab muốn expose
├─ CustomerRequestTab.jsx       # root component của tab (được AmendScreen render)
├─ components/                  # sub-component RIÊNG tab (form section, bảng con…)
├─ hooks/                       # useCustomerRequestXxx — logic riêng tab
├─ store/                       # customer-request.store.js — state riêng tab
├─ services/                    # customer-request.service.js — callService op riêng tab
├─ constants/                   # danh mục/mask/label chỉ tab này dùng
└─ utils/                       # helper thuần riêng tab

Private mặc định: thứ gì một tab dùng → nằm trong folder tab. Đừng đẩy lên
src/ "cho tiện".

Không cần tạo sẵn cả 7 mục — tạo thư mục con ngay khi có file đầu tiên
(thư mục rỗng không có giá trị, Git cũng không track).

Tab không import tab: import … from '../notes/…' → ESLint error. Cần
dùng chung → nâng lên tầng shared (§5).

Registry là nơi duy nhất nối tab với màn hình: tabs/index.js import
./<tab>/index.jsx rồi map theo tab id. Tab id (proposalDraft) và tên folder
(proposal/) không bắt buộc trùng nhau — registry là chỗ map.

Test colocate: Xxx.test.js đặt cạnh file nguồn (vitest include phủ
src/**), không dùng thư mục __tests__/ riêng.

4. Bảng quyết định: "code mới của tôi đặt ở đâu?"

Tôi đang viết…

Đặt ở

Màn hình con của một tab 

src/app/tabs/<tab>/<Name>Tab.jsx + re-export ở index.jsx 

Sub-component chỉ tab này render 

src/app/tabs/<tab>/components/ 

Hook chỉ tab này dùng 

src/app/tabs/<tab>/hooks/ 

State/form data chỉ tab này có 

src/app/tabs/<tab>/store/<name>.store.js 

API call riêng của một tab 

src/app/tabs/<tab>/services/<name>.service.js (vẫn gọi callService) 

Danh mục/label/mask riêng tab 

src/app/tabs/<tab>/constants/ 

Component nghiệp vụ ≥2 tab dùng 

src/components/business/<kebab-name>/ 

Khung layout tái sử dụng (không nghiệp vụ) 

src/components/layout/ 

Nút/input/card generic 

src/components/ui/ 

Hook dùng chung mọi tab 

src/hooks/ 

State điều hướng / toàn cục (tab đang mở, toast, loading) 

src/store/ 

API dùng chung nhiều tab (vd getAmendDetail) 

src/services/ 

Config object toàn cục (tab, nhãn thông tin chung) 

src/constants/ 

Hàm thuần (format, validate) 

src/utils/ 

Field mới của BPM context 

src/context/bpm-context.schema.js (group lạ được giữ nguyên — có thể không cần sửa) 

5. Nâng code từ tab lên shared (rule of two)

Chỉ khi thứ đó thực sự có ≥2 tab dùng:

Move file thật (không copy, không để lại file re-export giả giữ tương thích).

Sửa import ở tất cả tab tiêu thụ → trỏ vào public API của tầng shared.

Nếu là component: bọc trong folder <kebab-name>/ + index.js expose API.

Nhãn/danh mục nghiệp vụ tách sang src/constants/ dạng config object.

// ✅ Đúng
import { GeneralInfoBar } from '@/components/business/general-info-bar';
import { Button } from '@/components/ui/Button.jsx';

// ❌ Sai — deep-import vào internal của shared component
import { resolveGeneralInfo } from '@/components/business/general-info-bar/general-info.resolve.js';

// ❌ Sai — tab mượn code tab khác
import { NoteList } from '../notes/components/NoteList.jsx';

Chiều phụ thuộc bị cấm (ESLint + gate G4 chặn):

Từ

Cấm import

src/components/** 

@/app/** (shared không được biết về màn hình/tab) 

src/app/tabs/<A>/** 

../<B>/**, @/app/tabs/** (tab không được biết về tab khác) 

6. Quy ước đặt tên

Đối tượng

Quy ước

Ví dụ

Folder tab 

kebab-case, danh từ ngắn 

customer-request/, proposal/, feedback/ 

Folder component shared 

kebab-case 

components/business/general-info-bar/ 

File component 

PascalCase .jsx 

GeneralInfoBar.jsx, CustomerRequestTab.jsx 

File logic 

kebab-case .js, hậu tố theo miền 

general-info.resolve.js, bpm-context.schema.js, amend.service.js, ui.store.js, context.factory.js 

Public API folder 

index.jsx (có component) / index.js (chỉ logic) 

tabs/overview/index.jsx 

Export 

export const Name = (…) => … (arrow); UI primitive không default export 

export const TabPlaceholder = … 

Hằng số 

Object.freeze, UPPER_SNAKE 

AMEND_TABS, CONSULT_STATUS_MAP 

Tab id 

camelCase, là khóa của AMEND_TABS 

proposalDraft, stakeholderFeedback 

JSDoc 

bắt buộc cho mọi export (thay prop-types) 

@param / @returns 

Comment 

tiếng Việt cho giải thích kiến trúc; JSDoc/API ngắn tiếng Anh 

— 

Text hiển thị cho user 

tiếng Việt 

Đề nghị của khách hàng 

Import style: dùng alias @/... (chuẩn chính, mọi file đang theo). Alias cấp
thư mục (@components, @store…) có sẵn nhưng không bắt buộc; không dùng
đường dẫn tương đối xuyên tầng (../../../components/...).

7. Cơ chế enforce (chạy được, không phải lời khuyên)

Lớp

Chỗ cấu hình

Bắt lỗi

ESLint no-restricted-imports (override cho src/app/tabs/*/**) 

.eslintrc.json 

tab import tab khác / deep-import ra ngoài folder 

ESLint no-restricted-imports (override cho src/components/**) 

.eslintrc.json 

shared component import ngược vào src/app 

Gate G4 — quét import vi phạm N8 

scripts/gate.mjs 

như trên, chạy trên toàn src/ 

Gate G4 — mọi folder con của tabs/ phải có index.jsx 

scripts/gate.mjs 

folder tab thiếu public API 

Gate G1 — build 

npm run build + npm run build:embed 

import sai đường dẫn làm vỡ bundle 

npm run lint            # G0 — bắt vi phạm cấu trúc ngay khi code
npm run build:embed     # G1 — bắt buộc (embed là môi trường thật)
npm run test            # G2 — vitest
npm run gate:story <ID> # G0→G5 + .ai/stories/<ID>/gates.json

8. Các quy trình hay gặp

8.1 Thêm một tab mới (3 việc — không sửa AmendScreen.jsx)

Khai báo entry trong AMEND_TABS — src/constants/tabs.config.js:
{ id, step, label, visible } (TAB_IDS/DEFAULT_TAB tự suy ra).

Tạo folder src/app/tabs/<tab-kebab>/ với index.jsx (re-export) +
<Name>Tab.jsx (lúc đầu có thể render TabPlaceholder).

Thêm 1 dòng vào registry src/app/tabs/index.js.

Tab đã khai báo nhưng chưa đăng ký → AmendScreen tự render TabPlaceholder
(không sập màn hình). Host chọn tab mở lần đầu qua context.ui.initialTab.

8.2 Thêm một component dùng chung

src/components/business/<kebab-name>/ → index.js re-export public API →
các tab import từ folder, không từ file bên trong. Nếu chỉ 1 tab dùng,
dừng lại và đặt trong tabs/<tab>/components/.

8.3 Gọi API

Mọi call đi qua callService(operation, params) (src/services/gateway.js) —
không import axios, không tự build URL (N1). Service dùng chung nhiều
tab → src/services/; service riêng tab → tabs/<tab>/services/.

8.4 Đọc/ghi state

State React-only → create() trong tabs/<tab>/store/ hoặc src/store/.
State mà code ngoài React (service, bootstrap) cần đọc/ghi → createStore()
vanilla + accessor (N4).

9. Checklist cho AI coding agent trước khi tạo file

[ ] File này thuộc một tab hay dùng chung? Nếu chưa chắc → mặc định private trong folder tab.

[ ] Đã tồn tại component/util nào làm việc tương tự ở src/components/, src/utils/, src/constants/ chưa? (search trước khi tạo)

[ ] Folder tab có index.jsx và mọi import từ ngoài đi qua nó?

[ ] Không có import từ src/components/** trỏ vào src/app/**?

[ ] Không có import chéo giữa hai folder tab?

[ ] Tên file/exports đúng bảng §6; export arrow + JSDoc; hằng số Object.freeze?

[ ] Alias mới (nếu cần) đã tạo thư mục thật + cập nhật cả vite.alias.js và jsconfig.json?

[ ] npm run lint pass (0 warning) và npm run build:embed pass?

