/**
 * Danh mục mặc định của bảng Hồ sơ khách hàng.
 */
const DEFAULT_CUSTOMER_ROWS = Object.freeze([
    {
        key: 'request_letter',
        cateId: 'request_letter',
        category: 'Giấy đề nghị sửa đổi, giảm trừ một phần CKBL',
        files: [],
        actions: [
            { action: 'ocr', label: 'OCR' },
            { action: 'refresh', label: 'Trạng thái' },
        ],
        status: '',
    },
    {
        key: 'amendment_draft_template',
        cateId: 'amendment_draft_template',
        category: 'Mẫu thư sửa đổi, giảm trừ một phần CKBL',
        files: [],
        actions: [
            { action: 'upload-pdf', label: 'Tải lên' },
            { action: 'ocr', label: 'OCR toàn văn', fullText: true },
        ],
        status: '',
    },
    {
        key: 'underlying_contract_amendment',
        cateId: 'underlying_contract_amendment',
        category: 'Sửa đổi, bổ sung Hợp đồng cơ sở',
        files: [],
        actions: [{ action: 'upload-pdf', label: 'Tải lên' }],
        status: '',
    },
    {
        key: 'invoice_acceptance',
        cateId: 'invoice_acceptance',
        category: 'Hóa đơn/Biên bản nghiệm thu một phần',
        files: [],
        actions: [{ action: 'upload-pdf', label: 'Tải lên' }],
        status: '',
    },
    {
        key: 'beneficiary_confirmation',
        cateId: 'beneficiary_confirmation',
        category:
            'Văn bản xác nhận của Bên nhận bảo lãnh về việc giảm trừ nghĩa vụ bảo lãnh cho NHCT',
        files: [],
        actions: [{ action: 'upload-pdf', label: 'Tải lên' }],
        status: '',
    },
    {
        key: 'customer_other_docs',
        cateId: 'customer_other_docs',
        category: 'Hồ sơ khác',
        files: [],
        actions: [{ action: 'upload-other', label: 'Tải lên' }],
        status: '',
    },
]);

/**
 * Danh mục mặc định của bảng Hồ sơ BPM.
 */
const DEFAULT_BPM_ROWS = Object.freeze([
    {
        key: 'bpm_draft_request',
        cateId: 'bpm_draft_request',
        category: 'Dự thảo Giấy đề nghị sửa đổi, giảm trừ một phần CKBL',
        files: [],
        actions: [{ action: 'generate', label: 'Tạo hồ sơ' }],
        status: '',
    },
    {
        key: 'bpm_draft_amendment',
        cateId: 'bpm_draft_amendment',
        category: 'Thư sửa đổi sửa đổi, giảm trừ một phần CKBL (bản nháp)',
        files: [],
        actions: [{ action: 'generate', label: 'Tạo hồ sơ' }],
        status: '',
    },
    {
        key: 'bpm_consultation_docs',
        cateId: 'bpm_consultation_docs',
        category: 'Hồ sơ tham vấn của các bên liên quan',
        files: [],
        actions: [{ action: 'generate', label: 'Tạo hồ sơ' }],
        status: '',
    },
    {
        key: 'bpm_other_docs',
        cateId: 'bpm_other_docs',
        category: 'Hồ sơ khác',
        files: [],
        actions: [{ action: 'upload-other', label: 'Tải lên' }],
        status: '',
    },
]);

/**
 * Danh mục mặc định của bảng Hồ sơ EE.
 */
const DEFAULT_EE_ROWS = Object.freeze([
    {
        key: 'ee_issued_guarantee',
        cateId: 'ee_issued_guarantee',
        category: 'Thư bảo lãnh đã phát hành',
        files: [],
        actions: [],
        status: '',
    },
    {
        key: 'ee_issued_amendment',
        cateId: 'ee_issued_amendment',
        category: 'Sửa đổi CKBL đã phát hành',
        files: [],
        actions: [],
        status: '',
    },
]);

/**
 * Hợp nhất danh sách dòng mặc định với dữ liệu tệp/trạng thái từ BPM context (nếu có).
 *
 * @param {readonly object[]} defaultRows
 * @param {Array<object> | undefined} contextRows
 * @returns {Array<object>}
 */
const mergeAttachmentRows = (defaultRows, contextRows) => {
    if (!Array.isArray(contextRows) || contextRows.length === 0) {
        return defaultRows.map((row) => ({
            ...row,
            files: [...row.files],
            actions: row.actions.map((act) => ({ ...act })),
        }));
    }

    const byKey = new Map(
        contextRows.map((item) => [item.key ?? item.cateId ?? item.category, item]),
    );

    return defaultRows.map((baseRow) => {
        const matched = byKey.get(baseRow.key) ?? byKey.get(baseRow.category);
        return {
            ...baseRow,
            cateId: matched?.cateId ?? baseRow.cateId,
            note: matched?.note ?? baseRow.note ?? '',
            files: Array.isArray(matched?.files) ? [...matched.files] : [...baseRow.files],
            actions: Array.isArray(matched?.actions)
                ? matched.actions.map((act) => ({ ...act }))
                : baseRow.actions.map((act) => ({ ...act })),
            status: matched?.status ?? baseRow.status,
        };
    });
};

/**
 * Trích xuất dữ liệu 3 bảng tài liệu đính kèm và 2 ô ghi chú từ BPM context.
 *
 * @param {object | null | undefined} context
 * @returns {{
 *   customerRows: Array<object>,
 *   bpmRows: Array<object>,
 *   eeRows: Array<object>,
 *   generalNote: string,
 *   bankOpinion: string
 * }}
 */
export const resolveOverviewAttachments = (context) => {
    const amend = context?.amend ?? {};
    const bpmData = context?.bpm?.data ?? context?.bpm ?? {};
    const attachments = amend.attachments ?? bpmData.attachments ?? {};

    return {
        customerRows: mergeAttachmentRows(
            DEFAULT_CUSTOMER_ROWS,
            attachments.customerRows,
        ),
        bpmRows: mergeAttachmentRows(DEFAULT_BPM_ROWS, attachments.bpmRows),
        eeRows: mergeAttachmentRows(DEFAULT_EE_ROWS, attachments.eeRows),
        generalNote:
            attachments.generalNote ?? amend.generalNote ?? bpmData.generalNote ?? '',
        bankOpinion:
            attachments.bankOpinion ?? amend.bankOpinion ?? bpmData.bankOpinion ?? '',
    };
};