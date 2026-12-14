import { create } from 'zustand';

import { resolveGeneralInfo } from '../components/overview-general-info/overview-general-info.resolve.js';

import { resolveBranchOfficerInfo } from '../components/overview-branch-officer-info/overview-branch-officer-info.resolve.js';

import { resolveOverviewAttachments } from '../components/overview-attachments/overview-attachments.resolve.js';

import {

    getOverviewDetail,

    uploadOverviewAttachment,

    removeOverviewAttachment,

    generateOverviewDocument,

    triggerOverviewOcr,

    getOverviewOcrStatus,

    saveOverviewNotes,

} from '../services/overview.service.js';

/**

 * Khóa 3 nhóm bảng tài liệu đính kèm trong tab Tổng quan.

 */

export const ATTACHMENT_GROUPS = Object.freeze({

    CUSTOMER: 'customerRows',

    BPM: 'bpmRows',

    EE: 'eeRows',

});

const INITIAL_STATE = Object.freeze({

    generalInfo: {},

    branchOfficerInfo: {},

    customerRows: [],

    bpmRows: [],

    eeRows: [],

    generalNote: '',

    bankOpinion: '',

    loading: false,

    savingNotes: false,

    busyActions: {},

    error: null,

});

/**

 * Cập nhật một dòng cụ thể trong mảng bảng hồ sơ theo `key` hoặc `category`.

 *

 * @param {Array<object>} rows

 * @param {string} rowKey

 * @param {(row: object) => object} updater

 * @returns {Array<object>}

 */

const updateAttachmentRow = (rows, rowKey, updater) =>

    rows.map((row) => {

        const currentKey = row.key ?? row.category;

        return currentKey === rowKey ? updater(row) : row;

    });

/**

 * Tạo khóa định danh trạng thái bận cho từng nút thao tác trên từng dòng.

 *

 * @param {string} groupKey

 * @param {string} rowKey

 * @param {string} action

 * @returns {string}

 */

export const buildActionBusyKey = (groupKey, rowKey, action) =>

    `${groupKey}:${rowKey}:${action}`;

/**

 * Zustand store quản lý state cục bộ của tab Tổng quan.

 *

 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<object>>}

 */

export const useOverviewStore = create((set, get) => ({

    ...INITIAL_STATE,

    /**

     * Đồng bộ dữ liệu khởi tạo/cập nhật từ BPM context vào store của tab.

     *

     * @param {object} context

     * @returns {void}

     */

    hydrateFromContext: (context) => {

        if (!context) return;

        const generalInfo = resolveGeneralInfo(context);

        const branchOfficerInfo = resolveBranchOfficerInfo(context);

        const attachments = resolveOverviewAttachments(context);

        set((state) => ({

            generalInfo: { ...generalInfo, ...state.generalInfo },

            branchOfficerInfo: { ...branchOfficerInfo, ...state.branchOfficerInfo },

            customerRows: state.customerRows.length

                ? state.customerRows

                : attachments.customerRows ?? [],

            bpmRows: state.bpmRows.length

                ? state.bpmRows

                : attachments.bpmRows ?? [],

            eeRows: state.eeRows.length

                ? state.eeRows

                : attachments.eeRows ?? [],

            generalNote: state.generalNote || attachments.generalNote || '',

            bankOpinion: state.bankOpinion || attachments.bankOpinion || '',

        }));

    },

    /**

     * Tải dữ liệu chi tiết tab Tổng quan từ service.

     *

     * @param {object} [params={}]

     * @returns {Promise<void>}

     */

    fetchDetail: async (params = {}) => {

        set({ loading: true, error: null });

        try {

            const detail = await getOverviewDetail(params);

            if (!detail) {

                set({ loading: false });

                return;

            }

            set((state) => ({

                generalInfo: detail.generalInfo

                    ? { ...state.generalInfo, ...detail.generalInfo }

                    : state.generalInfo,

                branchOfficerInfo: detail.branchOfficerInfo

                    ? { ...state.branchOfficerInfo, ...detail.branchOfficerInfo }

                    : state.branchOfficerInfo,

                customerRows: detail.customerRows ?? state.customerRows,

                bpmRows: detail.bpmRows ?? state.bpmRows,

                eeRows: detail.eeRows ?? state.eeRows,

                generalNote: detail.generalNote ?? state.generalNote,

                bankOpinion: detail.bankOpinion ?? state.bankOpinion,

                loading: false,

            }));

        } catch (err) {

            set({

                loading: false,

                error: err?.message || 'Không tải được dữ liệu tab Tổng quan',

            });

        }

    },

    /**

     * Gửi payload `fileRequest` lên service và cập nhật tệp vào danh mục tương ứng.

     *

     * @param {object} payload

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @param {string} payload.action

     * @param {object} payload.fileRequest

     * @returns {Promise<object | null>}

     */

    uploadFile: async ({ groupKey, rowKey, action, fileRequest }) => {

        const busyKey = buildActionBusyKey(groupKey, rowKey, action);

        set((state) => ({ busyActions: { ...state.busyActions, [busyKey]: true } }));

        try {

            const uploaded = await uploadOverviewAttachment(fileRequest);

            const newFileItem = uploaded?.file ?? {

                id: uploaded?.id ?? `${Date.now()}`,

                name: uploaded?.name ?? fileRequest.stream.fileName,

                mimeType: fileRequest.stream.mimeType,

                contentLength: fileRequest.stream.contentLength,

                showInfo: true,

                removable: true,

            };

            set((state) => ({

                [groupKey]: updateAttachmentRow(state[groupKey] ?? [], rowKey, (row) => ({

                    ...row,

                    files: [...(row.files ?? []), newFileItem],

                    status: uploaded?.status ?? row.status,

                })),

            }));

            return newFileItem;

        } finally {

            set((state) => {

                const nextBusy = { ...state.busyActions };

                delete nextBusy[busyKey];

                return { busyActions: nextBusy };

            });

        }

    },

    /**

     * Xóa tệp đính kèm khỏi danh mục.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @param {string | { id?: string, name: string }} payload.file

     * @returns {Promise<void>}

     */

    removeFile: async ({ bpmId, groupKey, rowKey, file }) => {

        const isString = typeof file === 'string';

        const fileName = isString ? file : file.name;

        const fileId = isString ? undefined : file.id;

        await removeOverviewAttachment({

            bpmId,

            groupKey,

            categoryKey: rowKey,

            fileId,

            fileName,

        });

        set((state) => ({

            [groupKey]: updateAttachmentRow(state[groupKey] ?? [], rowKey, (row) => ({

                ...row,

                files: (row.files ?? []).filter((item) => {

                    if (typeof item === 'string') return item !== fileName;

                    if (fileId && item.id) return item.id !== fileId;

                    return item.name !== fileName;

                }),

            })),

        }));

    },

    /**

     * Sinh biểu mẫu hồ sơ BPM tự động cho một danh mục.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @returns {Promise<object | null>}

     */

    generateDocument: async ({ bpmId, groupKey, rowKey }) => {

        const busyKey = buildActionBusyKey(groupKey, rowKey, 'generate');

        set((state) => ({ busyActions: { ...state.busyActions, [busyKey]: true } }));

        try {

            const generated = await generateOverviewDocument({

                bpmId,

                categoryKey: rowKey,

            });

            if (generated?.file || generated?.name) {

                const docItem = generated.file ?? {

                    id: generated.id ?? `${Date.now()}`,

                    name: generated.name,

                    showInfo: false,

                    removable: true,

                };

                set((state) => ({

                    [groupKey]: updateAttachmentRow(state[groupKey] ?? [], rowKey, (row) => ({

                        ...row,

                        files: [...(row.files ?? []), docItem],

                    })),

                }));

            }

            return generated;

        } finally {

            set((state) => {

                const nextBusy = { ...state.busyActions };

                delete nextBusy[busyKey];

                return { busyActions: nextBusy };

            });

        }

    },

    /**

     * Kích hoạt OCR / OCR toàn văn và cập nhật cột Trạng thái.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @param {boolean} [payload.fullText=false]

     * @returns {Promise<object | null>}

     */

    runOcr: async ({ bpmId, groupKey, rowKey, fullText = false }) => {

        const busyKey = buildActionBusyKey(groupKey, rowKey, 'ocr');

        set((state) => ({ busyActions: { ...state.busyActions, [busyKey]: true } }));

        try {

            const result = await triggerOverviewOcr({

                bpmId,

                categoryKey: rowKey,

                fullText,

            });

            set((state) => ({

                [groupKey]: updateAttachmentRow(state[groupKey] ?? [], rowKey, (row) => ({

                    ...row,

                    status: result?.status ?? 'Chờ xử lý OCR',

                })),

            }));

            return result;

        } finally {

            set((state) => {

                const nextBusy = { ...state.busyActions };

                delete nextBusy[busyKey];

                return { busyActions: nextBusy };

            });

        }

    },

    /**

     * Làm mới trạng thái xử lý OCR của dòng tài liệu.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @returns {Promise<object | null>}

     */

    refreshOcrStatus: async ({ bpmId, groupKey, rowKey }) => {

        const busyKey = buildActionBusyKey(groupKey, rowKey, 'refresh');

        set((state) => ({ busyActions: { ...state.busyActions, [busyKey]: true } }));

        try {

            const result = await getOverviewOcrStatus({

                bpmId,

                categoryKey: rowKey,

            });

            if (result?.status !== undefined) {

                set((state) => ({

                    [groupKey]: updateAttachmentRow(state[groupKey] ?? [], rowKey, (row) => ({

                        ...row,

                        status: result.status,

                    })),

                }));

            }

            return result;

        } finally {

            set((state) => {

                const nextBusy = { ...state.busyActions };

                delete nextBusy[busyKey];

                return { busyActions: nextBusy };

            });

        }

    },

    setGeneralNote: (value) => set({ generalNote: value }),

    setBankOpinion: (value) => set({ bankOpinion: value }),

    persistNotes: async (bpmId) => {

        const { generalNote, bankOpinion } = get();

        set({ savingNotes: true });

        try {

            await saveOverviewNotes({ bpmId, generalNote, bankOpinion });

        } finally {

            set({ savingNotes: false });

        }

    },

    reset: () => set({ ...INITIAL_STATE }),

}));