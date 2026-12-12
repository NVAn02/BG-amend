import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { logger } from '@/utils/logger/index.js';

const DELAY_MS = 250;
const MIN_VISIBLE_MS = 300;
const MAX_DURATION_MS = 60000;

let tokenSeq = 0;
let delayTimer = null;
let hideTimer = null;
let visibleSince = 0;

/** @type {Map<string, { message: string, watchdog: ReturnType<typeof setTimeout> }>} */
const activeOps = new Map();

/**
 * Vanilla Zustand store cho GlobalLoading overlay:
 * - Ref-count nhiều operation đồng thời (ẩn khi về 0)
 * - Chống nhấp nháy (delayMs 250ms, minVisibleMs 300ms)
 * - Watchdog 60s tránh operation quên gọi done() treo UI vĩnh viễn
 */
export const loadingStore = createStore(() => ({
  activeCount: 0,
  visible: false,
  message: '',
}));

const clearDelayTimer = () => {
  if (delayTimer) {
    clearTimeout(delayTimer);
    delayTimer = null;
  }
};

const clearHideTimer = () => {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
};

const getLatestMessage = () => {
  let latest = '';
  activeOps.forEach((op) => {
    if (op.message) {
      latest = op.message;
    }
  });
  return latest || 'Đang xử lý…';
};

const stopOperation = (tokenId) => {
  const op = activeOps.get(tokenId);
  if (!op) {
    return;
  }

  clearTimeout(op.watchdog);
  activeOps.delete(tokenId);

  const count = activeOps.size;
  if (count > 0) {
    loadingStore.setState({
      activeCount: count,
      message: getLatestMessage(),
    });
    return;
  }

  // Về 0 operation
  clearDelayTimer();
  const { visible } = loadingStore.getState();

  if (!visible) {
    loadingStore.setState({ activeCount: 0, visible: false, message: '' });
    return;
  }

  const elapsed = Date.now() - visibleSince;
  const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

  if (remaining === 0) {
    visibleSince = 0;
    loadingStore.setState({ activeCount: 0, visible: false, message: '' });
    return;
  }

  loadingStore.setState({ activeCount: 0 });
  clearHideTimer();
  hideTimer = setTimeout(() => {
    hideTimer = null;
    if (activeOps.size === 0) {
      visibleSince = 0;
      loadingStore.setState({ activeCount: 0, visible: false, message: '' });
    }
  }, remaining);
};

/**
 * Bắt đầu 1 operation loading toàn cục. Trả về hàm done() idempotent.
 *
 * @param {string} [message]
 * @param {{ delayMs?: number, maxDurationMs?: number }} [options]
 * @returns {() => void}
 */
export const startLoading = (message = 'Đang xử lý…', options = {}) => {
  const tokenId = `load_${Date.now()}_${++tokenSeq}`;
  const delayMs = typeof options.delayMs === 'number' ? options.delayMs : DELAY_MS;
  const maxDurationMs =
    typeof options.maxDurationMs === 'number' ? options.maxDurationMs : MAX_DURATION_MS;

  clearHideTimer();

  const watchdog = setTimeout(() => {
    logger.warn(`GlobalLoading watchdog tự động kết thúc operation quá ${maxDurationMs}ms`, {
      tokenId,
      message,
    });
    stopOperation(tokenId);
  }, maxDurationMs);

  activeOps.set(tokenId, { message: String(message ?? ''), watchdog });

  const count = activeOps.size;
  const { visible } = loadingStore.getState();

  loadingStore.setState({
    activeCount: count,
    message: getLatestMessage(),
  });

  if (!visible && !delayTimer) {
    if (delayMs <= 0) {
      visibleSince = Date.now();
      loadingStore.setState({ visible: true });
    } else {
      delayTimer = setTimeout(() => {
        delayTimer = null;
        if (activeOps.size > 0) {
          visibleSince = Date.now();
          loadingStore.setState({ visible: true });
        }
      }, delayMs);
    }
  }

  let finished = false;
  return () => {
    if (finished) {
      return;
    }
    finished = true;
    stopOperation(tokenId);
  };
};

/**
 * Bọc một hàm async với GlobalLoading, luôn tự động clear trong finally.
 *
 * @template T
 * @param {string} message
 * @param {() => Promise<T>} asyncFn
 * @returns {Promise<T>}
 */
export const withLoading = async (message, asyncFn) => {
  const done = startLoading(message);
  try {
    return await asyncFn();
  } finally {
    done();
  }
};

/**
 * Dọn sạch mọi operation và timer loading khi unmount.
 *
 * @returns {void}
 */
export const resetLoading = () => {
  clearDelayTimer();
  clearHideTimer();
  activeOps.forEach((op) => clearTimeout(op.watchdog));
  activeOps.clear();
  visibleSince = 0;
  loadingStore.setState({ activeCount: 0, visible: false, message: '' });
};

/**
 * React hook đọc trạng thái GlobalLoading.
 *
 * @returns {{ activeCount: number, visible: boolean, message: string }}
 */
export const useLoadingState = () => useStore(loadingStore, (state) => state);
