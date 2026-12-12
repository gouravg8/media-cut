import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/figtree';
import '@fontsource-variable/fredoka/wght.css';
import './index.css';
import { App } from './ui/App';
import { startAutosave } from './model/autosave';

registerSW({ immediate: true });
startAutosave();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
