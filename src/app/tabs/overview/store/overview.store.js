import { create } from 'zustand';
import { bpmContextStore } from '@/context/bpm-context.store.js';

import {
    enrichAttachmentCategory,
    resolveOverviewAttachments,
} from '../components/overview-attachments/overview-attachments.resolve.js';

import {
    getOwgtMast,
    getAppMast,
    getCateMainList,
    getCateMain,
    getUser,
    getListTf,
    getListRm,
    uploadFile,
    deleteFile,
    generateDocument,
    viewOcrResult,
    doOcr,
    applyOcrResult,
    updateOwgtMast,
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
    owgtMast: {},
    appMast: {},
    userInfo: null,
    tfList: [],
    rmList: [],
    customerRows: [],
    bpmRows: [],
    eeRows: [],
    loading: false,
    savingNotes: false,
    savingOwgtMast: false,
    busyActions: {},
    error: null,
});

/**
 * Số thứ tự request `fetchDetail` mới nhất; dùng để bỏ qua response cũ về muộn.
 */
let latestFetchSeq = 0;

/**
 * Thay thế một dòng cụ thể trong mảng bảng hồ sơ theo `cateCd`.
 *
 * @param {Array<object>} rows
 * @param {string} cateCd
 * @param {(row: object) => object} updater
 * @returns {Array<object>}
 */
const updateAttachmentRow = (rows, cateCd, updater) =>
    rows.map((row) => (row.cateCd === cateCd ? updater(row) : row));

const setBusyAction = (set, busyKey) => {
    set((state) => ({
        busyActions: { ...state.busyActions, [busyKey]: true },
    }));
};

const clearBusyAction = (set, busyKey) => {
    set((state) => {
        const nextBusy = { ...state.busyActions };
        delete nextBusy[busyKey];
        return { busyActions: nextBusy };
    });
};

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
 * Zustand store quản lý state cục bộ của tab Tổng quan (Thông tin chính,
 * Thông tin cán bộ chi nhánh, Tài liệu đính kèm và Ghi chú).
 *
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<object>>}
 */
export const useOverviewStore = create((set, get) => ({
    ...INITIAL_STATE,

    /**
     * Đồng bộ dữ liệu khởi tạo/cập nhật từ BPM context vào store của tab.
     * Dữ liệu đã có trên store (do người dùng sửa hoặc do `fetchDetail`) luôn được ưu tiên.
     *
     * @param {object} context
     * @returns {void}
     */
    hydrateFromContext: (context) => {
        if (!context) return;

        const state = get();
        const contextOwgtMast = context?.amend?.owgtMast ?? context?.bpm?.data?.owgtMast ?? null;
        const hasMissingOwgtKeys = Boolean(
            contextOwgtMast &&
                Object.keys(contextOwgtMast).some((key) => !(key in state.owgtMast)),
        );

        const needsCustomer = !state.customerRows.length;
        const needsBpm = !state.bpmRows.length;
        const needsEe = !state.eeRows.length;
        const attachments = (needsCustomer || needsBpm || needsEe)
            ? resolveOverviewAttachments(context, state.appMast)
            : null;

        const nextCustomer = needsCustomer && attachments?.customerRows?.length ? attachments.customerRows : null;
        const nextBpm = needsBpm && attachments?.bpmRows?.length ? attachments.bpmRows : null;
        const nextEe = needsEe && attachments?.eeRows?.length ? attachments.eeRows : null;

        if (!hasMissingOwgtKeys && !nextCustomer && !nextBpm && !nextEe) return;

        set((curr) => ({
            ...(hasMissingOwgtKeys ? { owgtMast: { ...contextOwgtMast, ...curr.owgtMast } } : {}),
            ...(nextCustomer && !curr.customerRows.length ? { customerRows: nextCustomer } : {}),
            ...(nextBpm && !curr.bpmRows.length ? { bpmRows: nextBpm } : {}),
            ...(nextEe && !curr.eeRows.length ? { eeRows: nextEe } : {}),
        }));
    },

    /**
     * Tải dữ liệu chi tiết tab Tổng quan từ các service (`getOwgtMast`, `getAppMast`, `getCateMainList`,
     * `getUser` -> `getListTf`, `getListRm`) với loading cục bộ, không chặn tab khác.
     * Response của request cũ (bị request mới thay thế) sẽ bị bỏ qua.
     *
     * @param {object} [params={}]
     * @param {string} [params.bpmId]
     * @param {string} [params.userAd]
     * @returns {Promise<void>}
     */
    fetchDetail: async ({ bpmId, userAd } = {}) => {
        latestFetchSeq += 1;
        const seq = latestFetchSeq;
        const isStale = () => seq !== latestFetchSeq;

        set({ loading: true, error: null });

        const loadOfficerOptions = async () => {
            const userInfo = await getUser(userAd);
            if (!userInfo) return { userInfo: null, tfList: [], rmList: [] };

            const resolvedUserAd = userInfo.userAd ?? userInfo.userId ?? userAd ?? '';
            const resolvedBrn = userInfo.brn ?? userInfo.brnId ?? userInfo.branchCode ?? '';
            const resolvedRole = userInfo.role ?? userInfo.roleId ?? userInfo.roleCode ?? '';

            const [tfList, rmList] = await Promise.all([
                getListTf(resolvedUserAd, resolvedBrn, resolvedRole),
                getListRm(resolvedUserAd, resolvedBrn, resolvedRole),
            ]);

            return {
                userInfo,
                tfList: Array.isArray(tfList) ? tfList : [],
                rmList: Array.isArray(rmList) ? rmList : [],
            };
        };

        try {
            const [owgtMast, appMast, cateMainList, officerOptions] = await Promise.all([
                getOwgtMast(bpmId, userAd),
                getAppMast(bpmId, userAd),
                getCateMainList(bpmId, userAd),
                loadOfficerOptions(),
            ]);

            if (isStale()) return;

            const resolvedAttachments = Array.isArray(cateMainList)
                ? resolveOverviewAttachments(cateMainList, appMast)
                : null;

            set((state) => ({
                owgtMast: owgtMast ?? {},
                appMast: appMast ?? state.appMast,
                userInfo: officerOptions.userInfo,
                tfList: officerOptions.tfList,
                rmList: officerOptions.rmList,
                customerRows: resolvedAttachments?.customerRows ?? state.customerRows,
                bpmRows: resolvedAttachments?.bpmRows ?? state.bpmRows,
                eeRows: resolvedAttachments?.eeRows ?? state.eeRows,
                loading: false,
            }));
        } catch (err) {
            if (isStale()) return;

            set({
                loading: false,
                error: err?.message || 'Không tải được dữ liệu tab Tổng quan',
            });
        }
    },

    /**
     * Gọi `getCateMain` lấy dữ liệu mới nhất của danh mục, chuẩn hóa qua `enrichAttachmentCategory`
     * và cập nhật trực tiếp vào dòng tương ứng trên store.
     *
     * @param {object} payload
     * @param {string} [payload.appId] Mặc định lấy từ dòng hiện tại
     * @param {string | number} [payload.cateId] Ưu tiên dùng để tìm dòng; nếu không có thì tìm theo `cateCd`
     * @param {string} [payload.userAd] Mặc định lấy từ BPM context
     * @param {string} payload.groupKey
     * @param {string} payload.cateCd
     * @param {string} [payload.busyAction] Action cần đánh dấu bận trong lúc tải
     * @returns {Promise<object | null>}
     */
    refreshCategory: async ({ appId, cateId, userAd, groupKey, cateCd, busyAction }) => {
        const busyKey = busyAction ? buildActionBusyKey(groupKey, cateCd, busyAction) : null;

        if (busyKey) setBusyAction(set, busyKey);

        try {
            const row = get()[groupKey]?.find((item) =>
                cateId != null ? String(item.cateId) === String(cateId) : item.cateCd === cateCd,
            );
            if (!row) throw new Error('Không tìm thấy danh mục tài liệu');

            const context = bpmContextStore.getState().context;
            const latestCategory = await getCateMain(
                appId ?? row.appId,
                cateId ?? row.cateId,
                userAd ?? context?.bpm?.system?.user_id ?? context?.user?.userId ?? '',
                busyAction === 'refresh' ? { advanceMockOcr: true } : undefined,
            );

            if (!latestCategory) return null;

            const enrichedCategory = enrichAttachmentCategory(latestCategory, get().appMast);

            set((state) => ({
                [groupKey]: updateAttachmentRow(state[groupKey] ?? [], row.cateCd, () => enrichedCategory),
            }));

            return enrichedCategory;
        } finally {
            if (busyKey) clearBusyAction(set, busyKey);
        }
    },

    /**
     * Tải tệp đính kèm mới lên danh mục tương ứng.
     *
     * @param {object} payload
     * @param {string} [payload.bpmId]
     * @param {string} payload.groupKey
     * @param {string} payload.rowKey `cateCd` của dòng
     * @param {string} payload.action
     * @param {File} payload.file
     * @returns {Promise<object | null>}
     */
    uploadFile: async ({ bpmId, groupKey, rowKey, action, file }) => {
        const busyKey = buildActionBusyKey(groupKey, rowKey, action);
        setBusyAction(set, busyKey);

        try {
            await uploadFile({ bpmId, groupKey, categoryKey: rowKey, file });
            return await get().refreshCategory({ groupKey, cateCd: rowKey });
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    /**
     * Xóa tệp theo fileId, userAd rồi tải lại danh mục đang hiển thị.
     *
     * @param {{ fileId: string | number, userAd: string, groupKey: string, cateCd: string }} payload
     * @returns {Promise<object | null>}
     */
    removeFile: async ({ fileId, userAd, groupKey, cateCd }) => {
        if (fileId == null || fileId === '') throw new Error('Thiếu fileId để xóa tệp');
        await deleteFile({ fileId, userAd });
        return get().refreshCategory({ groupKey, cateCd, userAd });
    },

    /**
     * Sinh biểu mẫu hồ sơ BPM tự động cho một danh mục.
     *
     * @param {object} payload
     * @param {string} [payload.bpmId]
     * @param {string} payload.groupKey
     * @param {string} [payload.cateCd]
     * @param {string} [payload.rowKey] Bí danh của `cateCd`
     * @returns {Promise<object | null>}
     */
    generateDocument: async ({ bpmId, groupKey, cateCd, rowKey }) => {
        const targetCateCd = cateCd ?? rowKey;
        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'generate');

        setBusyAction(set, busyKey);

        try {
            const generated = await generateDocument({ bpmId, categoryKey: targetCateCd });
            await get().refreshCategory({ groupKey, cateCd: targetCateCd });
            return generated;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    runOcr: async ({ cateId, userAd, folderId }) => {
        const groupKey = Object.values(ATTACHMENT_GROUPS).find((key) =>
            get()[key].some((row) => String(row.cateId) === String(cateId)),
        );
        const row = get()[groupKey]?.find((item) => String(item.cateId) === String(cateId));
        if (!row) throw new Error('Không tìm thấy danh mục OCR');

        const action = row.cateCd === 'BGF38' ? 'ocr-txtv' : 'ocr-gdn';
        const busyKey = buildActionBusyKey(groupKey, row.cateCd, action);
        setBusyAction(set, busyKey);

        try {
            const result = await doOcr({ cateId, userAd, folderId });
            await get().refreshCategory({ appId: row.appId, cateId: row.cateId, userAd, groupKey, cateCd: row.cateCd });
            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    viewOcr: async ({ folderId, ocrId }) => {
        const matchesResult = (row) => row.cateFiles?.some((file) =>
            String(file.folderId ?? row.folderId ?? row.ocrFolderId) === String(folderId) &&
            (String(file.ocrId) === String(ocrId) ||
                file.cateOcrRes?.some((result) => String(result.ocrId) === String(ocrId))),
        );
        const groupKey = Object.values(ATTACHMENT_GROUPS).find((key) => get()[key].some(matchesResult));
        const row = get()[groupKey]?.find(matchesResult);
        const busyKey = row
            ? buildActionBusyKey(groupKey, row.cateCd, row.cateCd === 'BGF38' ? 'view-ocr-txtv' : 'view-ocr-gdn')
            : null;

        if (busyKey) setBusyAction(set, busyKey);
        try {
            return await viewOcrResult({ folderId, ocrId });
        } finally {
            if (busyKey) clearBusyAction(set, busyKey);
        }
    },

    applyOcr: async ({ cateCd, fileId, folderId }) => {
        const groupKey = Object.values(ATTACHMENT_GROUPS).find((key) =>
            get()[key].some((row) => row.cateCd === cateCd &&
                row.cateFiles?.some((file) => String(file.fileId) === String(fileId))),
        );
        const row = get()[groupKey]?.find((item) => item.cateCd === cateCd);
        if (!row) throw new Error('Không tìm thấy tệp áp dụng OCR');

        const action = cateCd === 'BGF38' ? 'apply-ocr-txtv' : 'apply-ocr-gdn';
        const busyKey = buildActionBusyKey(groupKey, cateCd, action);
        setBusyAction(set, busyKey);

        try {
            const result = await applyOcrResult({ cateCd, fileId, folderId });
            await get().refreshCategory({ appId: row.appId, cateId: row.cateId, groupKey, cateCd });
            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    /**
     * Làm mới trạng thái xử lý OCR của dòng tài liệu.
     *
     * @param {object} payload
     * @param {string} [payload.appId]
     * @param {string | number} [payload.cateId]
     * @param {string} [payload.userAd]
     * @param {string} payload.groupKey
     * @param {string} [payload.cateCd]
     * @param {string} [payload.rowKey] Bí danh của `cateCd`
     * @returns {Promise<object | null>}
     */
    refreshOcrStatus: async ({ appId, cateId, userAd, groupKey, rowKey, cateCd }) =>
        get().refreshCategory({
            appId,
            cateId,
            userAd,
            groupKey,
            cateCd: cateCd ?? rowKey,
            busyAction: 'refresh',
        }),

    /**
     * Cập nhật giá trị ô Ghi chú - Tổng quan trên giao diện.
     *
     * @param {string} value
     * @returns {void}
     */
    setGeneralNote: (value) => set((state) => ({ owgtMast: { ...state.owgtMast, noteInfo: value } })),

    /**
     * Cập nhật giá trị ô Ý kiến ngân hàng trên giao diện.
     *
     * @param {string} value
     * @returns {void}
     */
    setBankOpinion: (value) => set((state) => ({ owgtMast: { ...state.owgtMast, bankDemand: value } })),

    /**
     * Cập nhật một trường bất kỳ của `owgtMast`.
     *
     * @param {string} key
     * @param {unknown} value
     * @returns {void}
     */
    setOwgtMastField: (key, value) =>
        set((state) => ({ owgtMast: { ...state.owgtMast, [key]: value } })),

    /**
     * Lưu toàn bộ thông tin tổng quan hoặc các trường được truyền trong request.
     *
     * @param {string} appId
     * @param {object} [updateOwgtMastReq] Mặc định gửi toàn bộ `owgtMast`
     * @returns {Promise<object | null>}
     */
    persistOwgtMast: async (appId, updateOwgtMastReq) => {
        if (appId == null || appId === '') throw new Error('Thiếu appId để lưu thông tin tổng quan');

        const request = updateOwgtMastReq ?? get().owgtMast;
        set({ savingOwgtMast: true });
        try {
            return await updateOwgtMast(appId, request);
        } finally {
            set({ savingOwgtMast: false });
        }
    },

    /**
     * Chỉ lưu 2 trường ghi chú (`noteInfo`, `bankDemand`).
     *
     * @param {string} appId
     * @returns {Promise<void>}
     */
    persistNotes: async (appId) => {
        const { noteInfo, bankDemand } = get().owgtMast;

        set({ savingNotes: true });
        try {
            await get().persistOwgtMast(appId, { noteInfo, bankDemand });
        } finally {
            set({ savingNotes: false });
        }
    },

    /**
     * Khôi phục toàn bộ state tab về giá trị mặc định.
     *
     * @returns {void}
     */
    reset: () => {
        latestFetchSeq += 1;
        set({ ...INITIAL_STATE });
    },
}));
