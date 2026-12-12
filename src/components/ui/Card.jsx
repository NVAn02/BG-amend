/**
 * Khung thẻ chứa nội dung primitive.
 *
 * @param {{
 *   title?: import('react').ReactNode,
 *   extra?: import('react').ReactNode,
 *   children: import('react').ReactNode,
 *   className?: string
 * }} props
 * @returns {JSX.Element}
 */
export const Card = ({ title, extra, children, className = '' }) => (
  <section
    className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`.trim()}
  >
    {title || extra ? (
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        {title ? <h3 className="text-sm font-semibold text-slate-800">{title}</h3> : <span />}
        {extra ? <div className="flex items-center gap-2">{extra}</div> : null}
      </header>
    ) : null}
    <div className="p-4">{children}</div>
  </section>
);
