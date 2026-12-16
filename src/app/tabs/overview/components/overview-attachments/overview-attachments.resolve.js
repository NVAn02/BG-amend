import {
    ACTION_TOKEN,
    ATTACHMENT_RULE_GROUPS,
    CHANNEL,
    DELETE_MODE,
    VISIBLE_MODE,
} from '../../constants/overview-attachment-rules.config.js';

const STATUS_LABELS = Object.freeze({
    WAITING_OCR: 'Chờ xử lý OCR',
    WAITING_CONFIRM: 'Chờ xác nhận OCR',
    CONFIRMED: 'Chờ xác nhận OCR',
    FAILED: 'OCR thất bại',
    APPROVED: 'Đã xác nhận OCR',
    FILLED: 'Đã áp dụng OCR',
    REJECTED: 'Đã từ chối OCR',
});

const KNOWN_OCR_STATES = Object.keys(STATUS_LABELS);
const VIEWABLE_OCR_STATES = new Set(['APPROVED', 'FILLED']);
const UPLOAD_ACTION_TYPES = new Set(['upload-pdf', 'upload-other']);

/**
 * Chuẩn hóa thông tin từ `appMast` sang context thống nhất để đối chiếu bảng quy tắc.
 *
 * @param {object | null | undefined} appMast
 * @returns {{
 *   appStat: string,
 *   chanId: string,
 *   editFlag: string,
 *   step: string,
 *   tfRouteFlg: string | null,
 *   isCheckAML: boolean,
 *   amdType: string | null,
 *   amdFlagOthr: Array<string>,
 *   signTypeFlg: string,
 *   isMaker: boolean,
 *   userRole: string
 * }}
 */
export const buildRuleContext = (appMast) => {
    const sourceField = (key, legacyKey) => Object.prototype.hasOwnProperty.call(appMast ?? {}, key)
        ? appMast[key]
        : appMast?.[legacyKey];
    const rawChanId = String(appMast?.chanId ?? '').trim().toUpperCase().replace(/-/g, '_');
    const rawTfRoute = String(sourceField('tfRouteFlag', 'tfRouteFlg') ?? '').trim().toUpperCase();
    const rawAmdType = String(appMast?.amdType ?? '').trim().toUpperCase();
    const rawAmdFlagOthr = Array.isArray(appMast?.amdFlagOthr)
        ? appMast.amdFlagOthr.map((flag) => String(flag ?? '').trim().toUpperCase()).filter(Boolean)
        : [];

    return {
        appStat: String(appMast?.appStat ?? '').trim().toUpperCase(),
        chanId: rawChanId,
        editFlag: String(sourceField('editFlg', 'editFlag') ?? '').trim().toUpperCase(),
        step: String(appMast?.step ?? '').trim().toUpperCase(),
        tfRouteFlg: rawTfRoute || null,
        isCheckAML: Boolean(sourceField('amlCheckReq', 'isCheckAML')),
        amdType: rawAmdType || null,
        amdFlagOthr: rawAmdFlagOthr,
        signTypeFlg: String(sourceField('signTypeFlag', 'signTypeFlg') ?? '').trim().toUpperCase(),
        isMaker: Boolean(appMast?.isMaker),
        userRole: String(appMast?.userRole ?? '').trim().toUpperCase(),
    };
};

/**
 * Tìm nhóm quy tắc đầu tiên khớp với `(appStat, chanId, editFlag, step)`.
 *
 * @param {ReturnType<typeof buildRuleContext>} ctx
 * @returns {object | null}
 */
const findRuleGroup = (ctx) =>
    ATTACHMENT_RULE_GROUPS.find((group) => group.match(ctx)) ?? null;

/**
 * Tìm quy tắc của một danh mục cụ thể trong nhóm đang khớp.
 *
 * @param {object} category
 * @param {ReturnType<typeof buildRuleContext>} ctx
 * @returns {{ group: object | null, rule: object | null }}
 */
const findCategoryRule = (category, ctx) => {
    const group = findRuleGroup(ctx);
    if (!group) {
        return { group: null, rule: null };
    }

    const cateCd = String(category?.cateCd ?? '').trim().toUpperCase();
    return {
        group,
        rule: group.categories[cateCd] ?? null,
    };
};

/**
 * Kiểm tra danh mục có thuộc nhóm "Hồ sơ khác" hay không.
 *
 * @param {object} category
 * @returns {boolean}
 */
const isOtherDocumentCategory = (category) => {
    const cateCd = String(category?.cateCd ?? '').trim().toUpperCase();
    const cateName = String(category?.cateName ?? '').trim().toLowerCase();
    return (
        cateCd === 'BGF10' ||
        cateCd === 'BGF22' ||
        cateCd === 'BGF33' ||
        cateName.includes('hồ sơ khác')
    );
};

/**
 * Kiểm tra danh mục đã có ít nhất 1 tệp hay chưa.
 *
 * @param {object} category
 * @returns {boolean}
 */
const hasFiles = (category) =>
    Array.isArray(category?.cateFiles) && category.cateFiles.length > 0;

/**
 * Kiểm tra tệp có nguồn `fileServ` / `file_serv` là `A497_BPM` (hoặc `A497-BPM`) hay không.
 *
 * @param {object} file
 * @returns {boolean}
 */
const isBpmFileServ = (file) => {
    const normalized = String(file?.fileServ ?? file?.file_serv ?? '')
        .trim()
        .toUpperCase()
        .replace(/-/g, '_');
    return normalized === CHANNEL.BPM;
};

/**
 * Trích xuất trạng thái OCR hiện tại của danh mục theo `KNOWN_OCR_STATES`, hoặc `null`.
 *
 * @param {object} category
 * @returns {string | null}
 */
const getCategoryOcrStat = (category) => {
    const files = Array.isArray(category?.cateFiles) ? category.cateFiles : [];
    const states = [];

    for (const file of files) {
        const directStat = String(file?.ocrStat ?? '').trim().toUpperCase();
        if (directStat) {
            states.push(directStat);
        }

        const ocrRes = Array.isArray(file?.cateOcrRes) ? file.cateOcrRes : [];
        for (const item of ocrRes) {
            const resStat = String(item?.ocrStat ?? '').trim().toUpperCase();
            if (resStat) {
                states.push(resStat);
            }
        }
    }

    for (const known of KNOWN_OCR_STATES) {
        if (states.includes(known)) {
            return known;
        }
    }

    const cateStat = String(category?.cateStat ?? '').trim().toUpperCase();
    if (KNOWN_OCR_STATES.includes(cateStat)) {
        return cateStat;
    }

    return null;
};

/**
 * Kiểm tra danh mục có tệp nào đạt trạng thái OCR `APPROVED` hoặc `FILLED` hay không.
 *
 * @param {object} category
 * @returns {boolean}
 */
const hasViewableOcrResult = (category) => VIEWABLE_OCR_STATES.has(getCategoryOcrStat(category));

/**
 * Xác định cụm nút OCR theo trạng thái `ocrStat`:
 * - null / FAILED / REJECTED -> nút OCR
 * - WAITING_OCR              -> nút Trạng thái (refresh)
 * - WAITING_CONFIRM / CONFIRMED -> nút Xem kết quả OCR + Trạng thái
 * - APPROVED / FILLED        -> nút Xem kết quả OCR + Áp dụng OCR + Trạng thái
 *
 * @param {boolean} isFullText
 * @param {object} category
 * @returns {Array<{ action: string, label: string, fullText?: boolean }>}
 */
const expandOcrClusterActions = (isFullText, category) => {
    if (!hasFiles(category)) return [];

    const ocrStat = getCategoryOcrStat(category);
    const ocrAction = isFullText
        ? { action: 'ocr-txtv', label: 'OCR toàn văn' }
        : { action: 'ocr-gdn', label: 'OCR' };
    const viewAction = isFullText
        ? { action: 'view-ocr-txtv', label: 'Xem kết quả OCR toàn văn' }
        : { action: 'view-ocr-gdn', label: 'Xem kết quả OCR GDN' };
    const applyAction = isFullText
        ? { action: 'apply-ocr-txtv', label: 'Áp dụng OCR toàn văn' }
        : { action: 'apply-ocr-gdn', label: 'Áp dụng OCR GDN' };
    const refreshAction = { action: 'refresh', label: 'Trạng thái' };

    switch (ocrStat) {
        case 'WAITING_OCR':
            return [refreshAction];

        case 'WAITING_CONFIRM':
        case 'CONFIRMED':
            return [viewAction, refreshAction];

        case 'APPROVED':
            return [viewAction, applyAction, refreshAction];
        
        case 'FILLED':
             return [viewAction, applyAction];

        default:
            return [ocrAction];
    }
};

/**
 * Chuyển đổi token quy tắc sang danh sách nút `ActionButton` tương ứng.
 *
 * @param {string} token
 * @param {object} category
 * @returns {Array<{ action: string, label: string, uploadType?: string, fullText?: boolean }>}
 */
const expandActionToken = (token, category) => {
    const cateCd = String(category?.cateCd ?? '').trim().toUpperCase();

    switch (token) {
        case ACTION_TOKEN.OCR_GDN:
            return expandOcrClusterActions(false, category);

        case ACTION_TOKEN.OCR_TXTV:
            return expandOcrClusterActions(true, category);

        case ACTION_TOKEN.VIEW_OCR_ONLY:
            if (!hasViewableOcrResult(category)) return [];
            if (cateCd === 'BGF38') {
                return [{ action: 'view-ocr-txtv', label: 'Xem kết quả OCR toàn văn' }];
            }
            return [{ action: 'view-ocr-gdn', label: 'Xem kết quả OCR GDN' }];

        case ACTION_TOKEN.UPLOAD:
            if (isOtherDocumentCategory(category)) {
                return [{ action: 'upload-other', label: 'Tải lên' }];
            }
            return [{ action: 'upload-pdf', label: 'Tải lên' }];

        case ACTION_TOKEN.GENERATE:
            return [{ action: 'generate', label: 'Tạo hồ sơ' }];

        default:
            return [];
    }
};

/**
 * Xác định một danh mục hồ sơ có được phép hiển thị trên màn hình hiện tại hay không.
 *
 * @param {object} category
 * @param {object | null | undefined} [appMast]
 * @returns {boolean}
 */
export const resolveCategoryVisible = (category, appMast) => {
    const ctx = buildRuleContext(appMast);
    const { group, rule } = findCategoryRule(category, ctx);

    // Fallback khi appMast chưa khớp nhóm nào: hiển thị toàn bộ danh mục ở chế độ chỉ xem
    if (!group) return true;
    if (!rule) return false;

    if (rule.visible === VISIBLE_MODE.HAS_FILE) {
        return hasFiles(category);
    }

    if (typeof rule.visible === 'function') {
        return Boolean(rule.visible(ctx, category));
    }

    return true;
};

/**
 * Xác định danh sách nút thao tác (`actions`) cho từng danh mục hồ sơ theo `appMast`.
 *
 * @param {object} category
 * @param {object | null | undefined} [appMast]
 * @returns {Array<{ action: string, label: string, uploadType?: string, fullText?: boolean, disabled?: boolean }>}
 */
export const resolveCategoryActions = (category, appMast) => {
    const ctx = buildRuleContext(appMast);
    const { rule } = findCategoryRule(category, ctx);
    if (!rule?.actions?.length) return [];

    const hideUpload = Boolean(rule.hideUploadWhenHasFile && hasFiles(category));

    return rule.actions
        .map((item) => (typeof item === 'string' ? { token: item } : item))
        .filter(({ when }) => !when || Boolean(when(ctx, category)))
        .flatMap(({ token }) => expandActionToken(token, category))
        .filter((action) => !(hideUpload && UPLOAD_ACTION_TYPES.has(action.action)));
};

/**
 * Xác định có cho phép xóa một tệp cụ thể hay không theo `appMast`.
 *
 * @param {object} category
 * @param {object} file
 * @param {object | null | undefined} [appMast]
 * @returns {boolean}
 */
export const resolveFileDeletable = (category, file, appMast) => {
    const ctx = buildRuleContext(appMast);
    const { rule } = findCategoryRule(category, ctx);
    if (!rule) return false;

    if (typeof rule.delete === 'function') {
        return Boolean(rule.delete(ctx, category, file, { isBpmFileServ, hasFiles }));
    }

    if (rule.delete === DELETE_MODE.ALL) {
        return true;
    }

    if (rule.delete === DELETE_MODE.BPM_FILE_ONLY) {
        return isBpmFileServ(file);
    }

    return false;
};

/**
 * Xác định trạng thái hiển thị (`status`) của danh mục từ `cateStat` hoặc `cateFiles`.
 *
 * @param {object} category
 * @returns {string}
 */
export const resolveCategoryStatus = (category) => {
    const ocrStat = getCategoryOcrStat(category);
    if (!ocrStat) return '';

    return STATUS_LABELS[ocrStat] ?? '';
};

/**
 * Xác định ghi chú cấp danh mục (`note`) từ dữ liệu danh mục hoặc quy tắc hiển thị.
 *
 * @param {object} category
 * @param {object | null | undefined} [appMast]
 * @returns {string}
 */
export const resolveCategoryNote = (category, appMast) => {
    const directNote = String(
        category?.note ?? category?.cateNote ?? category?.remark ?? '',
    ).trim();
    if (directNote) return directNote;

    const ctx = buildRuleContext(appMast);
    const { rule } = findCategoryRule(category, ctx);
    return String(rule?.note ?? '').trim();
};

/**
 * Giữ nguyên toàn bộ field của danh mục gốc và bổ sung các field `actions`, `status`, `note`, `deletable`.
 *
 * @param {object} category
 * @param {object | null | undefined} [appMast]
 * @returns {object}
 */
export const enrichAttachmentCategory = (category, appMast) => {
    const cateFiles = Array.isArray(category?.cateFiles)
        ? category.cateFiles.map((file) => ({
            ...file,
            deletable: resolveFileDeletable(category, file, appMast),
        }))
        : [];

    return {
        ...category,
        cateFiles,
        actions: resolveCategoryActions(category, appMast),
        status: resolveCategoryStatus({
            ...category,
            cateFiles,
        }),
        note: resolveCategoryNote(category, appMast),
    };
};

/**
 * Trích xuất danh sách danh mục thô từ BPM context hoặc fallback về `MOCK_CATEGORY_LIST`.
 *
 * @param {object | Array<object>} context
 * @returns {Array<object>}
 */
const extractCategoryList = (context) => {
    if (Array.isArray(context)) return context;

    const candidates = [
        context?.amend?.categoryList,
        context?.amend?.attachments,
        context?.categoryList,
        context?.attachments,
    ];

    return candidates.find((item) => Array.isArray(item) && item.length > 0) ?? [];
};

/**
 * Chuẩn hóa dữ liệu tài liệu đính kèm cho 3 bảng (Hồ sơ khách hàng, Hồ sơ BPM, Hồ sơ EE)
 * và 2 ô ghi chú của tab Tổng quan dựa theo `appMast`.
 *
 * @param {object | Array<object>} context
 * @param {object | null | undefined} [appMast]
 * @returns {{
 *   customerRows: Array<object>,
 *   bpmRows: Array<object>,
 *   eeRows: Array<object>,
 *   generalNote: string,
 *   bankOpinion: string
 * }}
 */
export const resolveOverviewAttachments = (context, appMast) => {
    const rawList = extractCategoryList(context);
    const visibleList = rawList.filter((item) => resolveCategoryVisible(item, appMast));
    const enrichedList = visibleList.map((item) => enrichAttachmentCategory(item, appMast));

    const sortByCateOrder = (a, b) => (a.cateOrder ?? 999) - (b.cateOrder ?? 999);

    const customerRows = enrichedList
        .filter((item) => String(item.cateType ?? '').toUpperCase() === 'CUST')
        .sort(sortByCateOrder);

    const bpmRows = enrichedList
        .filter((item) => String(item.cateType ?? '').toUpperCase() === 'BPM')
        .sort(sortByCateOrder);

    const eeRows = enrichedList
        .filter((item) => String(item.cateType ?? '').toUpperCase() === 'EE')
        .sort(sortByCateOrder);

    const generalNote = String(
        context?.amend?.generalNote ?? context?.generalNote ?? '',
    );
    const bankOpinion = String(
        context?.amend?.bankOpinion ?? context?.bankOpinion ?? '',
    );

    return {
        customerRows,
        bpmRows,
        eeRows,
        generalNote,
        bankOpinion,
    };
};
