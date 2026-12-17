import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import * as overviewService from '../../services/overview.service.js';
import { useOverviewStore } from '../../store/overview.store.js';
import { OverviewGeneralInfo } from './OverviewGeneralInfo.jsx';

const EXPECTED_COLUMNS = [
    'EC ID',
    'Loại giao dịch',
    'Tên khách hàng',
    'Loại tiền',
    'Số tiền bảo lãnh',
    'Số giao dịch eGP',
    'Trạng thái',
    'Thời gian gửi đề nghị',
    'Mã Chi nhánh nhận đề nghị',
];

describe('OverviewGeneralInfo & EcSearchModal', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        useOverviewStore.getState().reset();
        useOverviewStore.setState({ appMast: { chanId: 'A497_BPM' } });
        useOverviewStore.getState().setOwgtMastField('cifNo', '300054321');
        useOverviewStore.getState().setOwgtMastField('brnId', '681');
    });

    it('gọi searchEcList(cifNo, brnId, page, size) khi bấm kính lúp, cho phép chọn 1 bản ghi và điền ecId', async () => {
        const searchSpy = vi.spyOn(overviewService, 'searchEcList');
        render(<OverviewGeneralInfo />);

        const searchBtn = screen.getByRole('button', { name: 'Tìm kiếm Số giao dịch EC' });
        const ecInput = searchBtn.parentElement.querySelector('input');
        expect(ecInput).toBeDisabled();
        expect(searchBtn).toBeEnabled();

        fireEvent.click(searchBtn);

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Tìm kiếm thông tin EC')).toBeInTheDocument();
        expect(searchSpy).toHaveBeenCalledWith('300054321', '681', 1, 5);

        for (const colTitle of EXPECTED_COLUMNS) {
            expect(within(dialog).getByRole('columnheader', { name: colTitle })).toBeInTheDocument();
        }

        const firstRow = await within(dialog).findByText('EC2026120001');
        const selectBtn = within(dialog).getByRole('button', { name: 'Chọn' });
        expect(selectBtn).toBeDisabled();

        // Chuyển sang trang 2 để kiểm tra paging
        fireEvent.click(within(dialog).getByTitle('2'));
        const page2Row = await within(dialog).findByText('EC2026120006');
        expect(searchSpy).toHaveBeenCalledWith('300054321', '681', 2, 5);
        expect(firstRow).not.toBeInTheDocument();

        // Chọn bản ghi ở trang 2 và bấm Chọn
        fireEvent.click(page2Row);
        expect(selectBtn).not.toBeDisabled();
        fireEvent.click(selectBtn);

        await waitFor(() => {
            expect(useOverviewStore.getState().owgtMast.ecId).toBe('EC2026120006');
        });
    });

    it('đóng popup khi bấm Hủy mà không thay đổi ecId', async () => {
        render(<OverviewGeneralInfo />);

        const searchBtn = screen.getByRole('button', { name: 'Tìm kiếm Số giao dịch EC' });
        fireEvent.click(searchBtn);
        const dialog = await screen.findByRole('dialog');
        const row = await within(dialog).findByText('EC2026120001');
        fireEvent.click(row);
        fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy' }));

        expect(useOverviewStore.getState().owgtMast.ecId).toBeUndefined();
    });

    it('disable nút tìm kiếm EC khi appMast.chanId không phải A497_BPM', () => {
        useOverviewStore.setState({ appMast: { chanId: 'EFAST' } });
        render(<OverviewGeneralInfo />);

        const searchBtn = screen.getByRole('button', { name: 'Tìm kiếm Số giao dịch EC' });
        expect(searchBtn).toBeDisabled();

        fireEvent.click(searchBtn);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
