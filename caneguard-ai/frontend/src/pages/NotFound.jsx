import { Compass, Home, ScanLine } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFound() {
  const location = useLocation();

  return (
    <div className="max-w-[1440px] mx-auto px-page-margin py-section">
      <div className="max-w-2xl mx-auto flex flex-col items-center gap-gutter-lg">
        <p className="font-mono text-title-lg text-light-outline dark:text-dark-outline">404</p>
        <EmptyState
          icon={Compass}
          title="This page is not in the field guide"
          body={`No route matches ${location.pathname}. Check the address, or jump back to a working page below.`}
        />
        <div className="flex items-center gap-gutter-sm">
          <Button to="/" icon={Home}>
            Back to home
          </Button>
          <Button to="/detect" variant="secondary" icon={ScanLine}>
            Scan a leaf
          </Button>
        </div>
      </div>
    </div>
  );
}
