import { TabPlaceholder } from '@/components/layout/TabPlaceholder.jsx';

/**
 * Tab 6 — Ghi chú.
 *
 * @returns {JSX.Element}
 */
export const NotesTab = () => (
  <div data-testid="tab-panel-notes">
    <TabPlaceholder
      tabId="notes"
      step={6}
      label="Ghi chú"
      description="Màn hình ghi chú và trao đổi nội bộ trong quá trình xử lý hồ sơ."
    />
  </div>
);
