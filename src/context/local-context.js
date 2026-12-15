/**
 * Dev fixture context — used ONLY by the standalone dev entry (src/main.jsx)
 * so `npm run dev` works without a BPM parent.
 *
 * In embed/production the real context comes from the parent page:
 *   window.BgAmendApp.mount(el, { context: {...} })
 *
 * NOTE: there is no `callbacks` group — the app never calls back out to the
 * host. Errors go to ErrorBoundary/logger, notifications to ToastProvider
 * (src/components/ErrorBoundary.jsx, src/components/ToastProvider.jsx).
 *
 * Override any field locally via .env.local (see README) without touching
 * this file, by editing the values below or setting VITE_DEV_* variables.
 */
export const createLocalContext = () => ({
  version: 1,

  // Free-form deployment label (display only) — LOCAL build.
  env: import.meta.env.VITE_APP_ENV || 'local',

  // Screen preferences: which tab opens first (id trong AMEND_TABS —
  // src/constants/tabs.config.js).
  ui: { initialTab: 'overview' },

  api: {
    // Local dev: direct service URL from .env.local (VITE_API_BASE_URL);
    // falls back to the '/bas' Vite proxy path when that is not set
    // (the proxy injects Basic auth — the app itself has no auth logic).
    baseUrl:
      import.meta.env.VITE_DEV_API_BASE_URL ||
      import.meta.env.VITE_API_BASE_URL,
    timeoutMs: 30000,
    defaultHeaders: {},
    // Logical endpoints — each entry is { path, method } (or the legacy
    // string shorthand '/path' ≡ POST). Resolution in src/services/gateway.js:
    //   • operation configured  → direct REST call with its method + path;
    //   • operation ''/omitted  → FALLBACK to the `gateway` endpoint with
    //     body { funcName: <operation>, body: params }.
    // The host remaps per environment without a rebuild, e.g.:
    //   endpoints: { gateway: { path: '/custom/bpm-gateway', method: 'POST' } }
    endpoints: {
      // Fallback BPM gateway (dispatch by funcName) — schema default,
      // khai báo tường minh ở đây để dev dễ sửa.
      gateway: {
        path: '/common/api/v1/bpm-gateway',
        method: 'POST',
      },
      // Endpoint theo operation (vd 'getAmendDetail') do từng story form
      // đăng ký; thiếu → gateway rơi qua fallback ở trên.
    },
  },

  user: {
    userId: 'HUNGND14',
    fullName: 'Nguyễn Đức Hùng',
    branchCode: '681',
    roomCode: '68198',
    roles: [
      'CL_CT_HO_VW',
      'LC_BR_TF_CK',
      'CL_CT_BR_MK',
      'CL_CA_BR_CK',
      'CL_CA_BR_MK',
      'LC_BR_AP',
    ],
  },

  system: {
    appCode: 'BG-AMEND',
    channelId: 'A497_BPM',
    locale: 'vi',
    timezone: 'Asia/Ho_Chi_Minh',
  },

  process: {
    processInstanceId: null,
    taskOid: null,
    snapshotOid: null,
    stepName: null,
    businessId: null,
  },

  // ── amend: thông tin chung của hồ sơ sửa đổi (GeneralInfoBar đọc group
  // này; host bind lúc mount / push qua updateContext). Group lạ được
  // normalizer giữ nguyên nên schema không cần khai báo field.
  amend: {
    createdAt: '2025-05-05T15:03:20',
    bpmId: '681IMP25204654294',
    branchCode: '010698',
    cifNo: '681IMP25204654294',
    // CONSULTED | PENDING | NONE (xem CONSULT_STATUS_MAP)
    branchConsultStatus: 'CONSULTED',
    hqConsultStatus: 'PENDING',
    seniorHqStatus: 'NONE',
    // Các loại yêu cầu đang áp dụng (mã trong REQUEST_TYPE_OPTIONS)
    requestTypes: ['EDIT_PROPOSAL', 'SUPPLEMENT_AFTER_PROPOSAL', 'SUPPLEMENT_AFTER_APPROVAL'],
  },

  // Host-native payload group — mirrors what onLoad.js binds verbatim from
  // CoachView in embed mode (identity resolution prefers bpm.system.*).
  bpm: {
    system: {
      user_id: 'HUNGND14',
      user_fullName: 'Nguyễn Đức Hùng',
    },
  },

  featureFlags: {
    darkMode: false,
  },

  // DEV transport marker: NO service bindings → the gateway uses HTTP
  // (configured endpoint, else the `gateway` fallback). In embed, onLoad.js
  // puts the real BPM functions here (this.context.options.<op>.bind(...))
  // — bindings always win, so endpoint config never affects embed.
  services: {},
});
