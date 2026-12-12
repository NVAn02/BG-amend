import { VISIBLE_TABS } from '@/constants/tabs.config.js';
import { useUiStore } from '@/store/ui.store.js';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { TabPlaceholder } from '@/components/layout/TabPlaceholder.jsx';
import { GeneralInfoBar } from '@/components/business/general-info-bar';
import { TAB_COMPONENTS } from '@/app/tabs/index.js';

/**
 * Component cha duy nhất của ứng dụng (không router):
 * - Thanh tab render động từ AMEND_TABS
 * - GeneralInfoBar luôn hiển thị dưới thanh tab ở mọi tab
 * - Panel tab đang mở bọc trong ErrorBoundary riêng (resetKey = activeTab)
 *
 * @returns {JSX.Element}
 */
export const AmendScreen = () => {
  const activeTab = useUiStore((state) => state.activeTab);
  const setActiveTab = useUiStore((state) => state.setActiveTab);

  const currentTabConfig = VISIBLE_TABS.find((tab) => tab.id === activeTab) || VISIBLE_TABS[0];
  const ActiveTabComponent = currentTabConfig ? TAB_COMPONENTS[currentTabConfig.id] : null;

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-4 p-4">
      <nav
        role="tablist"
        aria-label="Các bước tu chỉnh bảo lãnh"
        data-testid="amend-tab-strip"
        className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm"
      >
        {VISIBLE_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`tab-btn-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.step}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <GeneralInfoBar />

      <main role="tabpanel" className="flex-1">
        <ErrorBoundary resetKey={activeTab} title="Lỗi hiển thị màn hình tab">
          {ActiveTabComponent ? (
            <ActiveTabComponent />
          ) : (
            <TabPlaceholder
              tabId={currentTabConfig?.id || activeTab}
              step={currentTabConfig?.step}
              label={currentTabConfig?.label}
            />
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
};
