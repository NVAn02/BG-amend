/**
 * Ô nhập liệu primitive không chứa logic nghiệp vụ.
 *
 * @param {{
 *   id?: string,
 *   label?: string,
 *   value?: string,
 *   placeholder?: string,
 *   error?: string,
 *   disabled?: boolean,
 *   className?: string,
 *   onChange?: (event: import('react').ChangeEvent<HTMLInputElement>) => void
 * }} props
 * @returns {JSX.Element}
 */
export const Input = ({
  id,
  label,
  value,
  placeholder,
  error,
  disabled = false,
  className = '',
  onChange,
  ...rest
}) => (
  <div className="flex flex-col gap-1">
    {label ? (
      <label htmlFor={id} className="text-xs font-medium text-slate-700">
        {label}
      </label>
    ) : null}
    <input
      id={id}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={onChange}
      className={`w-full rounded-md border px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-slate-100 disabled:text-slate-500 ${error ? 'border-red-500' : 'border-slate-300'} ${className}`.trim()}
      {...rest}
    />
    {error ? <span className="text-xs text-red-600">{error}</span> : null}
  </div>
);
