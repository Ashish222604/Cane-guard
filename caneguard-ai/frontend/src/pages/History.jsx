import {
  ArrowUpRight,
  Columns2,
  Download,
  Eye,
  FileText,
  History as HistoryIcon,
  ImageOff,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';
import { AsyncImage } from '../components/media/AsyncImage';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { cn, formatDateTime, severityMeta, statusMeta } from '../utils/format';
import {
  normalizeHistoryItem,
  severityTone,
  unwrapList,
} from '../utils/results';

const PAGE_SIZE = 10;
const PIE_COLORS = ['#2E7D32', '#C62828', '#F9A825', '#7CB342', '#1B5E20', '#835400', '#71D6C7'];
const TONE_TO_BADGE = { danger: 'danger', warning: 'warning', lime: 'lime', success: 'success' };

function shortDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(date);
}

function lastSevenDays(items) {
  const buckets = new Map();
  const today = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    buckets.set(day.toISOString().slice(0, 10), {
      day: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(day),
      scans: 0,
    });
  }
  items.forEach((item) => {
    const date = new Date(item.created_at);
    if (Number.isNaN(date.getTime())) return;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (buckets.has(key)) buckets.get(key).scans += 1;
  });
  return [...buckets.values()];
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-lg px-3 py-2">
      <p className="font-label text-label-md">{label ?? payload[0]?.name}</p>
      <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {payload[0]?.value} scans
      </p>
    </div>
  );
}

export function History() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [deleteTargets, setDeleteTargets] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetcher = useCallback(
    () =>
      api.history({
        page,
        page_size: PAGE_SIZE,
        search: search || undefined,
        status: status === 'all' ? undefined : status,
      }),
    [page, search, status],
  );
  const { data, loading, error, refetch } = useApi(fetcher, [page, search, status]);

  const items = useMemo(() => {
    const list = unwrapList(data, ['items', 'results', 'scans', 'history', 'data']);
    return list.map((item) => normalizeHistoryItem(item));
  }, [data]);

  const total = Number(data && !Array.isArray(data) ? data.total ?? data.count : NaN);
  const pages = Number(data && !Array.isArray(data) ? data.pages ?? data.total_pages : NaN);
  const totalScans = Number.isFinite(total) ? total : items.length;
  const totalPages = Number.isFinite(pages)
    ? Math.max(1, pages)
    : Math.max(1, Math.ceil(totalScans / PAGE_SIZE));
  const summary = data && !Array.isArray(data) ? data.summary || {} : {};

  const derived = useMemo(() => {
    const counts = new Map();
    let healthy = 0;
    let diseased = 0;
    let confidenceSum = 0;
    items.forEach((item) => {
      const key = item.status === 'healthy' ? 'Healthy Leaf' : item.disease_name || 'Unclassified';
      counts.set(key, (counts.get(key) || 0) + 1);
      if (item.status === 'healthy') healthy += 1;
      else diseased += 1;
      confidenceSum += Number(item.confidence) || 0;
    });
    const distribution = [...counts.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const mostCommon = distribution[0];
    return {
      distribution,
      healthy,
      diseased,
      avgConfidence: items.length ? confidenceSum / items.length : 0,
      mostCommonName: mostCommon?.name || '—',
      mostCommonShare: mostCommon && items.length ? Math.round((mostCommon.value / items.length) * 100) : 0,
      healthyPct: items.length ? Math.round((healthy / items.length) * 100) : 0,
      diseasedPct: items.length ? Math.round((diseased / items.length) * 100) : 0,
      timeline: lastSevenDays(items),
    };
  }, [items]);

  const summaryTotal = Number(
    summary.total_scans ?? summary.total ?? summary.scans ?? totalScans,
  );
  const summaryAvg = Number(
    summary.avg_confidence ?? summary.average_confidence ?? derived.avgConfidence,
  );
  const mostCommonLabel =
    summary.most_common_disease || summary.most_common || derived.mostCommonName;
  const mostCommonPct = Number(
    summary.most_common_pct ?? summary.most_common_percentage ?? derived.mostCommonShare,
  );
  const healthyPct = Number(summary.healthy_pct ?? summary.healthy_percentage ?? derived.healthyPct);
  const diseasedPct = Number(
    summary.diseased_pct ?? summary.diseased_percentage ?? derived.diseasedPct,
  );
  const usingSummary = Boolean(
    summary.total_scans ?? summary.most_common_disease ?? summary.avg_confidence,
  );

  const selectedItems = items.filter((item) => selected.includes(String(item.scan_id || item.id)));

  const toggleSelected = (item) => {
    const key = String(item.scan_id || item.id);
    if (!key || key === 'undefined') {
      toast.error('This scan has no id and cannot be selected.');
      return;
    }
    setSelected((current) => {
      if (current.includes(key)) return current.filter((entry) => entry !== key);
      if (current.length >= 2) {
        toast.error('Select exactly two scans to compare. Deselect one first.');
        return current;
      }
      return [...current, key];
    });
  };

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelected([]);
  };

  const changeStatus = (value) => {
    setStatus(value);
    setPage(1);
    setSelected([]);
  };

  const openResult = (item) => {
    const id = item.scan_id || item.id;
    if (!id) {
      toast.error('This scan has no saved id and cannot be reopened.');
      return;
    }
    navigate(`/result/${encodeURIComponent(id)}`, { state: { result: item, scanId: id } });
  };

  const confirmDelete = async () => {
    if (!deleteTargets?.length) return;
    setDeleting(true);
    try {
      if (deleteTargets.length === 1) {
        await api.deleteHistory(deleteTargets[0]);
      } else {
        await api.bulkDeleteHistory(deleteTargets);
      }
      toast.success(
        deleteTargets.length === 1 ? 'Scan deleted.' : `${deleteTargets.length} scans deleted.`,
      );
      setDeleteTargets(null);
      setSelected((current) => current.filter((id) => !deleteTargets.includes(id)));
      if (items.length === deleteTargets.length && page > 1) setPage((current) => current - 1);
      else refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not delete the selected scan.');
    } finally {
      setDeleting(false);
    }
  };

  const exportParams = {
    search: search || undefined,
    status: status === 'all' ? undefined : status,
  };

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="flex items-center justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg">{t('history.title')}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('history.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button
            variant="secondary"
            icon={Columns2}
            disabled={selected.length !== 2}
            onClick={() => setCompareOpen(true)}
          >
            {t('history.compare')}
          </Button>
          <Button to="/detect" icon={ScanLine}>
            {t('diseases.scan')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-gutter-lg">
        <Card className="p-gutter-lg">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('history.totalScans')}
          </p>
          <p className="font-headline text-headline-lg tabular-nums mt-1">
            {loading ? '—' : summaryTotal}
          </p>
        </Card>
        <Card className="p-gutter-lg">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('history.mostCommon')}
          </p>
          <p className="font-headline text-headline-lg text-danger dark:text-dark-error mt-1 truncate" title={mostCommonLabel}>
            {loading ? '—' : `${mostCommonLabel}${items.length ? ` (${mostCommonPct}%)` : ''}`}
          </p>
        </Card>
        <Card className="p-gutter-lg">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('history.healthyDiseased')}
          </p>
          <p className="font-headline text-headline-lg mt-1 tabular-nums">
            {loading ? (
              '—'
            ) : (
              <>
                <span className="text-success dark:text-dark-primary">{healthyPct}%</span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant"> / </span>
                <span className="text-danger dark:text-dark-error">{diseasedPct}%</span>
              </>
            )}
          </p>
        </Card>
        <Card className="p-gutter-lg">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('history.avgConfidence')}
          </p>
          <p className="font-headline text-headline-lg tabular-nums mt-1">
            {loading ? '—' : `${Number.isFinite(summaryAvg) ? summaryAvg.toFixed(1) : '—'}%`}
          </p>
        </Card>
      </div>
      {!usingSummary && !loading && items.length > 0 && (
        <p className="font-label text-label-sm text-light-outline dark:text-dark-outline -mt-gutter-md">
          Cards use the scans currently loaded on this page; the API did not return a summary object.
        </p>
      )}

      {error && <ErrorState error={error} onRetry={refetch} title="Could not load scan history" />}

      {!error && (
        <div className="grid grid-cols-12 gap-gutter-lg">
          <Card className="col-span-5 p-gutter-lg flex items-center gap-gutter-lg">
            <div className="w-40 h-40 shrink-0">
              {derived.distribution.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={derived.distribution}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {derived.distribution.map((entry, index) => (
                        <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full rounded-full border-[18px] border-light-surface-container dark:border-dark-surface-container flex items-center justify-center">
                  <HistoryIcon className="w-7 h-7 text-light-outline" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="space-y-2 min-w-0">
              <h2 className="font-title text-title-lg">Disease Distribution</h2>
              {derived.distribution.length ? (
                derived.distribution.slice(0, 5).map((entry, index) => (
                  <p key={entry.name} className="font-label text-label-md flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                    />
                    <span className="truncate">{entry.name}</span>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      ({items.length ? Math.round((entry.value / items.length) * 100) : 0}%)
                    </span>
                  </p>
                ))
              ) : (
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No scans on this page.
                </p>
              )}
            </div>
          </Card>

          <Card className="col-span-7 p-gutter-lg flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg">Scans Over Time (Last 7 Days)</h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Loaded page
              </span>
            </div>
            <div className="h-40">
              {derived.timeline.some((entry) => entry.scans > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={derived.timeline} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-light-outline-variant/40 dark:text-dark-outline-variant/40" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="currentColor" className="text-light-outline" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="currentColor" className="text-light-outline" />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(124,179,66,0.12)' }} />
                    <Bar dataKey="scans" fill="#2E7D32" radius={[4, 4, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No scans dated within the last seven days on this page.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overflow-hidden shadow-sm">
        <div className="p-gutter-md border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex items-center justify-between gap-gutter-md flex-wrap">
          <form onSubmit={applySearch} className="flex items-center gap-gutter-sm">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={t('history.search')}
                aria-label="Search scans"
                className="w-full pl-9 pr-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-body text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
            </div>
            <select
              aria-label="Filter by health status"
              value={status}
              onChange={(event) => changeStatus(event.target.value)}
              className="rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-label text-label-md py-1.5 px-3"
            >
              <option value="all">All statuses</option>
              <option value="diseased">Diseased</option>
              <option value="healthy">Healthy</option>
              <option value="uncertain">Uncertain</option>
            </select>
            <Button size="sm" variant="outline" type="submit">
              Search
            </Button>
          </form>
          <div className="flex items-center gap-gutter-sm">
            {selected.length > 0 && (
              <Button
                size="sm"
                variant="danger"
                icon={Trash2}
                onClick={() => setDeleteTargets(selected)}
              >
                Delete selected ({selected.length})
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              icon={Download}
              href={api.historyExportUrl(exportParams, 'csv')}
              download="caneguard-history.csv"
            >
              {t('history.exportCsv')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={FileText}
              href={api.historyExportUrl(exportParams, 'pdf')}
              download="caneguard-history.pdf"
            >
              {t('history.exportPdf')}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="p-gutter-lg space-y-3">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : items.length ? (
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <tr>
                <th className="px-gutter-md py-3 w-12 font-label text-label-md">Compare</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Leaf</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Date &amp; Time</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Predicted Disease</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Confidence</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Severity</th>
                <th className="px-gutter-md py-3 font-label text-label-md">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
              {items.map((item) => {
                const key = String(item.scan_id || item.id || '');
                const checked = selected.includes(key);
                const statusInfo = statusMeta(item.status);
                const severity = severityMeta(item.severity);
                return (
                  <tr
                    key={key || `${item.created_at}-${item.disease_name}`}
                    className={cn(
                      'hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/40',
                      checked && 'bg-light-secondary-container/40 dark:bg-dark-secondary-container/20',
                    )}
                  >
                    <td className="px-gutter-md py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelected(item)}
                        aria-label={`Select ${item.disease_name} scan for comparison`}
                      />
                    </td>
                    <td className="px-gutter-md py-3">
                      <AsyncImage
                        src={item.image_url}
                        alt={`${item.disease_name} leaf`}
                        className="w-12 h-10 rounded-sm"
                      />
                    </td>
                    <td className="px-gutter-md py-3 tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="px-gutter-md py-3">
                      <span className="font-medium">{item.disease_name}</span>
                      <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-gutter-md py-3 tabular-nums">{item.confidence.toFixed(1)}%</td>
                    <td className="px-gutter-md py-3">
                      <Badge tone={TONE_TO_BADGE[severityTone(item.severity)] || 'neutral'}>
                        {severity.label}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openResult(item)}
                          className="inline-flex items-center gap-1 text-light-primary dark:text-dark-primary font-label text-label-md hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargets([key])}
                          className="inline-flex items-center gap-1 text-danger dark:text-dark-error font-label text-label-md hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-gutter-xl">
            <EmptyState
              icon={HistoryIcon}
              title={search || status !== 'all' ? 'No matching scans' : t('history.empty')}
              body={
                search || status !== 'all'
                  ? 'Adjust the search text or status filter to see more saved diagnostics.'
                  : t('history.emptyBody')
              }
              actionLabel={search || status !== 'all' ? 'Clear filters' : t('history.firstScan')}
              onAction={
                search || status !== 'all'
                  ? () => {
                      setSearch('');
                      setSearchInput('');
                      setStatus('all');
                      setPage(1);
                    }
                  : undefined
              }
              actionTo={search || status !== 'all' ? undefined : '/detect'}
              actionIcon={ScanLine}
            />
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="p-gutter-md border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex items-center justify-between">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {t('common.page')} {page} {t('common.of')} {totalPages}
            </p>
            <div className="flex items-center gap-gutter-sm">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  setSelected([]);
                  setPage((current) => Math.max(1, current - 1));
                }}
              >
                {t('common.previous')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => {
                  setSelected([]);
                  setPage((current) => Math.min(totalPages, current + 1));
                }}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Scan Comparison"
        subtitle="Compare lesion appearance, confidence, and severity across two saved scans."
        size="lg"
        footer={
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setCompareOpen(false)}>
              {t('common.close')}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-gutter-md">
          {selectedItems.map((item) => (
            <div key={String(item.scan_id || item.id)}>
              <AsyncImage
                src={item.image_url}
                alt={`${item.disease_name} scan from ${formatDateTime(item.created_at)}`}
                className="w-full h-56 rounded-md"
                fallbackClassName="rounded-md"
              />
              <div className="mt-2 space-y-1">
                <p className="font-label text-label-lg">{item.disease_name}</p>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {formatDateTime(item.created_at)}
                </p>
                <p className="font-mono text-mono-sm tabular-nums">
                  {item.confidence.toFixed(1)}% confidence · {item.severity} severity
                </p>
                {item.status === 'diseased' && item.area_ratio != null && (
                  <p className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {Number(item.area_ratio).toFixed(0)}% leaf area affected
                  </p>
                )}
                <Link
                  to={`/result/${encodeURIComponent(item.scan_id || item.id)}`}
                  state={{ result: item, scanId: item.scan_id || item.id }}
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                >
                  Open full result <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
          {selectedItems.length === 0 && (
            <p className="col-span-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
              <ImageOff className="w-4 h-4" aria-hidden="true" />
              Select two scans from the table to compare them.
            </p>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTargets?.length)}
        onClose={() => (deleting ? null : setDeleteTargets(null))}
        title={deleteTargets?.length > 1 ? 'Delete selected scans?' : 'Delete this scan?'}
        subtitle="This permanently removes the saved scan and its report from the local database."
        footer={
          <div className="flex items-center justify-end gap-gutter-sm">
            <Button variant="secondary" onClick={() => setDeleteTargets(null)} disabled={deleting}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : `Delete ${deleteTargets?.length || 0}`}
            </Button>
          </div>
        }
      >
        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
          {deleteTargets?.length > 1
            ? `${deleteTargets.length} saved scans will be deleted.`
            : 'The selected scan will be deleted.'}{' '}
          Exported CSV or PDF copies already downloaded to your device are not affected.
        </p>
      </Modal>
    </div>
  );
}
