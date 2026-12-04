import { LogOut, Search, ShieldCheck, User } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { cn, initials } from '../../utils/format';
import { Logo } from '../ui/Logo';
import { LanguageSelect } from './LanguageSelect';
import { ThemeToggle } from './ThemeToggle';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.home', end: true },
  { to: '/detect', labelKey: 'nav.detect' },
  { to: '/diseases', labelKey: 'nav.diseases' },
  { to: '/history', labelKey: 'nav.history' },
  { to: '/analytics', labelKey: 'nav.analytics' },
  { to: '/about', labelKey: 'nav.about' },
];

export function Navbar() {
  const { setCommandOpen, openAuth } = useAppShell();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-light-surface/85 dark:bg-dark-surface/85 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
      <div className="max-w-[1440px] mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <Logo />

        <nav aria-label="Primary navigation" className="flex items-center gap-gutter-lg">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative py-5 font-label text-label-md transition-colors duration-state-change',
                  isActive
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span>{t(item.labelKey)}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-green to-brand-lime rounded-full" />
                  )}
                </>
              )}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  'relative py-5 font-label text-label-md transition-colors',
                  isActive
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary',
                )
              }
            >
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {t('nav.admin')}
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            title="Command Palette (Ctrl+K)"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono text-mono-sm">Ctrl+K</span>
          </button>

          <LanguageSelect />
          <ThemeToggle />

          <div className="relative">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-gutter-sm pl-2 pr-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-green to-brand-lime text-light-on-primary flex items-center justify-center text-[10px] font-label font-semibold">
                  {initials(user?.name || user?.email || 'CG')}
                </span>
                <span className="font-label text-label-md max-w-[110px] truncate">
                  {user?.name || user?.email?.split('@')[0] || 'Profile'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuth}
                className="inline-flex items-center gap-gutter-sm pl-2 pr-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
              >
                <span className="w-6 h-6 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="font-label text-label-md">{t('nav.signIn')}</span>
              </button>
            )}

            {isAuthenticated && menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-52 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-xl p-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-left font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                >
                  <User className="w-4 h-4" aria-hidden="true" /> {t('nav.profile')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                    navigate('/');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-left font-label text-label-md text-danger dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" /> {t('nav.signOut')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
