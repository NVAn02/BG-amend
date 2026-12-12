import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { validateAndNormalizeBpmContext } from '@/context/bpm-context.schema.js';
import { deepMerge, isPlainObject } from '@/utils/validators.js';

/**
 * Vanilla Zustand store giữ BPM Context hiện tại.
 * Code ngoài React (gateway, bootstrap) đọc trực tiếp qua getBpmContext().
 */
export const bpmContextStore = createStore(() => ({
  context: null,
}));

/**
 * Thiết lập BPM Context sau khi validate + deep-freeze.
 *
 * @param {unknown} rawContext
 * @returns {Readonly<Record<string, unknown>>}
 */
export const setBpmContext = (rawContext) => {
  const normalized = validateAndNormalizeBpmContext(rawContext);
  bpmContextStore.setState({ context: normalized });
  return normalized;
};

/**
 * Merge partial context từ host, re-validate và áp dụng ngay lập tức.
 *
 * @param {Record<string, unknown>} partial
 * @returns {Readonly<Record<string, unknown>>}
 */
export const updateBpmContext = (partial) => {
  if (!isPlainObject(partial)) {
    throw new Error('updateBpmContext: partial phải là plain object');
  }
  const current = bpmContextStore.getState().context;
  if (!current) {
    throw new Error('updateBpmContext: app chưa được mount hoặc chưa có context');
  }
  const merged = deepMerge(current, partial);
  const normalized = validateAndNormalizeBpmContext(merged);
  bpmContextStore.setState({ context: normalized });
  return normalized;
};

/**
 * Đọc BPM Context hiện tại (dùng được ngoài React).
 *
 * @returns {Readonly<Record<string, unknown>> | null}
 */
export const getBpmContext = () => bpmContextStore.getState().context;

/**
 * Xóa context khi unmount.
 *
 * @returns {void}
 */
export const resetBpmContext = () => {
  bpmContextStore.setState({ context: null });
};

/**
 * React hook đăng ký lắng nghe BPM Context.
 *
 * @template T
 * @param {(state: { context: Readonly<Record<string, unknown>> | null }) => T} [selector]
 * @returns {T}
 */
export const useBpmContext = (selector = (state) => state.context) =>
  useStore(bpmContextStore, selector);
