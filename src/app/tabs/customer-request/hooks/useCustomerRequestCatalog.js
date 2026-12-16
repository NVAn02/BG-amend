import { useEffect, useState } from 'react';

import { toast } from '@/store/toast.store.js';

import { fetchCatalog } from '../services/customer-request.service.js';

// Gom danh sách phẳng từ API thành { [types]: [{ value, label }] }, chỉ lấy Active (không phân biệt hoa thường), sắp theo orders

const groupByType = (items) =>

    items

        .filter((item) => !item.status || String(item.status).toLowerCase() === 'active')

        .sort((a, b) => (a.orders ?? 0) - (b.orders ?? 0))

        .reduce((acc, item) => {

            if (!acc[item.types]) acc[item.types] = [];

            acc[item.types].push({ value: item.code, label: item.nm });

            return acc;

        }, {});

// Cache theo module: nhiều section cùng dùng chỉ gọi API 1 lần

let cachedOptions = null;

let pendingRequest = null;

const loadCatalog = () => {

    if (!pendingRequest) {

        pendingRequest = fetchCatalog()

            .then((items) => {

                cachedOptions = groupByType(items);

                console.log('[3] grouped', Object.keys(cachedOptions), cachedOptions.BG_TYPE?.length); // DEBUG

                return cachedOptions;

            })

            .catch((err) => {

                console.error('[3] catalog error', err); // DEBUG

                pendingRequest = null; // lần sau cho phép gọi lại

                toast.error('Không tải được danh mục'); // báo 1 lần dù nhiều ô cùng chờ

                throw err;

            });

    }

    return pendingRequest;

};

/**

 * Get droplist options of one catalog type (e.g. CATALOG_TYPES.GUARANTEE_TYPE).

 * Returns an empty array until the catalog is loaded. The API is called once per page.

 * @param {string} type catalog "types" value from the API

 * @returns {Array<{ value: string, label: string }>}

 */

export const useCustomerRequestCatalog = (type) => {

    const [options, setOptions] = useState(() => cachedOptions?.[type] ?? []);

    useEffect(() => {

        if (cachedOptions) {

            setOptions(cachedOptions[type] ?? []);

            return undefined;

        }

        let active = true;

        loadCatalog()

            .then((all) => active && setOptions(all[type] ?? []))

            .catch(() => { }); // đã báo lỗi trong loadCatalog

        return () => {

            active = false;

        };

    }, [type]);

    return options;

};