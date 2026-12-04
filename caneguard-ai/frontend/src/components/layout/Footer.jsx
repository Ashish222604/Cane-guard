import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface dark:bg-dark-surface py-gutter-xl">
      <div className="max-w-[1440px] mx-auto px-page-margin flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <span className="w-8 h-8 rounded-md bg-brand-green text-light-on-primary flex items-center justify-center">
            <Leaf className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              CaneGuard AI
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t('footer.tagline')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <Link to="/detect" className="hover:text-light-primary dark:hover:text-dark-primary">
            {t('nav.detect')}
          </Link>
          <Link to="/diseases" className="hover:text-light-primary dark:hover:text-dark-primary">
            {t('nav.diseases')}
          </Link>
          <Link to="/history" className="hover:text-light-primary dark:hover:text-dark-primary">
            {t('nav.history')}
          </Link>
          <Link to="/analytics" className="hover:text-light-primary dark:hover:text-dark-primary">
            {t('nav.analytics')}
          </Link>
          <Link to="/about" className="hover:text-light-primary dark:hover:text-dark-primary">
            {t('nav.about')}
          </Link>
        </div>
        <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {t('footer.disclaimer')}
        </p>
      </div>
    </footer>
  );
}
