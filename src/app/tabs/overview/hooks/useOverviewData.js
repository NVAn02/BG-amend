import { useEffect, useCallback } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';

import { useOverviewStore } from '../store/overview.store.js';

/**

 * Hook đồng bộ BPM context và tải dữ liệu chi tiết cho toàn bộ tab Tổng quan

 * (Thông tin chính, Thông tin cán bộ chi nhánh, Thông tin luồng hồ sơ, Tài liệu đính kèm).

 *

 * @param {object} [options]

 * @param {boolean} [options.fetchOnMount=true] Tự động gọi `getOwgtMast`, `getAppMast`, `getCateMainList` khi vào tab Tổng quan

 * @returns {{

 *   generalInfo: object,

 *   branchOfficerInfo: object,

 *   appMast: object,

 *   loading: boolean,

 *   error: string | null,

 *   reload: () => Promise<void>

 * }}

 */

export const useOverviewData = ({ fetchOnMount = true } = {}) => {

    const context = useBpmContext();

    const generalInfo = useOverviewStore((state) => state.generalInfo);

    const branchOfficerInfo = useOverviewStore((state) => state.branchOfficerInfo);

    const appMast = useOverviewStore((state) => state.appMast);

    const loading = useOverviewStore((state) => state.loading);

    const error = useOverviewStore((state) => state.error);

    const hydrateFromContext = useOverviewStore((state) => state.hydrateFromContext);

    const fetchDetail = useOverviewStore((state) => state.fetchDetail);

    const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';

    const userAd = context?.bpm?.system?.user_id ?? context?.user?.userId ?? '';

    useEffect(() => {

        hydrateFromContext(context);

    }, [context, hydrateFromContext]);

    const reload = useCallback(async () => {

        await fetchDetail({ bpmId, userAd });

    }, [fetchDetail, bpmId, userAd]);

    useEffect(() => {

        if (!fetchOnMount) return;

        reload();

    }, [fetchOnMount, reload]);

    return {

        generalInfo,

        branchOfficerInfo,

        appMast,

        loading,

        error,

        reload,

    };

};