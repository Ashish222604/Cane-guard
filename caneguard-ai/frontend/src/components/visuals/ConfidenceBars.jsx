import { useEffect, useState } from 'react';
import { cn } from '../../utils/format';

const BAR_COLORS = ['bg-danger', 'bg-warning', 'bg-brand-lime'];

export function ConfidenceBars({ predictions = [], className }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!predictions.length) {
    return (
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        No prediction details were returned.
      </p>
    );
  }

  return (
    <div className={cn('space-y-2.5', className)}>
      {predictions.map((prediction, index) => {
        const confidence = Number(prediction.confidence ?? prediction.probability ?? 0);
        const name =
          prediction.disease_name || prediction.name || prediction.label || `Class ${index + 1}`;
        return (
          <div key={`${name}-${index}`} className="flex items-center gap-3">
            <span className="w-40 font-label text-label-md truncate" title={name}>
              {name}
            </span>
            <div className="flex-1 h-3 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-[width] duration-1000 ease-out', BAR_COLORS[index] || 'bg-brand-green')}
                style={{ width: mounted ? `${Math.max(1, confidence)}%` : '0%' }}
              />
            </div>
            <span className="w-14 text-right font-mono text-mono-sm tabular-nums">
              {confidence.toFixed(1)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
