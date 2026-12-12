/**
 * Fixture BPM Context dành riêng cho môi trường LOCAL (npm run dev / npm run build).
 * Đọc biến từ .env.local qua import.meta.env.
 */

/**
 * Tạo fixture context mặc định cho LOCAL development.
 *
 * @returns {Record<string, unknown>}
 */
export const createDevContext = () => {
  const envVars = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const rawTimeout = envVars.VITE_API_TIMEOUT_MS;
  const parsedTimeout = rawTimeout !== undefined && rawTimeout !== '' ? Number(rawTimeout) : 30000;

  return {
    version: 1,
    env: envVars.VITE_ENV || 'dev',
    api: {
      baseUrl: envVars.VITE_API_BASE_URL || '/bas/api',
      timeoutMs: Number.isFinite(parsedTimeout) ? parsedTimeout : 30000,
      defaultHeaders: {},
      endpoints: {
        gateway: { path: '/gateway', method: 'POST' },
      },
    },
    user: {
      userId: 'dev.rm01',
      fullName: 'Nguyễn Văn An (Local Dev)',
      branchCode: '001',
      roomCode: 'KHDN-01',
      roles: ['RM', 'AMEND_MAKER'],
    },
    system: {
      appCode: 'BG_AMEND',
      channelId: 'BPM_LOCAL',
      locale: 'vi',
      timezone: 'Asia/Ho_Chi_Minh',
    },
    process: {
      processInstanceId: 'PI-LOCAL-2026-0001',
      taskOid: 'TASK-LOCAL-001',
      snapshotOid: 'SNAP-LOCAL-V2',
      stepName: 'Khởi tạo đề nghị tu chỉnh',
      businessId: 'BG-2026-000889',
    },
    ui: {
      initialTab: envVars.VITE_INITIAL_TAB || 'overview',
    },
    amend: {
      createdAt: '13/12/2026 09:30',
      bpmId: 'BPM-BG-2026-000889',
      branchCode: '001 - CN Sở Giao Dịch',
      cifNo: '1029384756',
      branchConsultStatus: 'IN_PROGRESS',
      hqConsultStatus: 'PENDING',
      seniorHqStatus: 'NOT_REQUIRED',
      requestTypes: ['EXTEND_EXPIRY', 'INCREASE_AMOUNT'],
    },
    services: {},
    featureFlags: {},
    logLevel: envVars.VITE_LOG_LEVEL || 'DEBUG',
  };
};
