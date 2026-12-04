import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';

const variants = {
  primary:
    'bg-gradient-to-r from-brand-green to-light-secondary text-light-on-primary shadow-md hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]',
  secondary:
    'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high hover:-translate-y-0.5 active:scale-[0.98]',
  outline:
    'bg-transparent text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container',
  ghost:
    'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high',
  danger:
    'bg-danger text-on-danger shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]',
  warning:
    'bg-warning text-on-warning shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]',
  surface:
    'bg-light-surface dark:bg-dark-surface text-brand-green dark:text-dark-primary shadow-md hover:-translate-y-0.5 hover:shadow-lg',
};

const sizes = {
  sm: 'px-3 py-1.5 text-label-md gap-1.5',
  md: 'px-4 py-2.5 text-label-md gap-2',
  lg: 'px-gutter-lg py-3.5 text-label-lg gap-2',
  xl: 'px-gutter-lg py-4 text-label-lg gap-2',
};

export function Button({
  as,
  to,
  href,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  type = 'button',
  ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center rounded-md font-label transition-transform duration-state-change disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary',
    variants[variant],
    sizes[size],
    className,
  );

  const content = (
    <>
      {Icon && <Icon className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} aria-hidden="true" />}
      <span>{children}</span>
      {IconRight && <IconRight className="w-4 h-4" aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  const Component = as || 'button';
  return (
    <Component type={Component === 'button' ? type : undefined} className={classes} {...props}>
      {content}
    </Component>
  );
}
