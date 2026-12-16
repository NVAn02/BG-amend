/**
 * Bảng quy tắc hiển thị danh mục hồ sơ, cụm nút thao tác và quyền xóa tệp
 * theo đặc tả "Danh mục hồ sơ BPM" (danh_muc_ho_so.png).
 *
 * Mỗi nhóm quy tắc tương ứng 1-1 với một khối (Trạng thái + Kênh + Màn hình).
 * Danh mục KHÔNG nằm trong `categories` của nhóm khớp sẽ bị ẩn.
 */

export const CHANNEL = Object.freeze({
    BPM: 'A497_BPM',
    EFAST: 'EFAST',
});

export const DELETE_MODE = Object.freeze({
    NONE: 'NONE',
    ALL: 'ALL',
    BPM_FILE_ONLY: 'BPM_FILE_ONLY',
});

export const VISIBLE_MODE = Object.freeze({
    ALWAYS: 'ALWAYS',
    HAS_FILE: 'HAS_FILE',
});

export const ACTION_TOKEN = Object.freeze({
    OCR_GDN: 'OCR_GDN',             // ocr-gdn, view-ocr-gdn, apply-ocr-gdn, refresh
    OCR_TXTV: 'OCR_TXTV',           // ocr-txtv, view-ocr-txtv, apply-ocr-txtv, refresh
    VIEW_OCR_ONLY: 'VIEW_OCR_ONLY', // view-ocr-gdn (BGF37) | view-ocr-txtv (BGF38), chỉ khi ocrStat ∈ {APPROVED, FILLED}
    UPLOAD: 'UPLOAD',               // upload-pdf | upload-other (Hồ sơ khác: BGF10, BGF22, BGF33)
    GENERATE: 'GENERATE',           // generate (Tạo hồ sơ)
});

// ==================== HELPER & PRESET DÙNG CHUNG ====================

const forCodes = (codes, rule) => Object.fromEntries(codes.map((code) => [code, rule]));

const VIEW_ONLY = Object.freeze({ actions: [], delete: DELETE_MODE.NONE });
const VIEW_IF_HAS_FILE = Object.freeze({ actions: [], delete: DELETE_MODE.NONE, visible: VISIBLE_MODE.HAS_FILE });
const VIEW_OCR_ONLY = Object.freeze({ actions: [ACTION_TOKEN.VIEW_OCR_ONLY], delete: DELETE_MODE.NONE });
const UPLOAD_ALL = Object.freeze({ actions: [ACTION_TOKEN.UPLOAD], delete: DELETE_MODE.ALL });
const UPLOAD_BPM_ONLY = Object.freeze({ actions: [ACTION_TOKEN.UPLOAD], delete: DELETE_MODE.BPM_FILE_ONLY });
const GENERATE_ALL = Object.freeze({ actions: [ACTION_TOKEN.GENERATE], delete: DELETE_MODE.ALL });

// Cụm mã hồ sơ thường đi chung trong bảng đặc tả
const CUST_COMMON = ['BGF39', 'BGF40', 'BGF41', 'BGF10'];
const BPM_COMMON = ['BGF31', 'BGF32', 'BGF22', 'BGF27'];
const EE_APPROVED = ['BGF46', 'BGF47'];
const EE_EXTRA = ['BGF48', 'BGF49', 'BGF50', 'BGF16', 'BGF17', 'BGF33'];

const BGF38_EFAST_NOTE =
    'Lưu ý: Cán bộ có thể upload Mẫu thư bảo lãnh (bản nháp) tạo từ EE gửi cho khách hàng';

// ==================== ĐIỀU KIỆN NGHIỆP VỤ ====================

const INTERNAL_BGF45_FLAGS = new Set(['COMM', 'SUBIND', 'CREDORI']);
const CONSULT_RM_ROLES = new Set(['LC_BR_RM_MAKER', 'LC_BR_RM_CHECKER']);
const EARLY_VIEW_STATS = new Set(['01A', '01B', '02', '03', '04', '05']);
const CONSULT_STATS = new Set(['06A', '06B', '08', '09', '11']);
const MAIN_VIEW_STATS = new Set([
    '06A', '06B', '07', '08', '09', '10.1', '10.2', '11',
    '12', '13', '14', '15', '15.1', '15.2', '17', '18', '19',
]);

const canGenerateBGF45 = (ctx) =>
    ctx.amdType === 'COMMIT' ||
    (ctx.tfRouteFlg === 'BR' &&
        ctx.amdType === 'INTERNAL' &&
        ctx.amdFlagOthr.some((flag) => INTERNAL_BGF45_FLAGS.has(flag)));

const canConsultEditBGF32 = (ctx) => ctx.isMaker || CONSULT_RM_ROLES.has(ctx.userRole);
const isBGF38EditableInView = (ctx) => (ctx.appStat === '06A' || ctx.appStat === '06B') && ctx.isMaker;
const canEditBGF26InView = (ctx) => ctx.appStat === '14' && ctx.userRole === 'LC_HO_TF_MK';
const canEditBGF29InView = (ctx) =>
    ctx.isMaker &&
    (ctx.appStat === '10.1' || ((ctx.appStat === '12' || ctx.appStat === '14') && ctx.tfRouteFlg === 'HO'));
const isHiddenByCommitOrHoNonInternal = (ctx) =>
    (Boolean(ctx.amdType) && ctx.amdType === 'COMMIT') ||
    (ctx.tfRouteFlg === 'HO' && ctx.amdType !== 'INTERNAL');

// ==================== KHỐI DÙNG LẠI GIỮA CÁC NHÓM ====================

const MAKER_06_BPM_EE = Object.freeze({
    BGF42: VIEW_IF_HAS_FILE,
    BGF43: GENERATE_ALL,
    BGF44: { actions: [{ token: ACTION_TOKEN.GENERATE, when: (ctx) => ctx.amdType !== 'INTERNAL' }], delete: DELETE_MODE.ALL },
    BGF24: { actions: [{ token: ACTION_TOKEN.GENERATE, when: (ctx) => ctx.tfRouteFlg === 'HO' }], delete: DELETE_MODE.ALL },
    BGF25: { actions: [{ token: ACTION_TOKEN.GENERATE, when: (ctx) => ctx.isCheckAML }], delete: DELETE_MODE.ALL },
    BGF45: { actions: [{ token: ACTION_TOKEN.GENERATE, when: canGenerateBGF45 }], delete: DELETE_MODE.ALL },
    ...forCodes(['BGF26', 'BGF31', 'BGF32', 'BGF22'], UPLOAD_ALL),
    BGF27: VIEW_ONLY,
    BGF29: { actions: [], delete: DELETE_MODE.ALL, visible: VISIBLE_MODE.HAS_FILE },
    ...forCodes(EE_APPROVED, VIEW_ONLY),
});

const MAIN_VIEW_CATEGORIES = Object.freeze({
    BGF37: VIEW_OCR_ONLY,
    BGF38: {
        actions: [
            { token: ACTION_TOKEN.OCR_TXTV, when: isBGF38EditableInView },
            { token: ACTION_TOKEN.UPLOAD, when: isBGF38EditableInView },
            { token: ACTION_TOKEN.VIEW_OCR_ONLY, when: (ctx) => !isBGF38EditableInView(ctx) },
        ],
        hideUploadWhenHasFile: true,
        delete: (ctx, _cat, file, helpers) => isBGF38EditableInView(ctx) && helpers.isBpmFileServ(file),
    },
    ...forCodes(CUST_COMMON, VIEW_ONLY),
    BGF36: { actions: [{ token: ACTION_TOKEN.UPLOAD, when: (ctx) => ctx.isMaker }], delete: (ctx) => ctx.isMaker },

    ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF51'], VIEW_IF_HAS_FILE),
    BGF24: { ...VIEW_ONLY, visible: (ctx) => Boolean(ctx.tfRouteFlg) && ctx.tfRouteFlg !== 'BR' },
    BGF45: { ...VIEW_ONLY, visible: (ctx) => !isHiddenByCommitOrHoNonInternal(ctx) },
    ...forCodes(['BGF25', ...BPM_COMMON], VIEW_ONLY),
    BGF26: { actions: [{ token: ACTION_TOKEN.UPLOAD, when: canEditBGF26InView }], delete: canEditBGF26InView },
    BGF29: { actions: [{ token: ACTION_TOKEN.UPLOAD, when: canEditBGF29InView }], delete: canEditBGF29InView },

    ...forCodes(EE_APPROVED, VIEW_ONLY),
    ...forCodes(EE_EXTRA, VIEW_IF_HAS_FILE),
});

// ==================== 13 NHÓM QUY TẮC (KHỚP ĐẦU TIÊN) ====================

export const ATTACHMENT_RULE_GROUPS = Object.freeze([
    // 1. 01A, 03 (Quầy) | MAKER
    {
        id: '01A_03_BPM_MAKER',
        match: (ctx) =>
            ctx.step === 'MAKER' && ctx.chanId === CHANNEL.BPM && (ctx.appStat === '01A' || ctx.appStat === '03'),
        categories: {
            BGF37: { actions: [ACTION_TOKEN.OCR_GDN, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.BPM_FILE_ONLY },
            BGF38: { actions: [ACTION_TOKEN.OCR_TXTV, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.BPM_FILE_ONLY },
            ...forCodes([...CUST_COMMON, 'BGF22'], UPLOAD_BPM_ONLY),
            ...forCodes(['BGF42', 'BGF43'], GENERATE_ALL),
            ...forCodes(['BGF27', ...EE_APPROVED], VIEW_ONLY),
        },
    },

    // 2. 01B, 03 (eFAST) | MAKER
    {
        id: '01B_03_EFAST_MAKER',
        match: (ctx) =>
            ctx.step === 'MAKER' && ctx.chanId === CHANNEL.EFAST && (ctx.appStat === '01B' || ctx.appStat === '03'),
        categories: {
            BGF37: { actions: [ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.BPM_FILE_ONLY },
            BGF38: { actions: [ACTION_TOKEN.OCR_TXTV, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.BPM_FILE_ONLY, note: BGF38_EFAST_NOTE },
            ...forCodes([...CUST_COMMON, 'BGF22'], UPLOAD_BPM_ONLY),
            ...forCodes(['BGF42', 'BGF43'], GENERATE_ALL),
            ...forCodes(['BGF27', ...EE_APPROVED], VIEW_ONLY),
        },
    },

    // 3. 01A, 01B, 02, 03, 04, 05 | VIEW
    {
        id: 'EARLY_VIEW',
        match: (ctx) => ctx.step === 'VIEW' && EARLY_VIEW_STATS.has(ctx.appStat),
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF42', 'BGF43', 'BGF22', 'BGF27', ...EE_APPROVED], VIEW_ONLY),
        },
    },

    // 4. 06A; 08, 09 (Quầy); 11 (Quầy) + EDIT | MAKER
    {
        id: '06A_BPM_MAKER',
        match: (ctx) =>
            ctx.step === 'MAKER' &&
            (ctx.appStat === '06A' ||
                (ctx.chanId === CHANNEL.BPM &&
                    (ctx.appStat === '08' || ctx.appStat === '09' || (ctx.appStat === '11' && ctx.editFlag === 'EDIT')))),
        categories: {
            BGF37: { actions: [ACTION_TOKEN.OCR_GDN, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.ALL },
            BGF38: { actions: [ACTION_TOKEN.OCR_TXTV, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.ALL },
            ...forCodes([...CUST_COMMON, 'BGF36'], UPLOAD_ALL),
            ...MAKER_06_BPM_EE,
        },
    },

    // 5. 06B; 08, 09 (eFAST); 11 (eFAST) + EDIT | MAKER
    {
        id: '06B_EFAST_MAKER',
        match: (ctx) =>
            ctx.step === 'MAKER' &&
            (ctx.appStat === '06B' ||
                (ctx.chanId === CHANNEL.EFAST &&
                    (ctx.appStat === '08' || ctx.appStat === '09' || (ctx.appStat === '11' && ctx.editFlag === 'EDIT')))),
        categories: {
            BGF37: VIEW_ONLY,
            BGF38: { actions: [ACTION_TOKEN.OCR_TXTV, ACTION_TOKEN.UPLOAD], hideUploadWhenHasFile: true, delete: DELETE_MODE.BPM_FILE_ONLY },
            ...forCodes(CUST_COMMON, VIEW_ONLY),
            BGF36: UPLOAD_ALL,
            ...MAKER_06_BPM_EE,
        },
    },

    // 6. 11 + ADD | MAKER
    {
        id: '11_ADD_MAKER',
        match: (ctx) => ctx.step === 'MAKER' && ctx.appStat === '11' && ctx.editFlag === 'ADD',
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes(CUST_COMMON, VIEW_ONLY),
            ...forCodes(['BGF36', 'BGF29'], UPLOAD_ALL),
            ...forCodes(['BGF42', 'BGF43', 'BGF24', 'BGF26', ...BPM_COMMON, ...EE_APPROVED], VIEW_ONLY),
            ...forCodes(['BGF44', 'BGF45', 'BGF25'], VIEW_IF_HAS_FILE),
        },
    },

    // 7. 11 + END | MAKER
    {
        id: '11_END_MAKER',
        match: (ctx) => ctx.step === 'MAKER' && ctx.appStat === '11' && ctx.editFlag === 'END',
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF36', 'BGF26', ...BPM_COMMON, ...EE_APPROVED], VIEW_ONLY),
            ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF45', 'BGF24', 'BGF25', 'BGF29'], VIEW_IF_HAS_FILE),
        },
    },

    // 8. 06A, 06B, 08, 09, 11 | CONSULT (nền VIEW lớn + mở Tải lên/Xóa cho BGF32)
    {
        id: 'CONSULT',
        match: (ctx) => ctx.step === 'CONSULT' && CONSULT_STATS.has(ctx.appStat),
        categories: {
            ...MAIN_VIEW_CATEGORIES,
            BGF32: { actions: [{ token: ACTION_TOKEN.UPLOAD, when: canConsultEditBGF32 }], delete: canConsultEditBGF32 },
        },
    },

    // 9. 06A..19 (trừ 16) | VIEW lớn
    {
        id: 'MAIN_VIEW',
        match: (ctx) => ctx.step === 'VIEW' && MAIN_VIEW_STATS.has(ctx.appStat),
        categories: MAIN_VIEW_CATEGORIES,
    },

    // 10. 10.1 | CHECKER1
    {
        id: '10_1_CHECKER1',
        match: (ctx) => ctx.step === 'CHECKER1' && ctx.appStat === '10.1',
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF36', ...BPM_COMMON, ...EE_APPROVED], VIEW_ONLY),
            ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF24', 'BGF45', 'BGF29'], VIEW_IF_HAS_FILE),
            BGF25: { actions: [{ token: ACTION_TOKEN.GENERATE, when: (ctx) => ctx.isCheckAML }], delete: DELETE_MODE.ALL },
            BGF26: { actions: [{ token: ACTION_TOKEN.UPLOAD, when: (ctx) => ctx.isCheckAML }], delete: DELETE_MODE.ALL },
        },
    },

    // 11. 10.2 | CHECKER2
    {
        id: '10_2_CHECKER2',
        match: (ctx) => ctx.step === 'CHECKER2' && ctx.appStat === '10.2',
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF36', 'BGF24', ...BPM_COMMON, ...EE_APPROVED], VIEW_ONLY),
            ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF45', 'BGF25', 'BGF26', 'BGF29'], VIEW_IF_HAS_FILE),
        },
    },

    // 12. 15 | MAKER & SIGN
    {
        id: '15_MAKER_SIGN',
        match: (ctx) => ctx.appStat === '15' && (ctx.step === 'MAKER' || ctx.step === 'SIGN'),
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF36', ...BPM_COMMON, ...EE_APPROVED], VIEW_ONLY),
            ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF45', 'BGF24', 'BGF25', 'BGF26', 'BGF29', ...EE_EXTRA], VIEW_IF_HAS_FILE),
            BGF51: {
                actions: [{ token: ACTION_TOKEN.UPLOAD, when: (ctx) => ctx.signTypeFlg === 'MANUAL' }],
                delete: (ctx) => ctx.signTypeFlg === 'MANUAL',
            },
        },
    },

    // 13. 16 | VIEW
    {
        id: '16_VIEW',
        match: (ctx) => ctx.step === 'VIEW' && ctx.appStat === '16',
        categories: {
            ...forCodes(['BGF37', 'BGF38'], VIEW_OCR_ONLY),
            ...forCodes([...CUST_COMMON, 'BGF36', 'BGF25', 'BGF26', ...BPM_COMMON], VIEW_ONLY),
            ...forCodes(['BGF42', 'BGF43', 'BGF44', 'BGF51', ...EE_EXTRA], VIEW_IF_HAS_FILE),
            BGF24: { ...VIEW_ONLY, visible: (ctx) => !isHiddenByCommitOrHoNonInternal(ctx) },
            BGF45: { ...VIEW_ONLY, visible: (ctx) => !(ctx.tfRouteFlg === 'HO' && ctx.amdType !== 'INTERNAL') },
            BGF29: { actions: [ACTION_TOKEN.UPLOAD], delete: DELETE_MODE.NONE },
        },
    },
]);
