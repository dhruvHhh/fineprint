export function LoadingRows() {
  return (
    <ul
      aria-busy="true"
      aria-label="Loading products"
      className="animate-pulse divide-y divide-line rounded-xl border border-line bg-card"
    >
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-8 px-5 py-5">
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-44 max-w-full rounded bg-line" />
            <div className="h-3 w-28 rounded bg-line/70" />
          </div>
          <div className="hidden h-1 w-32 rounded-full bg-line sm:block" />
          <div className="h-5 w-20 rounded-full bg-line" />
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-card px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-line bg-card px-6 py-12 text-center">
      <p className="font-medium">Couldn't load your products</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 rounded-lg border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-cream"
      >
        Retry
      </button>
    </div>
  );
}
