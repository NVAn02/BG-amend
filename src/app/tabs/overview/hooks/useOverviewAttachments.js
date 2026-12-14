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

    readFileAsBase64,

} from '../utils/overview-attachment.utils.js';

/**

 * Gắn trạng thái `loading` và `disabled` động cho từng nút thao tác trên mỗi dòng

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

            const isBusy = Boolean(busyActions[busyKey]);

            return {

                ...item,

                loading: isBusy,

                disabled: Boolean(item.disabled || isBusy),

            };

        });

        return { ...row, actions };

    });

/**

 * Trích xuất định danh `appId` và `userAd` từ BPM context để đóng gói `fileRequest`.

 *

 * @param {object} context

 * @returns {{ bpmId: string, appId: string, userAd: string }}

 */

const resolveBpmUploadMeta = (context) => {

    const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';

    const appId =

        context?.amend?.appId ??

        context?.process?.applicationId ??

        bpmId ??

        context?.system?.appCode ??

        '';

    const userAd = context?.bpm?.system?.user_id ?? context?.user?.userId ?? '';

    return { bpmId, appId, userAd };

};

/**

 * Hook xử lý toàn bộ tương tác nút bấm và tệp đính kèm trong khối `OverviewAttachments`.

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

    const { bpmId, appId, userAd } = resolveBpmUploadMeta(context);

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

    const runOcr = useOverviewStore((state) => state.runOcr);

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

            const rowKey = row.key ?? row.category;

            const fileName = typeof file === 'string' ? file : file?.name;

            try {

                await removeFile({ bpmId, groupKey, rowKey, file });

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

            const validation = validateAttachmentFile(selectedFile, target.action);

            if (!validation.valid) {

                toast.error(validation.message);

                return;

            }

            try {

                const base64Str = await readFileAsBase64(selectedFile);

                const fileRequest = {

                    appId: target.appId || appId,

                    cateId: target.cateId,

                    userAd,

                    stream: {

                        content: base64Str,

                        fileName: validation.normalizedFileName,

                        contentLength: selectedFile.size,

                        mimeType: selectedFile.type,

                    },

                };

                await uploadFile({

                    groupKey: target.groupKey,

                    rowKey: target.rowKey,

                    action: target.action,

                    fileRequest,

                });

                toast.success(`Đã tải lên tệp ${validation.normalizedFileName}`);

            } catch (err) {

                toast.error(

                    err?.message || `Tải lên tệp ${validation.normalizedFileName} thất bại`,

                );

            }

        },

        [appId, userAd, uploadFile],

    );

    const handleAction = useCallback(

        async (item, row, groupKey) => {

            const rowKey = row.key ?? row.category;

            if (

                item.action === 'upload' ||

                item.action === 'upload-pdf' ||

                item.action === 'upload-other'

            ) {

                pendingUploadRef.current = {

                    groupKey,

                    rowKey,

                    action: item.action,

                    appId: row.appId ?? appId,

                    cateId: row.cateId ?? row.categoryId ?? rowKey,

                };

                if (fileInputRef.current) {

                    fileInputRef.current.accept = getAttachmentAccept(item.action);

                    fileInputRef.current.click();

                }

                return;

            }

            if (item.action === 'generate') {

                try {

                    await generateDocument({ bpmId, groupKey, rowKey });

                    toast.success(`Đã tạo hồ sơ: ${row.category}`);

                } catch (err) {

                    toast.error(err?.message || 'Tạo hồ sơ thất bại');

                }

                return;

            }

            if (item.action === 'ocr') {

                const isFullText =

                    Boolean(item.fullText) ||

                    String(item.label ?? '').toLowerCase().includes('toàn văn');

                try {

                    await runOcr({ bpmId, groupKey, rowKey, fullText: isFullText });

                    toast.success('Đã gửi yêu cầu xử lý OCR');

                } catch (err) {

                    toast.error(err?.message || 'Gửi yêu cầu OCR thất bại');

                }

                return;

            }

            if (item.action === 'refresh') {

                try {

                    await refreshOcrStatus({ bpmId, groupKey, rowKey });

                    toast.success('Đã cập nhật trạng thái OCR');

                } catch (err) {

                    toast.error(err?.message || 'Không thể kiểm tra trạng thái OCR');

                }

            }

        },

        [appId, bpmId, generateDocument, runOcr, refreshOcrStatus],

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