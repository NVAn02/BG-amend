import { dismissToast, useToastItems } from '@/store/toast.store.js';

const TOAST_STYLES = Object.freeze({
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  error: 'border-red-200 bg-red-50 text-red-900',
});

/**
 * Viewport toast nội bộ mount 1 lần ở gốc App.jsx (z-9999, trên GlobalLoading).
 *
 * @param {{ children: import('react').ReactNode }} props
 * @returns {JSX.Element}
 */
export const ToastProvider = ({ children }) => {
  const items = useToastItems();

  return (
    <>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-4 z-[9999] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm shadow-md ${TOAST_STYLES[item.type] || TOAST_STYLES.info}`}
          >
            <span className="leading-snug">{item.message}</span>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => dismissToast(item.id)}
              className="ml-2 text-xs opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </>
  );
};
