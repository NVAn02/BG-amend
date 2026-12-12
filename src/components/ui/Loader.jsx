/**
 * Spinner tải dữ liệu inline (dùng bên trong từng tab con, không chặn tab khác).
 *
 * @param {{ message?: string, className?: string }} props
 * @returns {JSX.Element}
 */
export const Loader = ({ message = 'Đang tải dữ liệu…', className = '' }) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex items-center justify-center gap-2 py-6 text-sm text-slate-600 ${className}`.trim()}
  >
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
    <span>{message}</span>
  </div>
);
