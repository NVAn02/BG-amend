/**

 * Danh mục riêng của sub-tab "Thông tin đề nghị" (tab Đề nghị của khách hàng).

 * Các mục đánh dấu MOCK là dữ liệu tạm để dựng UI — cần thay bằng danh mục

 * thật (BA xác nhận hoặc lấy từ API) trước khi đóng story.

 */

// MOCK

export const CURRENCIES = Object.freeze(['VND', 'USD', 'EUR', 'CNY', 'JPY']);

export const AMOUNT_DIRECTION = Object.freeze({

    INCREASE: 'INCREASE',

    DECREASE: 'DECREASE',

});

export const AMOUNT_DIRECTION_OPTIONS = Object.freeze([

    { value: AMOUNT_DIRECTION.INCREASE, label: 'Tăng' },

    { value: AMOUNT_DIRECTION.DECREASE, label: 'Giảm' },

]);

export const OTHER_CLAUSE_KEYS = Object.freeze({

    PERFORMANCE_CONDITION: 'performanceCondition',

    REDUCTION_CONDITION: 'reductionCondition',

    OTHER_CONTENT: 'otherContent',

    APPLICANT: 'applicant',

    BENEFICIARY: 'beneficiary',

});

// Thứ tự = thứ tự hiển thị checkbox (lưới 3 cột) và thứ tự các khối bên dưới

export const OTHER_CLAUSES = Object.freeze([

    { key: OTHER_CLAUSE_KEYS.PERFORMANCE_CONDITION, label: 'Điều kiện NHCT thực hiện nghĩa vụ bảo lãnh' },

    { key: OTHER_CLAUSE_KEYS.REDUCTION_CONDITION, label: 'Điều kiện giảm trừ nghĩa vụ bảo lãnh' },

    { key: OTHER_CLAUSE_KEYS.OTHER_CONTENT, label: 'Nội dung sửa đổi khác' },

    { key: OTHER_CLAUSE_KEYS.APPLICANT, label: 'Bên được bảo lãnh' },

    { key: OTHER_CLAUSE_KEYS.BENEFICIARY, label: 'Bên nhận bảo lãnh' },

]);

// MOCK

export const COUNTRY_OPTIONS = Object.freeze([

    { value: 'VN', label: 'VN - Việt Nam' },

    { value: 'US', label: 'US - Hoa Kỳ' },

    { value: 'CN', label: 'CN - Trung Quốc' },

]);

// MOCK

export const PROVINCE_OPTIONS = Object.freeze([

    { value: 'HN', label: 'Hà Nội' },

    { value: 'HCM', label: 'TP. Hồ Chí Minh' },

]);

// MOCK — lấy theo biện pháp bảo đảm thật của khoản bảo lãnh

export const COLLATERAL_TYPES = Object.freeze(['Ký quỹ', 'Biện pháp bảo đảm khác', 'Phong toả']);

// MOCK

export const DEPOSIT_ADJUST_OPTIONS = Object.freeze([

    { value: 'INCREASE', label: 'Tăng ký quỹ' },

    { value: 'DECREASE', label: 'Giảm ký quỹ' },

]);

// MOCK

export const BLOCKADE_ADJUST_OPTIONS = Object.freeze([{ value: 'CHANGE', label: 'Thay đổi phong tỏa' }]);

// MOCK

export const SOURCE_PARTY_OPTIONS = Object.freeze([

    { value: 'APPLICANT', label: 'Bên đề nghị phát hành bảo lãnh' },

]);

// MOCK — danh sách tài khoản của khách hàng, sau này lấy từ API

export const MOCK_ACCOUNT_OPTIONS = Object.freeze([

    { value: '10000022222', label: '10000022222', accountName: 'CONG TY ABC' },

    { value: '10000033333', label: '10000033333', accountName: 'CONG TY ABC' },

]);

export const ADVISING_BANK_MODE = Object.freeze({

    BIC: 'BIC',

    NAME_ADDRESS: 'NAME_ADDRESS',

});

export const MAX_ADVISING_BANKS = 2;

export const MODIFICATION_TYPE_KEYS = Object.freeze({

    AMOUNT: 'amount',

    TENOR: 'tenor',

    OTHER: 'other',

    EGP: 'egp',

    INTERNAL: 'internal',

    COMMIT: 'commit',

});

// Thứ tự = thứ tự checkbox "Loại sửa đổi" trong Thông tin chính

export const MODIFICATION_TYPES = Object.freeze([

    { key: MODIFICATION_TYPE_KEYS.AMOUNT, label: 'Sửa đổi số tiền' },

    { key: MODIFICATION_TYPE_KEYS.TENOR, label: 'Sửa đổi thời hạn hiệu lực' },

    { key: MODIFICATION_TYPE_KEYS.OTHER, label: 'Sửa đổi khác' },

    { key: MODIFICATION_TYPE_KEYS.EGP, label: 'Sửa đổi bảo lãnh eGP' },

    { key: MODIFICATION_TYPE_KEYS.INTERNAL, label: 'Sửa đổi nội bộ' },

    { key: MODIFICATION_TYPE_KEYS.COMMIT, label: 'Sửa đổi biện pháp bảo đảm' },

]);

export const MAX_CURRENCY_ROWS = 3;

// Danh mục dùng chung lấy từ API cm-dl/criteria/filters (prodCd=BG, group=CURQ_MAIN)

export const CATALOG_PROD_CODE = 'BG';

export const CATALOG_GROUP = 'CURQ_MAIN';

export const CATALOG_TYPES = Object.freeze({

    GUARANTEE_TYPE: 'BG_TYPE', // Loại bảo lãnh

    ISSUE_BY: 'BG_ISSUE_BY', // Cách thức phát hành / sửa đổi CKBL

    SEND_METHOD: 'BG_SEND_METHOD', // Cách thức gửi

    FEE_METHOD: 'FEE_METHOD', // Cách thức thu phí và xuất hoá đơn (đối ứng)

    FEE_LEVEL: 'BG_CHG', // Mức phí

    FEE_TIME: 'BG_TIME', // Thời điểm thu phí

    FORM: 'BG_FORM_FLG', // Hình thức bảo lãnh

    LANGUAGE: 'BG_LANG_FLG', // Ngôn ngữ

    CONTENT: 'CONTENT_TEXT', // Nội dung mẫu

    CONDITION: 'BG_CONDITION', // Điều kiện

    PARTY: 'BG_PARTY', // Cá nhân / Pháp nhân

});

// Mã "Bảo lãnh khác" trong BG_TYPE — chọn mã này mới mở ô "Bảo lãnh khác"

export const GUARANTEE_TYPE_OTHER_CODE = 'OT';

// Mã mặc định của "Cách thức gửi": Ngân hàng gửi cho bên nhận bảo lãnh

export const DEFAULT_SEND_METHOD_CODE = 'BANK_SEND';