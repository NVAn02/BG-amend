import { useCallback, useRef } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';
import { toast } from '@/store/toast.store.js';

import {
    useOverviewStore,
    ATTACHMENT_GROUPS,
    buildActionBusyKey,
} from '../store/overview.store.js';

/**
 * Gắn trạng thái `disabled` động cho từng nút trong danh sách `actions` của một dòng
 * khi thao tác trên dòng đó đang được thực thi.
 *
 * @param {Array<object>} rows
 * @param {string} groupKey
 * @param {Record<string, boolean>} busyActions
 * @returns {Array<object>}
 */
const decorateRowsWithBusyState = (rows, groupKey, busyActions) =>
    rows.map((row) => {
        const rowKey = row.key ?? row.category;
        const actions = (row.actions ?? []).map((item) => {
            const busyKey = buildActionBusyKey(groupKey, rowKey, item.action);
            return {
                ...item,
                disabled: Boolean(item.disabled || busyActions[busyKey]),
            };
        });
        return { ...row, actions };
    });

/**
 * Hook xử lý toàn bộ nghiệp vụ cho khối Tài liệu đính kèm (`OverviewAttachments`)
 * và các nút `ActionButton` (Tải lên, Tạo hồ sơ, OCR, Trạng thái, Ghi chú).
 *
 * @returns {{
 *   customerRows: Array<object>,
 *   bpmRows: Array<object>,
 *   eeRows: Array<object>,
 *   generalNote: string,
 *   bankOpinion: string,
 *   savingNotes: boolean,
 *   fileInputRef: import('react').RefObject<HTMLInputElement>,
 *   handleFileInputChange: (event: import('react').ChangeEvent<HTMLInputElement>) => Promise<void>,
 *   handleFileInfo: (file: any, row: object) => void,
 *   handleFileRemove: (file: any, row: object, groupKey: string) => Promise<void>,
 *   handleAction: (item: object, row: object, groupKey: string) => Promise<void>,
 *   handleGeneralNoteChange: (value: string) => void,
 *   handleBankOpinionChange: (value: string) => void,
 *   handleSaveNotes: () => Promise<void>
 * }}
 */
export const useOverviewAttachments = () => {
    const context = useBpmContext();
    const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';
    const userId = context?.user?.userId ?? '';

    const rawCustomerRows = useOverviewStore((state) => state.customerRows);
    const rawBpmRows = useOverviewStore((state) => state.bpmRows);
    const rawEeRows = useOverviewStore((state) => state.eeRows);

    const generalNote = useOverviewStore((state) => state.generalNote);
    const bankOpinion = useOverviewStore((state) => state.bankOpinion);
    const savingNotes = useOverviewStore((state) => state.savingNotes);
    const busyActions = useOverviewStore((state) => state.busyActions);

    const uploadFile = useOverviewStore((state) => state.uploadFile);
    const removeFile = useOverviewStore((state) => state.removeFile);
    const generateDocument = useOverviewStore((state) => state.generateDocument);

    const runOcrGdn = useOverviewStore((state) => state.runOcrGdn);
    const viewOcrGdn = useOverviewStore((state) => state.viewOcrGdn);
    const applyOcrGdn = useOverviewStore((state) => state.applyOcrGdn);

    const runOcrTxtv = useOverviewStore((state) => state.runOcrTxtv);
    const viewOcrTxtv = useOverviewStore((state) => state.viewOcrTxtv);
    const applyOcrTxtv = useOverviewStore((state) => state.applyOcrTxtv);

    const refreshOcrStatus = useOverviewStore((state) => state.refreshOcrStatus);
    const setGeneralNote = useOverviewStore((state) => state.setGeneralNote);
    const setBankOpinion = useOverviewStore((state) => state.setBankOpinion);
    const persistNotes = useOverviewStore((state) => state.persistNotes);

    const fileInputRef = useRef(null);
    const pendingUploadRef = useRef(null);

    const customerRows = decorateRowsWithBusyState(
        rawCustomerRows,
        ATTACHMENT_GROUPS.CUSTOMER,
        busyActions,
    );

    const bpmRows = decorateRowsWithBusyState(
        rawBpmRows,
        ATTACHMENT_GROUPS.BPM,
        busyActions,
    );

    const eeRows = decorateRowsWithBusyState(
        rawEeRows,
        ATTACHMENT_GROUPS.EE,
        busyActions,
    );

    const handleFileInfo = useCallback((file) => {
        const fileName = typeof file === 'string' ? file : file?.name;
        if (!fileName) return;

        toast.info(`Đang mở tài liệu: ${fileName}`);
    }, []);

    const handleFileRemove = useCallback(
        async (file, row, groupKey) => {
            const rowKey = row.cateCd ?? row.key ?? row.category;
            const fileName = typeof file === 'string' ? file : (file?.fileName ?? file?.name);

            try {
                await removeFile({ bpmId, groupKey, rowKey, cateCd: rowKey, file });
                toast.success(`Đã xóa tệp ${fileName}`);
            } catch (err) {
                toast.error(err?.message || `Không thể xóa tệp ${fileName}`);
            }
        },
        [bpmId, removeFile],
    );

    const handleFileInputChange = useCallback(
        async (event) => {
            const selectedFile = event.target.files?.[0];
            event.target.value = '';

            const target = pendingUploadRef.current;
            pendingUploadRef.current = null;

            if (!selectedFile || !target) return;

            try {
                await uploadFile({
                    bpmId,
                    groupKey: target.groupKey,
                    rowKey: target.rowKey,
                    action: target.action,
                    file: selectedFile,
                });
                toast.success(`Đã tải lên tệp ${selectedFile.name}`);
            } catch (err) {
                toast.error(err?.message || `Tải lên tệp ${selectedFile.name} thất bại`);
            }
        },
        [bpmId, uploadFile],
    );

    const handleAction = useCallback(
        async (item, row, groupKey) => {
            const cateCd = row.cateCd;

            if (
                item.action === 'upload' ||
                item.action === 'upload-pdf' ||
                item.action === 'upload-other'
            ) {
                pendingUploadRef.current = {
                    groupKey,
                    rowKey: cateCd,
                    action: item.action,
                };

                if (fileInputRef.current) {
                    fileInputRef.current.accept =
                        item.action === 'upload-pdf'
                            ? '.pdf,application/pdf'
                            : '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg';
                    fileInputRef.current.click();
                }

                return;
            }

            if (item.action === 'generate') {
                try {
                    await generateDocument({ bpmId, groupKey, rowKey: cateCd });
                    toast.success(`Đã tạo hồ sơ: ${row.category}`);
                } catch (err) {
                    toast.error(err?.message || 'Tạo hồ sơ thất bại');
                }
                return;
            }

            if (item.action === 'ocr-gdn') {
                try {
                    console.log("onclick ocr gdn", row);
                    console.log("onclick ocr gdn", cateCd);
                    console.log("onclick ocr gdn", groupKey);
                    await runOcrGdn({ bpmId, userAd: userId, cateCd, rowKey: cateCd, groupKey });
                    toast.success('Đã gửi yêu cầu OCR GDN');
                } catch (err) {
                    toast.error(err?.message || 'Gửi yêu cầu OCR GDN thất bại');
                }
                return;
            }

            if (item.action === 'ocr-txtv') {
                try {
                    console.log("onclick ocr txtv", row);
                    await runOcrTxtv({ bpmId, userAd: userId, cateCd, groupKey });
                    toast.success('Đã gửi yêu cầu OCR TXTV');
                } catch (err) {
                    toast.error(err?.message || 'Gửi yêu cầu OCR TXTV thất bại');
                }
                return;
            }

            if (item.action === 'view-ocr-gdn') {
                try {
                    await viewOcrGdn({ bpmId, groupKey, rowKey: cateCd });
                    toast.success('Đã mở kết quả OCR GDN');
                } catch (err) {
                    toast.error(err?.message || 'Không thể xem kết quả OCR GDN');
                }
                return;
            }

            if (item.action === 'view-ocr-txtv') {
                try {
                    await viewOcrTxtv({ bpmId, groupKey, rowKey: cateCd });
                    toast.success('Đã mở kết quả OCR TXTV');
                } catch (err) {
                    toast.error(err?.message || 'Không thể xem kết quả OCR TXTV');
                }
                return;
            }

            if (item.action === 'apply-ocr-gdn') {
                try {
                    await applyOcrGdn({ bpmId, groupKey, rowKey: cateCd });
                    toast.success('Đã áp dụng kết quả OCR GDN');
                } catch (err) {
                    toast.error(err?.message || 'Áp dụng kết quả OCR GDN thất bại');
                }
                return;
            }

            if (item.action === 'apply-ocr-txtv') {
                try {
                    await applyOcrTxtv({ bpmId, groupKey, rowKey: cateCd });
                    toast.success('Đã áp dụng kết quả OCR TXTV');
                } catch (err) {
                    toast.error(err?.message || 'Áp dụng kết quả OCR TXTV thất bại');
                }
                return;
            }

            if (item.action === 'refresh') {
                try {
                    await refreshOcrStatus({ bpmId, groupKey, rowKey: cateCd, cateCd });
                    toast.success('Đã cập nhật trạng thái OCR');
                } catch (err) {
                    toast.error(err?.message || 'Không thể kiểm tra trạng thái OCR');
                }
                return;
            }
        },
        [
            bpmId,
            generateDocument,
            runOcrGdn,
            runOcrTxtv,
            viewOcrGdn,
            viewOcrTxtv,
            applyOcrGdn,
            applyOcrTxtv,
            refreshOcrStatus,
        ],
    );

    const handleSaveNotes = useCallback(async () => {
        try {
            await persistNotes(bpmId);
            toast.success('Đã lưu ghi chú tổng quan');
        } catch (err) {
            toast.error(err?.message || 'Lưu ghi chú thất bại');
        }
    }, [bpmId, persistNotes]);

    return {
        customerRows,
        bpmRows,
        eeRows,
        generalNote,
        bankOpinion,
        savingNotes,
        fileInputRef,
        handleFileInputChange,
        handleFileInfo,
        handleFileRemove,
        handleAction,
        handleGeneralNoteChange: setGeneralNote,
        handleBankOpinionChange: setBankOpinion,
        handleSaveNotes,
    };
};