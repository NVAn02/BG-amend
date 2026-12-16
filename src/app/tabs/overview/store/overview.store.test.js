import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useOverviewStore } from './overview.store.js';
import { getOwgtMast, updateOwgtMast } from '../services/overview.service.js';

vi.mock('../services/overview.service.js', async (importOriginal) => ({
    ...await importOriginal(),
    getOwgtMast: vi.fn(),
    updateOwgtMast: vi.fn().mockResolvedValue({ success: true }),
}));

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
});
