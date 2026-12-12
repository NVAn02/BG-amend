import { TabPlaceholder } from '@/components/layout/TabPlaceholder.jsx';

/**
 * Tab 4 — Ý kiến của các bên liên quan.
 *
 * @returns {JSX.Element}
 */
export const StakeholderFeedbackTab = () => (
  <div data-testid="tab-panel-stakeholderFeedback">
    <TabPlaceholder
      tabId="stakeholderFeedback"
      step={4}
      label="Ý kiến của các bên liên quan"
      description="Màn hình tổng hợp ý kiến tư vấn của ĐVKD, Hội sở và các đơn vị liên quan."
    />
  </div>
);
