import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Crop,
  Image as ImageIcon,
  Images,
  Layers,
  Loader2,
  RotateCw,
  ScanLine,
  Sun,
  Trash2,
  UploadCloud,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../api';
import { Dropzone } from '../components/media/Dropzone';
import { WebcamCapture } from '../components/media/WebcamCapture';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import {
  CROP_VARIETIES,
  GROWTH_STAGES,
  INDIAN_STATES,
  MAX_BATCH_FILES,
} from '../config';
import { useLanguage } from '../context/LanguageContext';
import { estimateImageQuality, renderEditedImage, validateImageFile } from '../utils/image';
import { cn, formatPercent } from '../utils/format';
import {
  normalizeBatchResponse,
  normalizeResult,
  severityTone,
  toPercent,
} from '../utils/results';
import { Badge } from '../components/ui/Badge';

const STAGES = ['Uploading', 'Checking image', 'Running model', 'Preparing result'];
const STAGE_TIMING = [900, 1900];

const DEFAULT_EDITS = { rotation: 0, brightness: 100, zoom: 1, crop: false };

function QualityPill({ ok, label, detail, pending }) {
  if (pending) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        Checking…
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm',
        ok
          ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-success dark:text-dark-primary'
          : 'bg-light-error-container/70 dark:bg-dark-error-container/40 text-danger dark:text-dark-error',
      )}
      title={detail}
    >
      {ok ? (
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
      ) : (
        <XCircle className="w-4 h-4" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

function BatchResultRow({ result, index, onOpen }) {
  const tone = severityTone(result.severity);
  return (
    <div className="flex items-center gap-gutter-md p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
      <div className="w-14 h-12 rounded-sm overflow-hidden bg-light-surface-container-high dark:bg-dark-surface-container-high shrink-0">
        {result.image_url ? (
          <img
            src={result.image_url}
            alt=""
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="w-full h-full flex items-center justify-center text-light-outline">
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-label text-label-lg truncate">{result.disease_name}</p>
        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {formatPercent(result.confidence, 1)} confidence
          {result.status === 'diseased' && Number.isFinite(result.area_ratio)
            ? ` · ${result.area_ratio.toFixed(0)}% area`
            : ''}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {result.low_confidence && <Badge tone="warning">Low confidence</Badge>}
        <Badge tone={tone === 'danger' ? 'danger' : tone === 'warning' ? 'warning' : tone === 'lime' ? 'lime' : 'success'}>
          {result.severity}
        </Badge>
        <Button size="sm" variant="outline" onClick={() => onOpen(result, index)}>
          View result
        </Button>
      </div>
    </div>
  );
}

export function Detect() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const stageTimerRef = useRef(null);
  const abortRef = useRef(null);

  const [mode, setMode] = useState('single');
  const [selectedFile, setSelectedFile] = useState(null);
  const [batchFiles, setBatchFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [batchPreviewUrls, setBatchPreviewUrls] = useState([]);
  const [edits, setEdits] = useState(DEFAULT_EDITS);
  const [quality, setQuality] = useState(null);
  const [qualityLoading, setQualityLoading] = useState(false);
  const [qualityError, setQualityError] = useState(null);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const [context, setContext] = useState({
    variety: CROP_VARIETIES[0],
    state: INDIAN_STATES[0],
    growth_stage: GROWTH_STAGES[2],
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState(null);
  const [batchResults, setBatchResults] = useState(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => {
    const urls = batchFiles.map((file) => URL.createObjectURL(file));
    setBatchPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [batchFiles]);

  useEffect(() => {
    if (!selectedFile) {
      setQuality(null);
      setQualityError(null);
      setQualityLoading(false);
      return undefined;
    }
    let cancelled = false;
    setQuality(null);
    setQualityError(null);
    setQualityLoading(true);
    estimateImageQuality(selectedFile)
      .then((result) => {
        if (!cancelled) setQuality(result);
      })
      .catch((err) => {
        if (!cancelled) setQualityError(err?.message || 'Could not inspect this image.');
      })
      .finally(() => {
        if (!cancelled) setQualityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFile]);

  useEffect(
    () => () => {
      if (stageTimerRef.current) clearInterval(stageTimerRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  const acceptSingleFile = useCallback(
    (file) => {
      if (!file) return;
      const message = validateImageFile(file);
      if (message) {
        toast.error(message);
        return;
      }
      setSelectedFile(file);
      setEdits(DEFAULT_EDITS);
      setError(null);
      setBatchResults(null);
    },
    [],
  );

  const acceptFiles = useCallback(
    (files) => {
      const list = Array.from(files || []);
      if (!list.length) return;

      if (mode === 'single') {
        acceptSingleFile(list[0]);
        if (list.length > 1) {
          toast('Single mode uses one leaf. Switch to Batch to analyse several.', {
            icon: '🌱',
          });
        }
        return;
      }

      const valid = [];
      list.forEach((file) => {
        const message = validateImageFile(file);
        if (message) toast.error(`${file.name}: ${message}`);
        else valid.push(file);
      });

      setBatchFiles((current) => {
        const room = MAX_BATCH_FILES - current.length;
        if (room <= 0) {
          toast.error(`Batch mode supports up to ${MAX_BATCH_FILES} images.`);
          return current;
        }
        const next = [...current, ...valid.slice(0, room)];
        if (valid.length > room) {
          toast.error(`Only ${room} more image${room === 1 ? '' : 's'} could be added.`);
        }
        return next;
      });
      setError(null);
      setBatchResults(null);
    },
    [acceptSingleFile, mode],
  );

  const switchMode = (next) => {
    if (next === mode || analyzing) return;
    setMode(next);
    setError(null);
    setBatchResults(null);
    if (next === 'batch') {
      if (selectedFile) {
        setBatchFiles([selectedFile]);
        setSelectedFile(null);
      }
    } else if (batchFiles.length) {
      setSelectedFile(batchFiles[0]);
      setEdits(DEFAULT_EDITS);
    }
  };

  const resetSingle = () => {
    setSelectedFile(null);
    setEdits(DEFAULT_EDITS);
    setQuality(null);
    setError(null);
  };

  const rotate = () => setEdits((current) => ({ ...current, rotation: (current.rotation + 90) % 360 }));
  const cycleZoom = () =>
    setEdits((current) => ({ ...current, zoom: current.zoom >= 1.5 ? 1 : current.zoom + 0.25 }));

  const startStages = () => {
    if (stageTimerRef.current) clearInterval(stageTimerRef.current);
    const started = performance.now();
    stageTimerRef.current = setInterval(() => {
      const elapsed = performance.now() - started;
      let next = 0;
      if (elapsed >= STAGE_TIMING[1]) next = 2;
      else if (elapsed >= STAGE_TIMING[0]) next = 1;
      setStageIndex((current) => Math.max(current, next));
    }, 250);
  };

  const stopStages = () => {
    if (stageTimerRef.current) {
      clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  };

  const prepareProgress = () => {
    setAnalyzing(true);
    setError(null);
    setUploadProgress(0);
    setUploadComplete(false);
    setStageIndex(0);
    setBatchResults(null);
    startStages();
  };

  const finishProgress = () => {
    stopStages();
    setUploadComplete(true);
    setStageIndex(3);
    setUploadProgress(100);
  };

  const cancelAnalysis = () => {
    abortRef.current?.abort();
    stopStages();
    setAnalyzing(false);
    setUploadProgress(0);
    setUploadComplete(false);
    setStageIndex(0);
    toast('Scan cancelled.', { icon: '✕' });
  };

  const contextPayload = useMemo(
    () => ({
      variety: context.variety,
      state: context.state,
      growth_stage: context.growth_stage,
    }),
    [context],
  );

  const openResult = (result, index = 0) => {
    const scanId = result.scan_id || result.id;
    const path = scanId ? `/result/${encodeURIComponent(scanId)}` : `/result/session-${Date.now()}-${index}`;
    navigate(path, { state: { result, scanId: scanId || null } });
  };

  const analyzeSingle = async () => {
    if (!selectedFile || analyzing) return;
    prepareProgress();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const prepared = await renderEditedImage(selectedFile, edits);
      if (controller.signal.aborted) return;
      const raw = await api.predict(prepared, contextPayload, {
        signal: controller.signal,
        onProgress: (percent) => {
          setUploadProgress(percent);
          if (percent >= 100) {
            setUploadComplete(true);
            setStageIndex((current) => Math.max(current, 1));
          }
        },
      });
      if (controller.signal.aborted) return;
      finishProgress();
      const result = normalizeResult(raw);
      const scanId = result.scan_id || result.id;
      if (!scanId) {
        toast.error('The API returned a prediction without a scan id. Open the result below.', {
          duration: 6000,
        });
      }
      await new Promise((resolve) => setTimeout(resolve, 300));
      openResult(result);
    } catch (err) {
      if (controller.signal.aborted) return;
      stopStages();
      setError(err);
      setAnalyzing(false);
      setUploadComplete(false);
    } finally {
      abortRef.current = null;
    }
  };

  const analyzeBatch = async () => {
    if (!batchFiles.length || analyzing) return;
    prepareProgress();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const raw = await api.predictBatch(batchFiles, contextPayload, {
        signal: controller.signal,
        onProgress: (percent) => {
          setUploadProgress(percent);
          if (percent >= 100) {
            setUploadComplete(true);
            setStageIndex((current) => Math.max(current, 1));
          }
        },
      });
      if (controller.signal.aborted) return;
      finishProgress();
      const results = normalizeBatchResponse(raw);
      if (!results.length) {
        throw new Error('The API did not return any batch results.');
      }
      setBatchResults(results);
      setAnalyzing(false);
      toast.success(`${results.length} leaf${results.length === 1 ? '' : 's'} analysed.`);
    } catch (err) {
      if (controller.signal.aborted) return;
      stopStages();
      setError(err);
      setAnalyzing(false);
      setUploadComplete(false);
    } finally {
      abortRef.current = null;
    }
  };

  const qualityOk = quality?.lighting && quality?.focus && quality?.leafDetected;
  const activeFileCount = mode === 'single' ? (selectedFile ? 1 : 0) : batchFiles.length;
  const analyzeDisabled = analyzing || activeFileCount === 0;

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t('detect.title')}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {t('detect.subtitle')}
          </p>
        </div>

        <div
          role="group"
          aria-label="Detection mode"
          className="inline-flex p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 gap-1"
        >
          <button
            type="button"
            onClick={() => switchMode('single')}
            aria-pressed={mode === 'single'}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm font-label text-label-md transition-colors',
              mode === 'single'
                ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface',
            )}
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            Single leaf
          </button>
          <button
            type="button"
            onClick={() => switchMode('batch')}
            aria-pressed={mode === 'batch'}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm font-label text-label-md transition-colors',
              mode === 'batch'
                ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface',
            )}
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            {t('detect.batchMode')} ({MAX_BATCH_FILES})
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-light-error-container dark:bg-dark-error-container border border-danger/40 p-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-start gap-gutter-md">
            <AlertOctagon
              className="w-6 h-6 text-danger dark:text-dark-error shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-label text-label-lg text-light-on-error-container dark:text-dark-on-error-container">
                Scan could not be completed
              </p>
              <p className="font-body text-body-md text-light-on-error-container/90 dark:text-dark-on-error-container/90">
                {error?.message || 'The CaneGuard API did not respond. Check that the backend is running.'}
              </p>
            </div>
          </div>
          <Button variant="danger" onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        multiple={mode === 'batch'}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          acceptFiles(event.target.files);
          event.target.value = '';
        }}
      />

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        <div className="col-span-7 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-lg flex flex-col gap-gutter-md shadow-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <UploadCloud className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                <h2 className="font-title text-title-lg">{t('detect.workspace')}</h2>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <Button
                  variant="outline"
                  size="sm"
                  icon={ImageIcon}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                >
                  {t('detect.uploadGallery')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Camera}
                  onClick={() => setWebcamOpen(true)}
                  disabled={analyzing}
                >
                  {t('detect.useWebcam')}
                </Button>
              </div>
            </div>

            {mode === 'single' && !selectedFile && (
              <Dropzone
                onFiles={acceptFiles}
                disabled={analyzing}
                emptyTitle={t('detect.uploadHint')}
                emptyHint={t('detect.uploadFormats')}
                className="min-h-[360px]"
              />
            )}

            {mode === 'single' && selectedFile && (
              <>
                <div className="relative rounded-md overflow-hidden bg-light-surface-container dark:bg-dark-surface-container h-[360px] border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Selected sugarcane leaf preview"
                      className="w-full h-full object-contain transition-transform duration-state-change"
                      style={{
                        transform: `rotate(${edits.rotation}deg) scale(${edits.zoom * (edits.crop ? 1.12 : 1)})`,
                        filter: `brightness(${edits.brightness}%)`,
                      }}
                    />
                  )}

                  {edits.crop && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-light-surface/90 dark:bg-dark-surface/90 font-label text-label-sm">
                      Crop preview
                    </span>
                  )}

                  {analyzing && (
                    <div className="absolute inset-0 bg-light-on-background/65 dark:bg-black/70 backdrop-blur-sm flex flex-col justify-between p-gutter-lg text-light-on-primary">
                      <div className="animate-scan-line absolute left-0 right-0 top-0 h-1.5 bg-gradient-to-r from-transparent via-brand-lime to-transparent" />
                      <div className="relative z-10 flex items-center justify-between gap-gutter-md">
                        <span className="px-3 py-1 rounded-full bg-brand-green text-light-on-primary font-label text-label-md inline-flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          {STAGES[stageIndex]}…
                        </span>
                        <button
                          type="button"
                          onClick={cancelAnalysis}
                          className="px-3 py-1.5 rounded-md bg-light-surface/95 text-light-on-surface font-label text-label-sm"
                        >
                          Cancel scan
                        </button>
                      </div>
                      <div className="relative z-10 rounded-md bg-light-surface/95 dark:bg-dark-surface/95 text-light-on-surface dark:text-dark-on-surface p-gutter-md flex flex-col gap-gutter-sm">
                        <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full bg-gradient-to-r from-brand-green to-brand-lime transition-[width] duration-200',
                              uploadComplete && 'animate-pulse',
                            )}
                            style={{ width: `${uploadComplete ? 100 : uploadProgress}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-2 font-label text-label-sm">
                          {STAGES.map((stage, index) => {
                            const done = index < stageIndex;
                            const active = index === stageIndex;
                            return (
                              <span
                                key={stage}
                                className={cn(
                                  'flex items-center gap-1',
                                  done && 'text-success dark:text-dark-primary',
                                  active && 'text-light-primary dark:text-dark-primary font-semibold',
                                  !done && !active && 'text-light-outline dark:text-dark-outline',
                                )}
                              >
                                {done ? (
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : active ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <span className="w-3.5 h-3.5 rounded-full border border-current" />
                                )}
                                {stage === 'Preparing result' ? 'Prepare' : stage}
                              </span>
                            );
                          })}
                        </div>
                        <p className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {uploadComplete
                            ? 'Upload complete · waiting for the model'
                            : `Uploading ${uploadProgress}%`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setEdits((current) => ({ ...current, crop: !current.crop }))}
                      aria-pressed={edits.crop}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md',
                        edits.crop
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high',
                      )}
                    >
                      <Crop className="w-4 h-4" aria-hidden="true" />
                      {t('detect.crop')}
                    </button>
                    <button
                      type="button"
                      onClick={rotate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                    >
                      <RotateCw className="w-4 h-4" aria-hidden="true" />
                      {t('detect.rotate')} {edits.rotation}°
                    </button>
                    <button
                      type="button"
                      onClick={cycleZoom}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                    >
                      <ZoomIn className="w-4 h-4" aria-hidden="true" />
                      {t('detect.zoom')} {edits.zoom.toFixed(2)}×
                    </button>
                    <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container font-label text-label-md">
                      <Sun className="w-4 h-4" aria-hidden="true" />
                      <span className="sr-only">{t('detect.brightness')}</span>
                      <input
                        type="range"
                        min="70"
                        max="130"
                        step="5"
                        value={edits.brightness}
                        onChange={(event) =>
                          setEdits((current) => ({
                            ...current,
                            brightness: Number(event.target.value),
                          }))
                        }
                        className="w-24"
                        aria-label={t('detect.brightness')}
                      />
                      <span className="font-mono text-mono-sm tabular-nums w-10 text-right">
                        {edits.brightness}%
                      </span>
                    </label>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      {t('detect.replace')}
                    </button>
                    <button
                      type="button"
                      onClick={resetSingle}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-danger dark:text-dark-error font-label text-label-md hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      {t('detect.remove')}
                    </button>
                  </div>
                </div>
                <p className="font-label text-label-sm text-light-outline dark:text-dark-outline">
                  Edits are baked into a new JPEG before upload, so the model analyses exactly what
                  you see in this preview.
                </p>
              </>
            )}

            {mode === 'batch' && (
              <div className="flex flex-col gap-gutter-md">
                <Dropzone
                  onFiles={acceptFiles}
                  multiple
                  disabled={analyzing || batchFiles.length >= MAX_BATCH_FILES}
                  emptyTitle={
                    batchFiles.length
                      ? `Add more leaves (${batchFiles.length}/${MAX_BATCH_FILES})`
                      : t('detect.uploadHint')
                  }
                  emptyHint={`${t('detect.uploadFormats')} · ${t('detect.maxFiles')}`}
                  className={batchFiles.length ? 'py-gutter-md' : 'min-h-[240px]'}
                />

                {batchFiles.length > 0 && (
                  <div className="rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overflow-hidden">
                    <div className="px-gutter-md py-3 cg-table-head flex items-center justify-between">
                      <h3 className="font-label text-label-lg">
                        {t('detect.batchQueue')} ({batchFiles.length} / {MAX_BATCH_FILES})
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchFiles([]);
                          setBatchResults(null);
                        }}
                        className="font-label text-label-sm text-danger dark:text-dark-error hover:underline"
                      >
                        Clear all
                      </button>
                    </div>
                    <ul className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 max-h-[360px] overflow-y-auto">
                      {batchFiles.map((file, index) => (
                        <li
                          key={`${file.name}-${file.lastModified}-${index}`}
                          className="flex items-center gap-gutter-md px-gutter-md py-2.5"
                        >
                          <div className="w-12 h-10 rounded-sm overflow-hidden bg-light-surface-container-high dark:bg-dark-surface-container-high shrink-0">
                            {batchPreviewUrls[index] && (
                              <img
                                src={batchPreviewUrls[index]}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-body text-body-md truncate">{file.name}</p>
                            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setBatchFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))
                            }
                            aria-label={`Remove ${file.name}`}
                            className="p-2 rounded-md text-danger dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {batchResults && (
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="font-title text-title-lg">Batch results</h3>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setBatchFiles([]);
                          setBatchResults(null);
                        }}
                      >
                        Start another batch
                      </Button>
                    </div>
                    {batchResults.map((result, index) => (
                      <BatchResultRow
                        key={result.scan_id || result.id || `${result.disease_name}-${index}`}
                        result={result}
                        index={index}
                        onOpen={openResult}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card className="p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-lg">{t('detect.quality')}</span>
              <span className="font-label text-label-sm text-light-outline dark:text-dark-outline">
                client-side estimate
              </span>
            </div>
            {mode === 'batch' ? (
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Quality for each leaf is verified again by the backend during the batch run.
              </p>
            ) : selectedFile ? (
              <div className="flex flex-wrap items-center gap-gutter-sm" aria-live="polite">
                <QualityPill
                  pending={qualityLoading}
                  ok={quality?.lighting}
                  label={quality?.lighting ? t('detect.goodLighting') : t('detect.lowLighting')}
                  detail={quality ? `Mean brightness ${quality.brightness} / 255` : undefined}
                />
                <QualityPill
                  pending={qualityLoading}
                  ok={quality?.focus}
                  label={quality?.focus ? t('detect.inFocus') : t('detect.blurry')}
                  detail={quality ? `Laplacian variance ${quality.sharpness}` : undefined}
                />
                <QualityPill
                  pending={qualityLoading}
                  ok={quality?.leafDetected}
                  label={quality?.leafDetected ? t('detect.leafDetected') : t('detect.noLeaf')}
                  detail={quality ? `Green pixel share ${(quality.greenRatio * 100).toFixed(1)}%` : undefined}
                />
                {qualityError && (
                  <span className="font-label text-label-sm text-danger dark:text-dark-error">{qualityError}</span>
                )}
              </div>
            ) : (
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Upload a leaf to see lighting, focus, and leaf-detection checks.
              </p>
            )}
          </Card>

          {!qualityOk && selectedFile && !qualityLoading && (
            <div className="rounded-lg bg-light-tertiary-container/70 dark:bg-dark-tertiary-container/40 border border-warning/40 p-gutter-md flex items-start gap-gutter-md">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-body text-body-md text-light-on-tertiary-container dark:text-dark-on-tertiary-container">
                One or more checks failed. You can still scan, but the model may return a low-confidence
                result. A sharp, well-lit photo with one leaf filling most of the frame works best.
              </p>
            </div>
          )}
        </div>

        <aside className="col-span-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-xl shadow-md flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-md">{t('detect.fieldContext')}</h2>
            <span className="px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Improves advice
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div>
              <label htmlFor="variety-select" className="cg-label">
                {t('detect.variety')}
              </label>
              <select
                id="variety-select"
                className="cg-field"
                value={context.variety}
                onChange={(event) => setContext((current) => ({ ...current, variety: event.target.value }))}
              >
                {CROP_VARIETIES.map((variety) => (
                  <option key={variety} value={variety}>
                    {variety}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="region-select" className="cg-label">
                {t('detect.state')}
              </label>
              <select
                id="region-select"
                className="cg-field"
                value={context.state}
                onChange={(event) => setContext((current) => ({ ...current, state: event.target.value }))}
              >
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="stage-select" className="cg-label">
                {t('detect.growthStage')}
              </label>
              <select
                id="stage-select"
                className="cg-field"
                value={context.growth_stage}
                onChange={(event) =>
                  setContext((current) => ({ ...current, growth_stage: event.target.value }))
                }
              >
                {GROWTH_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md border border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-gutter-sm">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t('detect.summary')}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-y-2 font-body text-body-md">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Mode:</dt>
              <dd className="font-medium">{mode === 'batch' ? 'Batch' : 'Single leaf'}</dd>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Images ready:</dt>
              <dd className="font-medium tabular-nums">
                {activeFileCount}
                {mode === 'batch' ? ` / ${MAX_BATCH_FILES}` : ''}
              </dd>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Variety:</dt>
              <dd className="font-medium">{context.variety}</dd>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Region:</dt>
              <dd className="font-medium">{context.state}</dd>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Stage:</dt>
              <dd className="font-medium">{context.growth_stage}</dd>
            </dl>
          </div>

          <Button
            size="xl"
            icon={analyzing ? Loader2 : ScanLine}
            className="w-full"
            disabled={analyzeDisabled}
            onClick={mode === 'batch' ? analyzeBatch : analyzeSingle}
          >
            {analyzing
              ? t('detect.analyzing')
              : mode === 'batch'
                ? t('detect.runBatch')
                : t('detect.analyze')}
          </Button>

          <p className="font-label text-label-sm text-light-outline dark:text-dark-outline text-center">
            Photos are processed by your local CaneGuard backend — no paid third-party vision API.
          </p>

          <div className="border-t cg-divider pt-gutter-md flex flex-col gap-gutter-sm">
            <p className="font-label text-label-lg">For the best scan</p>
            <ul className="space-y-1.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-success dark:text-dark-primary shrink-0 mt-1" aria-hidden="true" />
                Fill 60–80% of the frame with one leaf.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-success dark:text-dark-primary shrink-0 mt-1" aria-hidden="true" />
                Use bright, indirect daylight and keep the leaf sharp.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-success dark:text-dark-primary shrink-0 mt-1" aria-hidden="true" />
                Include the symptomatic area, not just the tip.
              </li>
            </ul>
          </div>
        </aside>
      </div>

      <WebcamCapture
        open={webcamOpen}
        onClose={() => setWebcamOpen(false)}
        onCapture={(file) => {
          if (mode === 'batch') acceptFiles([file]);
          else acceptSingleFile(file);
        }}
      />
    </div>
  );
}
