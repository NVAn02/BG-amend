import './index.css';
import { getContext, isMounted, mountApp, unmountApp, updateContext } from '@/bootstrap.jsx';
import { startLoading, withLoading } from '@/store/loading.store.js';
import { APP_VERSION } from '@/config/env.js';

/**
 * Public API cho môi trường EMBED (window.BgAmendApp).
 */
const BgAmendApp = Object.freeze({
  mount: mountApp,
  unmount: unmountApp,
  updateContext,
  loading: Object.freeze({
    start: startLoading,
    run: withLoading,
  }),
  getContext,
  isMounted,
  version: APP_VERSION,
});

if (typeof window !== 'undefined') {
  window.BgAmendApp = BgAmendApp;
}

export default BgAmendApp;
