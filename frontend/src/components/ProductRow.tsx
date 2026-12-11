import type { Product, Status } from '../types';
import { formatDate, relativeExpiry, warrantyProgress } from '../utils/date';

const STATUS_STYLES: Record<
  Status,
  { label: string; badge: string; bar: string; row: string; name: string; track: string }
> = {
  active: {
    label: 'Active',
    badge: 'bg-status-active-bg text-status-active-text',
    bar: 'bg-status-active-text',
    row: 'hover:bg-cream/60',
    name: '',
    track: '',
  },
  expiring: {
    label: 'Expiring',
    badge: 'bg-status-expiring-bg text-status-expiring-text',
    bar: 'bg-status-expiring-text',
    row: 'bg-status-expiring-bg/25 hover:bg-status-expiring-bg/45',
    name: '',
    track: '',
  },
  expired: {
    label: 'Expired',
    badge: 'bg-status-expired-bg text-status-expired-text',
    bar: 'bg-status-expired-text',
    row: 'hover:bg-cream/60',
    name: 'text-muted',
    track: 'opacity-40',
  },
};

interface Props {
  product: Product;
  onOpen: () => void;
}

export default function ProductRow({ product, onOpen }: Props) {
  const style = STATUS_STYLES[product.status];
  const percentUsed = Math.round(warrantyProgress(product) * 100);

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpen();
          }
        }}
        className={`flex cursor-pointer flex-col gap-3 px-5 py-4 transition-colors focus-visible:-outline-offset-2 sm:grid sm:grid-cols-[minmax(0,1fr)_8rem_16rem] sm:items-center sm:gap-8 ${style.row}`}
      >
        <div className="min-w-0">
          <p className={`truncate font-medium ${style.name}`}>{product.name}</p>
          <p className="truncate text-sm text-muted">
            {[product.category, product.store].filter(Boolean).join(' · ')}
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Warranty used"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentUsed}
          className={`h-1 overflow-hidden rounded-full bg-line ${style.track}`}
        >
          <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${percentUsed}%` }} />
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="sm:text-right">
            <p className="whitespace-nowrap text-sm font-medium">{relativeExpiry(product)}</p>
            <p className="text-xs text-muted tabular-nums">{formatDate(product.expiryDate)}</p>
          </div>
          <span className={`w-20 shrink-0 rounded-full py-0.5 text-center text-xs font-medium ${style.badge}`}>
            {style.label}
          </span>
        </div>
      </div>
    </li>
  );
}
