import { Command } from 'cmdk';
import { BookOpen, Bug, History, Languages, LayoutDashboard, Moon, ScanLine, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { LANGUAGE_OPTIONS } from '../../config';
import { useAppShell } from '../../context/AppShellContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { FEATURED_DISEASES } from '../../data/homeContent';
import { cn } from '../../utils/format';

const PAGES = [
  { to: '/', labelKey: 'nav.home', icon: LayoutDashboard, hint: '' },
  { to: '/detect', labelKey: 'nav.detect', icon: ScanLine, hint: 'U' },
  { to: '/diseases', labelKey: 'nav.diseases', icon: BookOpen, hint: '' },
  { to: '/history', labelKey: 'nav.history', icon: History, hint: 'H' },
  { to: '/analytics', labelKey: 'nav.analytics', icon: ShieldCheck, hint: '' },
  { to: '/about', labelKey: 'nav.about', icon: Bug, hint: '' },
];

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useAppShell();
  const { t } = useLanguage();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [diseases, setDiseases] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandOpen) return undefined;
    let cancelled = false;
    api
      .diseases()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.items || data?.diseases || [];
        setDiseases(list);
      })
      .catch(() => {
        if (!cancelled) setDiseases([]);
      });
    return () => {
      cancelled = true;
    };
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) setQuery('');
  }, [commandOpen]);

  const diseaseItems = useMemo(() => {
    if (diseases.length) {
      return diseases.slice(0, 12).map((disease) => ({
        id: disease.id || disease.disease_id || disease.slug || disease.name,
        name: disease.name || disease.disease_name,
        meta: disease.type || disease.category || 'Disease',
      }));
    }
    return FEATURED_DISEASES.map((disease) => ({
      id: disease.id,
      name: disease.name,
      meta: disease.type,
    }));
  }, [diseases]);

  if (!commandOpen) return null;

  const close = () => setCommandOpen(false);
  const run = (action) => {
    close();
    action();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-light-on-background/40 dark:bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 px-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close();
      }}
    >
      <Command
        label="Command palette"
        className="w-full max-w-lg rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden"
        shouldFilter
      >
        <div className="flex items-center gap-3 px-4 border-b cg-divider">
          <ScanLine className="w-5 h-5 text-light-outline dark:text-dark-outline" aria-hidden="true" />
          <Command.Input
            value={query}
            onValueChange={setQuery}
            autoFocus
            placeholder="Jump to page or disease (e.g. Red Rot, History)…"
            className="w-full bg-transparent border-0 py-4 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-0"
          />
          <button
            type="button"
            onClick={close}
            className="font-mono text-mono-sm text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface px-2 py-1 rounded-sm border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
            aria-label="Close command palette"
          >
            ESC
          </button>
        </div>

        <Command.List className="max-h-[420px] overflow-y-auto p-2">
          <Command.Empty className="px-3 py-8 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No matches for “{query}”. Try a page name or disease.
          </Command.Empty>

          <Command.Group
            heading="Pages"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-label [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-light-outline dark:[&_[cmdk-group-heading]]:text-dark-outline"
          >
            {PAGES.map((page) => {
              const Icon = page.icon;
              return (
                <Command.Item
                  key={page.to}
                  value={`${t(page.labelKey)} ${page.to}`}
                  onSelect={() => run(() => navigate(page.to))}
                  className={cn(
                    'flex items-center justify-between gap-3 px-3 py-2.5 rounded-md cursor-pointer font-body text-body-md text-light-on-surface dark:text-dark-on-surface',
                    'data-[selected=true]:bg-light-surface-container dark:data-[selected=true]:bg-dark-surface-container data-[selected=true]:text-light-primary dark:data-[selected=true]:text-dark-primary',
                  )}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {t(page.labelKey)}
                  </span>
                  {page.hint && <span className="font-mono text-mono-sm text-light-outline dark:text-dark-outline">{page.hint}</span>}
                </Command.Item>
              );
            })}
          </Command.Group>

          <Command.Group
            heading="Diseases"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-label [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-light-outline dark:[&_[cmdk-group-heading]]:text-dark-outline"
          >
            {diseaseItems.map((disease) => (
              <Command.Item
                key={disease.id}
                value={`${disease.name} ${disease.meta} disease`}
                onSelect={() => run(() => navigate(`/diseases/${disease.id}`))}
                className={cn(
                  'flex items-center justify-between gap-3 px-3 py-2.5 rounded-md cursor-pointer font-body text-body-md text-light-on-surface dark:text-dark-on-surface',
                  'data-[selected=true]:bg-light-surface-container dark:data-[selected=true]:bg-dark-surface-container data-[selected=true]:text-light-primary dark:data-[selected=true]:text-dark-primary',
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bug className="w-4 h-4" aria-hidden="true" />
                  {disease.name}
                </span>
                <span className="font-label text-label-sm text-light-outline dark:text-dark-outline">{disease.meta}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading="Actions"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-label [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-light-outline dark:[&_[cmdk-group-heading]]:text-dark-outline"
          >
            <Command.Item
              value="toggle dark mode theme light"
              onSelect={() => run(toggleTheme)}
              className={cn(
                'flex items-center justify-between gap-3 px-3 py-2.5 rounded-md cursor-pointer font-body text-body-md text-light-on-surface dark:text-dark-on-surface',
                'data-[selected=true]:bg-light-surface-container dark:data-[selected=true]:bg-dark-surface-container data-[selected=true]:text-light-primary dark:data-[selected=true]:text-dark-primary',
              )}
            >
              <span className="inline-flex items-center gap-2.5">
                <Moon className="w-4 h-4" aria-hidden="true" />
                Toggle dark mode
              </span>
              <span className="font-mono text-mono-sm text-light-outline dark:text-dark-outline">D</span>
            </Command.Item>
            <Command.Item
              value="change language locale hindi marathi tamil kannada telugu"
              onSelect={() => run(() => navigate('/profile'))}
              className={cn(
                'flex items-center justify-between gap-3 px-3 py-2.5 rounded-md cursor-pointer font-body text-body-md text-light-on-surface dark:text-dark-on-surface',
                'data-[selected=true]:bg-light-surface-container dark:data-[selected=true]:bg-dark-surface-container data-[selected=true]:text-light-primary dark:data-[selected=true]:text-dark-primary',
              )}
            >
              <span className="inline-flex items-center gap-2.5">
                <Languages className="w-4 h-4" aria-hidden="true" />
                Language &amp; preferences
              </span>
              <span className="font-label text-label-sm text-light-outline dark:text-dark-outline">
                {LANGUAGE_OPTIONS.length} locales
              </span>
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command>
    </div>
  );
}
