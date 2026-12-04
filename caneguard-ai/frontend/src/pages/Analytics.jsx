import {
  AlertTriangle,
  CloudRain,
  Download,
  Droplets,
  Gauge,
  MapPin,
  ScanLine,
  ThermometerSun,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { IndiaMap } from '../components/visuals/IndiaMap';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { cn } from '../utils/format';

const PIE_COLORS = ['#C62828', '#F9A825', '#2E7D32', '#7CB342', '#1B5E20', '#835400', '#71D6C7'];
const IGNORED_MONTH_KEYS = new Set(['year', 'total', 'count', 'scans', 'total_scans', 'month_index']);

function titleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeMonthly(monthly) {
  if (!Array.isArray(monthly)) return [];
  return monthly.map((entry, index) => {
    const label =
      entry.month || entry.label || entry.period || entry.date || `Month ${index + 1}`;
    const numeric = {};
    Object.entries(entry).forEach(([key, value]) => {
      if (typeof value === 'number' && !IGNORED_MONTH_KEYS.has(key)) numeric[key] = value;
    });
    const total = Number(
      entry.total ?? entry.count ?? entry.scans ?? Object.values(numeric).reduce((sum, value) => sum + value, 0),
    );
    return { label, total: Number.isFinite(total) ? total : 0, ...numeric };
  });
}

function normalizeDistribution(distribution) {
  if (!distribution) return [];
  if (Array.isArray(distribution)) {
    return distribution
      .map((entry) =>
        typeof entry === 'string'
          ? { name: entry, value: 0 }
          : {
              name: entry.name || entry.disease || entry.label || entry.disease_name || '',
              value: Number(entry.value ?? entry.count ?? entry.scans ?? 0),
            },
      )
      .filter((entry) => entry.name && entry.value > 0);
  }
  if (typeof distribution === 'object') {
    return Object.entries(distribution)
      .map(([name, value]) => ({ name, value: Number(value) || 0 }))
      .filter((entry) => entry.value > 0);
  }
  return [];
}

function riskTone(risk) {
  const key = String(risk || '').toLowerCase();
  if (key.includes('high')) {
    return 'bg-light-error-container/60 dark:bg-dark-error-container/30 border-danger/30';
  }
  if (key.includes('elev') || key.includes('med')) {
    return 'bg-light-tertiary-container/80 dark:bg-dark-tertiary-container/40 border-warning/40';
  }
  if (key.includes('mod')) {
    return 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/30 border-brand-lime/40';
  }
  return 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/30 border-success/30';
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-lg px-3 py-2 space-y-1">
      <p className="font-label text-label-md">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="font-mono text-mono-sm tabular-nums" style={{ color: entry.color }}>
          {titleCase(entry.dataKey)}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export function Analytics() {
  const { t } = useLanguage();
  const fetcher = useCallback(() => api.analytics(), []);
  const { data, loading, error, refetch } = useApi(fetcher);

  const analytics = data && !Array.isArray(data) ? data : {};
  const months = useMemo(() => normalizeMonthly(analytics.monthly), [analytics.monthly]);
  const regions = useMemo(() => {
    const list = analytics.regions || analytics.states || analytics.regional || [];
    return Array.isArray(list) ? list : [];
  }, [analytics.regions, analytics.states, analytics.regional]);
  const distribution = useMemo(
    () => normalizeDistribution(analytics.distribution),
    [analytics.distribution],
  );

  const seriesKeys = useMemo(() => {
    const keys = new Set();
    months.forEach((month) => {
      Object.keys(month).forEach((key) => {
        if (!['label', 'total'].includes(key)) keys.add(key);
      });
    });
    return [...keys].slice(0, 4);
  }, [months]);

  const riskRaw = analytics.risk_alert ?? analytics.risk;
  const risk = typeof riskRaw === 'string' ? { title: riskRaw } : riskRaw || null;
  const weather = analytics.weather || {};
  const summary = analytics.summary || {};

  const totalScans = Number(
    summary.total_scans ?? summary.total ?? analytics.total_scans ?? analytics.total,
  );
  const monitoredRegions = Number(summary.regions ?? summary.region_count ?? regions.length);
  const topRegion = [...regions].sort(
    (a, b) => Number(b.scans ?? b.count ?? 0) - Number(a.scans ?? a.count ?? 0),
  )[0];
  const topDisease =
    summary.top_disease ||
    topRegion?.top_disease ||
    distribution[0]?.name ||
    '—';
  const hasData =
    months.length > 0 ||
    regions.length > 0 ||
    distribution.length > 0 ||
    Object.keys(weather).length > 0 ||
    risk != null;

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-page-margin py-section">
        <ErrorState error={error} onRetry={refetch} title="Could not load analytics" />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="flex items-center justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg">{t('analytics.title')}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('analytics.subtitle')}
          </p>
        </div>
        <Button
          href={api.analyticsExportUrl('csv')}
          download="caneguard-analytics.csv"
          icon={Download}
        >
          {t('analytics.download')}
        </Button>
      </div>

      {loading ? (
        <>
          <Skeleton className="h-28 w-full rounded-lg" />
          <div className="grid grid-cols-12 gap-gutter-xl">
            <Skeleton className="col-span-7 h-80 rounded-lg" />
            <Skeleton className="col-span-5 h-80 rounded-lg" />
          </div>
        </>
      ) : !hasData ? (
        <EmptyState
          icon={TrendingUp}
          title="No analytics available yet"
          body="Analytics are derived from saved scans. Run a few leaf scans and the monthly trends, disease distribution, and regional heat tiles will populate automatically."
          actionLabel="Scan a leaf"
          actionTo="/detect"
          actionIcon={ScanLine}
        />
      ) : (
        <>
          <div className="grid grid-cols-12 gap-gutter-lg">
            <div
              className={cn(
                'col-span-7 rounded-lg border p-gutter-lg flex items-center justify-between gap-gutter-md',
                risk
                  ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container border-warning/50'
                  : 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/30 border-success/30',
              )}
            >
              <div className="flex items-start gap-gutter-md">
                <span
                  className={cn(
                    'w-11 h-11 rounded-md flex items-center justify-center shrink-0',
                    risk ? 'bg-warning text-on-warning' : 'bg-success text-on-success',
                  )}
                >
                  {risk ? (
                    <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                  ) : (
                    <Gauge className="w-6 h-6" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h2 className="font-title text-title-lg text-light-on-tertiary-container dark:text-dark-on-tertiary-container">
                    {risk?.title || risk?.disease || 'No active risk advisory'}
                  </h2>
                  <p className="font-body text-body-md text-light-on-tertiary-container/90 dark:text-dark-on-tertiary-container/90 mt-1">
                    {risk?.message ||
                      risk?.description ||
                      'The backend has not raised a disease risk advisory for the current reporting window.'}
                  </p>
                  {risk?.region && (
                    <p className="font-label text-label-sm text-light-on-tertiary-container/80 dark:text-dark-on-tertiary-container/80 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {risk.region}
                    </p>
                  )}
                </div>
              </div>
              {risk?.disease_id && (
                <Button
                  to={`/diseases/${risk.disease_id}`}
                  variant="surface"
                  size="sm"
                  className="shrink-0"
                >
                  Disease guide
                </Button>
              )}
            </div>

            <Card className="col-span-5 p-gutter-lg flex items-center justify-between">
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t('analytics.weatherRisk')}
                </p>
                <p className="font-headline text-headline-lg text-light-tertiary dark:text-dark-tertiary mt-1">
                  {weather.risk_level || weather.risk || '—'}
                  {weather.score != null ? ` (${weather.score} / 100)` : ''}
                </p>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 flex items-center gap-1.5">
                  <ThermometerSun className="w-4 h-4" aria-hidden="true" />
                  {weather.temperature || '—'}
                  <Droplets className="w-4 h-4 ml-2" aria-hidden="true" />
                  {weather.humidity || '—'}
                  {weather.conditions ? ` · ${weather.conditions}` : ''}
                </p>
                {!weather.risk_level && !weather.score && (
                  <p className="font-label text-label-sm text-light-outline dark:text-dark-outline mt-1">
                    Weather-linked risk was not reported.
                  </p>
                )}
              </div>
              <CloudRain className="w-10 h-10 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            </Card>
          </div>

          <div className="grid grid-cols-4 gap-gutter-lg">
            <Card className="p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Scans analysed
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-1">
                {Number.isFinite(totalScans) ? totalScans : '—'}
              </p>
            </Card>
            <Card className="p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Regions reporting
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-1">
                {Number.isFinite(monitoredRegions) && monitoredRegions > 0 ? monitoredRegions : '—'}
              </p>
            </Card>
            <Card className="p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Top reported condition
              </p>
              <p className="font-headline text-headline-lg mt-1 truncate" title={topDisease}>
                {topDisease}
              </p>
            </Card>
            <Card className="p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Highest-activity belt
              </p>
              <p className="font-headline text-headline-lg mt-1 truncate" title={topRegion?.state || topRegion?.region || ''}>
                {topRegion?.state || topRegion?.region || topRegion?.name || '—'}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-12 gap-gutter-xl">
            <Card className="col-span-7 p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg">{t('analytics.monthly')}</h2>
                <div className="flex items-center gap-3 font-label text-label-sm flex-wrap justify-end">
                  {(seriesKeys.length ? seriesKeys : ['total']).map((key, index) => (
                    <span key={key} className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                      />
                      {key === 'total' ? 'All scans' : titleCase(key)}
                    </span>
                  ))}
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={months} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-light-outline-variant/40 dark:text-dark-outline-variant/40" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="currentColor" className="text-light-outline" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="currentColor" className="text-light-outline" />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(124,179,66,0.10)' }} />
                    {seriesKeys.length ? (
                      seriesKeys.map((key, index) => (
                        <Bar
                          key={key}
                          dataKey={key}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                          radius={[3, 3, 0, 0]}
                          maxBarSize={18}
                        />
                      ))
                    ) : (
                      <Bar dataKey="total" fill="#2E7D32" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="col-span-5 p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg">{t('analytics.regions')}</h2>
                <Badge tone="outline">{regions.length} belts</Badge>
              </div>
              {regions.length ? (
                <div className="grid grid-cols-2 gap-gutter-md">
                  {regions.slice(0, 6).map((region) => {
                    const name = region.state || region.region || region.name || 'Region';
                    const disease = region.top_disease || region.disease || region.diseases || 'Multiple conditions';
                    const riskLevel = region.risk_level || region.risk || region.severity || 'Low';
                    const scans = region.scans ?? region.count ?? 0;
                    return (
                      <div
                        key={name}
                        className={cn('p-4 rounded-md border', riskTone(riskLevel))}
                      >
                        <p className="font-label text-label-lg truncate" title={name}>
                          {name}
                        </p>
                        <p className="font-body text-body-md truncate" title={String(disease)}>
                          {disease} · {riskLevel}
                        </p>
                        <p className="font-mono text-mono-sm tabular-nums mt-1">{scans} scans</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No regional reporting data was returned. Save scans with a State / Region value to
                  populate these heat tiles.
                </p>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-12 gap-gutter-xl">
            <Card className="col-span-7 p-gutter-xl flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-title text-title-lg">Regional prevalence map</h2>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Circle size reflects scan volume; colour reflects the latest reported risk level.
                </p>
              </div>
              <IndiaMap regions={regions} compact />
            </Card>

            <Card className="col-span-5 p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg">Disease distribution</h2>
              {distribution.length ? (
                <>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={distribution}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={48}
                          outerRadius={82}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {distribution.map((entry, index) => (
                            <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                        <Legend
                          verticalAlign="bottom"
                          height={36}
                          formatter={(value) => <span className="font-label text-label-sm">{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-1.5">
                    {distribution.slice(0, 6).map((entry, index) => (
                      <li key={entry.name} className="flex items-center justify-between font-label text-label-md">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                          />
                          <span className="truncate">{entry.name}</span>
                        </span>
                        <span className="font-mono text-mono-sm tabular-nums">{entry.value}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No disease distribution data was returned.
                </p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
