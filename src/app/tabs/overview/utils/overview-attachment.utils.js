/**
 * Dung lượng tệp đính kèm tối đa cho phép: 50MB (52,428,800 bytes).
 */
export const MAX_ATTACHMENT_FILE_SIZE = 52428800;

/**
 * Danh sách MIME type hợp lệ cho thao tác `upload-pdf`.
 */
export const PDF_UPLOAD_MIME_TYPES = Object.freeze([
    'application/pdf',
    'image/png',
    'image/jpeg',
]);

/**
 * Danh sách MIME type hợp lệ cho thao tác `upload-other`.
 */
export const OTHER_UPLOAD_MIME_TYPES = Object.freeze([
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/tiff',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

/**
 * Giá trị thuộc tính `accept` cho thẻ `<input type="file" />` theo loại nút upload.
 */
export const ATTACHMENT_FILE_ACCEPT = Object.freeze({
    'upload-pdf': ['.pdf', '.png', '.jpg', '.jpeg', ...PDF_UPLOAD_MIME_TYPES].join(','),
    'upload-other': [
        '.pdf', '.png', '.jpg', '.jpeg', '.tif', '.tiff', '.doc', '.docx', '.xls', '.xlsx',
        ...OTHER_UPLOAD_MIME_TYPES,
    ].join(','),
});

/**
 * Tập mã ký tự đặc biệt không được phép xuất hiện trong tên tệp (theo rule BPM).
 */
const INVALID_FILENAME_CHAR_CODES = new Set([
    39,   // '
    43,   // +
    62,   // >
    60,   // <
    34,   // "
    64,   // @
    36,   // $
    37,   // %
    94,   // ^
    123,  // {
    125,  // }
    40,   // (
    41,   // )
    91,   // [
    93,   // ]
    8216, // ‘
    124,  // |
    126,  // ~
    96,   // `
    44,   // ,
    33,   // !
    35,   // #
    38,   // &
    42,   // *
    8220, // “
    8221, // ”
    92,   // \
    45,   // -
    10,   // \n
    13,   // \r
]);

/**
 * Các dải mã ký tự bị cấm trong tên tệp: Hiragana, Katakana, CJK Unified Ideographs.
 */
const INVALID_FILENAME_CHAR_RANGES = Object.freeze([
    [12352, 12447],
    [12448, 12543],
    [19968, 40959],
]);

/**
 * Lấy giá trị `accept` cho input chọn file dựa trên action của nút bấm.
 *
 * @param {'upload-pdf' | 'upload-other'} action
 * @returns {string}
 */
export const getAttachmentAccept = (action) =>
    action === 'upload-pdf'
        ? ATTACHMENT_FILE_ACCEPT['upload-pdf']
        : ATTACHMENT_FILE_ACCEPT['upload-other'];

/**
 * Kiểm tra tên tệp có chứa ký tự đặc biệt hoặc ký tự CJK/Hiragana/Katakana bị cấm hay không.
 *
 * @param {string} fileName
 * @returns {boolean}
 */
export const hasInvalidAttachmentFileName = (fileName) => {
    const name = String(fileName ?? '');

    for (let i = 0; i < name.length; i += 1) {
        const charCode = name.charCodeAt(i);

        if (INVALID_FILENAME_CHAR_CODES.has(charCode)) return true;
        if (INVALID_FILENAME_CHAR_RANGES.some(([min, max]) => charCode >= min && charCode <= max)) return true;
    }

    return false;
};

/**
 * Chuẩn hóa tên tệp sang tiếng Việt không dấu (NFD, bỏ dấu kết hợp U+0300–U+036F, thay đ/Đ).
 *
 * @param {string} fileName
 * @returns {string}
 */
export const normalizeAttachmentFileName = (fileName) =>
    String(fileName ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D');

/**
 * Validate tệp đính kèm theo rule của từng nút (`upload-pdf` hoặc `upload-other`).
 *
 * @param {File} file
 * @param {'upload-pdf' | 'upload-other'} action
 * @returns {{ valid: true, normalizedFileName: string } | { valid: false, message: string }}
 */
export const validateAttachmentFile = (file, action) => {
    if (!file) {
        return { valid: false, message: 'Không tìm thấy tệp được chọn' };
    }

    if (file.size > MAX_ATTACHMENT_FILE_SIZE) {
        return { valid: false, message: 'File không được quá 50MB' };
    }

    if (action === 'upload-pdf') {
        if (!PDF_UPLOAD_MIME_TYPES.includes(file.type)) {
            return {
                valid: false,
                message: 'File không đúng định dạng .PDF, .image/jpeg, image/png',
            };
        }
    } else if (!OTHER_UPLOAD_MIME_TYPES.includes(file.type)) {
        return {
            valid: false,
            message:
                'Định dạng file không đúng. Các định dạng file hợp lệ: pdf, tiff, jpg, jpeg, png, docx, doc, xls, xlsx',
        };
    }

    if (hasInvalidAttachmentFileName(file.name)) {
        return { valid: false, message: 'Tên file có chứa ký tự đặc biệt' };
    }

    return {
        valid: true,
        normalizedFileName: normalizeAttachmentFileName(file.name),
    };
};

/**
 * Đọc tệp sang chuỗi Base64 thuần (bỏ tiền tố `data:...;base64,`).
 *
 * @param {File} file
 * @returns {Promise<string>}
 */
export const readFileAsBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (event) => {
            const content = String(event.target?.result ?? '');
            resolve(content.split(',').pop() ?? '');
        };

        reader.onerror = () => {
            reject(new Error('Không thể đọc dữ liệu tệp tải lên'));
        };

        reader.readAsDataURL(file);
    });
