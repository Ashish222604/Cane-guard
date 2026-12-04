import {
  ArrowRight,
  CalendarDays,
  History as HistoryIcon,
  Languages,
  LogOut,
  Moon,
  ScanLine,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { LANGUAGE_OPTIONS } from '../config';
import { useAppShell } from '../context/AppShellContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useApi } from '../hooks/useApi';
import { formatDate, initials } from '../utils/format';
import { normalizeHistoryItem, unwrapList } from '../utils/results';

export function Profile() {
  const { user, isAuthenticated, isAdmin, loading: authLoading, logout } = useAuth();
  const { openAuth } = useAppShell();
  const { language, setLanguage, options } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const fetcher = useCallback(() => api.history({ page: 1, page_size: 6 }), []);
  const history = useApi(fetcher, [isAuthenticated], { immediate: isAuthenticated });

  const scans = useMemo(() => {
    const list = unwrapList(history.data, ['items', 'results', 'scans', 'history']);
    return list.map((item) => normalizeHistoryItem(item));
  }, [history.data]);

  const totalScans = Number(
    history.data && !Array.isArray(history.data) ? history.data.total ?? history.data.count : NaN,
  );

  if (authLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-12 gap-gutter-xl">
          <Skeleton className="col-span-5 h-72 rounded-lg" />
          <Skeleton className="col-span-7 h-72 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg">Your Account</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage your profile, language, theme, and saved leaf scans.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button to="/history" variant="secondary" icon={HistoryIcon}>
            Scan history
          </Button>
          <Button to="/detect" icon={ScanLine}>
            New scan
          </Button>
        </div>
      </div>

      {!isAuthenticated ? (
        <div className="grid grid-cols-12 gap-gutter-xl items-start">
          <Card className="col-span-5 p-gutter-xl flex flex-col gap-gutter-md items-start">
            <span className="w-16 h-16 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
              <User className="w-8 h-8" aria-hidden="true" />
            </span>
            <h2 className="font-headline text-headline-md">You are browsing as a guest</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Guest mode lets you scan leaves without an account. Sign in to keep a named profile
              alongside your saved scans. All scans on this machine are stored in the local database
              whether or not you sign in.
            </p>
            <Button onClick={openAuth} icon={User}>
              Sign in or create an account
            </Button>
          </Card>

          <Card className="col-span-7 p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg">What an account adds</h2>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
                <HistoryIcon className="w-5 h-5 text-light-primary dark:text-dark-primary mb-2" aria-hidden="true" />
                <p className="font-label text-label-lg">Saved scan ownership</p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Keep your local scan history associated with a named profile.
                </p>
              </div>
              <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
                <ShieldCheck className="w-5 h-5 text-light-primary dark:text-dark-primary mb-2" aria-hidden="true" />
                <p className="font-label text-label-lg">Admin tools</p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Administrators can open the model telemetry console when the backend grants the
                  admin role.
                </p>
              </div>
            </div>
            <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
              No cloud account or third-party sign-in provider is used by this build.
            </p>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-gutter-xl items-start">
          <Card className="col-span-5 p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <span className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-green to-brand-lime text-light-on-primary flex items-center justify-center font-headline text-headline-md">
                {initials(user?.name || user?.email || 'CG')}
              </span>
              <div className="min-w-0">
                <h2 className="font-headline text-headline-md truncate">
                  {user?.name || user?.email?.split('@')[0] || 'CaneGuard user'}
                </h2>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {user?.email || 'Email not reported'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {isAdmin && <Badge tone="green">Administrator</Badge>}
                  <Badge tone="neutral">{user?.role || (isAdmin ? 'admin' : 'member')}</Badge>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                Member since {user?.created_at ? formatDate(user.created_at) : 'not reported'}
              </p>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
                <HistoryIcon className="w-4 h-4" aria-hidden="true" />
                {history.loading ? 'Loading scan count…' : `${Number.isFinite(totalScans) ? totalScans : scans.length} saved scans`}
              </p>
            </div>

            <div className="space-y-gutter-md">
              <div>
                <label htmlFor="profile-language" className="block font-label text-label-md mb-1 flex items-center gap-1.5">
                  <Languages className="w-4 h-4" aria-hidden="true" /> Preferred language
                </label>
                <select
                  id="profile-language"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-body text-body-md"
                >
                  {options.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.native} ({option.label})
                    </option>
                  ))}
                </select>
                <p className="font-label text-label-sm text-light-outline dark:text-dark-outline mt-1">
                  Hindi includes key workflow strings; other languages fall back to English until
                  translated.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md inline-flex items-center justify-center gap-2 hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
                Switch to {theme === 'dark' ? 'light' : 'dark'} theme
              </button>
            </div>

            <div className="border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-gutter-md flex flex-wrap items-center gap-gutter-sm">
              {isAdmin && (
                <Button to="/admin" variant="secondary" size="sm" icon={ShieldCheck}>
                  Admin console
                </Button>
              )}
              <Button variant="outline" size="sm" icon={LogOut} onClick={logout}>
                Sign out
              </Button>
            </div>
          </Card>

          <Card className="col-span-7 p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg">Saved leaf scans</h2>
              <Link
                to="/history"
                className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                View all <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {history.loading ? (
              <div className="grid grid-cols-2 gap-gutter-md">
                {[0, 1, 2, 3].map((index) => (
                  <Skeleton key={index} className="h-20 w-full rounded-md" />
                ))}
              </div>
            ) : history.error ? (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Saved scans could not be loaded: {history.error.message}
              </p>
            ) : scans.length ? (
              <div className="grid grid-cols-2 gap-gutter-md">
                {scans.map((scan) => {
                  const id = scan.scan_id || scan.id;
                  const content = (
                    <>
                      <div className="w-14 h-14 rounded-sm overflow-hidden bg-light-surface-container dark:bg-dark-surface-container shrink-0">
                        {scan.image_url ? (
                          <img src={scan.image_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="w-full h-full flex items-center justify-center text-light-outline">
                            <ScanLine className="w-5 h-5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-label text-label-lg truncate">{scan.disease_name}</p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {scan.confidence.toFixed(1)}% · {formatDate(scan.created_at)}
                        </p>
                      </div>
                    </>
                  );
                  return id ? (
                    <Link
                      key={id}
                      to={`/result/${encodeURIComponent(id)}`}
                      state={{ result: scan, scanId: id }}
                      className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-3 hover:shadow-md transition-shadow"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      key={`${scan.created_at}-${scan.disease_name}`}
                      className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-3 opacity-70"
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={ScanLine}
                title="No saved scans yet"
                body="Run your first leaf scan to start building a personal field log."
                actionLabel="Scan a leaf"
                actionTo="/detect"
              />
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
