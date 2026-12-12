bpm-gtee-amend-v2

Deployment model: app chạy trong IFRAME do BPM Coach nhúng vào.
Document của app là riêng nên không cần bất kỳ lớp cách ly CSS/portal nào
với trang cha: một Tailwind config duy nhất (có preflight), antd dùng prefix
mặc định .ant-, style tự inject vào document của chính app.

React 18 + Vite 5 app nhúng IBM BPM Coach. Không RPC, không postMessage,
không router, không auth, không callback về host. Toàn bộ thông tin môi
trường — user, API endpoint, process instance, service bindings
— được parent (onLoad.js) bind vào app qua một biến context duy nhất
tại thời điểm mount. Context chỉ mang dữ liệu + service binding; mọi xử lý
lỗi/thông báo là cơ chế chung bên trong app (ErrorBoundary, ToastProvider).

App không có logic xác thực nào: LOCAL không cần (Vite dev proxy tự inject
Basic auth), EMBED chạy trong BPM session đã đăng nhập — host transport tự xử lý auth.

Kiến trúc tổng quan

┌─ NGUỒN CONTEXT — context.factory.js (1 điểm quyết định, 2 môi trường) ─┐
│  EMBED build: parent BUỘC bind context lúc mount (thiếu → throw)        │
│  LOCAL build: tự build fixture context từ .env.local                    │
└──────────────┬──────────────────────────────────────────────────────────┘
               │
   ┌─ BPM Coach page (onLoad.js) ────────────────────────────┐
   │  context = { env, api, user, system, process,           │
   │              ui, services, … }   (chỉ data + binding)   │
   │  window.BgAmendApp.mount(el, { context })               │
   └──────────────┬──────────────────────────────────────────┘
                   │ same-window, không postMessage
                   ▼
┌─ bg-amend-app.js (IIFE, ~527KB — có antd) ─────────────────┐
│  bootstrap.mountApp                                        │
│   1. resolveBpmContext → setBpmContext (validate + freeze) │
│   2. initAppConfig   ← defaults ⊕ context ⊕ overrides      │
│   3. ui.store ← context.ui.initialTab (tab mở lần đầu)     │
│   4. React root — 1 MÀN HÌNH DUY NHẤT (AmendScreen),       │
│      tab từ config object AMEND_TABS, không router         │
│                                                            │
│  App shell (cơ chế chung, mọi mount):                       │
│   • ErrorBoundary  (root + per-tab) — lỗi render, log nội bộ│
│   • AntdProvider — antd v5: theme token + locale vi         │
│     (iframe nên không cần cách ly style/portal)             │
│   • ToastProvider + toast.store — notify nội bộ, dùng được │
│     cả ngoài React (services/stores gọi toast.error(…))     │
│   • GlobalLoading + loading.store — overlay ref-count      │
│                                                            │
│  services/gateway.js: callService(op, params)              │
│   1. EMBED: context.services[op] (host binding, callback)  │
│   2. LOCAL + config endpoint: REST {path, method} trực tiếp│
│   3. LOCAL không config: fallback POST …endpoints.gateway  │
└────────────────────────────────────────────────────────────┘

2 môi trường build — DUY NHẤT

Định nghĩa: src/config/env.js (__EMBED_BUILD__ do
Vite define nạp lúc build).



LOCAL

EMBED

Lệnh 

npm run dev / npm run build 

npm run build:embed 

Entry 

src/main.jsx 

src/embed.jsx 

Context 

fixture src/context/dev-context.js 

parent bind, thiếu là throw 

Transport service 

HTTP: endpoint { path, method } cấu hình theo op, thiếu → fallback gateway (funcName) 

host binding (context.services) — luôn ưu tiên, không liên quan endpoints 

Output 

dist/v{version}/ (hash) 

dist-embed/ 3 file không hash 

Không còn .env.dev/.env.sit/.env.uat/…: dev/sit/uat/production là
dữ liệu runtime trong context (context.env chỉ là nhãn hiển thị,
context.api.baseUrl trỏ gateway thật). Một embed bundle dùng chung mọi
môi trường BPM.

Mô hình UI: 1 màn hình — tab config động (bỏ react-router-dom)

Prod chỉ có MỘT màn hình — component cha src/app/AmendScreen.jsx
chứa toàn bộ logic hiển thị; màn hình con của từng tab do dev thành viên triển khai:

┌ AmendScreen (component cha) ──────────────────────────────────┐
│ • Thanh tab: render từ object config AMEND_TABS (động)        │
│   [1 Tổng quan][2 Đề nghị của khách hàng][3 Dự thảo Tờ trình] │
│   [4 Ý kiến các bên liên quan][6 Ghi chú]                     │
│ • GeneralInfoBar — THÔNG TIN CHUNG của app, hiển thị dưới     │
│   tab, có mặt ở MỌI tab (BPM ID, CIF, trạng thái tư vấn…)     │
│ • Panel tab đang mở: TAB_COMPONENTS[activeTab]                │
│   (registry src/app/tabs/index.js — dev đăng ký tab con)      │
└───────────────────────────────────────────────────────────────┘

#

Tab (id)

Folder màn hình con (mỗi tab = 1 folder)

1 

overview — Tổng quan 

src/app/tabs/overview/ 

2 

customerRequest — Đề nghị của khách hàng 

src/app/tabs/customer-request/ 

3 

proposalDraft — Dự thảo Tờ trình đề xuất 

src/app/tabs/proposal/ 

4 

stakeholderFeedback — Ý kiến của các bên liên quan 

src/app/tabs/feedback/ 

6 

notes — Ghi chú 

src/app/tabs/notes/ 

Tên tab / thứ tự / ẩn-hiện config động bằng object
src/constants/tabs.config.js
(AMEND_TABS: id, step, label, visible). TAB_IDS + DEFAULT_TAB
suy ra từ object — không khai báo tay ở nơi khác.

Thêm tab = 3 việc: khai báo trong AMEND_TABS → tạo folder tab
src/app/tabs/<tab-kebab>/ (public API là index.jsx) → đăng ký vào
registry src/app/tabs/index.js. Không sửa AmendScreen. Tab chưa
đăng ký → TabPlaceholder (an toàn).

Tổ chức code theo folder (chi tiết .ai/conventions.md N8):
code riêng của tab (sub-component/hook/store/service/constants) nằm trong
folder tab, chỉ index.jsx được import từ ngoài; cấm tab import tab khác;
thứ dùng chung ≥2 tab nâng lên src/components/ (ui / layout / business),
src/hooks|store|services|constants/. src/components/** cấm import src/app/**.
Enforce bằng eslint no-restricted-imports + gate G4.

Tab đang xem = useUiStore.activeTab; tab khởi tạo = context.ui.initialTab
(parent chọn; giá trị lạ → fallback overview).

GeneralInfoBar (src/components/business/general-info-bar/)
là component dùng chung cho mọi tab (tầng shared, không nằm trong tab nào),
đọc group context.amend (host bind lúc mount / push qua updateContext);
nhãn + danh mục trạng thái là config
(src/constants/general-info.config.js).

react-router-dom đã gỡ khỏi dependencies → vendor bundle giảm ~85KB.

BPM Context schema

Định nghĩa + validate: src/context/bpm-context.schema.js

{
  version: 1,
  env: 'dev',                       // nhãn tự do, chỉ hiển thị/log

  api: {
    baseUrl: 'https://…/api',       // LOCAL transport dùng
    timeoutMs: 30000,               // BỎ QUA / 0 / null → KHÔNG check timeout
    defaultHeaders: {},
    endpoints: {},                  // remap theo op, vd
                                    // { getAmendDetail: { path: '/amend/detail', method: 'GET' } }
                                    // (string '/v2/gw' ≡ POST; ''/thiếu → fallback gateway)
  },

  user:    { userId, fullName, branchCode, roomCode, roles[] },

  system:  { appCode, channelId, locale: 'vi', timezone },

  process: { processInstanceId, taskOid, snapshotOid, stepName, businessId },

  ui:      { initialTab: 'overview' },        // tab mở lần đầu (id trong AMEND_TABS)

  amend: {                                    // ★ thông tin chung (GeneralInfoBar)
    createdAt, bpmId, branchCode, cifNo,      //   + branchConsultStatus /
  },                                          //   hqConsultStatus / seniorHqStatus /
                                              //   requestTypes[] — group lạ được giữ

  services: {                                 // ★ EMBED transport
    getAmendDetail: (req) => …,               //   req = { params, load, error }
  },                                          //   = this.context.options.<op>.bind(...)

  featureFlags: {},
  logLevel: 'WARN',                           // optional

  bpm: { system: { user_id, user_fullName, … } }          // optional: payload
}                                                         // gốc từ CoachView

Không có callbacks: app không gọi handler vòng ra host. Lỗi và thông báo
xử lý bằng cơ chế chung bên trong (ErrorBoundary / ToastProvider / logger);
callbacks trong payload host cũ bị normalizer bỏ qua (như auth).

Validate fail-fast, thông báo liệt kê đường dẫn field lỗi:
api.baseUrl string · api.endpoints.* { path /…, method GET/POST/PUT/PATCH/DELETE }
(hoặc string path) · services.* function ·
user.roles mảng string. Group lạ (bpm,…) được giữ nguyên
(forward-compatible); resolveUserIdentity() ưu tiên bpm.system.user_id
cho danh tính hiển thị. Context sau normalize bị deep-freeze — mọi thay đổi
phải qua updateBpmContext() (re-validate).

Service gateway — 1 API, 3 nhánh transport

src/services/gateway.js: component/store chỉ gọi
callService('<operation>', params) — service theo domain do từng story thêm.
Thứ tự ưu tiên:

EMBED: context.services[op] tồn tại → gọi đúng shape BPM
fn({ params, load, error }), gateway bọc Promise. Binding luôn thắng,
nên embed không bị ảnh hưởng bởi cấu hình endpoints.

LOCAL + có config endpoint (api.endpoints[op] = { path, method }):
call REST trực tiếp {api.baseUrl}{path} với method cấu hình —
GET/DELETE gửi params qua query string, POST/PUT/PATCH gửi JSON body
(KHÔNG bọc funcName).

LOCAL + không config endpoint (thiếu key hoặc ''): fallback qua
gateway BPM duy nhất — POST {api.baseUrl}{api.endpoints.gateway.path}
body { funcName, body }.

Timeout là TUỲ CHỌN: chỉ khi api.timeoutMs là số > 0 gateway mới bật
watchdog. Host không gửi (hoặc gửi 0/null) → call chạy không giới hạn, bên
transport tự quyết định khi nào request quá chậm.

Cả 2 trả cùng envelope { response: { status, data, totalPages, … } } —
service normalize một lần, dùng chung cho mọi transport (không qua wrapper
{ success, data, error } trung gian: envelope đã là hợp đồng cố định của
BPM gateway, bọc thêm chỉ tạo tầng lỗi thứ hai).

API mount (embed)

<script src="…/bg-amend-vendor.js"></script>   <!-- TRƯỚC, cache dài hạn -->
<script src="…/bg-amend-app.js"></script>
<link rel="stylesheet" href="…/bg-amend-app.css" />
<script>
require([], function () {
  window.BgAmendApp.mount(el, { context: buildBpmContext(this.context) });
});
</script>

API

Mô tả

mount(el, { context, … }) 

Mount; context bắt buộc trong embed; mount mới tự unmount instance cũ 

unmount() 

Gỡ app, xóa context, reset stores (toast + loading cũng được dọn) 

updateContext(partial) 

Merge partial (host push user/process mới…) — re-validate, áp dụng ngay 

loading.start(msg) → done() / loading.run(msg, asyncFn) 

Bật/ẩn overlay loading toàn cục từ host (xem §2.1 docs/onLoad) 

getContext() / isMounted() / version 

Đọc trạng thái 

Ant Design v5

antd + @ant-design/icons (CSS-in-JS — không import file .css/.less nào
của antd). Vì app chạy trong iframe, cấu hình chỉ còn đúng 2 thứ, tất cả nằm
trong src/components/AntdProvider.jsx:

<ConfigProvider locale={viVN} theme={antdThemeConfig}>
  <AntdApp component={false}>{children}</AntdApp>
</ConfigProvider>

File

Vai trò

src/config/antd.config.js 

Theme token ánh xạ sang bảng màu Tailwind (primary #2563eb = primary-600) → antd và Tailwind là MỘT hệ thống design 

src/components/AntdProvider.jsx 

ConfigProvider (locale vi + theme) và AntdApp 

Dùng App.useApp(), không dùng static: message/notification/Modal
gọi tĩnh sẽ KHÔNG ăn theme + locale đã cấu hình.

const { message } = App.useApp();
message.success('Đã gửi hồ sơ');

Prefix mặc định .ant- — không cần prefixCls riêng vì document của
iframe không chứa antd của trang Coach.

Không cần cấu hình portal — Modal/Select/Tooltip portal ra body của
iframe là đúng; getPopupContainer/getContainer không còn lý do tồn tại.

Icon phải import trực tiếp từng file — barrel @ant-design/icons kéo theo
~800 icon SVG (không tree-shake được):

// ✅ đúng
import ReloadOutlined from '@ant-design/icons/es/icons/ReloadOutlined';
// ❌ sai: +~200KB raw vào mỗi release
import { ReloadOutlined } from '@ant-design/icons';

Locale phải import bản ESM — antd/es/locale/vi_VN, không phải
antd/locale/vi_VN (bản gốc package là shim CJS, kéo theo cả lib/ và không
tree-shake được).

react-dom (bare) nằm trong vendor externals vì antd/rc-util import nó cho
portal — nếu không, app bundle chứa bản react-dom thứ hai (hai reconciler →
invalid hook calls).

Tailwind — MỘT config duy nhất

tailwind.config.js dùng chung cho cả SPA và embed (qua postcss.config.js):
preflight BẬT, không có important: '.bg-amend-scope'. Trước đây embed có
config + stylesheet riêng (tailwind.embed.config.js, src/embed.css, class
.bg-amend-scope mà bootstrap thêm vào mount element) chỉ để bảo vệ style của
trang Coach — iframe đã làm việc đó tốt hơn, nên toàn bộ lớp đó đã được gỡ.

Kích thước bundle (vendor split)

File

raw

gzip

Nội dung

Tần suất upload

bg-amend-vendor.js 

~199KB 

~67KB 

react, react-dom(+client), jsx-runtime, zustand(+vanilla), axios 

chỉ khi bump dependency 

bg-amend-app.js 

~528KB 

~171KB 

app logic + antd (tree-shaken theo component dùng) 

mỗi release 

bg-amend-app.css 

~17KB 

~4KB 

Tailwind (preflight + utilities; antd không đóng góp CSS file) 

mỗi release 

Thiếu vendor → app throw ReferenceError: BgAmendVendor is not defined
(fail-fast). SPA build giữ 1 bundle (cache theo hash).

Lưu ý đánh đổi: đưa antd vào app bundle (thay vì vendor) giữ được
tree-shaking nhưng làm file upload mỗi release tăng ~29KB → ~527KB
(gzip ~171KB). Nếu muốn giữ app bundle nhẹ, chuyển antd sang
VENDOR_EXTERNALS + src/vendor.js — đổi lại vendor sẽ mang toàn bộ
antd (~1.2MB raw) và mỗi lần thêm component không cần re-upload vendor.
SPA build LOCAL không dùng vendor split nên nhận nguyên 725KB (gzip 237KB).

Scripts

npm run dev          # LOCAL SPA (port 3000, proxy /bas → bpm-dev)
npm run build        # LOCAL SPA → dist/v{version}/
npm run build:embed  # EMBED → build:vendor + app (dist-embed/, không hash)
npm run build:vendor # chỉ vendor bundle
npm run lint         # ESLint, --max-warnings 0

Kiểm thử nhanh không cần BPM

npm run build:embed

npx serve . tại thư mục project

Mở <http://localhost:3000/apps/embed-test.html> — fixture giả lập parent:
mount với ui.initialTab: 'overview' + group amend (thông tin chung) +
binding getAmendDetail callback style; bấm chuyển tab render từ config
AMEND_TABS; Push user update / Invalid context / Cycle ×3 như thật.

Harness tự động: apps/_verify.html (chạy bằng headless Chrome) — kiểm
tra tab strip config động, GeneralInfoBar, chuyển tab, updateContext,
endpoint/timeout/services validate, mount/unmount leak guard.

Cơ chế chung: ErrorBoundary, Toast & Global Loading

Ba lớp hạ tầng UI mount một lần trong src/App.jsx — áp dụng
mọi môi trường (LOCAL/EMBED), không phụ thuộc host. Mẫu thiết kế chung:
state + logic ở vanilla Zustand store (dùng được ngoài React), component
chỉ là lớp render mỏng:

Cơ chế

File

Dùng ở đâu

ErrorBoundary 

src/components/ErrorBoundary.jsx 

Root (App) + per-tab (AmendScreen, resetKey = tabId — một tab crash không kéo sập tab khác, tự hồi phục khi chuyển tab). Lỗi được log qua logger nội bộ + hiển thị ErrorPanel, không bridge ra host. 

ToastProvider 

src/components/ToastProvider.jsx 

Mount viewport toast ở gốc; useToast() trong React. 

toast store 

src/store/toast.store.js 

Vanilla Zustand — code ngoài React (gateway, stores) gọi toast.error(…) / pushToast(…) trực tiếp. Toast tự hết hạn, tối đa 5 cái, unmount là dọn sạch. 

GlobalLoading 

src/components/GlobalLoading.jsx 

Overlay spinner toàn cục (blocking operation) — mount 1 lần ở gốc; z-9998 (dưới toast z-9999). 

loading store 

src/store/loading.store.js 

Ref-count (nhiều operation đồng thời, ẩn khi về 0) + chống nhấp nháy (delayMs 250ms, minVisibleMs 300ms) + watchdog (maxDurationMs 60s — operation quên done() không treo UI vĩnh viễn). 

import { useToast } from '@/store/toast.store.js';   // trong React
import { toast } from '@/store/toast.store.js';      // ngoài React

const t = useToast();
t.error('Không tải được danh sách hồ sơ');
toast.success('Đã làm mới danh sách');

import { startLoading, withLoading } from '@/store/loading.store.js';

const done = startLoading('Đang gửi hồ sơ…');   // mọi nơi (React hoặc không)
done();                                          // idempotent, stop đúng lượt

await withLoading('Đang tải…', () => callService('getAmendDetail', p)); // auto-clear

Phân tầng loading: overlay toàn cục chỉ dùng cho operation cross-cutting/
blocking. Loading của từng tab con do chính màn hình tab quản lý
(state riêng + <Loader/> inline) — một tab reload không chặn các tab khác.

Fixture embed còn có nút Host: global loading 3s minh họa host điều khiển
overlay qua BgAmendApp.loading.start(…).

Cấu trúc thư mục

Bản đầy đủ + quy ước đặt file/đặt tên cho dev và AI agent:
docs/project-structure.md — đọc trước khi tạo
file mới. Sơ đồ dưới đây chỉ là tóm tắt.

src/
  context/     # ★ BPM context: schema+validate, vanilla store, factory, fixture
  config/      # env.js (LOCAL|EMBED) + app.config.js (snapshot merge)
  constants/   # ★ tabs.config.js (AMEND_TABS) + general-info.config.js
  services/    # gateway.js (transport: binding/axios) + service DÙNG CHUNG
               #   (op riêng tab → đặt trong tabs/<tab>/services/)
  store/       # zustand stores TOÀN CỤC: app, ui (activeTab), toast, loading
               #   (state riêng tab → tabs/<tab>/store/)
  app/         # ★ AmendScreen.jsx (component cha)
    tabs/      #   index.js (registry) + MỖI TAB MỘT FOLDER kebab-case:
               #   overview/ customer-request/ proposal/ feedback/ notes/
               #   → index.jsx (public API) + components/ hooks/ store/
               #     services/ constants/ utils/ (private của tab)
  components/  # TẦNG DÙNG CHUNG (cấm import src/app):
               #   ui/ primitives · layout/ (TabPlaceholder…)
               #   business/ (general-info-bar/ — GeneralInfoBar mọi tab)
               #   + ErrorBoundary, ToastProvider, GlobalLoading, AntdProvider
  utils/       # logger, validators…
  bootstrap.jsx embed.jsx main.jsx vendor.js

