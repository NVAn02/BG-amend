const VARIANT_CLASSES = Object.freeze({
  primary: 'bg-primary-600 text-white hover:bg-primary-700 border-transparent',
  secondary: 'bg-white text-slate-700 hover:bg-slate-50 border-slate-300',
  danger: 'bg-red-600 text-white hover:bg-red-700 border-transparent',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 border-transparent',
});

const SIZE_CLASSES = Object.freeze({
  sm: 'px-2.5 py-1 text-xs',
  md: 'px-3.5 py-1.5 text-sm',
  lg: 'px-4 py-2 text-base',
});

/**
 * Nút bấm primitive không chứa logic nghiệp vụ.
 *
 * @param {{
 *   children: import('react').ReactNode,
 *   variant?: 'primary' | 'secondary' | 'danger' | 'ghost',
 *   size?: 'sm' | 'md' | 'lg',
 *   type?: 'button' | 'submit' | 'reset',
 *   disabled?: boolean,
 *   className?: string,
 *   onClick?: (event: import('react').MouseEvent<HTMLButtonElement>) => void
 * }} props
 * @returns {JSX.Element}
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  onClick,
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-1.5 rounded-md border font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`.trim()}
    {...rest}
  >
    {children}
  </button>
);
