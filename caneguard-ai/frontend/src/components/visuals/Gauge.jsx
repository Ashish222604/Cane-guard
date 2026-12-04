import { useEffect, useState } from 'react';
import { cn } from '../../utils/format';

export function Gauge({
  value = 0,
  size = 96,
  stroke = 10,
  label = 'Confidence',
  status = 'diseased',
  className,
}) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  const [display, setDisplay] = useState(0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const timer = requestAnimationFrame(() => setDisplay(safe));
    return () => cancelAnimationFrame(timer);
  }, [safe]);

  const colors = {
    healthy: 'text-success dark:text-dark-primary',
    uncertain: 'text-warning',
    diseased: 'text-brand-green dark:text-dark-primary',
  };

  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div
        className="relative"
        style={{ width: size, height: size }}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safe}
        aria-label={`${label}: ${safe.toFixed(1)} percent`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-light-surface-container-highest dark:text-dark-surface-container-highest"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (display / 100) * circumference}
            className={cn('transition-[stroke-dashoffset] duration-1000 ease-out', colors[status])}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-headline text-title-lg tabular-nums">
          {safe.toFixed(0)}%
        </span>
      </div>
      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {label}
      </span>
    </div>
  );
}
