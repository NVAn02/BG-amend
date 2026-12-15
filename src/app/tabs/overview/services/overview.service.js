import { callService } from '@/services/gateway.js';
import {
    mockGetOwgtMast,
    mockGetAppMast,
    mockGetCateMainList,
    mockGetCateMain,
    mockUploadOverviewAttachment,
    mockRemoveOverviewAttachment,
    mockTriggerOverviewOcr,
    mockAdvanceOverviewOcrStatus,
} from '../mocks/overview.mock.js';

/**
 * Chuẩn hóa payload dữ liệu từ envelope chuẩn của BPM Gateway.
 *
 * @param {object} envelope
 * @returns {any}
 */
const unwrapGatewayData = (envelope) =>
    envelope?.response?.data ?? envelope?.data ?? envelope ?? null;

/**
 * Lấy dữ liệu Thông tin chính (`generalInfo`) và Thông tin Cán bộ Chi nhánh (`branchOfficerInfo`).
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<{ generalInfo: object, branchOfficerInfo: object }>}
 */
export const getOwgtMast = async (bpmId, userAd) => mockGetOwgtMast(bpmId, userAd);

/**
 * Lấy thông tin trạng thái và cờ điều khiển luồng xử lý hồ sơ (`APP_MAST`).
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<object>}
 */
export const getAppMast = async (bpmId, userAd) => {
    void bpmId;
    void userAd;
    return mockGetAppMast();
};

/**
 * Lấy danh sách danh mục tài liệu đính kèm chính cho tab Tổng quan.
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<Array<object>>}
 */
export const getCateMainList = async (bpmId, userAd) => {
    void bpmId;
    void userAd;
    return mockGetCateMainList();
};

/**
 * Lấy thông tin chi tiết mới nhất của một danh mục tài liệu đính kèm theo `bpmId` và `cateCd`.
 *
 * @param {string} [bpmId]
 * @param {string} cateCd
 * @returns {Promise<object | null>}
 */
export const getCateMain = async (bpmId, cateCd) => {
    void bpmId;
    return mockGetCateMain(cateCd);
};

/**
 * Tải tệp đính kèm lên một danh mục hồ sơ trong tab Tổng quan.
 *
 * @param {object} params
 * @returns {Promise<object | null>}
 */
export const uploadOverviewAttachment = async (params = {}) =>
    mockUploadOverviewAttachment(params);

/**
 * Xóa một tệp đính kèm khỏi danh mục hồ sơ.
 *
 * @param {object} params
 * @returns {Promise<object | null>}
 */
export const removeOverviewAttachment = async (params = {}) =>
    mockRemoveOverviewAttachment(params);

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
 * Gửi yêu cầu OCR GDN cho một danh mục tài liệu.
 *
 * @param {object} params
 * @returns {Promise<{ success: boolean, status: string }>}
 */
export const triggerOverviewOcrGdn = async (params = {}) => mockTriggerOverviewOcr(params);

/**
 * Gửi yêu cầu OCR TXTV cho một danh mục tài liệu.
 *
 * @param {object} params
 * @returns {Promise<{ success: boolean, status: string }>}
 */
export const triggerOverviewOcrTxtv = async (params = {}) => mockTriggerOverviewOcr(params);

/**
 * Xem kết quả OCR GDN của một danh mục tài liệu.
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const viewOverviewOcrGdn = async (params) => {
    const res = await callService('viewOverviewOcrGdn', params);
    return unwrapGatewayData(res);
};

/**
 * Xem kết quả OCR TXTV của một danh mục tài liệu.
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const viewOverviewOcrTxtv = async (params) => {
    const res = await callService('viewOverviewOcrTxtv', params);
    return unwrapGatewayData(res);
};

/**
 * Áp dụng kết quả OCR GDN vào dữ liệu hồ sơ.
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const applyOverviewOcrGdn = async (params) => {
    const res = await callService('applyOverviewOcrGdn', params);
    return unwrapGatewayData(res);
};

/**
 * Áp dụng kết quả OCR TXTV vào dữ liệu hồ sơ.
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const applyOverviewOcrTxtv = async (params) => {
    const res = await callService('applyOverviewOcrTxtv', params);
    return unwrapGatewayData(res);
};

/**
 * Kiểm tra / làm mới trạng thái xử lý OCR của một danh mục tài liệu.
 *
 * @param {object} params
 * @returns {Promise<{ success: boolean, status: string | null }>}
 */
export const getOverviewOcrStatus = async (params = {}) =>
    mockAdvanceOverviewOcrStatus(params);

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
