import { TabPlaceholder } from '@/components/layout/TabPlaceholder.jsx';

/**
 * Tab 2 — Đề nghị của khách hàng.
 *
 * @returns {JSX.Element}
 */
export const CustomerRequestTab = () => (
  <div data-testid="tab-panel-customerRequest">
    <TabPlaceholder
      tabId="customerRequest"
      step={2}
      label="Đề nghị của khách hàng"
      description="Màn hình tiếp nhận thông tin đề nghị tu chỉnh bảo lãnh từ khách hàng."
    />
  </div>
);
