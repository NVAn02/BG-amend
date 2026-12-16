import { callService } from '@/services/gateway.js';
import {
    mockGetOwgtMast,
    mockGetAppMast,
    mockGetCateMainList,
    mockGetCateMain,
    mockuploadFile,
    mockdeleteFile,
    mockdoOcr,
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
 * Lấy Thông tin chính, Thông tin Cán bộ Chi nhánh, Ghi chú (`noteInfo`) và Ý kiến ngân hàng (`bankDemand`).
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<object>}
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
 * Lấy chi tiết danh mục tài liệu theo appId, cateId và userAd.
 * @param {string} appId
 * @param {string | number} cateId
 * @param {string} userAd
 * @returns {Promise<object | null>}
 */
export const getCateMain = async (appId, cateId, userAd) =>
    mockGetCateMain(appId, cateId, userAd);

/**
 * Tải tệp đính kèm lên một danh mục hồ sơ trong tab Tổng quan.
 *
 * @param {object} params
 * @returns {Promise<object | null>}
 */
export const uploadFile = async (params = {}) =>
    mockuploadFile(params);

/**
 * Xóa một tệp đính kèm khỏi danh mục hồ sơ.
 *
 * @param {{fileId: string | number, userAd: string}} params
 * @returns {Promise<object | null>}
 */
export const deleteFile = async ({ fileId, userAd }) =>
    mockdeleteFile({ fileId, userAd });

/**
 * Tạo tự động biểu mẫu hồ sơ BPM (Dự thảo Giấy đề nghị, Thư sửa đổi bản nháp, Hồ sơ tham vấn).
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const generateDocument = async (params) => {
    const res = await callService('generateDocument', params);
    return unwrapGatewayData(res);
};

/**
 * Gửi yêu cầu OCR cho một danh mục tài liệu.
 *
 * @param {object} params
 * @param {string | number} params.cateId
 * @param {string} params.userAd
 * @param {string | number} params.folderId
 * @returns {Promise<{ success: boolean, status: string }>}
 */
export const doOcr = async ({ cateId, userAd, folderId }) =>
    mockdoOcr({ cateId, userAd, folderId });

/**
 * Xem kết quả OCR theo folderId và ocrId.
 * @param {{ folderId: string | number, ocrId: string | number }} params
 * @returns {Promise<object | null>}
 */
export const viewOcrResult = async ({ folderId, ocrId }) => {
    const res = await callService('viewOcrResult', { folderId, ocrId });
    return unwrapGatewayData(res);
};

/**
 * Áp dụng kết quả OCR của tệp vào hồ sơ.
 * @param {{ cateCd: string, fileId: string | number, folderId: string | number }} params
 * @returns {Promise<object | null>}
 */
export const applyOcrResult = async ({ cateCd, fileId, folderId }) => {
    const res = await callService('applyOcrResult', { cateCd, fileId, folderId });
    return unwrapGatewayData(res);
};

/**
 * Cập nhật thông tin chính, cán bộ chi nhánh và ghi chú của hồ sơ.
 * @param {string} appId
 * @param {object} updateOwgtMastReq
 * @returns {Promise<object | null>}
 */
export const updateOwgtMast = async (appId, updateOwgtMastReq) => {
    const res = await callService('updateOwgtMast', { appId, updateOwgtMastReq });
    return unwrapGatewayData(res);
};
