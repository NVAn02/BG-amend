import { callService } from '@/services/gateway.js';

import { CATALOG_GROUP, CATALOG_PROD_CODE } from '../constants/request-information.config.js';

// Mã status thành công của common-para-service ({ status: "1", code: "BPM200", ... })

const API_SUCCESS_STATUS = '1';

/**

 * Tìm mảng danh mục trong kết quả gateway, chấp nhận các cách bọc khác nhau:

 * - { response: { data: { status, data: [...] } } }  (gateway bọc body API)

 * - { response: { data: [...] } }                    (host binding EMBED)

 * - { data: { data: [...] } } | { data: [...] } | [...] (gateway trả thẳng)

 * @param {unknown} envelope

 * @returns {{ items: unknown[] | null, body: { status?: unknown, message?: string } | null }}

 */

const extractCatalog = (envelope) => {

    const body = envelope?.response?.data ?? envelope?.data ?? envelope ?? null;

    const candidates = [body?.data, body, envelope?.data, envelope];

    return { items: candidates.find(Array.isArray) ?? null, body };

};

/**

 * Fetch catalog (droplist) items of a group.

 * API: GET /common-para-service/common/api/v1/cm-dl/criteria/filters?prodCd=BG&group=CURQ_MAIN

 * Operation "getCatalogFilters": endpoint in LOCAL context, host binding in EMBED.

 * @param {string} [group]

 * @returns {Promise<Array<{ ctrId: number, types: string, code: string, nm: string, orders: number, status: string }>>}

 * @throws {Error} when the API reports a non-success status or the response has no catalog array

 */

export const fetchCatalog = async (group = CATALOG_GROUP) => {

    const envelope = await callService('getCatalogFilters', { prodCd: CATALOG_PROD_CODE, group });

    console.log('[1] envelope', envelope); // DEBUG

    const { items, body } = extractCatalog(envelope);

    console.log('[2] items', items?.length, items?.[0]); // DEBUG

    if (body && !Array.isArray(body) && body.status !== undefined && String(body.status) !== API_SUCCESS_STATUS) {

        throw new Error(body.message || 'Lấy danh mục thất bại');

    }

    // Không tìm thấy mảng → báo lỗi thay vì trả rỗng âm thầm (droplist trống mà không biết vì sao)

    if (!items) {

        throw new Error('Response danh mục không đúng định dạng');

    }

    return items;

};