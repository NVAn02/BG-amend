import './index.css';
import { mountApp } from '@/bootstrap.jsx';

const rootEl = document.getElementById('root');
if (rootEl) {
  mountApp(rootEl);
}
