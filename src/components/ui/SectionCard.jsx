import { useState } from 'react';

const ChevronIcon = ({ open }) => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={`h-5 w-5 transition-transform ${open ? '' : '-rotate-90'}`}
    >
        <path d="M5 7.5l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

// primary: section cấp 1 (header xanh) · sub: khối con lồng trong section (header xám)
const VARIANT_STYLES = Object.freeze({
    primary: {
        wrapper: 'rounded-md border border-slate-200 bg-white shadow-sm',
        header: 'min-h-[46px] bg-[#A2D3FA] px-4',
        title: 'text-[14px] font-semibold text-[#003EA1]',
        body: 'px-5 py-5',
    },
    sub: {
        wrapper: 'rounded border border-slate-200 bg-white',
        header: 'min-h-[36px] bg-slate-200/70 px-3',
        title: 'text-[13px] font-semibold text-slate-800',
        body: 'space-y-4 px-3 py-4',
    },
});

/**
 * Collapsible card with a colored header.
 *
 * @param {{
 *   title: string,
 *   children: import('react').ReactNode,
 *   defaultOpen?: boolean,
 *   actions?: import('react').ReactNode,
 *   variant?: 'primary' | 'sub',
 *   collapsible?: boolean,
 * }} props
 * @returns {JSX.Element}
 */
export const SectionCard = ({
    title,
    children,
    defaultOpen = true,
    actions = null,
    variant = 'primary',
    collapsible = true,
}) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const styles = VARIANT_STYLES[variant] ?? VARIANT_STYLES.primary;
    const showBody = !collapsible || isOpen;

    return (
        <section className={`overflow-hidden ${styles.wrapper}`}>
            <div className={`flex items-center justify-between gap-3 ${styles.header}`}>
                <div className={styles.title}>{title}</div>

                <div className="flex items-center gap-3">
                    {actions}

                    {collapsible && (
                        <button
                            type="button"
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-blue-900 hover:bg-white/30"
                            onClick={() => setIsOpen((prev) => !prev)}
                            aria-label={isOpen ? 'Thu gọn' : 'Mở rộng'}
                        >
                            <ChevronIcon open={isOpen} />
                        </button>
                    )}
                </div>
            </div>

            {showBody && <div className={styles.body}>{children}</div>}
        </section>
    );
};