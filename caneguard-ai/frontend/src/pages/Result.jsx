import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bug,
  CalendarDays,
  ChevronRight,
  Download,
  FlaskConical,
  Leaf,
  MessageCircle,
  ScanLine,
  Share2,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../api';
import { AsyncImage } from '../components/media/AsyncImage';
import { ImageViewer } from '../components/media/ImageViewer';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { Tabs } from '../components/ui/Tabs';
import { Gauge } from '../components/visuals/Gauge';
import { ConfidenceBars } from '../components/visuals/ConfidenceBars';
import { SeverityMeter } from '../components/visuals/SeverityMeter';
import { useAppShell } from '../context/AppShellContext';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { copyText, formatDateTime, severityMeta, statusMeta } from '../utils/format';
import {
  fallbackDiseaseImage,
  normalizeResult,
  severityTone,
} from '../utils/results';

const TAB_ICONS = {
  symptoms: Stethoscope,
  causes: FlaskConical,
  treatment: Sprout,
  prevention: ShieldCheck,
  products: BookOpen,
};

const PLAN_COLORS = ['bg-danger', 'bg-warning', 'bg-success', 'bg-brand-lime'];

function planTone(index, timeframe = '') {
  const key = String(timeframe).toLowerCase();
  if (key.includes('today') || key.includes('now') || index === 0) return 'text-danger dark:text-dark-error';
  if (key.includes('week')) return 'text-light-tertiary dark:text-dark-tertiary';
  if (key.includes('month')) return 'text-success dark:text-dark-primary';
  return 'text-light-primary dark:text-dark-primary';
}

function ListBlock({ items, empty, icon: Icon }) {
  if (!items?.length) {
    return (
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {empty}
      </p>
    );
  }
  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex items-start gap-2">
          {Icon ? (
            <Icon className="w-4 h-4 mt-1 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
          ) : (
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-brand-lime shrink-0" aria-hidden="true" />
          )}
          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Result() {
  const { scanId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { openChat } = useAppShell();

  const stateResult = location.state?.result;
  const [result, setResult] = useState(() => (stateResult ? normalizeResult(stateResult) : null));
  const [tab, setTab] = useState('symptoms');
  const [treatmentMode, setTreatmentMode] = useState('organic');
  const [heatmapOpacity, setHeatmapOpacity] = useState(75);

  const isSessionOnly = !stateResult && String(scanId || '').startsWith('session-');
  const canFetch = Boolean(scanId) && !isSessionOnly;

  const fetcher = useCallback(
    (signal) => api.historyItem(scanId, { signal }),
    [scanId],
  );
  const { data, loading, error, refetch } = useApi(fetcher, [scanId], {
    immediate: canFetch,
  });

  useEffect(() => {
    if (!data) return;
    setResult(normalizeResult(data?.result || data?.scan || data));
  }, [data]);

  const imageSrc = result?.image_url || (result ? fallbackDiseaseImage(result.disease_id) : '');
  const heatmap = result?.heatmap_url || '';
  const predictions = useMemo(() => result?.predictions?.slice(0, 3) || [], [result]);
  const status = statusMeta(result?.status);
  const severity = severityMeta(result?.severity);
  const isHealthy = result?.status === 'healthy';

  const tabs = useMemo(
    () => [
      { id: 'symptoms', label: t('result.symptoms'), icon: TAB_ICONS.symptoms },
      { id: 'causes', label: t('result.causes'), icon: TAB_ICONS.causes },
      { id: 'treatment', label: t('result.treatment'), icon: TAB_ICONS.treatment },
      { id: 'prevention', label: t('result.prevention'), icon: TAB_ICONS.prevention },
      { id: 'products', label: t('result.products'), icon: TAB_ICONS.products },
    ],
    [t],
  );

  const openAssistant = () => {
    if (!result) return;
    openChat({
      scan_id: result.scan_id || scanId,
      disease_name: result.disease_name,
      status: result.status,
      severity: result.severity,
      confidence: result.confidence,
    });
  };

  const share = async () => {
    try {
      await copyText(window.location.href);
      toast.success('Result link copied to the clipboard.');
    } catch {
      toast.error('Could not copy the link. Copy it from the address bar instead.');
    }
  };

  if (!result && loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-12 gap-gutter-xl">
          <div className="col-span-5 space-y-gutter-lg">
            <Skeleton className="h-[420px] w-full rounded-lg" />
            <Skeleton className="h-56 w-full rounded-lg" />
          </div>
          <div className="col-span-7 space-y-gutter-lg">
            <Skeleton className="h-64 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="max-w-3xl mx-auto px-page-margin py-section">
        <EmptyState
          icon={ScanLine}
          title="This result is no longer available"
          body={
            isSessionOnly
              ? 'This scan was returned without a saved scan id, so it cannot be reloaded after leaving the page. Run a new scan to generate a saved result.'
              : 'The saved scan could not be loaded. It may have been deleted, or the backend may be offline.'
          }
          actionLabel="Scan a leaf"
          actionTo="/detect"
          actionIcon={ScanLine}
        />
        {error && (
          <div className="mt-gutter-lg">
            <ErrorState error={error} onRetry={refetch} title="Could not load the saved scan" />
          </div>
        )}
      </div>
    );
  }

  const products = result.treatment?.products?.length
    ? result.treatment.products
    : result.products || [];
  const emptyCopy = 'The API did not return this section for the current scan.';

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <Link
            to="/detect"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            {t('result.backToDetect')}
          </Link>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {result.scan_id || scanId ? `Scan #${result.scan_id || scanId}` : 'Scan result'}
            <span aria-hidden="true"> · </span>
            {formatDateTime(result.created_at)}
          </span>
        </div>
        <div className="flex items-center gap-gutter-sm">
          {result.model_version && (
            <Badge tone="outline">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Model {result.model_version}
            </Badge>
          )}
          <Badge tone="outline">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            {formatDateTime(result.created_at)}
          </Badge>
        </div>
      </div>

      {result.low_confidence && (
        <div
          role="alert"
          className="rounded-lg bg-light-tertiary-container dark:bg-dark-tertiary-container border border-warning/50 p-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-md">
            <AlertTriangle className="w-6 h-6 text-warning shrink-0" aria-hidden="true" />
            <div>
              <p className="font-label text-label-lg text-light-on-tertiary-container dark:text-dark-on-tertiary-container">
                {t('result.lowConfidence')} ({result.confidence.toFixed(1)}%)
              </p>
              <p className="font-body text-body-md text-light-on-tertiary-container/90 dark:text-dark-on-tertiary-container/90">
                Glare, blur, or partial leaf framing can reduce certainty. Retake a sharp daylight photo
                or consult an agronomist before acting on this result.
              </p>
            </div>
          </div>
          <Button variant="warning" icon={ScanLine} onClick={() => navigate('/detect')}>
            {t('result.retake')}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        <div className="col-span-5 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg">Leaf &amp; Grad-CAM Viewer</h2>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {heatmap ? 'Real model heatmap' : 'Heatmap unavailable'}
              </span>
            </div>

            {imageSrc ? (
              <ImageViewer
                src={imageSrc}
                alt={`${result.disease_name} sugarcane leaf scan`}
                viewerId="result"
                className="h-[340px]"
                overlay={
                  heatmap ? (
                    <img
                      src={heatmap}
                      alt="Grad-CAM activation heatmap over the analysed leaf"
                      className="absolute inset-0 w-full h-full object-cover mix-blend-multiply pointer-events-none"
                      style={{ opacity: heatmapOpacity / 100 }}
                    />
                  ) : null
                }
              />
            ) : (
              <AsyncImage
                src=""
                alt="Analysed sugarcane leaf"
                className="h-[340px] w-full rounded-md"
                fallbackClassName="rounded-md"
              />
            )}

            {heatmap ? (
              <div className="flex items-center gap-gutter-md">
                <label htmlFor="result-heatmap-opacity" className="font-label text-label-md whitespace-nowrap">
                  {t('result.affectedArea')}:
                </label>
                <input
                  id="result-heatmap-opacity"
                  type="range"
                  min="0"
                  max="100"
                  value={heatmapOpacity}
                  onChange={(event) => setHeatmapOpacity(Number(event.target.value))}
                  className="flex-1"
                />
                <span className="font-mono text-mono-sm tabular-nums w-10 text-right">
                  {heatmapOpacity}%
                </span>
              </div>
            ) : (
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                The model did not return a Grad-CAM heatmap for this scan, so no activation overlay is shown.
              </p>
            )}
          </Card>

          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg">{t('result.actionPlan')}</h2>
            {result.action_plan?.length ? (
              <div className="space-y-4 border-l-2 border-light-primary/40 dark:border-dark-primary/40 pl-4 ml-2">
                {result.action_plan.map((step, index) => (
                  <div key={`${step.timeframe}-${index}`} className="relative">
                    <span
                      className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full ${PLAN_COLORS[index % PLAN_COLORS.length]}`}
                      aria-hidden="true"
                    />
                    <p className={`font-label text-label-md ${planTone(index, step.timeframe)}`}>
                      {step.timeframe}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {step.task}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                The API did not include a timed action plan for this scan. Follow the treatment and
                prevention tabs and confirm with a local agronomist.
              </p>
            )}
          </Card>
        </div>

        <div className="col-span-7 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${status.chip}`}
                  >
                    {isHealthy ? (
                      <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Bug className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {status.label}
                  </span>
                  {(result.type || result.organism) && (
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {[result.type, result.organism].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-display-md text-light-on-surface dark:text-dark-on-surface">
                  {result.disease_name}
                </h1>
                <SeverityMeter severity={result.severity} areaRatio={result.area_ratio} />
              </div>

              <Gauge value={result.confidence} status={result.status} label={t('common.confidence')} />
            </div>

            <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t('result.top3')}
              </p>
              <ConfidenceBars predictions={predictions} />
            </div>

            <Tabs
              tabs={tabs}
              value={tab}
              onChange={setTab}
              panelClassName="pt-gutter-md min-h-[168px]"
            >
              {tab === 'symptoms' && (
                <ListBlock
                  items={result.symptoms}
                  empty={emptyCopy}
                  icon={Stethoscope}
                />
              )}

              {tab === 'causes' && <ListBlock items={result.causes} empty={emptyCopy} icon={FlaskConical} />}

              {tab === 'treatment' && (
                <div className="space-y-gutter-md">
                  <div
                    role="group"
                    aria-label="Treatment type"
                    className="inline-flex p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => setTreatmentMode('organic')}
                      aria-pressed={treatmentMode === 'organic'}
                      className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                        treatmentMode === 'organic'
                          ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {t('result.organic')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTreatmentMode('chemical')}
                      aria-pressed={treatmentMode === 'chemical'}
                      className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                        treatmentMode === 'chemical'
                          ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {t('result.chemical')}
                    </button>
                  </div>
                  <ListBlock
                    items={
                      treatmentMode === 'organic'
                        ? result.treatment?.organic
                        : result.treatment?.chemical
                    }
                    empty={`The API did not return ${treatmentMode} treatment guidance for this scan.`}
                    icon={Sprout}
                  />
                  <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
                    Always follow local label rates and pre-harvest intervals. Confirm dosages with an
                    agronomist before spraying.
                  </p>
                </div>
              )}

              {tab === 'prevention' && (
                <ListBlock items={result.prevention} empty={emptyCopy} icon={ShieldCheck} />
              )}

              {tab === 'products' && (
                <div className="grid grid-cols-2 gap-gutter-md">
                  {products.length ? (
                    products.map((product, index) => (
                      <div
                        key={`${product.name}-${index}`}
                        className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                      >
                        <p className="font-label text-label-lg">{product.name}</p>
                        {product.dosage && (
                          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {product.dosage}
                          </p>
                        )}
                        {product.note && (
                          <p className="font-label text-label-sm text-light-outline dark:text-dark-outline mt-1">
                            {product.note}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant col-span-2">
                      {emptyCopy}
                    </p>
                  )}
                </div>
              )}
            </Tabs>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <Button icon={ScanLine} onClick={() => navigate('/detect')}>
                {t('result.scanAnother')}
              </Button>
              {result.scan_id || scanId ? (
                <Button
                  variant="secondary"
                  icon={Download}
                  href={api.reportUrl(result.scan_id || scanId)}
                  download={`caneguard-report-${result.scan_id || scanId}.pdf`}
                >
                  {t('result.downloadPdf')}
                </Button>
              ) : (
                <Button variant="secondary" icon={Download} disabled>
                  {t('result.downloadPdf')}
                </Button>
              )}
              <Button variant="secondary" icon={Share2} onClick={share}>
                {t('result.share')}
              </Button>
              <Button variant="secondary" icon={MessageCircle} onClick={openAssistant}>
                Ask CaneGuard
              </Button>
            </div>
          </Card>

          <div>
            <div className="flex items-center justify-between mb-gutter-sm">
              <h2 className="font-title text-title-lg">{t('result.similar')}</h2>
              <Link
                to="/diseases"
                className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Disease library
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
            {result.similar?.length ? (
              <div className="grid grid-cols-3 gap-gutter-md">
                {result.similar.slice(0, 3).map((item) => {
                  const similarId = item.disease_id || item.id;
                  const similarName = item.disease_name || item.name || 'Related condition';
                  return (
                    <Link
                      key={`${similarId}-${similarName}`}
                      to={similarId ? `/diseases/${encodeURIComponent(similarId)}` : '/diseases'}
                      className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-3 flex items-center gap-3 hover:shadow-md transition-shadow"
                    >
                      <AsyncImage
                        src={item.image_url || (similarId ? fallbackDiseaseImage(similarId) : '')}
                        alt={similarName}
                        className="w-14 h-14 rounded-md shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-lg truncate">{similarName}</p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Compare
                          <ChevronRight className="inline w-3 h-3 ml-0.5" aria-hidden="true" />
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <Card className="p-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  The API did not return related conditions for this scan. Browse the disease library
                  for visual comparisons.
                </p>
              </Card>
            )}
          </div>

          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t('result.disclaimer')}
          </p>
        </div>
      </div>
    </div>
  );
}
