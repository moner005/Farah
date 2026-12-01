import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { LocaleProvider } from '@/i18n/LocaleProvider';
import '@/styles/global.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('تعذر تشغيل التطبيق.');
}

createRoot(root).render(
  <StrictMode>
    <LocaleProvider>
      <App />
    </LocaleProvider>
  </StrictMode>,
);
