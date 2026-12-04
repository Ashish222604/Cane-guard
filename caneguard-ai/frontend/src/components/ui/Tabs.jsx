import { useRef } from 'react';
import { cn } from '../../utils/format';

/**
 * Accessible horizontal tabs with roving arrow-key focus.
 * tabs: [{ id, label, icon? }]
 */
export function Tabs({ tabs, value, onChange, className, panelClassName, children }) {
  const refs = useRef({});

  const handleKeyDown = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  const activeTab = tabs.find((tab) => tab.id === value);

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label="Section tabs"
        className="flex items-center gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                refs.current[tab.id] = node;
              }}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              type="button"
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2.5 border-b-2 -mb-px font-label text-label-md whitespace-nowrap transition-colors duration-state-change',
                selected
                  ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                  : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface',
              )}
            >
              {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`panel-${activeTab?.id}`}
        aria-labelledby={`tab-${activeTab?.id}`}
        className={panelClassName}
      >
        {children}
      </div>
    </div>
  );
}
