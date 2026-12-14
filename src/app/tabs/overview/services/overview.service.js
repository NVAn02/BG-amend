import { callService } from '@/services/gateway.js';

/**

 * Chuẩn hóa payload dữ liệu từ envelope chuẩn của BPM Gateway.

 *

 * @param {object} envelope

 * @returns {any}

 */

const unwrapGatewayData = (envelope) =>

    envelope?.response?.data ?? envelope?.data ?? envelope ?? null;

/**

 * Lấy dữ liệu chi tiết bổ sung cho tab Tổng quan.

 *

 * @param {object} [params={}]

 * @returns {Promise<object | null>}

 */

export const getOverviewDetail = async (params = {}) => {

    const res = await callService('getOverviewDetail', params);

    return unwrapGatewayData(res);

};

/**

 * Tải tệp đính kèm lên BPM theo đúng cấu trúc `fileRequest` (`appId`, `cateId`, `userAd`, `stream`).

 *

 * @param {object} fileRequest

 * @param {string} fileRequest.appId

 * @param {string} fileRequest.cateId

 * @param {string} fileRequest.userAd

 * @param {{ content: string, fileName: string, contentLength: number, mimeType: string }} fileRequest.stream

 * @returns {Promise<object | null>}

 */

export const uploadOverviewAttachment = async (fileRequest) => {

    const res = await callService('uploadOverviewAttachment', fileRequest);

    return unwrapGatewayData(res);

};

/**

 * Xóa một tệp đính kèm khỏi danh mục hồ sơ.

 *

 * @param {object} params

 * @param {string} [params.bpmId]

 * @param {string} params.groupKey

 * @param {string} params.categoryKey

 * @param {string} [params.fileId]

 * @param {string} params.fileName

 * @returns {Promise<object | null>}

 */

export const removeOverviewAttachment = async (params) => {

    const res = await callService('removeOverviewAttachment', params);

    return unwrapGatewayData(res);

};

/**

 * Tạo tự động biểu mẫu hồ sơ BPM (Dự thảo Giấy đề nghị, Thư sửa đổi bản nháp, Hồ sơ tham vấn).

 *

 * @param {object} params

 * @param {string} [params.bpmId]

 * @param {string} params.categoryKey

 * @returns {Promise<object | null>}

 */

export const generateOverviewDocument = async (params) => {

    const res = await callService('generateOverviewDocument', params);

    return unwrapGatewayData(res);

};

/**

 * Gửi yêu cầu nhận dạng ký tự quang học (OCR / OCR toàn văn) cho tài liệu khách hàng.

 *

 * @param {object} params

 * @param {string} [params.bpmId]

 * @param {string} params.categoryKey

 * @param {boolean} [params.fullText=false]

 * @returns {Promise<object | null>}

 */

export const triggerOverviewOcr = async (params) => {

    const res = await callService('triggerOverviewOcr', params);

    return unwrapGatewayData(res);

};

/**

 * Kiểm tra / làm mới trạng thái xử lý OCR của một danh mục tài liệu.

 *

 * @param {object} params

 * @param {string} [params.bpmId]

 * @param {string} params.categoryKey

 * @returns {Promise<object | null>}

 */

export const getOverviewOcrStatus = async (params) => {

    const res = await callService('getOverviewOcrStatus', params);

    return unwrapGatewayData(res);

};

/**

 * Lưu nội dung Ghi chú - Tổng quan và Ý kiến ngân hàng.

 *

 * @param {object} params

 * @param {string} [params.bpmId]

 * @param {string} params.generalNote

 * @param {string} params.bankOpinion

 * @returns {Promise<object | null>}

 */

export const saveOverviewNotes = async (params) => {

    const res = await callService('saveOverviewNotes', params);

    return unwrapGatewayData(res);

};