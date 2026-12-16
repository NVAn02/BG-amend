import { Button } from '@/components/ui/Button.jsx';
import { getBpmContext } from '@/context/bpm-context.store.js';
import { toast } from '@/store/toast.store.js';
import { useOverviewStore } from '../store/overview.store.js';

/** Nút thử lưu dữ liệu tổng quan, chỉ dùng trong panel mock ở DEV. */
export const MockSaveOwgtMastButton = () => {
    const saving = useOverviewStore((state) => state.savingOwgtMast);
    const loading = useOverviewStore((state) => state.loading);
    const error = useOverviewStore((state) => state.error);

    const handleSave = async () => {
        const state = useOverviewStore.getState();
        if (state.savingOwgtMast || state.loading || state.error) return;
        const appId = state.owgtMast.appId ?? state.appMast.appId ?? getBpmContext()?.amend?.appId;
        try {
            await state.persistOwgtMast(appId);
            toast.success('Đã lưu thông tin tổng quan');
        } catch (err) {
            toast.error(err?.message || 'Không thể lưu thông tin tổng quan');
        }
    };

    return (
        <Button onClick={handleSave} disabled={loading || saving || Boolean(error)} aria-busy={saving}>
            {saving ? 'Đang lưu...' : 'Lưu owgtMast'}
        </Button>
    );
};
