export function cn(...values) {
  return values.filter(Boolean).join(' ');
}

export function formatPercent(value, digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-IN').format(n);
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function relativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(date);
}

export function statusMeta(status) {
  const key = String(status || '').toLowerCase();
  if (key === 'healthy') {
    return {
      label: 'Healthy',
      chip: 'bg-success text-on-success',
      text: 'text-success dark:text-dark-primary',
      dot: 'bg-success',
    };
  }
  if (key === 'uncertain') {
    return {
      label: 'Uncertain',
      chip: 'bg-warning text-on-warning',
      text: 'text-light-tertiary dark:text-dark-tertiary',
      dot: 'bg-warning',
    };
  }
  return {
    label: 'Diseased',
    chip: 'bg-danger text-on-danger',
    text: 'text-danger dark:text-dark-error',
    dot: 'bg-danger',
  };
}

export function severityMeta(severity) {
  const key = String(severity || '').toLowerCase();
  if (key === 'high') {
    return { label: 'High', chip: 'bg-danger text-on-danger', bar: 'bg-danger', text: 'text-danger dark:text-dark-error', index: 3 };
  }
  if (key === 'medium') {
    return { label: 'Medium', chip: 'bg-warning text-on-warning', bar: 'bg-warning', text: 'text-light-tertiary dark:text-dark-tertiary', index: 2 };
  }
  if (key === 'low') {
    return { label: 'Low', chip: 'bg-brand-lime text-on-warning', bar: 'bg-brand-lime', text: 'text-light-secondary dark:text-dark-secondary', index: 1 };
  }
  return { label: 'None', chip: 'bg-success text-on-success', bar: 'bg-success', text: 'text-success dark:text-dark-primary', index: 0 };
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const el = document.createElement('textarea');
  el.value = text;
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
}
