import type { Status } from '../types';

export type StatusCounts = Record<Status | 'all', number>;

const OPTIONS: { value: Status | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'expiring', label: 'Expiring' },
  { value: 'expired', label: 'Expired' },
];

interface Props {
  value: Status | undefined;
  counts: StatusCounts | null;
  onChange: (value: Status | undefined) => void;
}

export default function StatusFilter({ value, counts, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Filter by status"
      className="flex rounded-lg border border-line p-0.5 sm:inline-flex"
    >
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`flex-1 whitespace-nowrap rounded-md px-2 py-1.5 text-sm font-medium transition-colors sm:flex-none sm:px-3 ${
              selected ? 'bg-card text-ink ring-1 ring-line' : 'text-muted hover:text-ink'
            }`}
          >
            {option.label}
            {counts && (
              <span className="ml-1.5 text-xs tabular-nums opacity-70">
                {counts[option.value ?? 'all']}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
