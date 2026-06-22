import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './lib/AuthContext.tsx';
import { auth } from './lib/firebase';

const originalFetch = window.fetch;
Object.defineProperty(window, 'fetch', {
  value: async (...args: Parameters<typeof originalFetch>) => {
    const [resource, config] = args;
    if (typeof resource === 'string' && resource.startsWith('/api/')) {
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        const newConfig = { ...(config || {}) } as RequestInit;
        newConfig.headers = {
          ...newConfig.headers,
          'Authorization': `Bearer ${token}`
        };
        return originalFetch(resource, newConfig);
      }
    }
    return originalFetch(...args);
  },
  configurable: true,
  writable: true
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
