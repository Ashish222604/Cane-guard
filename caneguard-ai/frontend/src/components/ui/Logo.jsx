import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';

export function Logo({ compact = false, to = '/', className }) {
  return (
    <Link
      to={to}
      aria-label="CaneGuard AI home"
      className={cn(
        'flex items-center gap-gutter-sm rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary',
        className,
      )}
    >
      <span className="w-9 h-9 rounded-md bg-gradient-to-br from-brand-green to-brand-lime text-light-on-primary flex items-center justify-center shadow-sm shrink-0">
        <Leaf className="w-5 h-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tracking-tight">
          CaneGuard AI
        </span>
      )}
    </Link>
  );
}
