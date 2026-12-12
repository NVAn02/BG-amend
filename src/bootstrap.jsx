import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App.jsx';
import { resolveBpmContext } from '@/context/context.factory.js';
import {
  getBpmContext,
  resetBpmContext,
  setBpmContext,
  updateBpmContext,
} from '@/context/bpm-context.store.js';
import { initAppConfig, resetAppConfig } from '@/config/app.config.js';
import { initActiveTab, resetUiStore } from '@/store/ui.store.js';
import { resetAppStore, setAppLifecycle } from '@/store/app.store.js';
import { clearToasts } from '@/store/toast.store.js';
import { resetLoading } from '@/store/loading.store.js';
import { logger, setLogLevel } from '@/utils/logger/index.js';

/** @type {import('react-dom/client').Root | null} */
let activeRoot = null;
/** @type {HTMLElement | null} */
let activeContainer = null;

/**
 * Gỡ bỏ instance đang mount, dọn sạch context và toàn bộ store (toast, loading, ui, app).
 *
 * @returns {void}
 */
export const unmountApp = () => {
  if (activeRoot) {
    activeRoot.unmount();
    activeRoot = null;
  }
  activeContainer = null;

  clearToasts();
  resetLoading();
  resetUiStore();
  resetAppStore();
  resetAppConfig();
  resetBpmContext();
};

/**
 * Trình tự mount chuẩn:
 * 1. resolveBpmContext -> setBpmContext (validate + freeze)
 * 2. initAppConfig <- defaults ⊕ context ⊕ overrides + setLogLevel
 * 3. ui.store <- context.ui.initialTab
 * 4. Mount React root
 *
 * Nếu đã có instance đang mount thì tự unmount instance cũ trước (chống leak).
 *
 * @param {HTMLElement | null} el
 * @param {{ context?: Record<string, unknown>, configOverrides?: Record<string, unknown> }} [options]
 * @returns {Readonly<Record<string, unknown>>}
 */
export const mountApp = (el, options = {}) => {
  if (!el || !(el instanceof HTMLElement)) {
    throw new Error('mountApp: mount element phải là HTMLElement hợp lệ');
  }

  // Validate context trước khi unmount hoặc thay đổi trạng thái hiện tại
  const rawContext = resolveBpmContext(options.context);

  if (activeRoot) {
    logger.debug('mountApp: tự động unmount instance cũ trước khi mount mới');
    unmountApp();
  }

  const normalizedContext = setBpmContext(rawContext);
  initAppConfig(normalizedContext, options.configOverrides);
  setLogLevel(normalizedContext.logLevel);
  initActiveTab(normalizedContext.ui?.initialTab);

  activeContainer = el;
  activeRoot = createRoot(el);
  activeRoot.render(
    <StrictMode>
      <App />
    </StrictMode>
  );

  setAppLifecycle({ mounted: true, initialized: true });
  logger.info('mountApp: đã mount thành công', {
    env: normalizedContext.env,
    initialTab: normalizedContext.ui?.initialTab,
  });

  return normalizedContext;
};

/**
 * Host push partial context mới (user/process/amend...) -> re-validate & áp dụng ngay.
 *
 * @param {Record<string, unknown>} partial
 * @returns {Readonly<Record<string, unknown>>}
 */
export const updateContext = (partial) => {
  const updated = updateBpmContext(partial);
  initAppConfig(updated);
  setLogLevel(updated.logLevel);
  return updated;
};

/**
 * Kiểm tra app hiện có đang mount không.
 *
 * @returns {boolean}
 */
export const isMounted = () => Boolean(activeRoot && activeContainer);

/**
 * Đọc BPM Context hiện tại.
 *
 * @returns {Readonly<Record<string, unknown>> | null}
 */
export const getContext = () => getBpmContext();
