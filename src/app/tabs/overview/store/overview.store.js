import {create} from 'zustand';

import {resolveGeneralInfo} from '../components/overview-general-info/overview-general-info.resolve.js';

import {
    resolveBranchOfficerInfo
} from '../components/overview-branch-officer-info/overview-branch-officer-info.resolve.js';

import {
    enrichAttachmentCategory,
    resolveOverviewAttachments,
} from '../components/overview-attachments/overview-attachments.resolve.js';

import {
    getOwgtMast,
    getAppMast,
    getCateMainList,
    getCateMain,
    uploadOverviewAttachment,
    removeOverviewAttachment,
    generateOverviewDocument,
    triggerOverviewOcrGdn,
    triggerOverviewOcrTxtv,
    viewOverviewOcrGdn,
    viewOverviewOcrTxtv,
    applyOverviewOcrGdn,
    applyOverviewOcrTxtv,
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

    appMast: {},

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

 * @param {string} cateCd

 * @param {(row: object) => object} updater

 * @returns {Array<object>}

 */

const updateAttachmentRow = (rows, cateCd, updater) =>

    rows.map((row) => {

        const currentKey = row.cateCd ;

        return currentKey === cateCd ? updater(row) : row;

    });

const setBusyAction = (set, busyKey) => {
    set((state) => ({
        busyActions: {...state.busyActions, [busyKey]: true},
    }));
};

const clearBusyAction = (set, busyKey) => {
    set((state) => {
        const nextBusy = {...state.busyActions};
        delete nextBusy[busyKey];
        return {busyActions: nextBusy};
    });
};

const updateRowStatus = (set, groupKey, cateCd, status) => {
    set((state) => ({
        [groupKey]: updateAttachmentRow(state[groupKey] ?? [], cateCd, (row) => ({
            ...row,
            status,
        })),
    }));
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

     *

     * @param {object} context

     * @returns {void}

     */

    hydrateFromContext: (context) => {

        if (!context) return;

        const generalInfo = resolveGeneralInfo(context);

        const branchOfficerInfo = resolveBranchOfficerInfo(context);

        const attachments = resolveOverviewAttachments(context, get().appMast);

        set((state) => ({

            generalInfo: {...generalInfo, ...state.generalInfo},

            branchOfficerInfo: {...branchOfficerInfo, ...state.branchOfficerInfo},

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

     * Tải dữ liệu chi tiết tab Tổng quan từ các service (`getOwgtMast`, `getAppMast`, `getCateMainList`)

     * với loading cục bộ, không chặn tab khác.

     *

     * @param {object} [params={}]

     * @param {string} [params.bpmId]

     * @param {string} [params.userAd]

     * @returns {Promise<void>}

     */

    fetchDetail: async ({bpmId, userAd} = {}) => {

        set({loading: true, error: null});

        try {

            const [owgtMast, appMast, cateMainList] = await Promise.all([

                getOwgtMast(bpmId, userAd),

                getAppMast(bpmId, userAd),

                getCateMainList(bpmId, userAd),

            ]);

            const resolvedAttachments = Array.isArray(cateMainList)

                ? resolveOverviewAttachments(cateMainList, appMast)

                : null;

            set((state) => ({

                generalInfo: owgtMast?.generalInfo

                    ? {...state.generalInfo, ...owgtMast.generalInfo}

                    : state.generalInfo,

                branchOfficerInfo: owgtMast?.branchOfficerInfo

                    ? {...state.branchOfficerInfo, ...owgtMast.branchOfficerInfo}

                    : state.branchOfficerInfo,

                appMast: appMast ?? state.appMast,

                customerRows: resolvedAttachments?.customerRows ?? state.customerRows,

                bpmRows: resolvedAttachments?.bpmRows ?? state.bpmRows,

                eeRows: resolvedAttachments?.eeRows ?? state.eeRows,

                generalNote: owgtMast?.generalNote ?? state.generalNote,

                bankOpinion: owgtMast?.bankOpinion ?? state.bankOpinion,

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

     * Gọi `getCateMain` lấy dữ liệu mới nhất của danh mục, chuẩn hóa qua `enrichAttachmentCategory`

     * và cập nhật trực tiếp vào dòng tương ứng trên store.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.cateCd

     * @returns {Promise<object | null>}

     */

    refreshCategory: async ({bpmId, groupKey, cateCd, busyAction}) => {

        const busyKey = busyAction
            ? buildActionBusyKey(groupKey, cateCd, busyAction)
            : null;

        if (busyKey) {
            setBusyAction(set, busyKey);
        }

        try {

            const latestCategory = await getCateMain(bpmId, cateCd);

            if (!latestCategory) {

                return null;

            }

            const enrichedCategory = enrichAttachmentCategory(latestCategory, get().appMast);

            set((state) => ({

                [groupKey]: updateAttachmentRow(
                    state[groupKey] ?? [],
                    cateCd,
                    () => enrichedCategory,
                ),

            }));

            return enrichedCategory;

        } finally {

            if (busyKey) {
                clearBusyAction(set, busyKey);
            }

        }

    },

    /**

     * Tải tệp đính kèm mới lên danh mục tương ứng.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} payload.rowKey

     * @param {string} payload.action

     * @param {File} payload.file

     * @returns {Promise<object | null>}

     */

    uploadFile: async ({bpmId, groupKey, rowKey, action, file}) => {

        const busyKey = buildActionBusyKey(groupKey, rowKey, action);

        set((state) => ({busyActions: {...state.busyActions, [busyKey]: true}}));

        try {

            await uploadOverviewAttachment({

                bpmId,

                groupKey,

                categoryKey: rowKey,

                file,

            });

            return await get().refreshCategory({bpmId, groupKey, cateCd: rowKey});

        } finally {

            set((state) => {

                const nextBusy = {...state.busyActions};

                delete nextBusy[busyKey];

                return {busyActions: nextBusy};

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

    removeFile: async ({bpmId, groupKey, rowKey, cateCd, file}) => {

        const targetCateCd = cateCd ?? rowKey;

        const isString = typeof file === 'string';

        const fileName = isString ? file : (file.fileName ?? file.name);

        const fileId = isString ? undefined : (file.fileId ?? file.id);

        await removeOverviewAttachment({

            bpmId,

            groupKey,

            categoryKey: targetCateCd,

            fileId,

            fileName,

        });

        return await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

    },

    /**

     * Sinh biểu mẫu hồ sơ BPM tự động cho một danh mục.

     *

     * @param {object} payload

     * @param {string} [payload.bpmId]

     * @param {string} payload.groupKey

     * @param {string} [payload.cateCd]

     * @param {string} [payload.rowKey]

     * @returns {Promise<object | null>}

     */

    generateDocument: async ({bpmId, groupKey, cateCd, rowKey}) => {

        const targetCateCd = cateCd ?? rowKey;

        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'generate');

        setBusyAction(set, busyKey);

        try {

            const generated = await generateOverviewDocument({

                bpmId,

                categoryKey: targetCateCd,

            });

            await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

            return generated;

        } finally {

            clearBusyAction(set, busyKey);

        }

    },

    runOcrGdn: async ({bpmId, userAd, cateCd, rowKey, groupKey}) => {
        const targetCateCd = cateCd ?? rowKey;
        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'ocr-gdn');
        setBusyAction(set, busyKey);

        try {
            const result = await triggerOverviewOcrGdn({
                bpmId,
                userAd,
                cateCd: targetCateCd,
            });

            await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    viewOcrGdn: async ({bpmId, groupKey, rowKey}) => {
        const busyKey = buildActionBusyKey(groupKey, rowKey, 'view-ocr-gdn');
        setBusyAction(set, busyKey);

        try {
            const result = await viewOverviewOcrGdn({
                bpmId,
                categoryKey: rowKey,
            });

            if (result?.status !== undefined) {
                updateRowStatus(set, groupKey, rowKey, result.status);
            }

            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    applyOcrGdn: async ({bpmId, groupKey, cateCd, rowKey}) => {
        const targetCateCd = cateCd ?? rowKey;
        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'apply-ocr-gdn');
        setBusyAction(set, busyKey);

        try {
            const result = await applyOverviewOcrGdn({
                bpmId,
                categoryKey: targetCateCd,
            });

            await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    runOcrTxtv: async ({bpmId, userAd, cateCd, rowKey, groupKey}) => {
        const targetCateCd = cateCd ?? rowKey;
        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'ocr-txtv');
        setBusyAction(set, busyKey);

        try {
            const result = await triggerOverviewOcrTxtv({
                bpmId,
                userAd,
                cateCd: targetCateCd,
            });

            await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    viewOcrTxtv: async ({bpmId, groupKey, rowKey}) => {
        const busyKey = buildActionBusyKey(groupKey, rowKey, 'view-ocr-txtv');
        setBusyAction(set, busyKey);

        try {
            const result = await viewOverviewOcrTxtv({
                bpmId,
                categoryKey: rowKey,
            });

            if (result?.status !== undefined) {
                updateRowStatus(set, groupKey, rowKey, result.status);
            }

            return result;
        } finally {
            clearBusyAction(set, busyKey);
        }
    },

    applyOcrTxtv: async ({bpmId, groupKey, cateCd, rowKey}) => {
        const targetCateCd = cateCd ?? rowKey;
        const busyKey = buildActionBusyKey(groupKey, targetCateCd, 'apply-ocr-txtv');
        setBusyAction(set, busyKey);

        try {
            const result = await applyOverviewOcrTxtv({
                bpmId,
                categoryKey: targetCateCd,
            });

            await get().refreshCategory({bpmId, groupKey, cateCd: targetCateCd});

            return result;
        } finally {
            clearBusyAction(set, busyKey);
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

    refreshOcrStatus: async ({bpmId, groupKey, rowKey, cateCd}) => {
        const targetCateCd = cateCd ?? rowKey;

        await getOverviewOcrStatus({
            bpmId,
            cateCd: targetCateCd,
            categoryKey: targetCateCd,
        });

        return get().refreshCategory({
            bpmId,
            groupKey,
            cateCd: targetCateCd,
            busyAction: 'refresh',
        });
    },

    /**

     * Cập nhật giá trị ô Ghi chú - Tổng quan trên giao diện.

     *

     * @param {string} value

     * @returns {void}

     */

    setGeneralNote: (value) => set({generalNote: value}),

    /**

     * Cập nhật giá trị ô Ý kiến ngân hàng trên giao diện.

     *

     * @param {string} value

     * @returns {void}

     */

    setBankOpinion: (value) => set({bankOpinion: value}),

    setGeneralInfoField: (key, value) =>
        set((state) => ({
            generalInfo: {
                ...state.generalInfo,
                [key]: value,
            },
        })),

    setBranchOfficerField: (key, value) =>
        set((state) => ({
            branchOfficerInfo: {
                ...state.branchOfficerInfo,
                [key]: value,
            },
        })),

    /**

     * Lưu đồng thời Ghi chú - Tổng quan và Ý kiến ngân hàng xuống service.

     *

     * @param {string} [bpmId]

     * @returns {Promise<void>}

     */

    persistNotes: async (bpmId) => {

        const {generalNote, bankOpinion} = get();

        set({savingNotes: true});

        try {

            await saveOverviewNotes({bpmId, generalNote, bankOpinion});

        } finally {

            set({savingNotes: false});

        }

    },

    /**

     * Khôi phục toàn bộ state tab về giá trị mặc định.

     *

     * @returns {void}

     */

    reset: () => set({...INITIAL_STATE}),

}));