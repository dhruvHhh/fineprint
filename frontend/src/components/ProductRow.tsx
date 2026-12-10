import type { Product, Status } from '../types';
import { formatDate, relativeExpiry, warrantyProgress } from '../utils/date';

const STATUS_STYLES: Record<Status, { label: string; badge: string; bar: string }> = {
  active: {
    label: 'Active',
    badge: 'bg-status-active-bg text-status-active-text',
    bar: 'bg-status-active-text',
  },
  expiring: {
    label: 'Expiring',
    badge: 'bg-status-expiring-bg text-status-expiring-text',
    bar: 'bg-status-expiring-text',
  },
  expired: {
    label: 'Expired',
    badge: 'bg-status-expired-bg text-status-expired-text',
    bar: 'bg-status-expired-text',
  },
};

export default function ProductRow({ product }: { product: Product }) {
  const style = STATUS_STYLES[product.status];
  const percentUsed = Math.round(warrantyProgress(product) * 100);

  return (
    <li className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-cream/60 sm:grid sm:grid-cols-[minmax(0,1fr)_8rem_16rem] sm:items-center sm:gap-8">
      <div className="min-w-0">
        <p className="truncate font-medium">{product.name}</p>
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
        className="h-1 overflow-hidden rounded-full bg-line"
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
    </li>
  );
}
