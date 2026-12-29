import { PolicyPage } from './features/community/PolicyPage';
import { applyTheme, readThemePreference } from './features/theme/theme';
import { policyLinks } from './features/community/policies';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './features/community/AuthContext';
import { App } from './App';
import './styles/index.css';

const path = window.location.pathname.replace(/\/$/, '');
const isPolicyPage = policyLinks.some((link) => link.path === path);
if (isPolicyPage) applyTheme(readThemePreference());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider publicPage={isPolicyPage}>
      {isPolicyPage ? <PolicyPage path={path} /> : <App />}
    </AuthProvider>
  </StrictMode>,
);
