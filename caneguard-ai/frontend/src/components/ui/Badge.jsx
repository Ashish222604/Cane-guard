import { cn } from '../../utils/format';

export function Badge({ children, className, dot, icon: Icon, tone = 'neutral' }) {
  const tones = {
    neutral:
      'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant',
    success: 'bg-success text-on-success',
    warning: 'bg-warning text-on-warning',
    danger: 'bg-danger text-on-danger',
    lime: 'bg-brand-lime text-on-warning',
    green: 'bg-light-primary text-light-on-primary',
    outline:
      'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant',
    info: 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm',
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn('w-2 h-2 rounded-full', dot)} aria-hidden="true" />}
      {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}
