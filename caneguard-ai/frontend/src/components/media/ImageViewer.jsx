import { Maximize2, Minus, Plus } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { cn } from '../../utils/format';

/**
 * Zoom/pan image viewer. Accepts an optional overlay (heatmap) that transforms
 * together with the base image so lesions remain aligned.
 */
export function ImageViewer({
  src,
  alt,
  overlay = null,
  className,
  imgClassName,
  viewerId = 'leaf',
}) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const boundsRef = useRef(null);

  const clampScale = (value) => Math.min(4, Math.max(1, value));

  const zoom = (delta) => {
    setScale((current) => {
      const next = clampScale(current + delta);
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const reset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel = (event) => {
    if (!event.ctrlKey && Math.abs(event.deltaY) < 2) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 0.2 : -0.2);
  };

  const handlePointerDown = (event) => {
    if (scale <= 1) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.originX + (event.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (event.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleDoubleClick = useCallback(() => {
    if (scale > 1) reset();
    else setScale(2);
  }, [scale]);

  return (
    <div
      ref={boundsRef}
      className={cn(
        'relative overflow-hidden rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 select-none',
        scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in',
        className,
      )}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      role="group"
      aria-label={`${alt}. Zoom ${Math.round(scale * 100)} percent.`}
    >
      <div
        className="absolute inset-0 transition-transform duration-100 ease-out"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn('w-full h-full object-cover', imgClassName)}
        />
        {overlay}
      </div>

      <div className="absolute right-2 bottom-2 flex items-center gap-1 rounded-md bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-sm border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-1 shadow-sm">
        <button
          type="button"
          onClick={() => zoom(0.25)}
          aria-label="Zoom in"
          className="w-7 h-7 rounded-sm flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => zoom(-0.25)}
          aria-label="Zoom out"
          className="w-7 h-7 rounded-sm flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Reset zoom"
          className="w-7 h-7 rounded-sm flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <span className="font-mono text-mono-sm tabular-nums px-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {Math.round(scale * 100)}%
        </span>
      </div>
      <span className="sr-only" id={`${viewerId}-hint`}>
        Use the zoom buttons, mouse wheel, or double click to zoom. Drag to pan.
      </span>
    </div>
  );
}
