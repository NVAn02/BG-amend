import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useOverviewStore } from './overview.store.js';
import {
    getListRm,
    getListTf,
    getOwgtMast,
    getUser,
    updateOwgtMast,
} from '../services/overview.service.js';

vi.mock('../services/overview.service.js', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        getOwgtMast: vi.fn(),
        getUser: vi.fn((...args) => actual.getUser(...args)),
        getListTf: vi.fn((...args) => actual.getListTf(...args)),
        getListRm: vi.fn((...args) => actual.getListRm(...args)),
        updateOwgtMast: vi.fn().mockResolvedValue({ success: true }),
    };
});

describe('overview owgtMast state', () => {
    beforeEach(() => {
        useOverviewStore.getState().reset();
        vi.clearAllMocks();
    });

    it('loads the full response and preserves sibling fields when editing', async () => {
        getOwgtMast.mockResolvedValue({
            appId: 'APP-1',
            cifName: 'Customer', cifNo: '123',
            rmId: {name: 'RM1', value: 'RM1'},
            noteInfo: 'Note',
            bankDemand: 'Demand',
        });
        await useOverviewStore.getState().fetchDetail();
        const store = useOverviewStore.getState();
        store.setOwgtMastField('cifName', 'Updated');
        store.setOwgtMastField('rmId', {name: 'RM2', value: 'RM2'});
        store.setGeneralNote('');
        store.setBankOpinion('New demand');

        expect(useOverviewStore.getState().owgtMast).toEqual({
            appId: 'APP-1',
            cifName: 'Updated', cifNo: '123',
            rmId: {name: 'RM2', value: 'RM2'},
            noteInfo: '',
            bankDemand: 'New demand',
        });
        expect(useOverviewStore.getState()).not.toHaveProperty('generalNote');
        await store.persistOwgtMast('APP-1');
        expect(updateOwgtMast).toHaveBeenCalledWith('APP-1', useOverviewStore.getState().owgtMast);
    });

    it('saves only note fields for persistNotes and resets nested edits', async () => {
        const store = useOverviewStore.getState();
        store.setOwgtMastField('cifName', 'Draft');
        store.setGeneralNote('Note');
        store.setBankOpinion('Demand');
        await store.persistNotes('APP-1');
        expect(updateOwgtMast).toHaveBeenCalledWith('APP-1', { noteInfo: 'Note', bankDemand: 'Demand' });
        store.reset();
        expect(useOverviewStore.getState().owgtMast).toEqual({});
    });

    it('ignores a stale fetchDetail response that resolves after a newer one', async () => {
        let resolveOld;
        getOwgtMast
            .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
            .mockResolvedValueOnce({ appId: 'NEW' });

        const store = useOverviewStore.getState();
        const oldRequest = store.fetchDetail({ bpmId: 'OLD' });
        await store.fetchDetail({ bpmId: 'NEW' });
        resolveOld({ appId: 'OLD' });
        await oldRequest;

        expect(useOverviewStore.getState().owgtMast).toEqual({ appId: 'NEW' });
        expect(useOverviewStore.getState().loading).toBe(false);
    });

    it('advances mock OCR status only when refreshing OCR status', async () => {
        getOwgtMast.mockResolvedValue({ appId: '681BGI261211002300' });
        const store = useOverviewStore.getState();
        await store.fetchDetail();

        const bgf37 = useOverviewStore.getState().customerRows.find((r) => r.cateCd === 'BGF37');
        await store.runOcr({ cateId: bgf37.cateId, userAd: 'TEST', folderId: bgf37.ocrFolderId });

        const afterOcr = useOverviewStore.getState().customerRows.find((r) => r.cateCd === 'BGF37');
        expect(afterOcr.cateFiles[0].ocrStat).toBe('WAITING_OCR');

        await store.refreshOcrStatus({
            appId: afterOcr.appId,
            cateId: afterOcr.cateId,
            userAd: 'TEST',
            groupKey: 'customerRows',
            cateCd: 'BGF37',
        });

        const afterRefresh = useOverviewStore.getState().customerRows.find((r) => r.cateCd === 'BGF37');
        expect(afterRefresh.cateFiles[0].ocrStat).toBe('WAITING_CONFIRM');
    });

    it('loads userInfo via getUser then fetches tfList and rmList using user info', async () => {
        getOwgtMast.mockResolvedValue({ appId: 'APP-1' });
        getUser.mockResolvedValueOnce({ userAd: 'USER01', brn: '681', role: 'LC_BR_TF_MK' });
        getListTf.mockResolvedValueOnce([{ name: 'TF 1', value: 'TF01' }]);
        getListRm.mockResolvedValueOnce([{ name: 'RM 1', value: 'RM01' }]);

        await useOverviewStore.getState().fetchDetail({ bpmId: 'BPM-1', userAd: 'USER01' });

        expect(getUser).toHaveBeenCalledWith('USER01');
        expect(getListTf).toHaveBeenCalledWith('USER01', '681', 'LC_BR_TF_MK');
        expect(getListRm).toHaveBeenCalledWith('USER01', '681', 'LC_BR_TF_MK');
        expect(useOverviewStore.getState().tfList).toEqual([{ name: 'TF 1', value: 'TF01' }]);
        expect(useOverviewStore.getState().rmList).toEqual([{ name: 'RM 1', value: 'RM01' }]);
    });
});
