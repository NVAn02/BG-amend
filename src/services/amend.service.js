import { callService } from '@/services/gateway.js';

/**
 * Service dùng chung cho nhiều tab: lấy chi tiết hồ sơ tu chỉnh bảo lãnh.
 *
 * @param {Record<string, unknown>} [params]
 * @returns {Promise<{ response: Record<string, unknown> }>}
 */
export const getAmendDetail = (params = {}) => callService('getAmendDetail', params);
