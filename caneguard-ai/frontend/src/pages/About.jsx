import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Cpu,
  Image as ImageIcon,
  Mail,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { SUPPORT_EMAIL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { formatNumber, formatPercent } from '../utils/format';
import { toPercent } from '../utils/results';

const FAQS = [
  {
    question: "What are the model's limitations?",
    answer:
      'Early-stage root infections without foliar symptoms, severe insect damage, and unusual lighting can all reduce confidence. Always confirm severe outbreaks with a local Krishi Vigyan Kendra (KVK) agronomist before taking wide-scale action.',
  },
  {
    question: 'Which sugarcane conditions can CaneGuard detect?',
    answer:
      'The Detect page only reports the classes present in the locally loaded model. Open the Diseases library to see every profile in the knowledge base and whether the model is trained to detect it.',
  },
  {
    question: 'Are uploaded leaf photos stored privately?',
    answer:
      'Scans are processed by the local FastAPI backend on this machine and saved in the local SQLite database. You can delete any saved scan from the History page at any time. Guest mode does not create an account.',
  },
  {
    question: 'Does CaneGuard work in regional languages?',
    answer:
      'The interface includes an English and Hindi dictionary for the main navigation and workflow strings, with a language selector for the other listed languages. Untranslated strings fall back to English.',
  },
  {
    question: 'How should I photograph a leaf for the best result?',
    answer:
      'Use bright, indirect daylight, keep the symptomatic area centred and sharp, and fill roughly 60–80% of the frame with a single leaf. Avoid harsh shadows, motion blur, and distant canopy shots.',
  },
];

function Stat({ label, value, hint }) {
  return (
    <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
      <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
        {value}
      </p>
      <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {label}
      </p>
      {hint && (
        <p className="font-label text-label-sm text-light-outline dark:text-dark-outline mt-1">{hint}</p>
      )}
    </div>
  );
}

export function About() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const modelFetcher = useCallback(() => api.modelInfo(), []);
  const modelInfo = useApi(modelFetcher);
  const info = modelInfo.data?.model || modelInfo.data || {};
  const metrics = info.metrics || modelInfo.data?.metrics || info;

  const accuracy = toPercent(
    metrics.accuracy ?? metrics.val_accuracy ?? metrics.top1_accuracy ?? info.accuracy,
    NaN,
  );
  const latency = Number(
    info.inference_ms ?? info.avg_inference_ms ?? info.latency_ms ?? metrics.inference_ms,
  );
  const classCount =
    info.num_classes ??
    info.class_count ??
    (Array.isArray(info.classes) ? info.classes.length : undefined) ??
    (Array.isArray(modelInfo.data?.classes) ? modelInfo.data.classes.length : undefined);
  const datasetSize =
    info.dataset_size ?? info.num_images ?? metrics.dataset_size ?? modelInfo.data?.dataset_size;

  const submitContact = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent(`CaneGuard AI support — ${form.name || 'Field query'}`);
    const body = encodeURIComponent(
      `Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`,
    );
    const recipient = SUPPORT_EMAIL ? encodeURIComponent(SUPPORT_EMAIL) : '';
    if (!SUPPORT_EMAIL) {
      toast(
        'No support address is configured in this build. Your email app will open so you can choose a recipient.',
        { icon: '✉️', duration: 6000 },
      );
    }
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl shadow-sm grid grid-cols-12 gap-gutter-xl items-center">
        <div className="col-span-6 flex flex-col gap-gutter-md">
          <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-label text-label-sm">Explainable, on-device AI</span>
          </span>
          <h1 className="font-headline text-headline-lg">{t('about.title')}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            CaneGuard runs a locally hosted convolutional neural network on a photographed sugarcane
            leaf. The model classifies the leaf against the trained classes and, where available,
            generates a Grad-CAM activation map so you can see which regions influenced the
            prediction. A knowledge base then supplies symptoms, treatment options, and prevention
            guidance for the matched condition.
          </p>

          <div className="grid grid-cols-2 gap-gutter-md pt-2">
            {modelInfo.loading ? (
              <>
                <Skeleton className="h-24 w-full rounded-md" />
                <Skeleton className="h-24 w-full rounded-md" />
              </>
            ) : (
              <>
                <Stat
                  label="Held-out top-1 accuracy"
                  value={Number.isFinite(accuracy) ? formatPercent(accuracy, 1) : 'Not reported'}
                  hint="Reported by /api/model-info"
                />
                <Stat
                  label="Model classes"
                  value={classCount != null ? formatNumber(classCount) : 'Not reported'}
                  hint={datasetSize ? `${formatNumber(datasetSize)} training images` : undefined}
                />
              </>
            )}
          </div>
          {modelInfo.error && (
            <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
              The model information endpoint is offline, so live model metrics cannot be displayed.
            </p>
          )}
        </div>

        <div className="col-span-6 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-lg flex items-center justify-between gap-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="w-16 h-16 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant flex items-center justify-center shadow-sm">
              <ImageIcon className="w-7 h-7 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md">Leaf Image</span>
          </div>
          <ArrowRight className="w-6 h-6 text-brand-lime animate-pulse" aria-hidden="true" />
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="w-16 h-16 rounded-lg bg-brand-green text-light-on-primary flex items-center justify-center shadow-md">
              <Cpu className="w-7 h-7" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md">CNN + Grad-CAM</span>
          </div>
          <ArrowRight className="w-6 h-6 text-brand-lime animate-pulse" aria-hidden="true" />
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="w-16 h-16 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-7 h-7 text-success dark:text-dark-primary" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md">Prediction &amp; Plan</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-gutter-lg">
        <Card className="p-gutter-lg flex flex-col gap-gutter-sm">
          <span className="w-10 h-10 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <ScanLine className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="font-title text-title-lg">Capture &amp; quality-check</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Upload or capture a leaf, crop and rotate if needed, then review the client-side lighting,
            focus, and leaf-detection checks before running the model.
          </p>
        </Card>
        <Card className="p-gutter-lg flex flex-col gap-gutter-sm">
          <span className="w-10 h-10 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <Cpu className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="font-title text-title-lg">Classify &amp; explain</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            The local CNN returns the top predictions and confidence. When the backend produces one,
            the result page overlays the Grad-CAM heatmap on your uploaded leaf.
          </p>
        </Card>
        <Card className="p-gutter-lg flex flex-col gap-gutter-sm">
          <span className="w-10 h-10 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="font-title text-title-lg">Act &amp; track</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Follow the treatment and prevention guidance supplied by the disease knowledge base, then
            compare saved scans and regional trends in History and Analytics.
          </p>
        </Card>
      </section>

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        <section className="col-span-7 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md">{t('about.faq')}</h2>
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
            {FAQS.map((faq) => (
              <details key={faq.question} className="py-3 group">
                <summary className="font-label text-label-lg cursor-pointer flex items-center justify-between gap-gutter-md list-none">
                  {faq.question}
                  <ChevronDown className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="col-span-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            <h2 className="font-headline text-headline-md">{t('about.contact')}</h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            This form opens your email application with the message pre-filled. It does not send data
            to a third-party service.
          </p>
          <form onSubmit={submitContact} className="flex flex-col gap-gutter-md">
            <div>
              <label htmlFor="c-name" className="block font-label text-label-md mb-1">
                Full Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Rajesh Patil"
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-body text-body-md"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block font-label text-label-md mb-1">
                Email Address
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="rajesh@farmcoop.in"
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-body text-body-md"
              />
            </div>
            <div>
              <label htmlFor="c-msg" className="block font-label text-label-md mb-1">
                Question or Feedback
              </label>
              <textarea
                id="c-msg"
                rows="3"
                required
                value={form.message}
                onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                placeholder="Describe your field observation…"
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background font-body text-body-md"
              />
            </div>
            <Button type="submit" icon={Mail} className="justify-center">
              {t('about.send')}
            </Button>
          </form>

          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-3">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Model runtime
            </p>
            <p className="font-label text-label-lg">
              {info.architecture || info.model_name || info.name || 'Not reported'}
              {info.version ? ` · v${info.version}` : ''}
            </p>
            <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {Number.isFinite(latency) ? `${latency.toFixed(0)} ms / image` : 'Inference time not reported'}
              {info.device ? ` · ${info.device}` : ''}
            </p>
          </div>
        </section>
      </div>

      <details className="rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-gutter-md py-3">
        <summary className="cursor-pointer font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
          Image credits &amp; licensing
        </summary>
        <div className="mt-3 space-y-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <p>
            Reference leaf photography is used for illustration only. Rust: Zenyrgarden, CC BY-SA 4.0;
            mosaic virus: Jeffrey W. Lotz / FDACS Bugwood.org, CC BY 3.0 US; flowering field:
            carrotmadman6, CC BY 2.0; leaf spot, leaf scald, yellow leaf syndrome, and healthy leaf
            close-ups: CC0 1.0. Sources include Wikimedia Commons and Flickr via Openverse.
          </p>
          <p>
            The classifier was trained on the public Hugging Face dataset
            YaswanthReddy23/Sugarcane_leaf (Healthy, Mosaic, RedRot, Rust, Yellow). Its dataset card
            does not state a license, so it is used for local research and demonstration only.
            Reference photography is not used as training data.
          </p>
          <p>
            Live diagnoses, heatmaps, and severity values are always produced by the local model from
            the leaf you upload.
          </p>
        </div>
      </details>

      <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
        CaneGuard AI is decision-support software. It is not a substitute for expert agronomist
        diagnosis, lab testing, or local extension advice.
      </p>
    </div>
  );
}
