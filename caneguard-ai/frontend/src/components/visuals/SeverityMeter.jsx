import { cn, severityMeta } from '../../utils/format';

export function SeverityMeter({ severity = 'None', areaRatio, className }) {
  const meta = severityMeta(severity);
  const showArea =
    Number.isFinite(Number(areaRatio)) && !/none|healthy/i.test(String(severity));
  return (
    <div className={cn('flex items-center gap-gutter-md', className)}>
      <span
        className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
        title="Estimated leaf area affected by lesions from the Grad-CAM activation map"
      >
        Severity:
      </span>
      <div
        className="flex items-center gap-1.5"
        role="img"
        aria-label={`Severity ${meta.label}`}
      >
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn(
              'w-8 h-2.5 rounded-full transition-colors duration-300',
              step === 1 && 'bg-success',
              step === 2 && 'bg-warning',
              step === 3 && 'bg-danger',
              step > meta.index && 'opacity-20',
            )}
          />
        ))}
      </div>
      <span className={cn('font-label text-label-md tabular-nums', meta.text)}>
        {meta.label}
        {showArea ? ` (${Number(areaRatio).toFixed(0)}% area)` : ''}
      </span>
    </div>
  );
}
