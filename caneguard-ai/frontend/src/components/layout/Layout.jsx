import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppShell } from '../../context/AppShellContext';
import { useTheme } from '../../context/ThemeContext';
import { AuthModal } from '../auth/AuthModal';
import { ChatPanel } from '../chat/ChatPanel';
import { CommandPalette } from './CommandPalette';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable === true
  );
}

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setCommandOpen } = useAppShell();
  const { toggleTheme } = useTheme();

  // Scroll to the top on navigation, mimicking a fresh page load.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const typing = isTypingTarget(event.target);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }

      if (typing || event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key.toLowerCase() === 'd') {
        event.preventDefault();
        toggleTheme();
      } else if (event.key.toLowerCase() === 'u') {
        event.preventDefault();
        navigate('/detect');
      } else if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        navigate('/history');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, setCommandOpen, toggleTheme]);

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-light-primary focus:text-light-on-primary font-label text-label-md"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CommandPalette />
      <ChatPanel />
      <AuthModal />
    </div>
  );
}
