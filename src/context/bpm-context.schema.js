import { DEFAULT_TAB, resolveTabId } from '@/constants/tabs.config.js';
import { deepFreeze, isPlainObject } from '@/utils/validators.js';

const ALLOWED_HTTP_METHODS = Object.freeze(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const IGNORED_LEGACY_KEYS = Object.freeze(['callbacks', 'auth']);

const DEFAULT_API = Object.freeze({
  baseUrl: '',
  timeoutMs: null,
  defaultHeaders: Object.freeze({}),
  endpoints: Object.freeze({}),
});

const DEFAULT_USER = Object.freeze({
  userId: '',
  fullName: '',
  branchCode: '',
  roomCode: '',
  roles: Object.freeze([]),
});

const DEFAULT_SYSTEM = Object.freeze({
  appCode: 'BG_AMEND',
  channelId: 'BPM',
  locale: 'vi',
  timezone: 'Asia/Ho_Chi_Minh',
});

const DEFAULT_PROCESS = Object.freeze({
  processInstanceId: '',
  taskOid: '',
  snapshotOid: '',
  stepName: '',
  businessId: '',
});

const DEFAULT_UI = Object.freeze({
  initialTab: DEFAULT_TAB,
});

/**
 * Chuẩn hóa một entry trong api.endpoints.
 * String '/path' -> { path: '/path', method: 'POST' }.
 * String rỗng '' -> { path: '', method: 'POST' } (fallback gateway).
 *
 * @param {string} key
 * @param {unknown} entry
 * @param {string[]} errors
 * @returns {{ path: string, method: string } | null}
 */
const normalizeEndpointEntry = (key, entry, errors) => {
  const fieldPath = `api.endpoints.${key}`;

  if (typeof entry === 'string') {
    const trimmed = entry.trim();
    if (trimmed !== '' && !trimmed.startsWith('/')) {
      errors.push(`${fieldPath}: path phải bắt đầu bằng '/' hoặc chuỗi rỗng`);
      return null;
    }
    return { path: trimmed, method: 'POST' };
  }

  if (!isPlainObject(entry)) {
    errors.push(`${fieldPath}: phải là string path hoặc object { path, method }`);
    return null;
  }

  const rawPath = entry.path;
  if (typeof rawPath !== 'string') {
    errors.push(`${fieldPath}.path: phải là string`);
    return null;
  }

  const trimmedPath = rawPath.trim();
  if (trimmedPath !== '' && !trimmedPath.startsWith('/')) {
    errors.push(`${fieldPath}.path: phải bắt đầu bằng '/' hoặc chuỗi rỗng`);
    return null;
  }

  const rawMethod = entry.method === undefined ? 'POST' : entry.method;
  const method = typeof rawMethod === 'string' ? rawMethod.toUpperCase() : '';
  if (!ALLOWED_HTTP_METHODS.includes(method)) {
    errors.push(`${fieldPath}.method: phải thuộc ${ALLOWED_HTTP_METHODS.join('|')}`);
    return null;
  }

  return { path: trimmedPath, method };
};

/**
 * Validate fail-fast và chuẩn hóa BPM context từ host hoặc fixture dev.
 * Các field lạ ở top-level (bpm, amend, ...) được giữ nguyên (forward-compatible);
 * các field legacy (callbacks, auth) bị bỏ qua.
 * Kết quả trả về được deep-freeze.
 *
 * @param {unknown} raw
 * @returns {Readonly<Record<string, unknown>>}
 */
export const validateAndNormalizeBpmContext = (raw) => {
  if (!isPlainObject(raw)) {
    throw new Error('BPM Context không hợp lệ: context phải là plain object');
  }

  const errors = [];

  // 1. api
  const rawApi = raw.api === undefined ? {} : raw.api;
  const normalizedEndpoints = {};
  let normalizedTimeout = null;
  let normalizedBaseUrl = '';
  let normalizedHeaders = {};

  if (!isPlainObject(rawApi)) {
    errors.push('api: phải là object');
  } else {
    if (rawApi.baseUrl !== undefined && typeof rawApi.baseUrl !== 'string') {
      errors.push('api.baseUrl: phải là string');
    } else if (typeof rawApi.baseUrl === 'string') {
      normalizedBaseUrl = rawApi.baseUrl.trim().replace(/\/+$/, '');
    }

    if (rawApi.timeoutMs !== undefined && rawApi.timeoutMs !== null) {
      if (
        typeof rawApi.timeoutMs !== 'number' ||
        Number.isNaN(rawApi.timeoutMs) ||
        !Number.isFinite(rawApi.timeoutMs) ||
        rawApi.timeoutMs < 0
      ) {
        errors.push('api.timeoutMs: phải là số >= 0 hoặc null/undefined');
      } else {
        normalizedTimeout = rawApi.timeoutMs > 0 ? rawApi.timeoutMs : null;
      }
    }

    if (rawApi.defaultHeaders !== undefined) {
      if (!isPlainObject(rawApi.defaultHeaders)) {
        errors.push('api.defaultHeaders: phải là object');
      } else {
        normalizedHeaders = { ...rawApi.defaultHeaders };
      }
    }

    if (rawApi.endpoints !== undefined) {
      if (!isPlainObject(rawApi.endpoints)) {
        errors.push('api.endpoints: phải là object');
      } else {
        Object.keys(rawApi.endpoints).forEach((opName) => {
          const normalized = normalizeEndpointEntry(opName, rawApi.endpoints[opName], errors);
          if (normalized) {
            normalizedEndpoints[opName] = normalized;
          }
        });
      }
    }
  }

  // 2. user
  const rawUser = raw.user === undefined ? {} : raw.user;
  let normalizedRoles = [];
  if (!isPlainObject(rawUser)) {
    errors.push('user: phải là object');
  } else if (rawUser.roles !== undefined) {
    if (!Array.isArray(rawUser.roles) || !rawUser.roles.every((r) => typeof r === 'string')) {
      errors.push('user.roles: phải là mảng string');
    } else {
      normalizedRoles = [...rawUser.roles];
    }
  }

  // 3. system
  const rawSystem = raw.system === undefined ? {} : raw.system;
  if (!isPlainObject(rawSystem)) {
    errors.push('system: phải là object');
  }

  // 4. process
  const rawProcess = raw.process === undefined ? {} : raw.process;
  if (!isPlainObject(rawProcess)) {
    errors.push('process: phải là object');
  }

  // 5. ui
  const rawUi = raw.ui === undefined ? {} : raw.ui;
  if (!isPlainObject(rawUi)) {
    errors.push('ui: phải là object');
  }

  // 6. services
  const rawServices = raw.services === undefined ? {} : raw.services;
  const normalizedServices = {};
  if (!isPlainObject(rawServices)) {
    errors.push('services: phải là object');
  } else {
    Object.keys(rawServices).forEach((opName) => {
      const fn = rawServices[opName];
      if (typeof fn !== 'function') {
        errors.push(`services.${opName}: phải là function`);
      } else {
        normalizedServices[opName] = fn;
      }
    });
  }

  // 7. featureFlags
  const rawFlags = raw.featureFlags === undefined ? {} : raw.featureFlags;
  if (!isPlainObject(rawFlags)) {
    errors.push('featureFlags: phải là object');
  }

  if (errors.length > 0) {
    throw new Error(`BPM Context không hợp lệ:\n- ${errors.join('\n- ')}`);
  }

  // Giữ nguyên các group lạ ở top-level (bpm, amend, ...), bỏ qua legacy keys (callbacks, auth)
  const extraGroups = {};
  const knownKeys = new Set([
    'version',
    'env',
    'api',
    'user',
    'system',
    'process',
    'ui',
    'services',
    'featureFlags',
    'logLevel',
    ...IGNORED_LEGACY_KEYS,
  ]);

  Object.keys(raw).forEach((key) => {
    if (!knownKeys.has(key)) {
      extraGroups[key] = raw[key];
    }
  });

  const normalized = {
    version: typeof raw.version === 'number' ? raw.version : 1,
    env: typeof raw.env === 'string' && raw.env.trim() ? raw.env.trim() : 'dev',
    api: {
      ...DEFAULT_API,
      baseUrl: normalizedBaseUrl,
      timeoutMs: normalizedTimeout,
      defaultHeaders: normalizedHeaders,
      endpoints: normalizedEndpoints,
    },
    user: {
      ...DEFAULT_USER,
      ...(isPlainObject(rawUser) ? rawUser : {}),
      roles: normalizedRoles,
    },
    system: {
      ...DEFAULT_SYSTEM,
      ...(isPlainObject(rawSystem) ? rawSystem : {}),
    },
    process: {
      ...DEFAULT_PROCESS,
      ...(isPlainObject(rawProcess) ? rawProcess : {}),
    },
    ui: {
      ...DEFAULT_UI,
      ...(isPlainObject(rawUi) ? rawUi : {}),
      initialTab: resolveTabId(isPlainObject(rawUi) ? rawUi.initialTab : DEFAULT_TAB),
    },
    services: normalizedServices,
    featureFlags: { ...(isPlainObject(rawFlags) ? rawFlags : {}) },
    logLevel: typeof raw.logLevel === 'string' ? raw.logLevel.toUpperCase() : 'WARN',
    ...extraGroups,
  };

  return deepFreeze(normalized);
};

/**
 * Ưu tiên bpm.system.user_id / user_fullName (payload gốc từ CoachView)
 * trước khi fallback sang context.user.
 *
 * @param {Record<string, unknown> | null | undefined} context
 * @returns {{ userId: string, fullName: string, branchCode: string }}
 */
export const resolveUserIdentity = (context) => {
  const bpmSystem = context?.bpm?.system;
  const user = context?.user;

  return {
    userId: String(bpmSystem?.user_id || user?.userId || ''),
    fullName: String(bpmSystem?.user_fullName || user?.fullName || ''),
    branchCode: String(bpmSystem?.branch_code || user?.branchCode || ''),
  };
};
