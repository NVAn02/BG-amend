import { TabPlaceholder } from '@/components/layout/TabPlaceholder.jsx';

/**
 * Tab 3 — Dự thảo Tờ trình đề xuất.
 *
 * @returns {JSX.Element}
 */
export const ProposalDraftTab = () => (
  <div data-testid="tab-panel-proposalDraft">
    <TabPlaceholder
      tabId="proposalDraft"
      step={3}
      label="Dự thảo Tờ trình đề xuất"
      description="Màn hình soạn thảo Tờ trình đề xuất tu chỉnh bảo lãnh."
    />
  </div>
);
