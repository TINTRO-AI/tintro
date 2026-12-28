import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/global.css';

console.info(
  '%cTintro Studio%c Built with TypeScript, React, MobX, RxJS & PostCSS',
  'background:#7866ed;color:#fff;padding:3px 8px;border-radius:4px;font-weight:700;',
  'color:#7866ed;padding-left:6px;font-weight:600;',
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
