import { describe, expect, it } from 'vitest';
import {
  normalizeDisease,
  normalizeResult,
  normalizeTreatment,
  toPercent,
  unwrapList,
} from './results';

describe('toPercent', () => {
  it('scales probabilities from 0–1 into percentages', () => {
    expect(toPercent(0.873)).toBe(87.3);
    expect(toPercent(1)).toBe(100);
  });

  it('leaves percentage values unchanged and clamps out-of-range numbers', () => {
    expect(toPercent(87.3)).toBe(87.3);
    expect(toPercent(140)).toBe(100);
    expect(toPercent(-4)).toBe(0);
    expect(toPercent(undefined, 12)).toBe(12);
  });
});

describe('normalizeResult', () => {
  it('normalizes aliases, predictions, treatment, and static image paths', () => {
    const result = normalizeResult({
      scan_id: 'scan-42',
      predicted_class: 'red-rot',
      disease_name: 'Red Rot',
      confidence: 0.942,
      severity_level: 'High',
      image_path: '/static/uploads/leaf.jpg',
      heatmap_path: '/static/heatmaps/leaf.png',
      top_predictions: [
        { id: 'red-rot', name: 'Red Rot', probability: 0.942 },
        { id: 'rust', name: 'Rust', probability: 0.031 },
      ],
      symptoms: ['Reddish lesions'],
      organic_treatment: ['Remove infected trash'],
      chemical_treatment: ['Apply a labeled fungicide'],
      products: [{ product: 'Test product', dose: '2 g/L' }],
      created_at: '2026-01-02T03:04:05Z',
    });

    expect(result.scan_id).toBe('scan-42');
    expect(result.disease_name).toBe('Red Rot');
    expect(result.confidence).toBe(94.2);
    expect(result.status).toBe('diseased');
    expect(result.severity).toBe('High');
    expect(result.image_url).toBe('http://127.0.0.1:8000/static/uploads/leaf.jpg');
    expect(result.heatmap_url).toBe('http://127.0.0.1:8000/static/heatmaps/leaf.png');
    expect(result.predictions[1]).toMatchObject({
      disease_id: 'rust',
      disease_name: 'Rust',
      confidence: 3.1,
    });
    expect(result.treatment.organic).toEqual(['Remove infected trash']);
    expect(result.treatment.chemical).toEqual(['Apply a labeled fungicide']);
    expect(result.products[0]).toMatchObject({ name: 'Test product', dosage: '2 g/L' });
  });

  it('recognizes healthy results without inventing a disease', () => {
    const result = normalizeResult({
      id: 'scan-7',
      disease_name: 'Healthy Leaf',
      confidence: 0.99,
    });

    expect(result.status).toBe('healthy');
    expect(result.severity).toBe('None');
    expect(result.confidence).toBe(99);
  });
});

describe('helpers', () => {
  it('maps organic and chemical treatment lists safely', () => {
    expect(normalizeTreatment({ organic: 'Compost tea', chemical: [] }, {})).toEqual({
      organic: ['Compost tea'],
      chemical: [],
      products: [],
    });
  });

  it('unwraps only the requested list keys', () => {
    expect(unwrapList({ items: [{ id: 1 }] }, ['results', 'items'])).toEqual([{ id: 1 }]);
    expect(unwrapList({ total: 2 }, ['items'])).toEqual([]);
    expect(unwrapList(null, ['items'])).toEqual([]);
  });

  it('keeps disease-library fields optional', () => {
    const disease = normalizeDisease({
      id: 'red-rot',
      name: 'Red Rot',
      weather: { temperature: '28–32°C' },
      reference_images: ['/static/diseases/red-rot.jpg'],
    });

    expect(disease.id).toBe('red-rot');
    expect(disease.weather.temperature).toBe('28–32°C');
    expect(disease.gallery).toEqual(['http://127.0.0.1:8000/static/diseases/red-rot.jpg']);
    expect(disease.symptoms).toEqual([]);
    expect(disease.treatment.organic).toEqual([]);
  });
});
