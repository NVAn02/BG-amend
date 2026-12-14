const inputBase =
    'box-border h-[30px] w-full rounded border border-slate-300 bg-white px-2.5 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const textareaBase =
    'box-border w-full resize-y rounded border border-slate-300 bg-white px-2.5 py-2 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

const CopyIcon = () => (
    <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        className="h-3.5 w-3.5"
    >
        <rect x="5" y="5" width="8.5" height="9" rx="1.2" />
        <path d="M10.5 5V3.2A1.2 1.2 0 0 0 9.3 2H3.7A1.2 1.2 0 0 0 2.5 3.2v6.6A1.2 1.2 0 0 0 3.7 11H5" />
    </svg>
);

/**
 * Wrapper nhãn và control nhập liệu chuẩn của form.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} [props.required=false]
 * @param {import('react').ReactNode} props.children
 * @returns {JSX.Element}
 */
export const FormField = ({ label, required = false, children }) => (
    <div className="flex flex-col gap-1.5">
        <label className="flex items-center gap-1 text-[12px] font-semibold text-[#000E0E]">
            {required && <span className="text-red-600">*</span>}
            <span>{label}</span>
        </label>
        {children}
    </div>
);

/**
 * Ô nhập văn bản một dòng, hỗ trợ nút sao chép nhanh ở góc phải.
 *
 * @param {object} props
 * @param {string} [props.placeholder='']
 * @param {boolean} [props.copyable=false]
 * @param {string} [props.className='']
 * @returns {JSX.Element}
 */
export const TextInput = ({
    placeholder = '',
    copyable = false,
    className = '',
    ...props
}) => {
    const handleCopy = (e) => {
        const input = e.currentTarget.parentElement.querySelector('input');
        if (input?.value) navigator.clipboard?.writeText(input.value);
    };

    return (
        <div className="relative w-full">
            <input
                type="text"
                placeholder={placeholder}
                {...props}
                className={`${inputBase} ${copyable ? 'pr-8' : ''} ${className}`.trim()}
            />
            {copyable && (
                <button
                    type="button"
                    onClick={handleCopy}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Sao chép"
                >
                    <CopyIcon />
                </button>
            )}
        </div>
    );
};

// Nhận ISO "yyyy-mm-dd" và hiển thị "dd/mm/yyyy"
const toDisplayDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return y && m && d ? `${d}/${m}/${y}` : iso;
};

/**
 * Ô nhập ngày hiển thị định dạng dd/mm/yyyy.
 *
 * @param {object} props
 * @param {string} [props.defaultValue]
 * @param {string} [props.value]
 * @param {string} [props.placeholder='dd/mm/yyyy']
 * @param {string} [props.className='']
 * @returns {JSX.Element}
 */
export const DateInput = ({
    defaultValue,
    value,
    placeholder = 'dd/mm/yyyy',
    className = '',
    ...props
}) => (
    <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        {...(value !== undefined
            ? { value: toDisplayDate(value) }
            : { defaultValue: toDisplayDate(defaultValue) })}
        {...props}
        className={`${inputBase} ${className}`.trim()}
    />
);

/**
 * Ô chọn danh mục (select).
 *
 * @param {object} props
 * @param {Array<string | { value: string, label: string }>} [props.options=[]]
 * @param {string} [props.className='']
 * @returns {JSX.Element}
 */
export const SelectInput = ({ options = [], className = '', ...props }) => (
    <select {...props} className={`${inputBase} ${className}`.trim()}>
        <option value="">Select</option>
        {options.map((option) => (
            <option key={option.value ?? option} value={option.value ?? option}>
                {option.label ?? option}
            </option>
        ))}
    </select>
);

/**
 * Ô tích chọn checkbox kèm nhãn.
 *
 * @param {object} props
 * @param {string} props.label
 * @returns {JSX.Element}
 */
export const CheckboxInput = ({ label, ...props }) => (
    <label className="flex h-[30px] cursor-pointer items-center gap-2 text-[12px] font-semibold text-[#000E0E]">
        <input
            type="checkbox"
            {...props}
            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
        />
        <span>{label}</span>
    </label>
);

/**
 * Ô nhập số tiền kèm lựa chọn loại tiền tệ.
 *
 * @param {object} props
 * @param {string} [props.currency]
 * @param {string[]} [props.currencies]
 * @param {(currency: string) => void} [props.onCurrencyChange]
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.placeholder='Input']
 * @returns {JSX.Element}
 */
export const AmountInput = ({
    currency,
    currencies,
    onCurrencyChange,
    disabled = false,
    placeholder = 'Input',
    ...props
}) => {
    const currencyOptions = currencies?.length ? currencies : [currency];

    return (
        <div
            className={`flex h-[30px] w-full overflow-hidden rounded border border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 ${disabled ? 'bg-slate-100' : 'bg-white'
                }`}
        >
            <input
                type="text"
                inputMode="decimal"
                placeholder={placeholder}
                disabled={disabled}
                {...props}
                className="min-w-0 flex-1 bg-transparent px-2.5 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:text-slate-500"
            />

            <select
                value={currency}
                onChange={(e) => onCurrencyChange?.(e.target.value)}
                disabled={!onCurrencyChange}
                className="w-[72px] shrink-0 border-l border-slate-200 bg-transparent px-2 text-[12px] font-medium text-slate-600 outline-none disabled:cursor-default"
            >
                {currencyOptions.map((c) => (
                    <option key={c} value={c}>
                        {c}
                    </option>
                ))}
            </select>
        </div>
    );
};

/**
 * Ô nhập văn bản nhiều dòng (textarea).
 *
 * @param {object} props
 * @param {number} [props.rows=3]
 * @param {string} [props.placeholder='Textarea']
 * @param {string} [props.className='']
 * @returns {JSX.Element}
 */
export const TextareaInput = ({
    rows = 3,
    placeholder = 'Textarea',
    className = '',
    ...props
}) => (
    <textarea
        rows={rows}
        placeholder={placeholder}
        {...props}
        className={`${textareaBase} ${className}`.trim()}
    />
);

/**
 * Nút chọn radio kèm nhãn.
 *
 * @param {object} props
 * @param {string} props.label
 * @returns {JSX.Element}
 */
export const RadioInput = ({ label, ...props }) => (
    <label className="flex h-[30px] cursor-pointer items-center gap-2 text-[12px] font-semibold text-[#000E0E]">
        <input
            type="radio"
            {...props}
            className="h-4 w-4 cursor-pointer accent-blue-600"
        />
        <span>{label}</span>
    </label>
);