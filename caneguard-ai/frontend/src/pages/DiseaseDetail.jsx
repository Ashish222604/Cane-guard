import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  CloudRain,
  Droplets,
  FlaskConical,
  Leaf,
  Maximize2,
  ScanLine,
  ShieldCheck,
  Sprout,
  ThermometerSun,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
import { cn, severityMeta } from '../utils/format';
import { fallbackDiseaseImage, normalizeDisease, severityTone } from '../utils/results';

const TONE_TO_BADGE = {
  danger: 'danger',
  warning: 'warning',
  lime: 'lime',
  success: 'success',
};

const SECTIONS = [
  { id: 'sec-overview', label: 'Overview' },
  { id: 'sec-symptoms', label: 'Symptoms & Gallery' },
  { id: 'sec-weather', label: 'Favorable Weather' },
  { id: 'sec-treatment', label: 'Treatment & Prevention' },
];

function BulletList({ items, empty, icon: Icon = Leaf }) {
  if (!items?.length) {
    return (
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {empty}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex items-start gap-2">
          <Icon className="w-4 h-4 mt-1 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DiseaseDetail() {
  const { diseaseId } = useParams();
  const { t } = useLanguage();
  const [lightbox, setLightbox] = useState(null);

  const fetcher = useCallback(() => api.disease(diseaseId), [diseaseId]);
  const { data, loading, error, refetch } = useApi(fetcher, [diseaseId]);

  const disease = useMemo(() => (data ? normalizeDisease(data?.disease || data) : null), [data]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-72 w-full rounded-lg" />
        <div className="grid grid-cols-12 gap-gutter-xl">
          <Skeleton className="col-span-3 h-56 rounded-lg" />
          <Skeleton className="col-span-9 h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-page-margin py-section">
        <ErrorState error={error} onRetry={refetch} title="Could not load this disease profile" />
        <div className="mt-gutter-lg text-center">
          <Button to="/diseases" variant="secondary" icon={ArrowLeft}>
            Back to the disease library
          </Button>
        </div>
      </div>
    );
  }

  if (!disease) {
    return (
      <div className="max-w-3xl mx-auto px-page-margin py-section">
        <EmptyState
          icon={Bug}
          title="Disease profile not found"
          body="The backend returned no profile for this identifier. It may have been renamed or removed from the knowledge base."
          actionLabel="Browse all diseases"
          actionTo="/diseases"
        />
      </div>
    );
  }

  const id = disease.id;
  const heroImage = disease.image_url || fallbackDiseaseImage(id);
  const gallery = disease.gallery.length ? disease.gallery : disease.image_url ? [disease.image_url] : [];
  const severity = severityMeta(disease.severity);
  const badgeTone = TONE_TO_BADGE[severityTone(disease.severity)] || 'neutral';
  const weather = disease.weather || {};
  const prevalence = Array.isArray(disease.regional_prevalence) ? disease.regional_prevalence : [];

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="flex items-center justify-between">
        <Link
          to="/diseases"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Diseases Library
        </Link>
        <Button to="/detect" icon={ScanLine}>
          {t('diseases.scan')}
        </Button>
      </div>

      <section className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overflow-hidden shadow-md grid grid-cols-12">
        <div className="col-span-5 h-72 bg-light-surface-container dark:bg-dark-surface-container">
          <AsyncImage
            src={heroImage}
            alt={`${disease.name} on a sugarcane leaf`}
            className="w-full h-full"
          />
        </div>
        <div className="col-span-7 p-gutter-xl flex flex-col justify-center gap-gutter-md">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <Badge tone={badgeTone}>{severity.label} severity</Badge>
            {(disease.type || disease.organism) && (
              <Badge tone="neutral">
                {[disease.type, disease.organism].filter(Boolean).join(' · ')}
              </Badge>
            )}
            {disease.ai_detectable === false && <Badge tone="outline">Not yet detectable</Badge>}
          </div>
          <h1 className="font-display text-display-md">{disease.name}</h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {disease.description || 'The backend did not include an overview description for this profile.'}
          </p>
          {disease.yield_loss && (
            <div className="flex items-center gap-2 rounded-md bg-light-error-container/40 dark:bg-dark-error-container/20 border border-danger/30 px-3 py-2">
              <AlertTriangle className="w-4 h-4 text-danger dark:text-dark-error shrink-0" aria-hidden="true" />
              <p className="font-label text-label-md text-light-on-error-container dark:text-dark-on-error-container">
                Reported yield impact: {disease.yield_loss}
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        <aside className="col-span-3 sticky top-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-md flex flex-col gap-1">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="px-3 py-2 rounded-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              {section.label}
            </a>
          ))}
          <div className="mt-gutter-sm pt-gutter-sm border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 space-y-1">
            <p className="px-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              AI detection
            </p>
            <p className={cn('px-3 font-label text-label-md', disease.ai_detectable === false ? 'text-light-outline dark:text-dark-outline' : 'text-success dark:text-dark-primary')}>
              {disease.ai_detectable === false ? t('common.notDetectable') : t('common.aiDetectable')}
            </p>
          </div>
        </aside>

        <div className="col-span-9 flex flex-col gap-gutter-lg">
          <section
            id="sec-overview"
            className="scroll-mt-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md">Overview &amp; Causes</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {disease.description || 'No overview text was returned for this profile.'}
            </p>
            <div className="grid grid-cols-2 gap-gutter-lg">
              <div>
                <h3 className="font-title text-title-lg mb-2 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                  Causes
                </h3>
                <BulletList items={disease.causes} empty="No causes were returned for this profile." icon={FlaskConical} />
              </div>
              <div>
                <h3 className="font-title text-title-lg mb-2 flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                  Spread
                </h3>
                <BulletList items={disease.spread} empty="No transmission details were returned for this profile." icon={CloudRain} />
              </div>
            </div>
          </section>

          <section
            id="sec-symptoms"
            className="scroll-mt-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md">Symptoms &amp; Reference Gallery</h2>
            <BulletList items={disease.symptoms} empty="No symptom descriptions were returned for this profile." />
            {gallery.length ? (
              <div className="grid grid-cols-3 gap-gutter-md pt-2">
                {gallery.slice(0, 6).map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    onClick={() => setLightbox(src)}
                    className="group relative rounded-md overflow-hidden border border-light-outline-variant/60 dark:border-dark-outline-variant/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    aria-label={`Open reference image ${index + 1} for ${disease.name}`}
                  >
                    <AsyncImage src={src} alt={`${disease.name} reference ${index + 1}`} className="w-full h-32" />
                    <span className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
                No reference gallery was returned for this profile.
              </p>
            )}
          </section>

          <section
            id="sec-weather"
            className="scroll-mt-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl grid grid-cols-3 gap-gutter-md"
          >
            <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                <ThermometerSun className="w-4 h-4" aria-hidden="true" /> Optimal Temp
              </p>
              <p className="font-headline text-headline-md tabular-nums">{weather.temperature || '—'}</p>
            </div>
            <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                <Droplets className="w-4 h-4" aria-hidden="true" /> Relative Humidity
              </p>
              <p className="font-headline text-headline-md tabular-nums">{weather.humidity || '—'}</p>
            </div>
            <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                <CloudRain className="w-4 h-4" aria-hidden="true" /> Peak Season
              </p>
              <p className="font-headline text-headline-md">{weather.season || '—'}</p>
            </div>
            {!weather.temperature && !weather.humidity && !weather.season && (
              <p className="col-span-3 font-label text-label-sm text-light-outline dark:text-dark-outline">
                Favorable weather values were not reported by the knowledge base.
              </p>
            )}
          </section>

          <section
            id="sec-treatment"
            className="scroll-mt-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <h2 className="font-headline text-headline-md">Treatment &amp; Prevention</h2>

            <div className="grid grid-cols-2 gap-gutter-lg">
              <div className="rounded-md bg-light-secondary-container/40 dark:bg-dark-secondary-container/20 border border-success/30 p-gutter-md">
                <h3 className="font-title text-title-lg mb-2 flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-success dark:text-dark-primary" aria-hidden="true" />
                  Organic options
                </h3>
                <BulletList items={disease.treatment.organic} empty="No organic treatment guidance was returned." icon={Sprout} />
              </div>
              <div className="rounded-md bg-light-tertiary-container/40 dark:bg-dark-tertiary-container/20 border border-warning/30 p-gutter-md">
                <h3 className="font-title text-title-lg mb-2 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-light-tertiary dark:text-dark-tertiary" aria-hidden="true" />
                  Chemical options
                </h3>
                <BulletList items={disease.treatment.chemical} empty="No chemical treatment guidance was returned." icon={FlaskConical} />
              </div>
            </div>

            {disease.products.length > 0 && (
              <div>
                <h3 className="font-title text-title-lg mb-2">Product reference</h3>
                <div className="grid grid-cols-2 gap-gutter-md">
                  {disease.products.map((product, index) => (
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
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-title text-title-lg mb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                Prevention
              </h3>
              <BulletList items={disease.prevention} empty="No prevention guidance was returned." icon={ShieldCheck} />
            </div>

            {prevalence.length > 0 && (
              <div>
                <h3 className="font-title text-title-lg mb-2">Regional prevalence</h3>
                <div className="flex flex-wrap gap-2">
                  {prevalence.map((entry, index) => {
                    const label =
                      typeof entry === 'string'
                        ? entry
                        : entry.state || entry.region || entry.name || entry.disease || '';
                    if (!label) return null;
                    const detail =
                      typeof entry === 'object'
                        ? entry.prevalence || entry.risk_level || entry.scans
                        : null;
                    return (
                      <Badge key={`${label}-${index}`} tone="neutral">
                        {label}
                        {detail != null ? ` · ${detail}` : ''}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
              Treatment guidance is reference material. Confirm product registration, dosage, and
              pre-harvest intervals with your local extension officer before applying.
            </p>
          </section>
        </div>
      </div>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title={disease.name} size="lg">
        {lightbox && (
          <img src={lightbox} alt={`${disease.name} reference`} className="w-full max-h-[70vh] object-contain rounded-md" />
        )}
      </Modal>
    </div>
  );
}
