import { useEffect, useCallback } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';

import { useOverviewStore } from '../store/overview.store.js';

/**

 * Hook đồng bộ BPM context và tải dữ liệu chi tiết cho toàn bộ tab Tổng quan

 * (Thông tin chính, Thông tin cán bộ chi nhánh, Tài liệu đính kèm).

 *

 * @param {object} [options]

 * @param {boolean} [options.fetchOnMount=false] Bật true khi endpoint getOverviewDetail đã sẵn sàng

 * @returns {{

 *   generalInfo: object,

 *   branchOfficerInfo: object,

 *   loading: boolean,

 *   error: string | null,

 *   reload: () => Promise<void>

 * }}

 */

export const useOverviewData = ({ fetchOnMount = false } = {}) => {

    const context = useBpmContext();

    const generalInfo = useOverviewStore((state) => state.generalInfo);

    const branchOfficerInfo = useOverviewStore((state) => state.branchOfficerInfo);

    const loading = useOverviewStore((state) => state.loading);

    const error = useOverviewStore((state) => state.error);

    const hydrateFromContext = useOverviewStore((state) => state.hydrateFromContext);

    const fetchDetail = useOverviewStore((state) => state.fetchDetail);

    const bpmId = context?.amend?.bpmId ?? context?.process?.businessId ?? '';

    const processInstanceId = context?.process?.processInstanceId ?? '';

    const cifNo = context?.amend?.cifNo ?? '';

    useEffect(() => {

        hydrateFromContext(context);

    }, [context, hydrateFromContext]);

    const reload = useCallback(async () => {

        await fetchDetail({ bpmId, processInstanceId, cifNo });

    }, [fetchDetail, bpmId, processInstanceId, cifNo]);

    useEffect(() => {

        if (!fetchOnMount) return;

        if (!bpmId && !processInstanceId) return;

        reload();

    }, [fetchOnMount, bpmId, processInstanceId, reload]);

    return {

        generalInfo,

        branchOfficerInfo,

        loading,

        error,

        reload,

    };

};