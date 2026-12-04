import { staticUrl } from '../api';
import { DISEASE_IMAGES } from '../data/homeContent';

export function toPercent(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  if (n > 0 && n <= 1.0001) return Number((n * 100).toFixed(2));
  return Math.max(0, Math.min(100, n));
}

export function resolveImage(value) {
  if (!value) return '';
  return staticUrl(value);
}

export function fallbackDiseaseImage(id) {
  return DISEASE_IMAGES[id] || DISEASE_IMAGES['healthy-leaf'];
}

export function normalizeStatus(raw = {}) {
  const explicit = String(raw.status || raw.classification || raw.outcome || '').toLowerCase();
  if (explicit.includes('healthy')) return 'healthy';
  if (explicit.includes('uncertain') || explicit.includes('low')) return 'uncertain';
  if (explicit.includes('diseased') || explicit.includes('disease')) return 'diseased';

  const name = String(raw.disease_name || raw.name || raw.label || '').toLowerCase();
  if (name.includes('healthy')) return 'healthy';
  if (name.includes('uncertain')) return 'uncertain';
  return name ? 'diseased' : 'uncertain';
}

function normalizePrediction(prediction = {}, index = 0) {
  return {
    disease_id: prediction.disease_id || prediction.id || prediction.slug || `class-${index}`,
    disease_name:
      prediction.disease_name ||
      prediction.name ||
      prediction.label ||
      prediction.class_name ||
      `Class ${index + 1}`,
    confidence: toPercent(
      prediction.confidence ?? prediction.probability ?? prediction.score ?? prediction.value,
      0,
    ),
  };
}

export function normalizeList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          return item.text || item.body || item.description || item.name || item.title || '';
        }
        return '';
      })
      .filter(Boolean);
  }
  if (typeof value === 'string') return [value];
  return [];
}

export function normalizeTreatment(treatment, raw) {
  const source = treatment || {};
  const organic = normalizeList(
    source.organic || source.organic_options || source.biological || raw.organic_treatment,
  );
  const chemical = normalizeList(
    source.chemical || source.chemical_options || raw.chemical_treatment,
  );
  const products = (source.products || raw.products || []).map((product) => {
    if (typeof product === 'string') return { name: product, dosage: '', note: '' };
    return {
      name: product.name || product.product || 'Recommended product',
      dosage: product.dosage || product.dose || product.rate || '',
      note: product.note || product.usage || product.type || '',
    };
  });
  return { organic, chemical, products };
}

function normalizeActionPlan(plan) {
  if (!plan) return [];
  if (Array.isArray(plan)) {
    return plan.map((step, index) => ({
      timeframe: step.timeframe || step.when || step.time || ['Today', 'This Week', 'This Month'][index] || 'Next',
      task: step.task || step.action || step.text || step.description || String(step),
    }));
  }
  return Object.entries(plan).map(([timeframe, task]) => ({
    timeframe,
    task: Array.isArray(task) ? task.join(' ') : String(task),
  }));
}

export function normalizeResult(raw = {}) {
  const diseaseId = raw.disease_id || raw.id || raw.predicted_class || raw.class_id || '';
  const predictions = (raw.predictions || raw.top_predictions || raw.top3 || []).map(
    normalizePrediction,
  );

  const confidence = toPercent(
    raw.confidence ??
      raw.confidence_score ??
      raw.probability ??
      predictions[0]?.confidence ??
      0,
    0,
  );

  const status = normalizeStatus({ ...raw, disease_name: raw.disease_name || predictions[0]?.disease_name });
  const severity = raw.severity || (status === 'healthy' ? 'None' : raw.severity_level) || 'None';
  const areaRatio = Number(raw.area_ratio ?? raw.affected_area ?? raw.area_percentage);

  const topPrediction = predictions[0] || null;
  const name =
    raw.disease_name || raw.name || topPrediction?.disease_name || (status === 'healthy' ? 'Healthy Leaf' : 'Uncertain');

  return {
    ...raw,
    id: raw.scan_id ?? raw.id ?? raw.scanId ?? null,
    scan_id: raw.scan_id ?? raw.id ?? raw.scanId ?? null,
    disease_id: diseaseId,
    disease_name: name,
    status,
    confidence,
    severity,
    area_ratio: Number.isFinite(areaRatio) ? areaRatio : null,
    type: raw.type || raw.disease_type || raw.category || '',
    organism: raw.organism || raw.pathogen || raw.causal_organism || '',
    description: raw.description || raw.summary || '',
    image_url: resolveImage(
      raw.image_url || raw.original_url || raw.image_path || raw.image || raw.original_image,
    ),
    heatmap_url: resolveImage(raw.heatmap_url || raw.heatmap || raw.gradcam_url || raw.heatmap_path),
    predictions: predictions.length
      ? predictions
      : [{ disease_id: diseaseId, disease_name: name, confidence }],
    symptoms: normalizeList(raw.symptoms),
    causes: normalizeList(raw.causes),
    prevention: normalizeList(raw.prevention || raw.preventive_measures),
    treatment: normalizeTreatment(raw.treatment, raw),
    action_plan: normalizeActionPlan(raw.action_plan || raw.actions || raw.timeline),
    products: (raw.treatment?.products || raw.products || []).map((product) =>
      typeof product === 'string'
        ? { name: product, dosage: '', note: '' }
        : {
            name: product.name || product.product || 'Recommended product',
            dosage: product.dosage || product.dose || '',
            note: product.note || product.usage || '',
          },
    ),
    similar: (raw.similar || raw.similar_diseases || []).map((item) =>
      typeof item === 'string'
        ? { disease_id: item.toLowerCase().replace(/\s+/g, '-'), disease_name: item }
        : {
            disease_id: item.disease_id || item.id || item.slug,
            disease_name: item.disease_name || item.name || 'Related disease',
            image_url: resolveImage(item.image_url || item.image),
          },
    ),
    created_at: raw.created_at || raw.timestamp || raw.date || new Date().toISOString(),
    low_confidence: raw.low_confidence ?? raw.is_low_confidence ?? confidence < 60,
    model_version: raw.model_version || raw.version || '',
  };
}

export function normalizeBatchResponse(raw) {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : raw.results || raw.items || raw.predictions || raw.scans || [];
  return list.map((item) => normalizeResult(item));
}

export function severityTone(severity) {
  const key = String(severity || '').toLowerCase();
  if (key.startsWith('high')) return 'danger';
  if (key.startsWith('med') || key.startsWith('elev')) return 'warning';
  if (key.startsWith('low')) return 'lime';
  return 'success';
}

export function normalizeHistoryItem(raw = {}) {
  const result = normalizeResult(raw);
  return {
    ...result,
    created_at: raw.created_at || raw.timestamp || raw.date || result.created_at,
  };
}

/** Return the first array found in a response envelope. */
export function unwrapList(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

/**
 * Disease library profiles come from the backend knowledge base. This keeps
 * every field optional so the UI never invents symptoms or treatment advice
 * the API did not provide.
 */
export function normalizeDisease(raw = {}) {
  const weather = raw.weather || raw.favorable_weather || raw.climate || {};
  const gallerySource = raw.gallery || raw.images || raw.reference_images || [];
  const gallery = (Array.isArray(gallerySource) ? gallerySource : [])
    .map((item) =>
      typeof item === 'string'
        ? resolveImage(item)
        : resolveImage(item?.url || item?.image_url || item?.src),
    )
    .filter(Boolean);

  const products = (raw.treatment?.products || raw.products || []).map((product) =>
    typeof product === 'string'
      ? { name: product, dosage: '', note: '' }
      : {
          name: product.name || product.product || 'Recommended product',
          dosage: product.dosage || product.dose || product.rate || '',
          note: product.note || product.usage || product.type || '',
        },
  );

  return {
    ...raw,
    id: raw.id ?? raw.disease_id ?? raw.slug ?? '',
    name: raw.name || raw.disease_name || 'Sugarcane condition',
    type: raw.type || raw.category || raw.disease_type || '',
    organism: raw.organism || raw.pathogen || raw.causal_organism || '',
    severity: raw.severity || raw.severity_level || 'None',
    description: raw.description || raw.summary || '',
    image_url: resolveImage(raw.image_url || raw.image || raw.thumbnail),
    symptoms: normalizeList(raw.symptoms || raw.signs),
    causes: normalizeList(raw.causes || raw.causal_factors),
    spread: normalizeList(raw.spread || raw.transmission),
    prevention: normalizeList(raw.prevention || raw.preventive_measures),
    treatment: normalizeTreatment(raw.treatment, raw),
    products,
    gallery,
    weather: {
      temperature:
        weather.temperature || weather.optimal_temp || raw.optimal_temperature || '',
      humidity:
        weather.humidity || weather.relative_humidity || raw.relative_humidity || '',
      season: weather.season || weather.peak_season || raw.peak_season || '',
    },
    yield_loss: raw.yield_loss || raw.yield_impact || '',
    regional_prevalence: raw.regional_prevalence || raw.regions || [],
    ai_detectable: raw.ai_detectable ?? raw.detectable,
  };
}

