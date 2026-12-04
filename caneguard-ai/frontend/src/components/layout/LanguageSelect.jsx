import toast from 'react-hot-toast';
import { Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export function LanguageSelect({ compact = false }) {
  const { language, setLanguage, options } = useLanguage();

  const handleChange = (event) => {
    const next = event.target.value;
    setLanguage(next);
    const option = options.find((item) => item.code === next);
    toast.success(`Language: ${option?.native || next}`);
  };

  return (
    <div className="relative inline-flex items-center">
      {!compact && (
        <Languages
          className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none"
          aria-hidden="true"
        />
      )}
      <label htmlFor="cg-language" className="sr-only">
        Select language
      </label>
      <select
        id="cg-language"
        value={language}
        onChange={handleChange}
        className={`appearance-none rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface dark:text-dark-on-surface font-label text-label-md py-1.5 pr-7 focus:ring-light-primary focus:border-light-primary dark:focus:ring-dark-primary dark:focus:border-dark-primary ${
          compact ? 'pl-2' : 'pl-8'
        }`}
      >
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.native}
          </option>
        ))}
      </select>
      <svg
        className="w-3.5 h-3.5 absolute right-2 pointer-events-none text-light-outline dark:text-dark-outline"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
      </svg>
    </div>
  );
}
