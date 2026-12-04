import { LogIn, Sprout, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function AuthModal() {
  const { authOpen, closeAuth } = useAppShell();
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!authOpen) {
      setMode('login');
      setForm({ name: '', email: '', password: '', confirm: '' });
      setError(null);
      setBusy(false);
    }
  }, [authOpen]);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!form.email.trim() || !form.password) {
      setError('Enter your email address and password.');
      return;
    }
    if (mode === 'register') {
      if (!form.name.trim()) {
        setError('Enter your full name.');
        return;
      }
      if (form.password.length < 8) {
        setError('Use a password of at least 8 characters.');
        return;
      }
      if (form.password !== form.confirm) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password);
        toast.success('Signed in to CaneGuard AI');
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        toast.success('Account created. Welcome to CaneGuard AI');
      }
      closeAuth();
    } catch (err) {
      setError(err?.message || 'Could not complete sign in.');
    } finally {
      setBusy(false);
    }
  };

  const useGuest = () => {
    closeAuth();
    toast('Continuing in guest mode. Scans stay on this device unless you sign in.', {
      icon: '🌱',
    });
  };

  return (
    <Modal
      open={authOpen}
      onClose={closeAuth}
      title={mode === 'login' ? t('auth.signIn') : 'Create your CaneGuard account'}
      subtitle="Optional — guest mode lets you scan without an account."
      size="sm"
    >
      <div className="flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container mb-gutter-md">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`flex-1 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
            mode === 'login'
              ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`flex-1 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
            mode === 'register'
              ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="cg-label">
              {t('auth.name')}
            </label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={update('name')}
              className="cg-field"
              placeholder="e.g. Rajesh Patil"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="cg-label">
            {t('auth.email')}
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update('email')}
            className="cg-field"
            placeholder="you@example.in"
            required
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="cg-label">
            {t('auth.password')}
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={form.password}
            onChange={update('password')}
            className="cg-field"
            placeholder="••••••••"
            required
          />
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-confirm" className="cg-label">
              Confirm password
            </label>
            <input
              id="auth-confirm"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={update('confirm')}
              className="cg-field"
              placeholder="••••••••"
            />
          </div>
        )}

        {error && (
          <p className="font-label text-label-md text-danger dark:text-dark-error" role="alert">
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          icon={mode === 'login' ? LogIn : UserPlus}
          disabled={busy}
          className="w-full"
        >
          {busy ? 'Please wait…' : mode === 'login' ? t('auth.signInEmail') : t('auth.register')}
        </Button>
      </form>

      <div className="my-gutter-md border-t cg-divider" />

      <button
        type="button"
        onClick={useGuest}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
      >
        <Sprout className="w-4 h-4" aria-hidden="true" />
        {t('auth.guest')}
      </button>

      <p className="mt-gutter-md font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
        Accounts are stored only in your local SQLite database. CaneGuard never sends your images to a
        paid third-party API.
      </p>
    </Modal>
  );
}
