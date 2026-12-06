import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  HeartHandshake,
  ScanLine,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import field from '../assets/stitch/leaf_field.jpg';
import redRot from '../assets/stitch/leaf_red_rot.jpg';
import { DiseaseCard } from '../components/diseases/DiseaseCard';
import { HeatmapSlider } from '../components/media/HeatmapSlider';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useLanguage } from '../context/LanguageContext';
import {
  FEATURED_DISEASES,
  HOW_IT_WORKS,
  PHOTO_TIPS,
  TESTIMONIALS,
} from '../data/homeContent';
import { formatPercent, initials } from '../utils/format';
import { toPercent } from '../utils/results';

const HOW_ICONS = { upload: Upload, cpu: Cpu, shield: Shield };
const STAT_ICONS = { bug: Bug, 'shield-check': ShieldCheck, zap: Zap, 'heart-handshake': HeartHandshake };

export function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [model, setModel] = useState(null);
  const [diseases, setDiseases] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api.modelInfo(), api.diseases()]).then(([modelResult, diseaseResult]) => {
      if (cancelled) return;
      if (modelResult.status === 'fulfilled') setModel(modelResult.value || null);
      if (diseaseResult.status === 'fulfilled') {
        const data = diseaseResult.value;
        setDiseases(Array.isArray(data) ? data : data?.items || data?.diseases || []);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const info = model || {};
    const metrics = info.metrics || info;
    const accuracy = toPercent(
      metrics.accuracy ?? metrics.val_accuracy ?? metrics.top1_accuracy ?? info.accuracy,
      NaN,
    );
    const latency = Number(
      info.inference_ms ?? info.avg_inference_ms ?? info.latency_ms ?? metrics.inference_ms,
    );
    const count = diseases.length || 10;

    return [
      {
        icon: 'bug',
        value: count,
        suffix: '',
        label: 'Sugarcane Conditions',
      },
      {
        icon: 'shield-check',
        value: Number.isFinite(accuracy) ? accuracy : null,
        suffix: Number.isFinite(accuracy) ? '%' : '',
        staticValue: Number.isFinite(accuracy) ? undefined : 'Local',
        decimals: 1,
        label: Number.isFinite(accuracy) ? 'Held-out Top-1 Accuracy' : 'On-Device Model',
      },
      {
        icon: 'zap',
        value: null,
        staticValue: Number.isFinite(latency)
          ? latency < 1000
            ? `${Math.round(latency)} ms`
            : `${(latency / 1000).toFixed(1)} s`
          : 'Fast',
        label: 'Model Inference',
      },
      {
        icon: 'heart-handshake',
        value: null,
        staticValue: 'Free',
        label: 'Farmers & Students',
      },
    ];
  }, [model, diseases]);

  const testimonial = TESTIMONIALS[index];

  return (
    <div className="bg-light-background dark:bg-dark-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 bg-gradient-to-b from-light-secondary-container/40 via-light-background to-light-background dark:from-dark-primary-container/20 dark:via-dark-background dark:to-dark-background">
        <div className="max-w-[1440px] mx-auto px-page-margin py-section grid grid-cols-12 gap-gutter-xl items-center">
          <div className="col-span-6 flex flex-col gap-gutter-lg">
            <span className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm">
              <Sparkles className="w-4 h-4 text-brand-lime" aria-hidden="true" />
              <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                {t('home.badge')}
              </span>
            </span>

            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {t('home.title')}
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              {t('home.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <Button to="/detect" size="lg" icon={ScanLine}>
                {t('home.scanLeaf')}
              </Button>
              <Button to="/diseases" size="lg" variant="secondary" icon={ShieldCheck}>
                {t('home.browseDiseases')}
              </Button>
            </div>

            <div className="flex items-center gap-gutter-md pt-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-label text-label-sm">Shortcuts:</span>
              <span className="cg-kbd">U</span>
              <span className="font-label text-label-sm">Upload</span>
              <span className="cg-kbd">H</span>
              <span className="font-label text-label-sm">History</span>
              <span className="cg-kbd">D</span>
              <span className="font-label text-label-sm">Dark Mode</span>
            </div>
          </div>

          <div className="col-span-6">
            <div className="rounded-lg bg-light-surface/85 dark:bg-dark-surface/85 backdrop-blur-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-lime" />
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    {t('home.livePreview')}
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Marketing preview
                </span>
              </div>

              <div className="relative rounded-md overflow-hidden bg-light-surface-container dark:bg-dark-surface-container h-[300px]">
                <img
                  src={redRot}
                  alt="Sugarcane leaf with red rot lesions shown in a marketing preview"
                  className="w-full h-full object-cover"
                />
                <div className="animate-scan-line absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-transparent via-brand-lime to-transparent shadow-lg" />
                <div className="animate-float-soft absolute top-14 left-10 px-3 py-1.5 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border border-danger/40 shadow-lg flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-danger" />
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    Red Rot, 94%
                  </span>
                </div>
                <div
                  className="animate-float-soft absolute bottom-12 right-8 px-3 py-1.5 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border border-warning/40 shadow-lg flex items-center gap-1.5"
                  style={{ animationDelay: '1.2s' }}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    Midrib lesion · High severity
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-gutter-xs">
                <div className="flex items-center gap-gutter-md">
                  <span className="cg-chip bg-danger text-on-danger">
                    <Bug className="w-3.5 h-3.5" aria-hidden="true" />
                    Colletotrichum falcatum
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Grad-CAM Ready
                  </span>
                </div>
                <Link
                  to="/detect"
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                >
                  Inspect a real scan
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Illustrative marketing visual — every live result comes from the local model on your uploaded
                leaf.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl" aria-label="CaneGuard at a glance">
        <div className="grid grid-cols-4 gap-gutter-lg items-stretch">
          {stats.map((stat) => {
            const Icon = STAT_ICONS[stat.icon];
            return (
              <Card key={stat.label} className="p-gutter-lg flex items-center gap-gutter-md">
                <span className="w-12 h-12 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-secondary dark:text-dark-secondary flex items-center justify-center">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {stat.staticValue ?? (
                      <>
                        {stat.value != null ? (
                          <CounterValue value={stat.value} decimals={stat.decimals || 0} />
                        ) : null}
                        {stat.suffix}
                      </>
                    )}
                  </p>
                  <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {stat.label}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-[1440px] mx-auto px-page-margin py-section">
        <div className="flex items-end justify-between mb-gutter-xl">
          <div>
            <h2 className="font-display text-display-md text-light-on-surface dark:text-dark-on-surface">
              {t('home.howItWorks')}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Three field-ready steps from leaf capture to actionable treatment.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-gutter-lg items-stretch">
          {HOW_IT_WORKS.map((step) => {
            const Icon = HOW_ICONS[step.icon] || Upload;
            return (
              <Card key={step.title} hover className="p-gutter-lg flex flex-col gap-gutter-md">
                <span className="w-12 h-12 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </span>
                <h3 className="font-title text-title-lg">{step.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {step.body}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Heatmap demo */}
      <section className="max-w-[1440px] mx-auto px-page-margin py-section">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl shadow-md grid grid-cols-12 gap-gutter-xl items-center">
          <div className="col-span-5 flex flex-col gap-gutter-md">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-label text-label-sm">Explainable AI</span>
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              See What the Model Sees
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Every real scan includes a Grad-CAM activation overlay. Drag the comparison to explore how the
              model highlights symptomatic lesions on a scanned leaf.
            </p>
            <Button to="/detect" variant="secondary" icon={ScanLine} className="self-start">
              Try it on your leaf
            </Button>
          </div>
          <div className="col-span-7">
            <HeatmapSlider original={redRot} synthetic initial={55} height="h-[340px]" alt="Marketing heatmap preview" />
          </div>
        </div>
      </section>

      {/* Featured diseases */}
      <section className="max-w-[1440px] mx-auto px-page-margin py-section">
        <div className="flex items-end justify-between mb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {t('home.commonDiseases')}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hover over any card to preview quick field symptoms.
            </p>
          </div>
          <Link
            to="/diseases"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
          >
            {t('home.viewAll')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-gutter-lg items-stretch">
          {FEATURED_DISEASES.map((disease) => (
            <DiseaseCard key={disease.id} disease={disease} />
          ))}
        </div>
      </section>

      {/* Tips + testimonials */}
      <section className="max-w-[1440px] mx-auto px-page-margin py-section grid grid-cols-12 gap-gutter-xl">
        <div className="col-span-7 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-lg">{t('home.photoTips')}</h2>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="rounded-md bg-light-secondary-container/50 dark:bg-dark-secondary-container/30 border border-success/30 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-1 text-success dark:text-dark-primary">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span className="font-title text-title-lg">Do</span>
              </div>
              <ul className="space-y-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {PHOTO_TIPS.dos.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-md bg-light-error-container/40 dark:bg-dark-error-container/20 border border-danger/30 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-1 text-danger dark:text-dark-error">
                <XCircle className="w-5 h-5" aria-hidden="true" />
                <span className="font-title text-title-lg">Don't</span>
              </div>
              <ul className="space-y-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {PHOTO_TIPS.donts.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="col-span-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-lg">{t('home.fieldVoices')}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIndex((current) => (current - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
                aria-label="Previous testimonial"
                className="w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((current) => (current + 1) % TESTIMONIALS.length)}
                aria-label="Next testimonial"
                className="w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <blockquote className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface" aria-live="polite">
            {testimonial.quote}
          </blockquote>
          <div className="flex items-center gap-gutter-md">
            <span
              aria-hidden="true"
              className="w-11 h-11 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary font-label text-label-lg flex items-center justify-center"
            >
              {initials(testimonial.author)}
            </span>
            <div>
              <p className="font-label text-label-lg">{testimonial.author}</p>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {testimonial.role}
              </p>
            </div>
          </div>
          <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
            Illustrative field feedback — not a verified testimonial.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-[1440px] mx-auto px-page-margin pb-section">
        <div className="relative rounded-lg overflow-hidden bg-brand-green text-light-on-primary p-gutter-xl flex items-center justify-between gap-gutter-xl shadow-lg">
          <img src={field} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
          <div className="relative z-10 flex flex-col gap-gutter-sm max-w-2xl">
            <h2 className="font-headline text-headline-lg text-light-on-primary">{t('home.ready')}</h2>
            <p className="font-body text-body-md text-light-on-primary/90">
              Upload single leaves or run a batch of up to 10 samples with instant Grad-CAM heatmaps.
            </p>
          </div>
          <Button
            variant="surface"
            size="lg"
            icon={ScanLine}
            onClick={() => navigate('/detect')}
            className="relative z-10"
          >
            {t('home.startScan')}
          </Button>
        </div>
      </section>
    </div>
  );
}

function CounterValue({ value, decimals }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / 1200);
      setDisplay(value * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{Number(display).toFixed(decimals)}{formatPercent(value, decimals).endsWith('%') ? '' : ''}</>;
}
