import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../utils/format';

export function AsyncImage({ src, alt, className, imgClassName, fallbackClassName, ...props }) {
  const [status, setStatus] = useState(src ? 'loading' : 'error');

  if (!src || status === 'error') {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1 bg-light-surface-container dark:bg-dark-surface-container text-light-outline dark:text-dark-outline',
          className,
          fallbackClassName,
        )}
        role="img"
        aria-label={alt || 'Image unavailable'}
      >
        <ImageOff className="w-6 h-6" aria-hidden="true" />
        <span className="font-label text-label-sm">Image unavailable</span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {status === 'loading' && (
        <div className="absolute inset-0 skeleton" aria-hidden="true" />
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn('w-full h-full object-cover', imgClassName, status === 'loading' && 'opacity-0')}
        {...props}
      />
    </div>
  );
}
