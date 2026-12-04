import { cn } from '../../utils/format';

export function Card({ children, className, hover = false, as: Component = 'div', ...props }) {
  return (
    <Component
      className={cn(
        'rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm',
        hover &&
          'transition-transform duration-surface-enter hover:-translate-y-1 hover:shadow-xl',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ title, subtitle, action, icon: Icon, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-gutter-md', className)}>
      <div className="flex items-start gap-gutter-sm">
        {Icon && (
          <span className="w-10 h-10 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
        )}
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {title}
          </h2>
          {subtitle && (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
