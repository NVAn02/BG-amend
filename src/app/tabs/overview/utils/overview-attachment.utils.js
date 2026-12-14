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

    'upload-pdf': '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg',

    'upload-other':

        '.pdf,.png,.jpg,.jpeg,.tif,.tiff,.doc,.docx,.xls,.xlsx,application/pdf,image/png,image/jpeg,image/tiff,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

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

 * Lấy giá trị `accept` cho input chọn file dựa trên action của nút bấm.

 *

 * @param {'upload' | 'upload-pdf' | 'upload-other'} action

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

        if (INVALID_FILENAME_CHAR_CODES.has(charCode)) {

            return true;

        }

        if (charCode >= 12352 && charCode <= 12447) {

            return true;

        }

        if (charCode >= 12448 && charCode <= 12543) {

            return true;

        }

        if (charCode >= 19968 && charCode <= 40959) {

            return true;

        }

    }

    return false;

};

/**

 * Chuẩn hóa tên tệp sang tiếng Việt không dấu (NFD + thay thế đ/Đ).

 *

 * @param {string} fileName

 * @returns {string}

 */

export const normalizeAttachmentFileName = (fileName) => {

    let normalized = String(fileName ?? '');

    if (normalized.normalize) {

        const nfdFileName = normalized.normalize('NFD');

        let tempFileName = '';

        for (let j = 0; j < nfdFileName.length; j += 1) {

            const normalizedCharCode = nfdFileName.charCodeAt(j);

            if (normalizedCharCode < 768 || normalizedCharCode > 879) {

                tempFileName += nfdFileName.charAt(j);

            }

        }

        normalized = tempFileName;

    }

    return normalized.split('đ').join('d').split('Đ').join('D');

};

/**

 * Validate tệp đính kèm theo rule của từng nút (`upload-pdf` hoặc `upload-other`).

 *

 * @param {File} file

 * @param {'upload' | 'upload-pdf' | 'upload-other'} action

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

            const base64Str = content.split(',').pop() ?? '';

            resolve(base64Str);

        };

        reader.onerror = () => {

            reject(new Error('Không thể đọc dữ liệu tệp tải lên'));

        };

        reader.readAsDataURL(file);

    });