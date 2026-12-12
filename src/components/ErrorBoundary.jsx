import { Component } from 'react';
import { ErrorPanel } from '@/components/ui/ErrorPanel.jsx';
import { logger } from '@/utils/logger/index.js';

/**
 * Lớp chặn lỗi render ở gốc (App) và theo từng tab (AmendScreen với resetKey = tabId).
 * Lỗi được ghi nhận qua logger nội bộ, không bridge ra host.
 */
export class ErrorBoundary extends Component {
  /**
   * @param {{
   *   children: import('react').ReactNode,
   *   resetKey?: string | number,
   *   title?: string
   * }} props
   */
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  /**
   * @param {Error} error
   * @returns {{ hasError: boolean, error: Error }}
   */
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  /**
   * @param {Error} error
   * @param {import('react').ErrorInfo} errorInfo
   */
  componentDidCatch(error, errorInfo) {
    logger.error('ErrorBoundary bắt được lỗi render:', error, errorInfo?.componentStack);
  }

  /**
   * @param {{ resetKey?: string | number }} prevProps
   */
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPanel
          title={this.props.title || 'Đã xảy ra lỗi hiển thị'}
          message={this.state.error?.message || 'Vui lòng thử lại hoặc chuyển tab khác.'}
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}
