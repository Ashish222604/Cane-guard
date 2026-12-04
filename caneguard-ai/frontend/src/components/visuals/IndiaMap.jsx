import { useMemo, useState } from 'react';
import { cn } from '../../utils/format';

const INDIA_PATH =
  'M130,30 L185,45 L215,95 L250,125 L235,175 L195,215 L175,270 L145,315 L120,275 L95,220 L70,175 L85,120 L110,75 Z';

const NODES = [
  { state: 'Punjab', abbr: 'PB', x: 133, y: 76 },
  { state: 'Haryana', abbr: 'HR', x: 150, y: 90 },
  { state: 'Uttarakhand', abbr: 'UK', x: 173, y: 84 },
  { state: 'Uttar Pradesh', abbr: 'UP', x: 191, y: 110 },
  { state: 'Bihar', abbr: 'BR', x: 222, y: 132 },
  { state: 'West Bengal', abbr: 'WB', x: 241, y: 158 },
  { state: 'Assam', abbr: 'AS', x: 273, y: 132 },
  { state: 'Gujarat', abbr: 'GJ', x: 104, y: 150 },
  { state: 'Madhya Pradesh', abbr: 'MP', x: 163, y: 153 },
  { state: 'Maharashtra', abbr: 'MH', x: 138, y: 193 },
  { state: 'Telangana', abbr: 'TS', x: 166, y: 215 },
  { state: 'Andhra Pradesh', abbr: 'AP', x: 171, y: 238 },
  { state: 'Karnataka', abbr: 'KA', x: 133, y: 244 },
  { state: 'Tamil Nadu', abbr: 'TN', x: 154, y: 287 },
];

const RISK_STYLES = {
  high: { fill: 'fill-danger', text: 'fill-white', ring: 'fill-danger/20', label: 'High' },
  elevated: { fill: 'fill-warning', text: 'fill-on-warning', ring: 'fill-warning/20', label: 'Elevated' },
  medium: { fill: 'fill-warning', text: 'fill-on-warning', ring: 'fill-warning/20', label: 'Moderate' },
  moderate: { fill: 'fill-brand-lime', text: 'fill-on-warning', ring: 'fill-brand-lime/20', label: 'Moderate' },
  low: { fill: 'fill-brand-green', text: 'fill-white', ring: 'fill-brand-green/20', label: 'Low' },
  none: { fill: 'fill-light-outline-variant dark:fill-dark-outline-variant', text: 'fill-light-on-surface', ring: 'fill-transparent', label: 'No data' },
};

function normalizeRisk(value) {
  const key = String(value || '').toLowerCase();
  if (key.includes('high')) return 'high';
  if (key.includes('elev') || key.includes('medium')) return 'elevated';
  if (key.includes('mod')) return 'moderate';
  if (key.includes('low')) return 'low';
  return 'none';
}

export function IndiaMap({ regions = [], selectedState, onSelect, className, compact = false }) {
  const [hovered, setHovered] = useState(null);
  const dataMap = useMemo(() => {
    const map = new Map();
    (regions || []).forEach((region) => {
      const name = region.state || region.region || region.name;
      if (name) map.set(name, region);
    });
    return map;
  }, [regions]);

  const activeName = hovered || selectedState;
  const activeNode = NODES.find((node) => node.state === activeName);
  const activeData = activeName ? dataMap.get(activeName) : null;

  return (
    <div className={cn('w-full', className)}>
      <div className="relative rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md">
        <svg viewBox="0 0 320 340" className={cn('w-full', compact ? 'h-64' : 'h-[360px]')} role="img" aria-label="Stylised map of India showing sugarcane disease reporting regions">
          <path
            d={INDIA_PATH}
            className="text-light-surface-variant dark:text-dark-surface-variant stroke-light-outline-variant dark:stroke-dark-outline-variant"
            fill="currentColor"
            strokeWidth="2"
          />
          <path
            d={INDIA_PATH}
            fill="none"
            className="stroke-brand-lime/30"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {NODES.map((node) => {
            const data = dataMap.get(node.state);
            const risk = normalizeRisk(data?.risk_level || data?.risk || data?.severity);
            const style = RISK_STYLES[risk];
            const scans = data?.scans ?? data?.count;
            const isActive = activeName === node.state;
            const radius = scans ? Math.min(18, 10 + Math.log10(scans + 1) * 2.2) : 11;
            return (
              <g
                key={node.state}
                role="button"
                tabIndex={0}
                aria-label={`${node.state}${scans ? `, ${scans} scans` : ''}${data?.top_disease ? `, ${data.top_disease}` : ''}`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setHovered(node.state)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(node.state)}
                onBlur={() => setHovered(null)}
                onClick={() => onSelect?.(node.state, data)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect?.(node.state, data);
                  }
                }}
              >
                <circle cx={node.x} cy={node.y} r={radius + 6} className={style.ring} />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius}
                  className={cn(style.fill, isActive && 'stroke-white dark:stroke-dark-on-surface')}
                  strokeWidth={isActive ? 3 : 1.5}
                />
                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  className={cn(style.text, 'font-label')}
                  style={{ fontSize: '9px', fontWeight: 700 }}
                >
                  {node.abbr}
                </text>
              </g>
            );
          })}
        </svg>

        {activeNode && (
          <div
            className="absolute pointer-events-none rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-xl px-3 py-2 max-w-[220px] z-10"
            style={{
              left: `${Math.min(72, (activeNode.x / 320) * 100)}%`,
              top: `${Math.max(4, (activeNode.y / 340) * 100 - 8)}%`,
            }}
          >
            <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
              {activeNode.state}
            </p>
            {activeData ? (
              <>
                <p className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {activeData.top_disease || activeData.disease || 'Multiple conditions'}
                  {activeData.risk_level ? ` · ${activeData.risk_level}` : ''}
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {activeData.scans ?? activeData.count ?? 0} scans
                </p>
              </>
            ) : (
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No scans reported yet
              </p>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 mt-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-danger" />High</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-warning" />Elevated</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-lime" />Moderate</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-green" />Low</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant" />No data</span>
        </div>
      </div>

      <div className="mt-gutter-sm p-3 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <p className="font-label text-label-lg text-light-primary dark:text-dark-primary">
          {activeName || 'Hover or select a sugarcane belt'}
        </p>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {activeData
            ? `Commonly reported: ${activeData.diseases || activeData.top_disease || 'see analytics'}${activeData.scans != null ? ` · ${activeData.scans} scans` : ''}`
            : 'Regional data is derived from saved scans and the local disease knowledge base.'}
        </p>
      </div>
    </div>
  );
}
