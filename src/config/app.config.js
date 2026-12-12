import { deepFreeze, deepMerge } from '@/utils/validators.js';
import { APP_VERSION, BUILD_MODE } from '@/config/env.js';

const DEFAULT_APP_CONFIG = Object.freeze({
  version: APP_VERSION,
  buildMode: BUILD_MODE,
  env: 'dev',
  locale: 'vi',
  logLevel: 'WARN',
  featureFlags: Object.freeze({}),
});

let currentConfig = DEFAULT_APP_CONFIG;

/**
 * Khởi tạo snapshot cấu hình ứng dụng: defaults ⊕ context ⊕ overrides.
 *
 * @param {Record<string, unknown>} [context]
 * @param {Record<string, unknown>} [overrides]
 * @returns {Readonly<Record<string, unknown>>}
 */
export const initAppConfig = (context = {}, overrides = {}) => {
  const fromContext = {
    env: context?.env ?? DEFAULT_APP_CONFIG.env,
    locale: context?.system?.locale ?? DEFAULT_APP_CONFIG.locale,
    logLevel: context?.logLevel ?? DEFAULT_APP_CONFIG.logLevel,
    featureFlags: context?.featureFlags ?? {},
  };

  const merged = deepMerge(deepMerge(DEFAULT_APP_CONFIG, fromContext), overrides);
  currentConfig = deepFreeze(merged);
  return currentConfig;
};

/**
 * Đọc snapshot cấu hình hiện tại.
 *
 * @returns {Readonly<Record<string, unknown>>}
 */
export const getAppConfig = () => currentConfig;

/**
 * Reset cấu hình về mặc định khi unmount.
 *
 * @returns {void}
 */
export const resetAppConfig = () => {
  currentConfig = DEFAULT_APP_CONFIG;
};
