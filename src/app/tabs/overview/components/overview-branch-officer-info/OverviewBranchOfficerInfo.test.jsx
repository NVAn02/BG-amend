import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { useOverviewStore } from '../../store/overview.store.js';
import { OverviewBranchOfficerInfo } from './OverviewBranchOfficerInfo.jsx';

describe('OverviewBranchOfficerInfo', () => {
    beforeEach(() => {
        useOverviewStore.getState().reset();
        useOverviewStore.setState({
            owgtMast: {
                rmId: { name: 'RM01', value: 'RM01' },
                rmNm: 'Nguyễn Văn A',
                tfId: { name: 'TF01', value: 'TF01' },
                tfNm: 'Trần Thị B',
            },
            rmList: [
                { name: 'Nguyễn Văn A', value: 'RM01' },
                { name: 'Nguyễn Văn Minh', value: 'RM02' },
            ],
            tfList: [
                { name: 'Trần Thị B', value: 'TF01' },
                { name: 'Nguyễn Quốc Anh', value: 'TF02' },
            ],
        });
    });

    it('chọn option ở rmId và tfId sẽ cập nhật đồng thời rmNm và tfNm theo name của option', () => {
        render(<OverviewBranchOfficerInfo />);

        const [rmSelect, tfSelect] = screen.getAllByRole('combobox');
        expect(rmSelect).toHaveValue('RM01');
        expect(tfSelect).toHaveValue('TF01');

        fireEvent.change(rmSelect, { target: { value: 'RM02' } });
        fireEvent.change(tfSelect, { target: { value: 'TF02' } });

        const { owgtMast } = useOverviewStore.getState();
        expect(owgtMast.rmId).toEqual({ name: 'RM02', value: 'RM02' });
        expect(owgtMast.rmNm).toBe('Nguyễn Văn Minh');
        expect(owgtMast.tfId).toEqual({ name: 'TF02', value: 'TF02' });
        expect(owgtMast.tfNm).toBe('Nguyễn Quốc Anh');

        // Chọn về rỗng thì xóa tên tương ứng
        fireEvent.change(rmSelect, { target: { value: '' } });
        expect(useOverviewStore.getState().owgtMast.rmNm).toBe('');
    });
});
