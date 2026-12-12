import { App as AntdApp, ConfigProvider } from 'antd';
import viVN from 'antd/es/locale/vi_VN';
import { antdThemeConfig } from '@/config/antd.config.js';

/**
 * Ant Design v5 provider cấu hình locale tiếng Việt (bản ESM) + theme token.
 * App chạy trong iframe nên không cần prefixCls riêng hay getPopupContainer.
 *
 * @param {{ children: import('react').ReactNode }} props
 * @returns {JSX.Element}
 */
export const AntdProvider = ({ children }) => (
  <ConfigProvider locale={viVN} theme={antdThemeConfig}>
    <AntdApp component={false}>{children}</AntdApp>
  </ConfigProvider>
);
