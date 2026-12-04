import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { cn } from '../../utils/format';

/**
 * Before/after reveal slider. When `synthetic` is true, a palette-accurate
 * gradient is used for marketing previews instead of a real Grad-CAM file.
 */
export function HeatmapSlider({
  original,
  heatmap,
  synthetic = false,
  initial = 55,
  className,
  height = 'h-[340px]',
  alt = 'Sugarcane leaf',
}) {
  const [value, setValue] = useState(initial);

  return (
    <div className={cn('flex flex-col gap-gutter-md', className)}>
      <div
        className={cn(
          'relative rounded-lg overflow-hidden border border-light-outline-variant/60 dark:border-dark-outline-variant/60 select-none',
          height,
        )}
      >
        <img src={original} alt={alt} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${value}%` }}>
          {heatmap ? (
            <img
              src={heatmap}
              alt="Grad-CAM affected-area heatmap"
              className="absolute inset-0 h-full object-cover max-w-none"
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <div className="absolute inset-0">
              <img
                src={original}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover"
                style={{ filter: 'saturate(1.4) contrast(1.1)' }}
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-warning/35 via-danger/55 to-transparent mix-blend-multiply" />
            </div>
          )}
        </div>
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-light-surface shadow-lg"
          style={{ left: `${value}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-light-surface text-light-primary shadow-md flex items-center justify-center border border-light-outline-variant">
            <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-light-surface/90 text-light-on-surface font-label text-label-sm">
          Grad-CAM Heatmap
        </span>
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-light-surface/90 text-light-on-surface font-label text-label-sm">
          Original Leaf
        </span>
        {synthetic && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-light-surface/90 text-light-on-surface font-label text-label-sm">
            Marketing preview · illustrative heatmap
          </span>
        )}
      </div>

      <div className="flex items-center gap-gutter-md">
        <label
          htmlFor="heatmap-reveal"
          className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap"
        >
          Heatmap Reveal:
        </label>
        <input
          id="heatmap-reveal"
          type="range"
          min="0"
          max="100"
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary w-10 text-right">
          {value}%
        </span>
      </div>
    </div>
  );
}
