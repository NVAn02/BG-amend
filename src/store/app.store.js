import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/**
 * Store trạng thái vòng đời ứng dụng (mounted / initialized).
 */
export const appStore = createStore(() => ({
  mounted: false,
  initialized: false,
}));

/**
 * Đánh dấu trạng thái mount/init từ bootstrap.
 *
 * @param {{ mounted?: boolean, initialized?: boolean }} partial
 * @returns {void}
 */
export const setAppLifecycle = (partial) => {
  appStore.setState(partial);
};

/**
 * Reset trạng thái app khi unmount.
 *
 * @returns {void}
 */
export const resetAppStore = () => {
  appStore.setState({ mounted: false, initialized: false });
};

/**
 * React hook đọc trạng thái vòng đời app.
 *
 * @template T
 * @param {(state: { mounted: boolean, initialized: boolean }) => T} [selector]
 * @returns {T}
 */
export const useAppStore = (selector = (state) => state) => useStore(appStore, selector);
