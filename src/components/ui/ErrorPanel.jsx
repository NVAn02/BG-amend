import { Button } from '@/components/ui/Button.jsx';

/**
 * Panel hiển thị lỗi render hoặc lỗi tải dữ liệu kèm nút thử lại.
 *
 * @param {{
 *   title?: string,
 *   message?: string,
 *   onRetry?: () => void
 * }} props
 * @returns {JSX.Element}
 */
export const ErrorPanel = ({
  title = 'Đã xảy ra lỗi hiển thị',
  message = 'Không thể hiển thị nội dung này. Vui lòng thử lại.',
  onRetry,
}) => (
  <div
    role="alert"
    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
  >
    <div className="font-semibold text-red-900">{title}</div>
    <p className="mt-1 text-red-700">{message}</p>
    {typeof onRetry === 'function' ? (
      <div className="mt-3">
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    ) : null}
  </div>
);
