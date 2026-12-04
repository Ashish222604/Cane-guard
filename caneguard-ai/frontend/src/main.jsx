import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppShellProvider } from './context/AppShellContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppShellProvider>
              <App />
              <Toaster
                position="top-right"
                gutter={12}
                toastOptions={{
                  duration: 3600,
                  style: {
                    borderRadius: '12px',
                    background: '#181C1A',
                    color: '#F7FAF5',
                    fontSize: '14px',
                    lineHeight: '20px',
                  },
                  success: {
                    iconTheme: { primary: '#7CB342', secondary: '#181C1A' },
                  },
                  error: {
                    iconTheme: { primary: '#FFB4AB', secondary: '#181C1A' },
                  },
                }}
              />
            </AppShellProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
