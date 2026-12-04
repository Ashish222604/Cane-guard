import {
  AlertTriangle,
  Leaf,
  LayoutGrid,
  List,
  ScanLine,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { api } from '../api';
import { DiseaseCard } from '../components/diseases/DiseaseCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonCard } from '../components/ui/Skeleton';
import { IndiaMap } from '../components/visuals/IndiaMap';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { cn } from '../utils/format';
import { normalizeDisease, unwrapList } from '../utils/results';

const TYPE_ORDER = ['Fungal', 'Bacterial', 'Viral', 'Phytoplasma', 'Pest', 'Nutrient', 'Healthy'];

function diseaseList(payload) {
  return unwrapList(payload, ['diseases', 'items', 'results', 'data']).map((item) =>
    normalizeDisease(item),
  );
}

export function Diseases() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [view, setView] = useState('grid');
  const [selectedState, setSelectedState] = useState(null);

  const diseasesFetcher = useCallback(() => api.diseases(), []);
  const { data, loading, error, refetch } = useApi(diseasesFetcher);

  const analyticsFetcher = useCallback(() => api.analytics(), []);
  const analytics = useApi(analyticsFetcher);

  const diseases = useMemo(() => diseaseList(data), [data]);
  const regions = useMemo(() => {
    const payload = analytics.data || {};
    const list = Array.isArray(payload) ? [] : payload.regions || payload.states || payload.regional || [];
    return Array.isArray(list) ? list : [];
  }, [analytics.data]);

  const types = useMemo(() => {
    const found = new Set(
      diseases.map((disease) => disease.type).filter(Boolean),
    );
    return [...found].sort((a, b) => {
      const ai = TYPE_ORDER.findIndex((entry) => entry.toLowerCase() === a.toLowerCase());
      const bi = TYPE_ORDER.findIndex((entry) => entry.toLowerCase() === b.toLowerCase());
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [diseases]);

  const counts = useMemo(() => {
    const map = {};
    diseases.forEach((disease) => {
      const key = disease.type || 'Other';
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [diseases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return diseases.filter((disease) => {
      const matchesType = type === 'all' || disease.type?.toLowerCase() === type.toLowerCase();
      const haystack = [
        disease.name,
        disease.type,
        disease.organism,
        disease.description,
        ...(disease.symptoms || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesType && (!q || haystack.includes(q));
    });
  }, [diseases, query, type]);

  const detectableCount = diseases.filter((disease) => disease.ai_detectable !== false).length;

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t('diseases.title')}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {t('diseases.subtitle')}
          </p>
        </div>
        <Button to="/detect" icon={ScanLine}>
          {t('diseases.scan')}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-gutter-md">
        <Card className="p-gutter-md flex items-center gap-gutter-md">
          <span className="w-11 h-11 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <Leaf className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-headline text-headline-md tabular-nums">
              {loading ? '—' : diseases.length}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Reference conditions
            </p>
          </div>
        </Card>
        <Card className="p-gutter-md flex items-center gap-gutter-md">
          <span className="w-11 h-11 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-headline text-headline-md tabular-nums">
              {loading ? '—' : detectableCount}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Detectable by the local model
            </p>
          </div>
        </Card>
        <Card className="p-gutter-md flex items-center gap-gutter-md">
          <span className="w-11 h-11 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-headline text-headline-md tabular-nums">
              {loading ? '—' : diseases.filter((d) => String(d.severity).toLowerCase() === 'high').length}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              High-severity profiles
            </p>
          </div>
        </Card>
      </div>

      {error && <ErrorState error={error} onRetry={refetch} title="Could not load the disease library" />}

      <div className="flex items-end justify-between gap-gutter-lg flex-wrap">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setType('all')}
            className={cn(
              'px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors',
              type === 'all'
                ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant',
            )}
          >
            {t('common.all')} ({diseases.length})
          </button>
          {types.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setType(entry)}
              className={cn(
                'px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors',
                type.toLowerCase() === entry.toLowerCase()
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container',
              )}
            >
              {entry} {counts[entry] ? `(${counts[entry]})` : ''}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-gutter-sm">
          <div className="relative w-80">
            <Search
              className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Red Rot, Rust, Mosaic…"
              aria-label="Search the disease library"
              className="w-full pl-9 pr-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            />
          </div>
          <div className="inline-flex p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              className={cn(
                'p-1.5 rounded-sm',
                view === 'grid'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
              )}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              aria-label="List view"
              aria-pressed={view === 'list'}
              className={cn(
                'p-1.5 rounded-sm',
                view === 'list'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
              )}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        <div className="col-span-8">
          {loading ? (
            <div className={cn('grid gap-gutter-lg', view === 'grid' ? 'grid-cols-2' : 'grid-cols-1')}>
              {[0, 1, 2, 3].map((index) => (
                <SkeletonCard key={index} className="h-64" />
              ))}
            </div>
          ) : filtered.length ? (
            <div
              className={cn(
                'grid gap-gutter-lg items-stretch',
                view === 'grid' ? 'grid-cols-2' : 'grid-cols-1',
              )}
            >
              {filtered.map((disease) => (
                <DiseaseCard key={disease.id || disease.name} disease={disease} layout={view} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Search}
              title={diseases.length ? 'No conditions match those filters' : 'No disease profiles returned'}
              body={
                diseases.length
                  ? 'Try clearing the search or choosing a different disease type.'
                  : 'The API responded without any disease records. Seed the backend knowledge base and refresh this page.'
              }
              actionLabel={diseases.length ? 'Clear filters' : undefined}
              onAction={
                diseases.length
                  ? () => {
                      setQuery('');
                      setType('all');
                    }
                  : undefined
              }
            />
          )}
        </div>

        <aside className="col-span-4 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-lg shadow-sm sticky top-24 flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg">{t('diseases.regional')}</h2>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hover or click a sugarcane belt to inspect commonly reported diseases.
            </p>
          </div>

          {analytics.loading ? (
            <Skeleton className="h-[360px] w-full rounded-md" />
          ) : (
            <IndiaMap
              regions={regions}
              selectedState={selectedState}
              onSelect={(state) => setSelectedState(state)}
              compact
            />
          )}

          {!analytics.loading && !regions.length && (
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No regional scan data is available yet. The map will populate as scans are saved.
            </p>
          )}

          <Button to="/detect" icon={ScanLine} className="w-full">
            {t('diseases.scan')}
          </Button>
        </aside>
      </div>
    </div>
  );
}
