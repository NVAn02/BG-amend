import { useCallback, useState } from 'react';
import { App as AntdApp, Button as AntdButton } from 'antd';
import ReloadOutlined from '@ant-design/icons/es/icons/ReloadOutlined';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Loader } from '@/components/ui/Loader.jsx';
import { ErrorPanel } from '@/components/ui/ErrorPanel.jsx';
import { useBpmContext } from '@/context/bpm-context.store.js';
import { getAmendDetail } from '@/services/amend.service.js';
import { useToast } from '@/store/toast.store.js';

/**
 * Tab 1 — Tổng quan hồ sơ tu chỉnh bảo lãnh.
 *
 * @returns {JSX.Element}
 */
export const OverviewTab = () => {
  const context = useBpmContext();
  const toast = useToast();
  const { message } = AntdApp.useApp();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);

  const handleLoadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAmendDetail({
        bpmId: context?.amend?.bpmId || context?.process?.businessId || '',
        processInstanceId: context?.process?.processInstanceId || '',
      });
      setDetail(result.response);
      toast.success('Đã tải thông tin chi tiết hồ sơ');
      message.success('Đồng bộ dữ liệu thành công');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không tải được chi tiết hồ sơ';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [context, message, toast]);

  return (
    <div className="space-y-4" data-testid="tab-panel-overview">
      <Card
        title="Tổng quan hồ sơ tu chỉnh bảo lãnh"
        extra={
          <AntdButton
            type="primary"
            size="small"
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={handleLoadDetail}
          >
            Tải chi tiết (getAmendDetail)
          </AntdButton>
        }
      >
        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Process Instance</div>
            <div className="mt-1 font-semibold text-slate-900">
              {context?.process?.processInstanceId || '—'}
            </div>
          </div>
          <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Bước hiện tại</div>
            <div className="mt-1 font-semibold text-slate-900">
              {context?.process?.stepName || '—'}
            </div>
          </div>
          <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Vai trò người dùng</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {context?.user?.roles?.length ? (
                context.user.roles.map((role) => (
                  <Badge key={role} tone="info">
                    {role}
                  </Badge>
                ))
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
          </div>
        </div>

        {loading ? <Loader message="Đang gọi getAmendDetail…" className="mt-4" /> : null}

        {error ? (
          <div className="mt-4">
            <ErrorPanel
              title="Không tải được chi tiết hồ sơ"
              message={error}
              onRetry={handleLoadDetail}
            />
          </div>
        ) : null}

        {detail && !loading ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
            <div className="mb-1 text-xs font-semibold text-emerald-800">
              Kết quả từ gateway (envelope chuẩn hóa)
            </div>
            <pre className="overflow-x-auto text-xs text-slate-800">
              {JSON.stringify(detail, null, 2)}
            </pre>
          </div>
        ) : null}
      </Card>
    </div>
  );
};
