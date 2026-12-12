/**
 * Cấu hình theme token Ant Design v5 ánh xạ sang bảng màu Tailwind
 * (primary #2563eb = primary-600) để Antd và Tailwind là một hệ thống design.
 */
export const antdThemeConfig = Object.freeze({
  token: Object.freeze({
    colorPrimary: '#2563eb',
    colorInfo: '#2563eb',
    colorSuccess: '#16a34a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    borderRadius: 6,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  }),
});
