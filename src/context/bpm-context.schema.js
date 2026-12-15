import { TAB_IDS, DEFAULT_TAB } from '@/constants/tabs.config.js';

/**
 * Current BPM context schema version understood by this app.
 * The parent (onLoad.js) may send `version`; unknown versions are accepted
 * but logged, because normalization is additive (missing fields get defaults).
 */
export const CONTEXT_VERSION = 1;

/**
 * Tab ids of the single production screen — NGUỒN SỰ THẬT là object config
 * AMEND_TABS (src/constants/tabs.config.js). Schema chỉ re-export để validate
 * context.ui.initialTab; không khai báo danh sách tab ở bất kỳ nơi nào khác.
 */
export { TAB_IDS, DEFAULT_TAB };

/**
 * Logical transport endpoints → HTTP descriptors (LOCAL transport only).
 *
 * Every service call goes through src/services/gateway.js, which picks the
 * transport in this order:
 * - EMBED: the host binds context.services[<op>] (BPM service-binding
 *   functions, callback style) — no HTTP, no endpoint path involved.
 * - LOCAL + endpoint configured for <op> ({ path, method }): direct REST
 *   call to {api.baseUrl}{path} using the configured HTTP method.
 * - LOCAL without endpoint config: FALLBACK to the single BPM `gateway`
 *   endpoint, which dispatches every operation by `funcName`
 *   (POST { funcName, body }).
 * Components never see this difference.
 */
export const ENDPOINT_DEFAULTS = Object.freeze({
  /** Fallback BPM gateway: POST { funcName, body } */
  gateway: Object.freeze({ path: '/common/api/v1/bpm-gateway', method: 'POST' }),
});

/**
 * Error type thrown when a host-provided context fails validation.
 * Distinguishable by name so bootstrap can report it clearly to the host.
 */
export class BpmContextError extends Error {
  /**
   * @param {string} message
   * @param {string[]} [issues] - Field-path level issues.
   */
  constructor(message, issues = []) {
    super(message);
    this.name = 'BpmContextError';
    this.issues = issues;
  }
}

/**
 * @typedef {object} EndpointDescriptor
 * @property {string} path - URL path starting with '/'.
 * @property {string} method - Uppercased HTTP method (GET/POST/PUT/PATCH/DELETE).
 */

/**
 * @typedef {object} BpmContext
 * @property {number} version
 * @property {string} env - Free-form deployment label from the parent (dev/sit/uat/…), display only.
 * @property {{ baseUrl: string|null, timeoutMs: number|null, defaultHeaders: Record<string,string>, endpoints: Record<string,EndpointDescriptor> }} api
 *   timeoutMs: `null` (or omitted) → NO timeout is enforced on either transport.
 *   endpoints: logical operation name → { path, method }. Host may also pass a
 *   plain string path (shorthand for { path, method: 'POST' }); empty/null
 *   values are DROPPED so the gateway falls back to the `gateway` endpoint.
 * @property {{ userId: string|null, fullName: string|null, branchCode: string|null, roomCode: string|null, roles: string[] }} user
 * @property {{ appCode: string|null, channelId: string|null, locale: string, timezone: string }} system
 * @property {{ processInstanceId: string|null, taskOid: string|null, snapshotOid: string|null, stepName: string|null, businessId: string|null }} process
 * @property {Record<string, boolean>} featureFlags
 * @property {Record<string, BpmServiceFn>} services - Host-bound service operations (embed).
 * @property {{ initialTab: string }} ui - Screen preferences bound by the parent.
 * @property {string|null} logLevel - Optional log level override from the parent.
 */

/**
 * BPM service-binding function (host-native, callback style):
 *   fn({ params, load: (results) => …, error: (err) => … })
 * Wrapped into a Promise by src/services/gateway.js.
 * @typedef {(request: { params: object, load: (results: any) => void, error: (err: any) => void }) => void} BpmServiceFn
 */

/**
 * NOTE: there is NO `callbacks` group anymore. The app never calls handlers
 * back out to the BPM host — error and notification concerns are handled
 * entirely inside the app by the shared mechanisms:
 *   • ErrorBoundary (src/components/ErrorBoundary.jsx) — render errors,
 *   • ToastProvider + toast store (src/components/ToastProvider.jsx,
 *     src/store/toast.store.js) — user-facing notifications,
 *   • logger (src/utils/logger) — diagnostics.
 * A legacy `callbacks` object from an older host payload is DROPPED by the
 * normalizer (like `auth`) so mounting never breaks.
 */

/**
 * Deep-freeze a plain object tree (stops at primitives/functions).
 * @template T
 * @param {T} value
 * @returns {T}
 */
const deepFreeze = (value) => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
};

/**
 * Safe shallow clone of a plain object (ignores non-objects).
 * @param {*} value
 * @returns {object}
 */
const asObject = (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};

/**
 * @param {*} value
 * @param {string|null} [fallback]
 * @returns {string|null}
 */
const strOrNull = (value, fallback = null) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value);
};

/**
 * @param {*} value
 * @param {number} fallback
 * @returns {number}
 */
const positiveNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/**
 * Timeout in ms → positive number, or `null` when absent/0/invalid.
 * `null` is meaningful: it tells the gateway NOT to enforce any timeout
 * (host bindings may legitimately take longer than any fixed budget).
 * @param {*} value
 * @returns {number|null}
 */
const timeoutOrNull = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** HTTP methods accepted in an endpoint descriptor. */
const ALLOWED_METHODS = Object.freeze(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Normalize one `api.endpoints.<name>` entry into { path, method } — or
 * `null` when the entry means "not configured" (empty string / null /
 * undefined), which makes the gateway FALL BACK to the `gateway` endpoint.
 *
 * Accepted shapes (host-friendly):
 *   { path: '/x', method: 'post' }  → { path: '/x', method: 'POST' }
 *   { path: '/x' }                  → { path: '/x', method: 'POST' }
 *   '/x' (legacy string)            → { path: '/x', method: 'POST' }
 *   '' | null | undefined           → null (dropped → gateway fallback)
 *
 * @param {string} name - Logical endpoint name (for issue messages).
 * @param {*} value - Raw entry from the host context.
 * @param {string[]} issues - Issue collector (mutated on invalid input).
 * @returns {{ path: string, method: string }|null}
 */
const normalizeEndpoint = (name, value, issues) => {
  if (value === '' || value === null || value === undefined) return null;

  let path = null;
  let method = 'POST';

  if (typeof value === 'string') {
    path = value;
  } else if (typeof value === 'object' && !Array.isArray(value)) {
    path = value.path;
    if (value.method !== undefined && value.method !== null && value.method !== '') {
      if (typeof value.method !== 'string' ||
          !ALLOWED_METHODS.includes(value.method.trim().toUpperCase())) {
        issues.push(`api.endpoints.${name}.method: must be one of ${ALLOWED_METHODS.join('/')}`);
        return null;
      }
      method = value.method.trim().toUpperCase();
    }
  } else {
    issues.push(`api.endpoints.${name}: must be a { path, method } object or a path string`);
    return null;
  }

  if (typeof path !== 'string' || !path.startsWith('/')) {
    issues.push(`api.endpoints.${name}.path: must be a path string starting with "/"`);
    return null;
  }

  return { path: path.trim().replace(/\/+$/, '') || '/', method };
};

/**
 * Validate + normalize a raw host-provided context into the canonical shape.
 * Unknown extra fields are preserved (forward compatible), known fields are
 * type-coerced with defaults. Throws BpmContextError listing every invalid
 * field path so the BPM host developer gets an actionable message.
 *
 * @param {unknown} raw - Context object from parent (mountApp options.context).
 * @returns {BpmContext} Frozen, normalized context.
 */
export const normalizeBpmContext = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BpmContextError(
      'BPM context must be a plain object (got ' +
        (Array.isArray(raw) ? 'array' : typeof raw) +
        '). See docs for the schema.'
    );
  }

  const issues = [];

  const api = asObject(raw.api);
  const user = asObject(raw.user);
  const system = asObject(raw.system);
  const processInfo = asObject(raw.process);
  const featureFlags = asObject(raw.featureFlags);

  // --- env (free-form deployment label: dev/sit/uat/… — display/logging) --
  const env = strOrNull(raw.env, null);

  // --- api.baseUrl -----------------------------------------------------
  let baseUrl = null;
  if (api.baseUrl !== undefined && api.baseUrl !== null && api.baseUrl !== '') {
    if (typeof api.baseUrl !== 'string') {
      issues.push('api.baseUrl: must be a string');
    } else {
      baseUrl = api.baseUrl.trim().replace(/\/+$/, '');
    }
  }

  // --- api.endpoints (per-environment { path, method } remapping) --------
  // Defaults keep the app usable (gateway fallback); host entries override
  // per operation. Empty/null entries are DROPPED → that operation falls
  // back to the `gateway` endpoint in src/services/gateway.js.
  const endpoints = Object.entries({ ...ENDPOINT_DEFAULTS }).reduce((acc, [name, def]) => {
    const normalized = normalizeEndpoint(name, def, issues);
    if (normalized) acc[name] = normalized;
    return acc;
  }, {});
  const rawEndpoints = asObject(api.endpoints);
  Object.entries(rawEndpoints).forEach(([name, value]) => {
    const normalized = normalizeEndpoint(name, value, issues);
    if (normalized) endpoints[name] = normalized;
  });

  // --- roles -----------------------------------------------------------
  let roles = [];
  if (user.roles !== undefined && user.roles !== null) {
    if (!Array.isArray(user.roles) || user.roles.some((r) => typeof r !== 'string')) {
      issues.push('user.roles: must be an array of strings');
    } else {
      roles = [...user.roles];
    }
  }

  // --- ui.initialTab -----------------------------------------------------
  const ui = asObject(raw.ui);
  const initialTab =
    typeof ui.initialTab === 'string' && TAB_IDS.includes(ui.initialTab)
      ? ui.initialTab
      : DEFAULT_TAB;

  // --- logLevel (optional runtime override from the parent) --------------
  const logLevel = strOrNull(raw.logLevel, null);

  // --- services (host-bound BPM service bindings, embed transport) ------
  // Unknown operation names are kept (forward compatible); values MUST be
  // functions in the BPM callback shape: fn({ params, load, error }).
  const rawServices = asObject(raw.services);
  const services = {};
  Object.entries(rawServices).forEach(([name, fn]) => {
    if (fn === null || fn === undefined) return;
    if (typeof fn !== 'function') {
      issues.push(`services.${name}: must be a function ({ params, load, error }) => void`);
      return;
    }
    services[name] = fn;
  });

  if (issues.length > 0) {
    throw new BpmContextError(
      `Invalid BPM context (${issues.length} issue${issues.length > 1 ? 's' : ''}): ${issues.join('; ')}`,
      issues
    );
  }

  // Unknown TOP-LEVEL groups (e.g. host-specific `bpm`) are preserved
  // as-is so services can read host-native payloads straight from context.
  // 'auth' and 'callbacks' stay in this list but are DROPPED: hosts may
  // still send them, but the app has no auth logic and no host-callback
  // bridge — errors/notifications are handled internally (ErrorBoundary,
  // ToastProvider, logger).
  const KNOWN_KEYS = new Set([
    'version', 'env', 'api', 'auth', 'user', 'system', 'process',
    'featureFlags', 'callbacks', 'services', 'ui', 'logLevel',
  ]);
  const extraTopLevel = Object.fromEntries(
    Object.entries(raw).filter(([key]) => !KNOWN_KEYS.has(key))
  );

  const normalized = {
    ...extraTopLevel,

    version: positiveNumber(raw.version, CONTEXT_VERSION),
    env: env ? env.toLowerCase() : null,
    logLevel,
    ui: { initialTab },

    api: {
      baseUrl,
      // null → no timeout check in the gateway (host binding decides).
      timeoutMs: timeoutOrNull(api.timeoutMs),
      defaultHeaders: asObject(api.defaultHeaders),
      // Logical name → { path, method }; host overrides win, the gateway
      // default keeps every operation callable via funcName dispatch.
      endpoints,
    },

    user: {
      userId: strOrNull(user.userId, null),
      fullName: strOrNull(user.fullName, null),
      branchCode: strOrNull(user.branchCode, null),
      roomCode: strOrNull(user.roomCode, null),
      roles,
    },

    system: {
      appCode: strOrNull(system.appCode, null),
      channelId: strOrNull(system.channelId, null),
      locale: strOrNull(system.locale, 'vi'),
      timezone: strOrNull(system.timezone, 'Asia/Ho_Chi_Minh'),
    },

    process: {
      processInstanceId: strOrNull(processInfo.processInstanceId, null),
      taskOid: strOrNull(processInfo.taskOid, null),
      snapshotOid: strOrNull(processInfo.snapshotOid, null),
      stepName: strOrNull(processInfo.stepName, null),
      businessId: strOrNull(processInfo.businessId, null),
    },

    featureFlags: Object.entries(featureFlags).reduce((acc, [key, value]) => {
      acc[key] = Boolean(value);
      return acc;
    }, {}),

    // Empty in dev (→ HTTP transport); populated by the parent in embed
    // (→ BPM service-binding transport). Same component API either way.
    services,
  };

  return deepFreeze(normalized);
};

/**
 * Resolve the display identity from a normalized context.
 *
 * This is NOT authentication — the app never logs in, stores a token, or
 * decides access. It is only a read helper that maps "who is the current
 * user" out of data the host already bound, with one precedence rule used
 * consistently by every consumer:
 *   host-native `context.bpm.system.*` (verbatim CoachView payload) wins,
 *   normalized `context.user.*` is the fallback.
 *
 * @param {BpmContext} context
 * @returns {{ userId: string|null, fullName: string|null, branchCode: string|null, roomCode: string|null, roles: string[] }}
 */
export const resolveUserIdentity = (context) => {
  const bpmSystem = context.bpm?.system ?? {};
  return {
    userId: bpmSystem.user_id ?? context.user.userId,
    fullName: bpmSystem.user_fullName ?? context.user.fullName,
    branchCode: context.user.branchCode,
    roomCode: context.user.roomCode,
    roles: context.user.roles,
  };
};

/**
 * Serialize a context for logging/UI display: drops functions (service
 * bindings are not serializable).
 * @param {BpmContext|null} context
 * @returns {object|null}
 */
export const contextForDisplay = (context) => {
  if (!context) return null;
  return JSON.parse(
    JSON.stringify(context, (key, value) => (typeof value === 'function' ? '[Function]' : value))
  );
};
