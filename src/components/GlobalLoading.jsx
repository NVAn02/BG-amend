import { useLoadingState } from '@/store/loading.store.js';

/**
 * Overlay spinner toàn cục cho các operation blocking (z-9998, dưới toast z-9999).
 *
 * @returns {JSX.Element | null}
 */
export const GlobalLoading = () => {
  const { visible, message } = useLoadingState();

  if (!visible) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-label={message || 'Đang xử lý'}
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/35 backdrop-blur-[1px]"
    >
      <div className="flex items-center gap-3 rounded-lg bg-white px-5 py-3.5 shadow-xl">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
        <span className="text-sm font-medium text-slate-800">{message || 'Đang xử lý…'}</span>
      </div>
    </div>
  );
};
