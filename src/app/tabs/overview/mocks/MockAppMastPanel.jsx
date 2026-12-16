import { useState } from 'react';
import { MockSaveOwgtMastButton } from './MockSaveOwgtMastButton.jsx';
import { MOCK_APP_VALUE } from './overview.mock.js';
import { useOverviewStore } from '../store/overview.store.js';
import { getBpmContext } from '@/context/bpm-context.store.js';

const INITIAL_SNAPSHOT = Object.freeze({
    ...MOCK_APP_VALUE,
    amdFlagOthr: [...(MOCK_APP_VALUE.amdFlagOthr ?? [])],
});

const APP_STAT_OPTIONS = [
    '01A', '01B', '02', '03', '04', '05',
    '06A', '06B', '07', '08', '09',
    '10.1', '10.2', '11', '12', '13', '14',
    '15', '15.1', '15.2', '16', '17', '18', '19',
    '99',
];

const CHAN_ID_OPTIONS = [
    { value: 'A497_BPM', label: 'A497_BPM (Quầy)' },
    { value: 'EFAST', label: 'EFAST (eFAST)' },
];

const STEP_OPTIONS = ['MAKER', 'VIEW', 'CONSULT', 'CHECKER1', 'CHECKER2', 'SIGN'];
const EDIT_FLAG_OPTIONS = ['', 'EDIT', 'ADD', 'END'];
const TF_ROUTE_OPTIONS = [
    { value: 'HO', label: 'HO (Hội sở)' },
    { value: 'BR', label: 'BR (Chi nhánh)' },
    { value: '', label: 'null' },
];
const AMD_TYPE_OPTIONS = [
    { value: 'commit', label: 'commit (Sửa đổi BPĐB)' },
    { value: 'internal', label: 'internal (Sửa đổi nội bộ)' },
    { value: '', label: 'null' },
];
const AMD_FLAG_OTHR_OPTIONS = ['COMM', 'SUBIND', 'CREDORI'];
const SIGN_TYPE_OPTIONS = ['', 'MANUAL', 'ESIGN'];
const USER_ROLE_OPTIONS = [
    'LC_BR_TF_MK',
    'LC_HO_TF_MK',
    'LC_BR_RM_MAKER',
    'LC_BR_RM_CHECKER',
    'OTHER',
];

/**
 * Panel nổi độc lập (DEV-ONLY) để thay đổi trực tiếp `MOCK_APP_VALUE`
 * và reload tab Tổng quan nhằm đối chiếu danh mục hồ sơ với tài liệu.
 * Có thể xóa file này + 1 dòng import ở `OverviewTab.jsx` sau khi verify xong.
 *
 * @returns {JSX.Element}
 */
export const MockAppMastPanel = () => {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(() => ({
        ...MOCK_APP_VALUE,
        amdFlagOthr: [...(MOCK_APP_VALUE.amdFlagOthr ?? [])],
    }));

    const applyMockValues = async (nextValues) => {
        Object.assign(MOCK_APP_VALUE, {
            ...nextValues,
            tfRouteFlag: nextValues.tfRouteFlag || null,
            amdType: nextValues.amdType || null,
            amdFlagOthr: [...(nextValues.amdFlagOthr ?? [])],
        });

        const context = getBpmContext();
        const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';
        const userAd = context?.bpm?.system?.user_id ?? context?.user?.userId ?? '';

        await useOverviewStore.getState().fetchDetail({ bpmId, userAd });
    };

    const handleFieldChange = (key, value) => {
        const next = { ...form, [key]: value };
        setForm(next);
        applyMockValues(next);
    };

    const handleToggleFlagOthr = (flag) => {
        const current = form.amdFlagOthr ?? [];
        const nextFlags = current.includes(flag)
            ? current.filter((item) => item !== flag)
            : [...current, flag];
        handleFieldChange('amdFlagOthr', nextFlags);
    };

    const handleReset = () => {
        const resetValues = {
            ...INITIAL_SNAPSHOT,
            amdFlagOthr: [...INITIAL_SNAPSHOT.amdFlagOthr],
        };
        setForm(resetValues);
        applyMockValues(resetValues);
    };

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="fixed bottom-4 right-4 z-50 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-700"
                title="Mở bảng chỉnh MOCK_APP_VALUE để verify danh mục hồ sơ"
            >
                Mock AppMast ({form.appStat} / {form.step})
            </button>
        );
    }

    return (
        <aside className="fixed bottom-4 right-4 z-50 w-80 max-h-[85vh] overflow-y-auto rounded-xl border border-slate-300 bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-slate-900 px-3.5 py-2.5 text-white">
                <div>
                    <div className="text-xs font-semibold">DEV: Mock APP_MAST</div>
                    <div className="text-[11px] text-slate-300">
                        Đổi giá trị sẽ tự cập nhật bảng hồ sơ
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded px-2 py-0.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                    Đóng
                </button>
            </div>

            <div className="space-y-3 p-3.5 text-xs text-slate-700">
                <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                        <span className="mb-1 block font-medium">appStat</span>
                        <select
                            value={form.appStat}
                            onChange={(e) => handleFieldChange('appStat', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {APP_STAT_OPTIONS.map((stat) => (
                                <option key={stat} value={stat}>
                                    {stat === '99' ? '99 (Fallback)' : stat}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">step (Màn hình)</span>
                        <select
                            value={form.step}
                            onChange={(e) => handleFieldChange('step', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {STEP_OPTIONS.map((step) => (
                                <option key={step} value={step}>
                                    {step}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">chanId (Kênh)</span>
                        <select
                            value={form.chanId}
                            onChange={(e) => handleFieldChange('chanId', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {CHAN_ID_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">editFlg (Stat 11)</span>
                        <select
                            value={form.editFlg ?? ''}
                            onChange={(e) => handleFieldChange('editFlg', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {EDIT_FLAG_OPTIONS.map((flag) => (
                                <option key={flag} value={flag}>
                                    {flag}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">tfRouteFlag</span>
                        <select
                            value={form.tfRouteFlag ?? ''}
                            onChange={(e) => handleFieldChange('tfRouteFlag', e.target.value || null)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {TF_ROUTE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">amdType</span>
                        <select
                            value={form.amdType ?? ''}
                            onChange={(e) => handleFieldChange('amdType', e.target.value || null)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {AMD_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">signTypeFlag (Stat 15)</span>
                        <select
                            value={form.signTypeFlag ?? ''}
                            onChange={(e) => handleFieldChange('signTypeFlag', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {SIGN_TYPE_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="mb-1 block font-medium">userRole</span>
                        <select
                            value={form.userRole}
                            onChange={(e) => handleFieldChange('userRole', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1"
                        >
                            {USER_ROLE_OPTIONS.map((role) => (
                                <option key={role} value={role}>
                                    {role}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div>
                    <span className="mb-1 block font-medium">amdFlagOthr (Sửa đổi nội bộ)</span>
                    <div className="flex flex-wrap gap-3">
                        {AMD_FLAG_OTHR_OPTIONS.map((flag) => (
                            <label key={flag} className="inline-flex items-center gap-1">
                                <input
                                    type="checkbox"
                                    checked={(form.amdFlagOthr ?? []).includes(flag)}
                                    onChange={() => handleToggleFlagOthr(flag)}
                                />
                                <span>{flag}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-200 pt-2.5">
                    <label className="inline-flex items-center gap-1.5">
                        <input
                            type="checkbox"
                            checked={Boolean(form.isMaker)}
                            onChange={(e) => handleFieldChange('isMaker', e.target.checked)}
                        />
                        <span>isMaker</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5">
                        <input
                            type="checkbox"
                            checked={Boolean(form.amlCheckReq)}
                            onChange={(e) => handleFieldChange('amlCheckReq', e.target.checked)}
                        />
                        <span>amlCheckReq</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5">
                        <input
                            type="checkbox"
                            checked={Boolean(form.consconsnsultFlg)}
                            onChange={(e) => handleFieldChange('consconsnsultFlg', e.target.checked)}
                        />
                        <span>consconsnsultFlg</span>
                    </label>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 pt-2.5">
                    <MockSaveOwgtMastButton />
                    <button
                        type="button"
                        onClick={handleReset}
                        className="rounded border border-slate-300 bg-slate-50 px-3 py-1 font-medium text-slate-700 hover:bg-slate-100"
                    >
                        Reset mặc định
                    </button>
                </div>
            </div>
        </aside>
    );
};
