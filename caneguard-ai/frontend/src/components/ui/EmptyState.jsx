import { AlertTriangle, SearchX } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  icon: Icon,
  title,
  body,
  actionLabel,
  actionTo,
  onAction,
  actionIcon,
}) {
  return (
    <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-section flex flex-col items-center text-center gap-gutter-md">
      <span className="w-16 h-16 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
        {Icon ? <Icon className="w-8 h-8" aria-hidden="true" /> : <SearchX className="w-8 h-8" aria-hidden="true" />}
      </span>
      <h2 className="font-headline text-headline-md">{title}</h2>
      {body && (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          {body}
        </p>
      )}
      {(actionLabel || onAction) && (
        <Button
          to={actionTo}
          onClick={onAction}
          icon={actionIcon}
          variant="primary"
          size="md"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load this view' }) {
  const message =
    error?.message ||
    'The CaneGuard API did not respond. Check that the backend is running on port 8000.';
  return (
    <div
      className="rounded-lg bg-light-error-container/60 dark:bg-dark-error-container/30 border border-danger/30 p-gutter-xl flex flex-col items-center text-center gap-gutter-md"
      role="alert"
    >
      <span className="w-14 h-14 rounded-full bg-danger/10 text-danger dark:text-dark-error flex items-center justify-center">
        <AlertTriangle className="w-7 h-7" aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-headline text-headline-md text-light-on-error-container dark:text-dark-on-error-container">
          {title}
        </h2>
        <p className="font-body text-body-md text-light-on-error-container/90 dark:text-dark-on-error-container/90 mt-1 max-w-xl">
          {message}
        </p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
