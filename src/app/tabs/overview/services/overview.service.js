import { callService } from '@/services/gateway.js';

/**
 * Bật dữ liệu mock cho các service của tab Tổng quan:
 * - Chỉ kích hoạt ở môi trường DEV (`import.meta.env.DEV === true`) và khi `VITE_USE_MOCK !== 'false'`.
 * - Ở build production (`DEV === false`), nhánh mock bị loại bỏ hoàn toàn khi đóng gói (tree-shaking).
 */
const USE_MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false';

const loadMocks = () => import('../mocks/overview.mock.js');

/**
 * Chuẩn hóa payload dữ liệu từ envelope chuẩn của BPM Gateway.
 *
 * @param {object} envelope
 * @returns {any}
 */
const unwrapGatewayData = (envelope) =>
    envelope?.response?.data ?? envelope?.data ?? envelope ?? null;

/**
 * Gọi service qua BPM Gateway và bóc tách dữ liệu.
 *
 * @param {string} operation
 * @param {Record<string, unknown>} params
 * @returns {Promise<any>}
 */
const request = async (operation, params) => unwrapGatewayData(await callService(operation, params));

/**
 * Lấy Thông tin chính, Thông tin Cán bộ Chi nhánh, Ghi chú (`noteInfo`) và Ý kiến ngân hàng (`bankDemand`).
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<object>}
 */
export const getOwgtMast = async (bpmId, userAd) => {
    if (USE_MOCK) return (await loadMocks()).mockGetOwgtMast(bpmId, userAd);
    return request('getOwgtMast', { bpmId, userAd });
};

/**
 * Lấy thông tin trạng thái và cờ điều khiển luồng xử lý hồ sơ (`APP_MAST`).
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<object>}
 */
export const getAppMast = async (bpmId, userAd) => {
    if (USE_MOCK) return (await loadMocks()).mockGetAppMast();
    return request('getAppMast', { bpmId, userAd });
};

/**
 * Lấy danh sách danh mục tài liệu đính kèm chính cho tab Tổng quan.
 *
 * @param {string} [bpmId]
 * @param {string} [userAd]
 * @returns {Promise<Array<object>>}
 */
export const getCateMainList = async (bpmId, userAd) => {
    if (USE_MOCK) return (await loadMocks()).mockGetCateMainList();
    return request('getCateMainList', { bpmId, userAd });
};

/**
 * Lấy chi tiết danh mục tài liệu theo appId, cateId và userAd.
 * Khi `options.advanceMockOcr` là `true` ở chế độ mock, tự động chuyển `ocrStat` sang bước tiếp theo
 * để giả lập thao tác bấm nút Trạng thái (refresh OCR).
 *
 * @param {string} appId
 * @param {string | number} cateId
 * @param {string} userAd
 * @param {{ advanceMockOcr?: boolean }} [options]
 * @returns {Promise<object | null>}
 */
export const getCateMain = async (appId, cateId, userAd, { advanceMockOcr = false } = {}) => {
    if (USE_MOCK) {
        const mocks = await loadMocks();
        if (advanceMockOcr) mocks.mockAdvanceOverviewOcrStatus({ appId, cateId });
        return mocks.mockGetCateMain(appId, cateId, userAd);
    }
    return request('getCateMain', { appId, cateId, userAd });
};

/**
 * Tải tệp đính kèm lên một danh mục hồ sơ trong tab Tổng quan.
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.groupKey
 * @param {string} params.categoryKey
 * @param {File} params.file
 * @returns {Promise<object | null>}
 */
export const uploadFile = async (params = {}) => {
    if (USE_MOCK) return (await loadMocks()).mockUploadFile(params);
    return request('uploadFile', params);
};

/**
 * Xóa một tệp đính kèm khỏi danh mục hồ sơ.
 *
 * @param {{ fileId: string | number, userAd: string }} params
 * @returns {Promise<object | null>}
 */
export const deleteFile = async ({ fileId, userAd }) => {
    if (USE_MOCK) return (await loadMocks()).mockDeleteFile({ fileId, userAd });
    return request('deleteFile', { fileId, userAd });
};

/**
 * Tạo tự động biểu mẫu hồ sơ BPM (Dự thảo Giấy đề nghị, Thư sửa đổi bản nháp, Hồ sơ tham vấn).
 *
 * @param {object} params
 * @param {string} [params.bpmId]
 * @param {string} params.categoryKey
 * @returns {Promise<object | null>}
 */
export const generateDocument = async (params) => request('generateDocument', params);

/**
 * Gửi yêu cầu OCR cho một danh mục tài liệu.
 *
 * @param {object} params
 * @param {string | number} params.cateId
 * @param {string} params.userAd
 * @param {string | number} params.folderId
 * @returns {Promise<{ success: boolean, status: string }>}
 */
export const doOcr = async ({ cateId, userAd, folderId }) => {
    if (USE_MOCK) return (await loadMocks()).mockDoOcr({ cateId, userAd, folderId });
    return request('doOcr', { cateId, userAd, folderId });
};

/**
 * Xem kết quả OCR theo folderId và ocrId.
 *
 * @param {{ folderId: string | number, ocrId: string | number }} params
 * @returns {Promise<object | null>}
 */
export const viewOcrResult = async ({ folderId, ocrId }) =>
    request('viewOcrResult', { folderId, ocrId });

/**
 * Áp dụng kết quả OCR của tệp vào hồ sơ.
 *
 * @param {{ cateCd: string, fileId: string | number, folderId: string | number }} params
 * @returns {Promise<object | null>}
 */
export const applyOcrResult = async ({ cateCd, fileId, folderId }) =>
    request('applyOcrResult', { cateCd, fileId, folderId });

/**
 * Cập nhật thông tin chính, cán bộ chi nhánh và ghi chú của hồ sơ.
 *
 * @param {string} appId
 * @param {object} updateOwgtMastReq
 * @returns {Promise<object | null>}
 */
export const updateOwgtMast = async (appId, updateOwgtMastReq) =>
    request('updateOwgtMast', { appId, updateOwgtMastReq });

/**
 * Tìm kiếm danh sách thông tin EC (phân trang) theo `cifNo` và `brnId`.
 *
 * @param {string} cifNo
 * @param {string} brnId
 * @param {number} [page=1]
 * @param {number} [size=5]
 * @returns {Promise<{ listECInfo: Array<object>, total: number }>}
 */
export const searchEcList = async (cifNo, brnId, page = 1, size = 5) => {
    if (USE_MOCK) return (await loadMocks()).mockSearchEcList(cifNo, brnId, page, size);
    return request('searchEcList', { cifNo, brnId, page, size });
};

/**
 * Lấy thông tin user đăng nhập hiện tại (làm đầu vào cho `getListTf`, `getListRm`).
 *
 * @param {string} [userAd]
 * @returns {Promise<{ userAd?: string, brn?: string, role?: string } | null>}
 */
export const getUser = async (userAd) => {
    if (USE_MOCK) return (await loadMocks()).mockGetUser(userAd);
    return request('getUser', { userAd });
};

/**
 * Lấy danh sách cán bộ tài trợ thương mại (TF) dạng `{ name, value }`.
 *
 * @param {string} userAd
 * @param {string} brn
 * @param {string} role
 * @returns {Promise<Array<{ name: string, value: string }>>}
 */
export const getListTf = async (userAd, brn, role) => {
    if (USE_MOCK) return (await loadMocks()).mockGetListTf(userAd, brn, role);
    return request('getListTf', { userAd, brn, role });
};

/**
 * Lấy danh sách cán bộ quan hệ khách hàng (RM) dạng `{ name, value }`.
 *
 * @param {string} userAd
 * @param {string} brn
 * @param {string} role
 * @returns {Promise<Array<{ name: string, value: string }>>}
 */
export const getListRm = async (userAd, brn, role) => {
    if (USE_MOCK) return (await loadMocks()).mockGetListRm(userAd, brn, role);
    return request('getListRm', { userAd, brn, role });
};
