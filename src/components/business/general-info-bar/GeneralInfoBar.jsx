import { Badge } from '@/components/ui/Badge.jsx';
import { GENERAL_INFO_LABELS } from '@/constants/general-info.config.js';
import { useBpmContext } from '@/context/bpm-context.store.js';
import { resolveGeneralInfo } from './general-info.resolve.js';

/**
 * Thanh thông tin chung của hồ sơ tu chỉnh bảo lãnh — hiển thị dưới thanh tab ở MỌI tab.
 * Đọc trực tiếp từ context.amend (host bind lúc mount hoặc push qua updateContext).
 *
 * @returns {JSX.Element}
 */
export const GeneralInfoBar = () => {
  const context = useBpmContext();
  const info = resolveGeneralInfo(context);

  return (
    <section
      aria-label={GENERAL_INFO_LABELS.sectionTitle}
      data-testid="general-info-bar"
      className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            {GENERAL_INFO_LABELS.sectionTitle}
          </h2>
          <Badge tone="info">{info.envLabel.toUpperCase()}</Badge>
        </div>
        <div className="text-xs text-slate-500" data-testid="general-info-user">
          Người thao tác: <span className="font-medium text-slate-800">{info.userDisplay}</span>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.bpmId}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900" data-testid="general-info-bpm-id">
            {info.bpmId}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.cifNo}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900">{info.cifNo}</dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.branchCode}</dt>
          <dd className="mt-0.5 font-medium text-slate-800">{info.branchCode}</dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.createdAt}</dt>
          <dd className="mt-0.5 font-medium text-slate-800">{info.createdAt}</dd>
        </div>

        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.branchConsultStatus}</dt>
          <dd className="mt-1">
            <Badge tone={info.branchConsult.tone}>{info.branchConsult.label}</Badge>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.hqConsultStatus}</dt>
          <dd className="mt-1">
            <Badge tone={info.hqConsult.tone}>{info.hqConsult.label}</Badge>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.seniorHqStatus}</dt>
          <dd className="mt-1">
            <Badge tone={info.seniorHq.tone}>{info.seniorHq.label}</Badge>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{GENERAL_INFO_LABELS.requestTypes}</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {info.requestTypes.length > 0 ? (
              info.requestTypes.map((label) => (
                <Badge key={label} tone="neutral">
                  {label}
                </Badge>
              ))
            ) : (
              <span className="text-slate-400">{GENERAL_INFO_LABELS.emptyValue}</span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
};
