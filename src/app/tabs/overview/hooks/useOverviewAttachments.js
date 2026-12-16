import { useCallback, useRef } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';
import { toast } from '@/store/toast.store.js';

import {
    useOverviewStore,
    ATTACHMENT_GROUPS,
    buildActionBusyKey,
} from '../store/overview.store.js';
import {
    getAttachmentAccept,
    validateAttachmentFile,
} from '../utils/overview-attachment.utils.js';

const UPLOAD_ACTIONS = new Set(['upload-pdf', 'upload-other']);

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
        const actions = (row.actions ?? []).map((item) => {
            const busyKey = buildActionBusyKey(groupKey, row.cateCd, item.action);
            return {
                ...item,
                disabled: Boolean(item.disabled || busyActions[busyKey]),
            };
        });
        return { ...row, actions };
    });

/**
 * Đổi tên tệp sang tên đã chuẩn hóa (không dấu) nếu khác tên gốc.
 *
 * @param {File} file
 * @param {string} normalizedFileName
 * @returns {File}
 */
const renameFileIfNeeded = (file, normalizedFileName) =>
    normalizedFileName && normalizedFileName !== file.name
        ? new File([file], normalizedFileName, { type: file.type, lastModified: file.lastModified })
        : file;

/**
 * Hook xử lý toàn bộ nghiệp vụ cho khối Tài liệu đính kèm (`OverviewAttachments`)
 * và các nút `ActionButton` (Tải lên, Tạo hồ sơ, OCR, Trạng thái, Ghi chú).
 *
 * @returns {{
 *   customerRows: Array<object>,
 *   bpmRows: Array<object>,
 *   eeRows: Array<object>,
 *   owgtMast: object,
 *   savingNotes: boolean,
 *   fileInputRef: import('react').RefObject<HTMLInputElement>,
 *   handleFileInputChange: (event: import('react').ChangeEvent<HTMLInputElement>) => Promise<void>,
 *   handleFileInfo: (file: object, row: object) => void,
 *   handleFileRemove: (file: object, row: object, groupKey: string) => Promise<void>,
 *   handleAction: (item: object, row: object, groupKey: string) => Promise<void>,
 *   handleGeneralNoteChange: (value: string) => void,
 *   handleBankOpinionChange: (value: string) => void,
 *   handleSaveNotes: () => Promise<void>
 * }}
 */
export const useOverviewAttachments = () => {
    const context = useBpmContext();
    const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';
    const appId = context?.amend?.appId;
    const userAd = context?.bpm?.system?.user_id ?? context?.user?.userId ?? '';

    const rawCustomerRows = useOverviewStore((state) => state.customerRows);
    const rawBpmRows = useOverviewStore((state) => state.bpmRows);
    const rawEeRows = useOverviewStore((state) => state.eeRows);

    const owgtMast = useOverviewStore((state) => state.owgtMast);
    const appMast = useOverviewStore((state) => state.appMast);
    const savingNotes = useOverviewStore((state) => state.savingNotes);
    const busyActions = useOverviewStore((state) => state.busyActions);

    const uploadFile = useOverviewStore((state) => state.uploadFile);
    const removeFile = useOverviewStore((state) => state.removeFile);
    const generateDocument = useOverviewStore((state) => state.generateDocument);

    const runOcr = useOverviewStore((state) => state.runOcr);
    const viewOcr = useOverviewStore((state) => state.viewOcr);
    const applyOcr = useOverviewStore((state) => state.applyOcr);

    const refreshOcrStatus = useOverviewStore((state) => state.refreshOcrStatus);
    const setGeneralNote = useOverviewStore((state) => state.setGeneralNote);
    const setBankOpinion = useOverviewStore((state) => state.setBankOpinion);
    const persistNotes = useOverviewStore((state) => state.persistNotes);

    const fileInputRef = useRef(null);
    const pendingUploadRef = useRef(null);

    const customerRows = decorateRowsWithBusyState(rawCustomerRows, ATTACHMENT_GROUPS.CUSTOMER, busyActions);
    const bpmRows = decorateRowsWithBusyState(rawBpmRows, ATTACHMENT_GROUPS.BPM, busyActions);
    const eeRows = decorateRowsWithBusyState(rawEeRows, ATTACHMENT_GROUPS.EE, busyActions);

    const handleFileInfo = useCallback((file) => {
        const fileName = file?.fileName ?? file?.name;
        if (!fileName) return;

        toast.info(`Đang mở tài liệu: ${fileName}`);
    }, []);

    const handleFileRemove = useCallback(
        async (file, row, groupKey) => {
            const fileName = file?.fileName ?? '';

            try {
                await removeFile({ fileId: file?.fileId, userAd, groupKey, cateCd: row.cateCd });
                toast.success(`Đã xóa tệp ${fileName}`);
            } catch (err) {
                toast.error(err?.message || `Không thể xóa tệp ${fileName}`);
            }
        },
        [userAd, removeFile],
    );

    const handleFileInputChange = useCallback(
        async (event) => {
            const selectedFile = event.target.files?.[0];
            event.target.value = '';

            const target = pendingUploadRef.current;
            pendingUploadRef.current = null;

            if (!selectedFile || !target) return;

            const validation = validateAttachmentFile(selectedFile, target.action);
            if (!validation.valid) {
                toast.error(validation.message);
                return;
            }

            const file = renameFileIfNeeded(selectedFile, validation.normalizedFileName);

            try {
                await uploadFile({
                    bpmId,
                    groupKey: target.groupKey,
                    rowKey: target.rowKey,
                    action: target.action,
                    file,
                });
                toast.success(`Đã tải lên tệp ${file.name}`);
            } catch (err) {
                toast.error(err?.message || `Tải lên tệp ${file.name} thất bại`);
            }
        },
        [bpmId, uploadFile],
    );

    const handleAction = useCallback(
        async (item, row, groupKey) => {
            const cateCd = row.cateCd;

            if (UPLOAD_ACTIONS.has(item.action)) {
                pendingUploadRef.current = { groupKey, rowKey: cateCd, action: item.action };

                if (fileInputRef.current) {
                    fileInputRef.current.accept = getAttachmentAccept(item.action);
                    fileInputRef.current.click();
                }
                return;
            }

            if (item.action === 'generate') {
                try {
                    await generateDocument({ bpmId, groupKey, rowKey: cateCd });
                    toast.success(`Đã tạo hồ sơ: ${row.cateName}`);
                } catch (err) {
                    toast.error(err?.message || 'Tạo hồ sơ thất bại');
                }
                return;
            }

            if (item.action === 'ocr-gdn' || item.action === 'ocr-txtv') {
                const ocrType = item.action === 'ocr-txtv' ? 'TXTV' : 'GDN';
                try {
                    await runOcr({ cateId: row.cateId, userAd, folderId: row.folderId ?? row.ocrFolderId });
                    toast.success(`Đã gửi yêu cầu OCR ${ocrType}`);
                } catch (err) {
                    toast.error(err?.message || `Gửi yêu cầu OCR ${ocrType} thất bại`);
                }
                return;
            }

            if (['view-ocr-gdn', 'view-ocr-txtv', 'apply-ocr-gdn', 'apply-ocr-txtv'].includes(item.action)) {
                const isView = item.action.startsWith('view-');
                try {
                    const files = row.cateFiles ?? [];
                    if (files.length !== 1) {
                        throw new Error('Cần xác định một tệp để xem hoặc áp dụng OCR');
                    }
                    const file = files[0];
                    const folderId = file.folderId ?? row.folderId ?? row.ocrFolderId;
                    if (folderId == null || folderId === '') throw new Error('Thiếu folderId của kết quả OCR');
                    if (isView) {
                        const results = file.cateOcrRes ?? [];
                        const ocrId = file.ocrId ?? (results.length === 1 ? results[0].ocrId : null);
                        if (ocrId == null || ocrId === '') throw new Error('Thiếu ocrId của kết quả OCR');
                        await viewOcr({ folderId, ocrId });
                        toast.success('Đã mở kết quả OCR');
                    } else {
                        if (file.fileId == null) throw new Error('Thiếu fileId để áp dụng OCR');
                        await applyOcr({ cateCd, fileId: file.fileId, folderId });
                        toast.success('Đã áp dụng kết quả OCR');
                    }
                } catch (err) {
                    toast.error(err?.message || 'Thao tác OCR thất bại');
                }
                return;
            }

            if (item.action === 'refresh') {
                try {
                    await refreshOcrStatus({ appId: row.appId, cateId: row.cateId, userAd, groupKey, cateCd });
                    toast.success('Đã cập nhật trạng thái OCR');
                } catch (err) {
                    toast.error(err?.message || 'Không thể kiểm tra trạng thái OCR');
                }
            }
        },
        [bpmId, generateDocument, runOcr, userAd, viewOcr, applyOcr, refreshOcrStatus],
    );

    const handleSaveNotes = useCallback(async () => {
        try {
            const targetAppId = owgtMast.appId
                ?? appMast.appId
                ?? appId
                ?? rawCustomerRows[0]?.appId
                ?? rawBpmRows[0]?.appId
                ?? rawEeRows[0]?.appId;
            if (!targetAppId) throw new Error('Thiếu appId để lưu ghi chú');
            await persistNotes(targetAppId);
            toast.success('Đã lưu ghi chú tổng quan');
        } catch (err) {
            toast.error(err?.message || 'Lưu ghi chú thất bại');
        }
    }, [owgtMast.appId, appMast.appId, appId, rawCustomerRows, rawBpmRows, rawEeRows, persistNotes]);

    return {
        customerRows,
        bpmRows,
        eeRows,
        owgtMast,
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
