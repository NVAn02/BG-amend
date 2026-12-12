import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/App.jsx';
import { resetBpmContext, setBpmContext } from '@/context/bpm-context.store.js';
import { initActiveTab, resetUiStore } from '@/store/ui.store.js';
import { VISIBLE_TABS } from '@/constants/tabs.config.js';

describe('AmendScreen', () => {
  beforeEach(() => {
    setBpmContext({
      env: 'sit',
      ui: { initialTab: 'overview' },
      amend: {
        bpmId: 'BPM-TEST-100',
        cifNo: '11223344',
        branchConsultStatus: 'APPROVED',
      },
      user: { userId: 'u01', fullName: 'Nguyễn A', roles: ['RM'] },
    });
    initActiveTab('overview');
  });

  afterEach(() => {
    cleanup();
    resetUiStore();
    resetBpmContext();
  });

  it('render đầy đủ tab từ AMEND_TABS, GeneralInfoBar và chuyển tab hoạt động', () => {
    render(<App />);

    expect(screen.getAllByRole('tab')).toHaveLength(VISIBLE_TABS.length);
    expect(screen.getByTestId('general-info-bpm-id')).toHaveTextContent('BPM-TEST-100');
    expect(screen.getByTestId('tab-panel-overview')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-btn-notes'));
    expect(screen.getByTestId('tab-panel-notes')).toBeInTheDocument();
    expect(screen.getByTestId('general-info-bpm-id')).toHaveTextContent('BPM-TEST-100');
  });
});
