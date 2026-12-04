import { UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { ACCEPTED_EXTENSIONS } from '../../config';
import { cn } from '../../utils/format';

export function Dropzone({
  onFiles,
  onError,
  multiple = false,
  disabled = false,
  className,
  children,
  emptyTitle = 'Drag and drop a leaf photo, or click to browse',
  emptyHint = 'JPG, PNG or WebP · up to 10 MB',
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    onFiles?.(multiple ? files : files.slice(0, 1));
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragOver(false);
    if (disabled) return;
    handleFiles(event.dataTransfer.files);
  };

  return (
    <div
      className={cn(
        'relative rounded-lg border-2 border-dashed transition-colors duration-state-change',
        dragOver
          ? 'border-brand-lime bg-light-secondary-container/60 dark:bg-dark-secondary-container/30 shadow-[0_0_0_4px_rgba(124,179,66,0.15)]'
          : 'border-light-primary/40 dark:border-dark-primary/40 bg-light-surface dark:bg-dark-surface',
        disabled && 'opacity-70 pointer-events-none',
        className,
      )}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={emptyTitle}
      onKeyDown={(event) => {
        if ((event.key === 'Enter' || event.key === ' ') && !disabled) {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = '';
        }}
        aria-hidden="true"
        tabIndex={-1}
      />
      {children || (
        <div className="flex flex-col items-center justify-center text-center gap-gutter-sm p-section">
          <span className="w-14 h-14 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <UploadCloud className="w-7 h-7" aria-hidden="true" />
          </span>
          <p className="font-label text-label-lg">{emptyTitle}</p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {emptyHint}
          </p>
        </div>
      )}
    </div>
  );
}
