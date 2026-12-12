import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { DEFAULT_TAB, resolveTabId } from '@/constants/tabs.config.js';

/**
 * Store điều hướng toàn cục (không router) — quản lý tab đang mở.
 */
export const uiStore = createStore((set) => ({
  activeTab: DEFAULT_TAB,

  /**
   * Chuyển sang tab hợp lệ.
   *
   * @param {string} tabId
   */
  setActiveTab: (tabId) => set({ activeTab: resolveTabId(tabId) }),
}));

/**
 * Khởi tạo tab mở lần đầu từ context.ui.initialTab (gọi ở bootstrap).
 *
 * @param {unknown} initialTab
 * @returns {string}
 */
export const initActiveTab = (initialTab) => {
  const resolved = resolveTabId(initialTab);
  uiStore.setState({ activeTab: resolved });
  return resolved;
};

/**
 * Reset UI store khi unmount.
 *
 * @returns {void}
 */
export const resetUiStore = () => {
  uiStore.setState({ activeTab: DEFAULT_TAB });
};

/**
 * React hook đọc/ghi uiStore.
 *
 * @template T
 * @param {(state: { activeTab: string, setActiveTab: (tabId: string) => void }) => T} [selector]
 * @returns {T}
 */
export const useUiStore = (selector = (state) => state) => useStore(uiStore, selector);
