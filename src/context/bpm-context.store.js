import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { createLogger } from '@/utils/logger/index.js';
import {
  normalizeBpmContext,
  BpmContextError,
} from './bpm-context.schema.js';

const log = createLogger('BpmContext');

/**
 * BPM Context store — the single source of truth for everything the parent
 * (IBM BPM Coach / onLoad.js) binds into the app at mount time.
 *
 * Why a *vanilla* Zustand store instead of a React-only `create()`:
 * - Services (src/services/gateway.js) are plain modules outside React and
 *   must read the context SYNCHRONOUSLY on every call:
 *     `useBpmContextStore.getState().context`
 * - React components subscribe to slices through the `useBpmContext()` hook.
 * - The store survives router remounts and is explicitly reset on unmount,
 *   so repeated Coach load/unload cycles never see stale context.
 *
 * Lifecycle:
 *   mountApp(el, { context }) → setBpmContext(raw)  [validate + freeze]
 *   parent updates data       → updateBpmContext({ user: … })
 *   unmountApp()              → resetBpmContext()
 *
 * NOTE: there is no `auth` group anymore — LOCAL needs no auth (Vite proxy
 * injects credentials) and EMBED runs inside the authenticated BPM session,
 * so the host transport carries identity by itself.
 */

/** @type {import('./bpm-context.schema.js').BpmContext|null} */
const EMPTY = { context: null, mountedAt: null };

export const bpmContextStore = createStore((set, get) => ({
  /** @type {import('./bpm-context.schema.js').BpmContext|null} */
  context: null,

  /** Epoch ms when the context was last (re)set — useful for debugging. */
  mountedAt: null,

  /**
   * Validate, normalize and install a raw host context.
   * @param {unknown} raw
   * @returns {import('./bpm-context.schema.js').BpmContext} the frozen context
   * @throws {BpmContextError} when the raw context is invalid
   */
  setContext: (raw) => {
    const context = normalizeBpmContext(raw);
    set({ context, mountedAt: Date.now() });
    log.info('BPM context installed', {
      env: context.env,
      apiBaseUrl: context.api.baseUrl,
      userId: context.user.userId,
      processInstanceId: context.process.processInstanceId,
    });
    return context;
  },

  /**
   * Merge a partial update into the current context (e.g. the parent pushes
   * refreshed user/process data). Re-validated + re-frozen via the normalizer.
   * @param {object} partial - Deep-partial over top-level groups.
   * @returns {import('./bpm-context.schema.js').BpmContext}
   */
  updateContext: (partial) => {
    const current = get().context;
    if (!current) {
      throw new BpmContextError('updateContext() called before a context was set');
    }
    const merged = {
      ...current,
      ...partial,
      api: { ...current.api, ...(partial.api || {}) },
      user: { ...current.user, ...(partial.user || {}) },
      system: { ...current.system, ...(partial.system || {}) },
      process: { ...current.process, ...(partial.process || {}) },
      featureFlags: { ...current.featureFlags, ...(partial.featureFlags || {}) },
      services: { ...current.services, ...(partial.services || {}) },
      // Group nghiệp vụ 'amend' (thông tin chung hồ sơ — GeneralInfoBar):
      // merge sâu để host push từng field mà không mất các field còn lại.
      amend: { ...(current.amend || {}), ...(partial.amend || {}) },
    };
    return get().setContext(merged);
  },

  /** Clear the context (called on unmount). */
  resetContext: () => {
    set(EMPTY);
    log.debug('BPM context reset');
  },
}));

// ---------------------------------------------------------------------------
// Framework-free accessors (for services / non-React modules)
// ---------------------------------------------------------------------------

/**
 * Get the current normalized context, or null when the app is not mounted.
 * @returns {import('./bpm-context.schema.js').BpmContext|null}
 */
export const getBpmContext = () => bpmContextStore.getState().context;

/**
 * Get the current context or throw — use inside services that must never
 * run before mount (a programming error if this throws).
 * @returns {import('./bpm-context.schema.js').BpmContext}
 */
export const requireBpmContext = () => {
  const context = getBpmContext();
  if (!context) {
    throw new BpmContextError(
      'BPM context is not set — services must only be called after mountApp(el, { context })'
    );
  }
  return context;
};

/** @returns {boolean} */
export const hasBpmContext = () => getBpmContext() !== null;

/**
 * Resolve a logical service endpoint (e.g. 'getListTask') to its normalized
 * { path, method } descriptor THROUGH THE CONTEXT — the single way services
 * obtain URLs. Defaults come from ENDPOINT_DEFAULTS; the host remaps per
 * environment via context.api.endpoints without a rebuild.
 *
 * NOTE: services normally go through src/services/gateway.js (which also
 * handles the gateway fallback); use this only when the raw descriptor is
 * needed (e.g. building a display URL).
 *
 * @param {string} name - Logical endpoint name.
 * @returns {{ path: string, method: string }} Endpoint descriptor.
 * @throws {Error} when the name is unknown to the context.
 */
export const apiEndpoint = (name) => {
  const context = requireBpmContext();
  const endpoint = context.api.endpoints[name];
  if (!endpoint) {
    throw new Error(
      `Unknown API endpoint "${name}" — available: ${Object.keys(context.api.endpoints).join(', ')}`
    );
  }
  return endpoint;
};

/**
 * Install/replace the context (validation + normalization inside).
 * @param {unknown} raw
 */
export const setBpmContext = (raw) => bpmContextStore.getState().setContext(raw);

/**
 * Merge a partial context update (e.g. parent pushes refreshed user data).
 * @param {object} partial
 */
export const updateBpmContext = (partial) =>
  bpmContextStore.getState().updateContext(partial);

/** Clear the context. */
export const resetBpmContext = () => bpmContextStore.getState().resetContext();

// NOTE: there is no host-callback bridge anymore. Errors and notifications
// are handled entirely inside the app by the shared mechanisms:
//   • ErrorBoundary  — src/components/ErrorBoundary.jsx
//   • ToastProvider  — src/components/ToastProvider.jsx + src/store/toast.store.js
//   • logger         — src/utils/logger

// ---------------------------------------------------------------------------
// React binding
// ---------------------------------------------------------------------------

/**
 * React hook to read the BPM context.
 *
 * Without a selector it returns the current context object (or null).
 * With a selector it receives the FULL store state ({ context, mountedAt, … }).
 *
 * @template T
 * @param {(state: { context: import('./bpm-context.schema.js').BpmContext|null, mountedAt: number|null }) => T} [selector]
 * @returns {T | import('./bpm-context.schema.js').BpmContext | null}
 * @example
 * const context   = useBpmContext();                              // whole context
 * const userName  = useBpmContext((s) => s.context?.user.fullName); // slice
 * const mountedAt = useBpmContext((s) => s.mountedAt);             // meta
 */
export const useBpmContext = (selector) =>
  useStore(bpmContextStore, selector || ((state) => state.context));
