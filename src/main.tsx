import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Detect Google Maps Platform Demo Key quota/billing errors for non-intrusive banner
if (typeof window !== 'undefined') {
  const emitQuotaExceeded = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    emitQuotaExceeded();
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const joined = args.map((a) => (typeof a === 'string' ? a : String(a ?? ''))).join(' ');
    if (/OverQuotaMapError|QuotaExceededError/i.test(joined)) {
      emitQuotaExceeded();
    }
    origConsoleError(...args);
  };
}

// Register Service Worker for installable PWA & offline caching
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
