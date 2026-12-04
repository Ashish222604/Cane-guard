import { describe, expect, it } from 'vitest';
import { cn, formatNumber, formatPercent, initials, statusMeta } from './format';

describe('format helpers', () => {
  it('formats percentages and finite numbers', () => {
    expect(formatPercent(91.27)).toBe('91.3%');
    expect(formatPercent('nope')).toBe('—');
    expect(formatNumber(1234)).toBe('1,234');
    expect(formatNumber(undefined)).toBe('—');
  });

  it('builds initials and joins class names', () => {
    expect(initials('Sugarcane Guard')).toBe('SG');
    expect(initials('')).toBe('');
    expect(cn('a', false, null, 'b')).toBe('a b');
  });

  it('classifies scan status labels', () => {
    expect(statusMeta('healthy')).toMatchObject({ label: 'Healthy' });
    expect(statusMeta('uncertain')).toMatchObject({ label: 'Uncertain' });
    expect(statusMeta('diseased')).toMatchObject({ label: 'Diseased' });
    expect(statusMeta(undefined)).toMatchObject({ label: 'Diseased' });
  });
});
