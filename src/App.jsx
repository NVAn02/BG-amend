import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { AntdProvider } from '@/components/AntdProvider.jsx';
import { ToastProvider } from '@/components/ToastProvider.jsx';
import { GlobalLoading } from '@/components/GlobalLoading.jsx';
import { AmendScreen } from '@/app/AmendScreen.jsx';

/**
 * Provider shell gốc của ứng dụng (dùng chung cho cả LOCAL và EMBED).
 * ErrorBoundary > AntdProvider > ToastProvider > AmendScreen + GlobalLoading.
 *
 * @returns {JSX.Element}
 */
export const App = () => (
  <ErrorBoundary title="Ứng dụng gặp sự cố không mong muốn">
    <AntdProvider>
      <ToastProvider>
        <AmendScreen />
        <GlobalLoading />
      </ToastProvider>
    </AntdProvider>
  </ErrorBoundary>
);
