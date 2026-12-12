import { useMemo } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

const MAX_TOASTS = 5;
const DEFAULT_DURATION_MS = 4000;

let seq = 0;
/** @type {Map<string, ReturnType<typeof setTimeout>>} */
const expiryTimers = new Map();

/**
 * Vanilla Zustand store cho hệ thống thông báo nội bộ.
 * Dùng được cả trong React (useToast) và ngoài React (toast.error / pushToast).
 */
export const toastStore = createStore(() => ({
  items: [],
}));

const clearTimer = (id) => {
  const timer = expiryTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    expiryTimers.delete(id);
  }
};

/**
 * Đóng một toast theo id.
 *
 * @param {string} id
 * @returns {void}
 */
export const dismissToast = (id) => {
  clearTimer(id);
  toastStore.setState((state) => ({
    items: state.items.filter((item) => item.id !== id),
  }));
};

/**
 * Thêm một toast mới; tự động giới hạn tối đa 5 toast và tự hết hạn.
 *
 * @param {{ type?: 'info' | 'success' | 'warning' | 'error', message: string, durationMs?: number }} payload
 * @returns {string}
 */
export const pushToast = ({ type = 'info', message, durationMs = DEFAULT_DURATION_MS }) => {
  const id = `toast_${Date.now()}_${++seq}`;
  const entry = {
    id,
    type,
    message: String(message ?? ''),
    createdAt: Date.now(),
  };

  toastStore.setState((state) => {
    const next = [...state.items, entry];
    while (next.length > MAX_TOASTS) {
      const removed = next.shift();
      if (removed) {
        clearTimer(removed.id);
      }
    }
    return { items: next };
  });

  if (typeof durationMs === 'number' && durationMs > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, durationMs);
    expiryTimers.set(id, timer);
  }

  return id;
};

/**
 * Xóa sạch toàn bộ toast và hủy mọi timer (gọi khi unmount).
 *
 * @returns {void}
 */
export const clearToasts = () => {
  expiryTimers.forEach((timer) => clearTimeout(timer));
  expiryTimers.clear();
  toastStore.setState({ items: [] });
};

/**
 * Shorthand API dùng được ngoài React (services, stores, bootstrap).
 */
export const toast = Object.freeze({
  /** @param {string} message @param {number} [durationMs] */
  info: (message, durationMs) => pushToast({ type: 'info', message, durationMs }),
  /** @param {string} message @param {number} [durationMs] */
  success: (message, durationMs) => pushToast({ type: 'success', message, durationMs }),
  /** @param {string} message @param {number} [durationMs] */
  warning: (message, durationMs) => pushToast({ type: 'warning', message, durationMs }),
  /** @param {string} message @param {number} [durationMs] */
  error: (message, durationMs) => pushToast({ type: 'error', message, durationMs }),
  dismiss: dismissToast,
  clear: clearToasts,
});

/**
 * React hook truy cập danh sách toast hiện tại.
 *
 * @returns {Array<{ id: string, type: string, message: string, createdAt: number }>}
 */
export const useToastItems = () => useStore(toastStore, (state) => state.items);

/**
 * React hook dùng trong component để bắn thông báo toast.
 *
 * @returns {typeof toast}
 */
export const useToast = () => useMemo(() => toast, []);
