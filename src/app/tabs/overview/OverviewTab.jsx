import { lazy, Suspense, useState } from 'react';

import DownOutlined from '@ant-design/icons/es/icons/DownOutlined';
import RightOutlined from '@ant-design/icons/es/icons/RightOutlined';

import { Loader } from '@/components/ui/Loader.jsx';

import { useOverviewData } from './hooks/useOverviewData.js';
import { OverviewGeneralInfo } from './components/overview-general-info/OverviewGeneralInfo.jsx';
import { OverviewBranchOfficerInfo } from './components/overview-branch-officer-info/OverviewBranchOfficerInfo.jsx';
import { OverviewAttachments } from './components/overview-attachments/OverviewAttachments.jsx';

/**
 * Panel mock chỉ nạp ở DEV (lazy) để không đóng gói mock vào bản production.
 */
const MockAppMastPanel = import.meta.env.DEV
    ? lazy(() => import('./mocks/MockAppMastPanel.jsx').then((m) => ({ default: m.MockAppMastPanel })))
    : null;

/**
 * Khung section có thanh tiêu đề màu xanh nhạt và nút thu/mở nội dung.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {boolean} [props.defaultOpen=true]
 * @param {import('react').ReactNode} props.children
 * @returns {JSX.Element}
 */
const CollapsibleSection = ({ title, defaultOpen = true, children }) => {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className="flex w-full items-center justify-between bg-[#7cc4fa] px-4 py-2.5 text-left text-sm font-semibold text-slate-900 transition hover:bg-[#6ab8f5]"
            >
                <span>{title}</span>
                <span className="text-xs text-slate-800">
                    {open ? <DownOutlined /> : <RightOutlined />}
                </span>
            </button>

            {open && <div>{children}</div>}
        </section>
    );
};

/**
 * Màn hình gốc của Tab 1 — Tổng quan (`overview`).
 *
 * @returns {JSX.Element}
 */
export const OverviewTab = () => {
    const { loading, error } = useOverviewData();

    return (
        <div className="space-y-4">
            {loading && <Loader label="Đang tải dữ liệu tổng quan..." />}

            {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600">
                    {error}
                </div>
            )}

            <CollapsibleSection title="Thông tin chính">
                <OverviewGeneralInfo />
            </CollapsibleSection>

            <CollapsibleSection title="Thông tin Cán bộ Chi nhánh phụ trách">
                <OverviewBranchOfficerInfo />
            </CollapsibleSection>

            <CollapsibleSection title="Tài liệu đính kèm">
                <OverviewAttachments />
            </CollapsibleSection>

            {MockAppMastPanel && (
                <Suspense fallback={null}>
                    <MockAppMastPanel />
                </Suspense>
            )}
        </div>
    );
};
