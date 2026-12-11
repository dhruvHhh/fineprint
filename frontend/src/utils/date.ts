import type { Product } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

// Dates are stored as UTC midnight of the calendar day the user picked, so they
// are read in UTC to show that same day in every timezone.
const dateFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "11 Dec 2026" */
export const formatDate = (iso: string): string => {
  const parts = Object.fromEntries(
    dateFormat.formatToParts(new Date(iso)).map((part) => [part.type, part.value])
  );
  return `${parts.day} ${parts.month} ${parts.year}`;
};

/** Whole calendar days from today to the expiry day (negative once it has passed). */
const daysUntil = (iso: string): number => {
  const expiry = new Date(iso);
  const now = new Date();
  const expiryDay = Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth(), expiry.getUTCDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((expiryDay - today) / DAY_MS);
};

/** "Expires in 23 days" / "Expires today" / "Expired 4 months ago" */
export const relativeExpiry = (product: Product): string => {
  const days = daysUntil(product.expiryDate);

  // The API marks a product expired at the exact expiry instant, which can be
  // earlier than the end of that calendar day locally. Never contradict the badge.
  if (product.status === 'expired' && days >= 0) return 'Expired today';

  const verb = days >= 0 ? 'Expires' : 'Expired';
  if (Math.abs(days) < 31) return `${verb} ${relativeFormat.format(days, 'day')}`;

  const months = Math.round(days / 30.4375);
  if (Math.abs(months) < 24) return `${verb} ${relativeFormat.format(months, 'month')}`;

  return `${verb} ${relativeFormat.format(Math.round(days / 365.25), 'year')}`;
};

/** Fraction of the warranty period that has elapsed, clamped to 0–1. */
export const warrantyProgress = (product: Product): number => {
  const start = Date.parse(product.purchaseDate);
  const end = Date.parse(product.expiryDate);
  return Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
};

/** Today's date in the user's own timezone, as "YYYY-MM-DD" (the date input format). */
export const todayISODate = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

/**
 * Expiry for a "YYYY-MM-DD" purchase date, as an ISO string. Same rule as the
 * backend's expiryDate virtual: add the months, then clamp to the last day of
 * the target month (31 Jan + 1 month → 28/29 Feb).
 */
export const expiryFrom = (purchaseDate: string, months: number): string => {
  const [year, month, day] = purchaseDate.split('-').map(Number);
  const lastDayOfTargetMonth = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDayOfTargetMonth))).toISOString();
};
