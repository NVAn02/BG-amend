import { OverviewTab } from './overview/index.jsx';
import { CustomerRequestTab } from './customer-request/index.jsx';
import { ProposalDraftTab } from './proposal/index.jsx';
import { StakeholderFeedbackTab } from './feedback/index.jsx';
import { NotesTab } from './notes/index.jsx';

/**
 * REGISTRY DUY NHẤT ánh xạ tab id (khai báo ở AMEND_TABS) -> component màn hình con.
 * Chỉ import qua public API index.jsx của từng folder tab (T4).
 */
export const TAB_COMPONENTS = Object.freeze({
  overview: OverviewTab,
  customerRequest: CustomerRequestTab,
  proposalDraft: ProposalDraftTab,
  stakeholderFeedback: StakeholderFeedbackTab,
  notes: NotesTab,
});
