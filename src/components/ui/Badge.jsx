const TONE_CLASSES = Object.freeze({
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
});

/**
 * Nhãn trạng thái nhỏ gọn (badge) primitive.
 *
 * @param {{
 *   children: import('react').ReactNode,
 *   tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger',
 *   className?: string
 * }} props
 * @returns {JSX.Element}
 */
export const Badge = ({ children, tone = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone] || TONE_CLASSES.neutral} ${className}`.trim()}
  >
    {children}
  </span>
);
