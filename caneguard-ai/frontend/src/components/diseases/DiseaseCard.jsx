import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';
import { fallbackDiseaseImage, severityTone } from '../../utils/results';
import { AsyncImage } from '../media/AsyncImage';
import { Badge } from '../ui/Badge';

const TONE_TO_BADGE = {
  danger: 'danger',
  warning: 'warning',
  lime: 'lime',
  success: 'success',
};

export function DiseaseCard({ disease, layout = 'grid' }) {
  const id = disease.id || disease.disease_id || disease.slug;
  const name = disease.name || disease.disease_name || 'Sugarcane condition';
  const image = disease.image_url || disease.image || fallbackDiseaseImage(id);
  const type = disease.type || disease.category || 'Pathology';
  const organism = disease.organism || disease.pathogen || '';
  const severity = disease.severity || 'None';
  const description = disease.description || disease.summary || '';
  const detectable = disease.ai_detectable ?? disease.detectable;

  return (
    <Link
      to={id ? `/diseases/${id}` : '/diseases'}
      className={cn(
        'group rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-transform duration-surface-enter flex',
        layout === 'list' ? 'flex-row items-stretch' : 'flex-col',
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden shrink-0',
          layout === 'list' ? 'w-40' : 'h-40 w-full',
        )}
      >
        <AsyncImage
          src={image}
          alt={`${name} on a sugarcane leaf`}
          className="w-full h-full"
          imgClassName="group-hover:scale-105 transition-transform duration-surface-enter"
        />
        <span className="absolute top-3 right-3">
          <Badge tone={TONE_TO_BADGE[severityTone(severity)] || 'neutral'}>{severity}</Badge>
        </span>
      </div>

      <div className="p-gutter-md flex-1 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="neutral">{type}</Badge>
          {detectable === false && <Badge tone="outline">Not yet detectable</Badge>}
        </div>
        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-1">
          {name}
          <ArrowUpRight
            className="w-4 h-4 text-light-outline opacity-0 group-hover:opacity-100 transition-opacity"
            aria-hidden="true"
          />
        </h3>
        {organism && (
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {type} · {organism}
          </p>
        )}
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
          {description}
        </p>
      </div>
    </Link>
  );
}
