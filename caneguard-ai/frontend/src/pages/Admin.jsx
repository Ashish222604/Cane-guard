import {
  Activity,
  ArrowLeft,
  Cpu,
  Database,
  Gauge,
  HeartPulse,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useAppShell } from '../context/AppShellContext';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { formatDateTime, formatNumber, formatPercent } from '../utils/format';
import {
  normalizeHistoryItem,
  toPercent,
  unwrapList,
} from '../utils/results';

function numberFrom(...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function textFrom(...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    return String(value);
  }
  return '';
}

function StatCard({ label, value, detail, icon: Icon, tone = 'text-light-primary dark:text-dark-primary' }) {
  return (
    <Card className="p-gutter-lg">
      <div className="flex items-start justify-between gap-3">
        <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {label}
        </p>
        <Icon className="w-5 h-5 text-light-outline dark:text-dark-outline" aria-hidden="true" />
      </div>
      <p className={`font-headline text-headline-lg tabular-nums mt-1 ${tone}`}>{value}</p>
      <p className="font-label text-label-sm text-light-outline dark:text-dark-outline mt-1">{detail}</p>
    </Card>
  );
}

function HealthRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md py-2 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 last:border-0">
      <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {label}
      </span>
      <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface text-right">
        {value}
      </span>
    </div>
  );
}

export function Admin() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { openAuth } = useAppShell();

  const fetchTelemetry = useCallback(async () => {
    const [statsResult, healthResult] = await Promise.allSettled([
      api.adminStats(),
      api.health(),
    ]);
    if (statsResult.status === 'rejected') throw statsResult.reason;
    return {
      stats: statsResult.value || {},
      health: healthResult.status === 'fulfilled' ? healthResult.value : null,
    };
  }, []);

  const telemetry = useApi(fetchTelemetry, [user?.id], { immediate: isAdmin });

  const view = useMemo(() => {
    const stats = telemetry.data?.stats || {};
    const health = telemetry.data?.health || {};
    const totals = stats.totals || stats.summary || {};
    const model = stats.model || stats.model_info || {};

    const totalPredictions = numberFrom(
      stats.total_predictions,
      stats.total_scans,
      stats.predictions,
      totals.total_predictions,
      totals.total_scans,
    );
    const dailyScans = numberFrom(
      stats.daily_scans,
      stats.daily_active_scans,
      stats.today_scans,
      stats.scans_today,
      totals.daily_scans,
      totals.today,
    );
    const accuracy = numberFrom(
      model.val_accuracy,
      model.validation_accuracy,
      model.accuracy,
      stats.val_accuracy,
      stats.validation_accuracy,
    );
    const latency = numberFrom(
      stats.avg_latency_ms,
      stats.average_latency_ms,
      stats.avg_latency,
      totals.avg_latency_ms,
    );
    const version = textFrom(
      model.version,
      model.model_version,
      stats.model_version,
      stats.version,
      health.model_version,
    );

    const recent = unwrapList(stats, [
      'recent',
      'recent_uploads',
      'recent_scans',
      'items',
      'history',
    ]).map((item) => normalizeHistoryItem(item));

    return {
      health,
      totalPredictions,
      dailyScans,
      accuracy,
      latency,
      version,
      recent,
    };
  }, [telemetry.data]);

  if (authLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg">
        <Skeleton className="h-9 w-72" />
        <div className="grid grid-cols-4 gap-gutter-lg">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-32 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl">
        <Card className="max-w-2xl mx-auto p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
          <span className="w-16 h-16 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
            <ShieldCheck className="w-8 h-8" aria-hidden="true" />
          </span>
          <h1 className="font-headline text-headline-md">Administrator access required</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {user
              ? 'The signed-in account does not have the administrator role. Admin telemetry stays hidden until the backend grants access.'
              : 'Sign in with an administrator account to inspect model and platform telemetry. Guest scans remain available from History and Profile.'}
          </p>
          <div className="flex items-center gap-gutter-sm">
            <Button to="/profile" variant="secondary" icon={ArrowLeft}>
              Back to profile
            </Button>
            {!user && (
              <Button onClick={openAuth} icon={UserRound}>
                Sign in
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (telemetry.loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg" aria-busy="true">
        <Skeleton className="h-9 w-72" />
        <div className="grid grid-cols-4 gap-gutter-lg">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-32 rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-12 gap-gutter-lg">
          <Skeleton className="col-span-8 h-96 rounded-lg" />
          <Skeleton className="col-span-4 h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  if (telemetry.error) {
    return (
      <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl space-y-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg">Admin console</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Platform-wide ML telemetry from the local CaneGuard backend.
          </p>
        </div>
        <ErrorState
          error={telemetry.error}
          onRetry={telemetry.refetch}
          title={[401, 403].includes(telemetry.error.status) ? 'Admin access was denied' : 'Could not load telemetry'}
        />
      </div>
    );
  }

  const { health, totalPredictions, dailyScans, accuracy, latency, version, recent } = view;
  const healthStatus = textFrom(health.status, health.state) || 'Unknown';
  const databaseStatus = textFrom(health.database, health.database_status, health.db) || 'Not reported';
  const device = textFrom(health.device, health.runtime?.device, health.hardware) || 'Not reported';
  const modelLoaded =
    health.model_loaded === undefined
      ? 'Not reported'
      : health.model_loaded
        ? 'Loaded'
        : 'Not loaded';
  const avgLatency =
    latency === null
      ? 'Not reported'
      : latency > 10
        ? `${(latency / 1000).toFixed(2)} s`
        : `${latency.toFixed(2)} s`;

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-lg">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline text-headline-lg">Admin console</h1>
            <Badge tone="green" icon={ShieldCheck}>
              Administrator
            </Badge>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Platform-wide ML telemetry from the local CaneGuard backend.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button to="/profile" variant="secondary" icon={ArrowLeft}>
            Profile
          </Button>
          <Button variant="outline" icon={RefreshCw} onClick={telemetry.refetch}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-gutter-lg">
        <StatCard
          label="Total predictions"
          value={totalPredictions === null ? 'Not reported' : formatNumber(totalPredictions)}
          detail="All scans stored by the API"
          icon={ScanLine}
        />
        <StatCard
          label="Daily active scans"
          value={dailyScans === null ? 'Not reported' : formatNumber(dailyScans)}
          detail="Scans recorded today"
          icon={Activity}
        />
        <StatCard
          label="Model version"
          value={version || 'Not reported'}
          detail="Reported by the loaded model"
          icon={Cpu}
          tone="text-light-primary dark:text-dark-primary font-mono"
        />
        <StatCard
          label="Validation accuracy"
          value={accuracy === null ? 'Not reported' : formatPercent(toPercent(accuracy))}
          detail="Measured on the validation split"
          icon={Gauge}
          tone="text-success dark:text-dark-primary"
        />
      </div>

      <div className="grid grid-cols-12 gap-gutter-lg items-start">
        <Card className="col-span-8 overflow-hidden">
          <div className="p-gutter-md border-b cg-divider flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-lg">Recent uploads log</h2>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Latest scans returned by the admin endpoint
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Avg latency: {avgLatency}
            </span>
          </div>

          {recent.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="cg-table-head">
                  <tr>
                    <th className="px-gutter-md py-3 font-label text-label-md">Upload ID</th>
                    <th className="px-gutter-md py-3 font-label text-label-md">Region</th>
                    <th className="px-gutter-md py-3 font-label text-label-md">Prediction</th>
                    <th className="px-gutter-md py-3 font-label text-label-md">Confidence</th>
                    <th className="px-gutter-md py-3 font-label text-label-md">Scanned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                  {recent.map((scan, index) => {
                    const id = scan.scan_id || scan.id || `scan-${index + 1}`;
                    const region = scan.state || scan.region || scan.location || '—';
                    return (
                      <tr
                        key={id}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                      >
                        <td className="px-gutter-md py-3 font-mono text-mono-sm">
                          <Link
                            to={`/result/${encodeURIComponent(id)}`}
                            state={{ result: scan }}
                            className="text-light-primary dark:text-dark-primary hover:underline"
                          >
                            #{String(id).slice(0, 12)}
                          </Link>
                        </td>
                        <td className="px-gutter-md py-3 font-body text-body-md">{region}</td>
                        <td className="px-gutter-md py-3 font-body text-body-md">{scan.disease_name}</td>
                        <td className="px-gutter-md py-3 tabular-nums">{formatPercent(scan.confidence)}</td>
                        <td className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {formatDateTime(scan.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-gutter-lg">
              <EmptyState
                icon={ScanLine}
                title="No recent uploads reported"
                body="The admin endpoint did not return recent scans. Uploads will appear here after predictions are saved."
                actionLabel="Open scan history"
                actionTo="/history"
              />
            </div>
          )}
        </Card>

        <div className="col-span-4 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-lg">
            <CardHeader
              title="System health"
              subtitle="Live service checks"
              icon={HeartPulse}
            />
            <div className="mt-gutter-md">
              <HealthRow label="API status" value={healthStatus} />
              <HealthRow label="Database" value={databaseStatus} />
              <HealthRow label="Runtime device" value={device} />
              <HealthRow label="Model loaded" value={modelLoaded} />
            </div>
          </Card>

          <Card className="p-gutter-lg">
            <CardHeader
              title="Telemetry source"
              subtitle="Where these numbers come from"
              icon={Database}
            />
            <div className="mt-gutter-md space-y-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <p>
                Totals and recent uploads come from <code className="font-mono text-mono-sm">/api/admin/stats</code>.
                Service status comes from <code className="font-mono text-mono-sm">/api/health</code>.
              </p>
              <p>
                Missing values display as “Not reported”; the console never substitutes demo
                metrics for live telemetry.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
