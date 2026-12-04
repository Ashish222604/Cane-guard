import { cn } from '../../utils/format';

export function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

export function SkeletonCard({ className }) {
  return (
    <div
      className={cn(
        'rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface dark:bg-dark-surface p-gutter-lg space-y-3',
        className,
      )}
      aria-busy="true"
    >
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-xl" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="grid grid-cols-4 gap-gutter-lg">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
      <Skeleton className="h-80 w-full rounded-lg" />
    </div>
  );
}
