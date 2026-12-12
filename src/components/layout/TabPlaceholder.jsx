import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';

/**
 * Khung hiển thị an toàn cho tab chưa đăng ký component hoặc đang trong quá trình phát triển.
 *
 * @param {{
 *   tabId: string,
 *   label?: string,
 *   step?: number,
 *   description?: string
 * }} props
 * @returns {JSX.Element}
 */
export const TabPlaceholder = ({
  tabId,
  label,
  step,
  description = 'Màn hình con của tab này đang được phát triển.',
}) => (
  <Card
    title={
      <span className="flex items-center gap-2">
        {step !== undefined ? <Badge tone="info">Bước {step}</Badge> : null}
        <span>{label || tabId}</span>
      </span>
    }
    extra={<Badge tone="neutral">{tabId}</Badge>}
  >
    <div className="py-8 text-center text-sm text-slate-500">
      <p className="font-medium text-slate-700">{description}</p>
      <p className="mt-1 text-xs text-slate-400">
        Đăng ký component tại <code className="rounded bg-slate-100 px-1 py-0.5">src/app/tabs/index.js</code>
      </p>
    </div>
  </Card>
);
