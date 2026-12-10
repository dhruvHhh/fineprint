import { useEffect, useState } from 'react';
import { ApiError, listProducts } from './api';
import type { Product, Status } from './types';
import StatusFilter, { type StatusCounts } from './components/StatusFilter';
import SearchInput from './components/SearchInput';
import ProductRow from './components/ProductRow';
import { EmptyState, ErrorState, LoadingRows } from './components/ListStates';

const asApiError = (err: unknown): ApiError =>
  err instanceof ApiError ? err : new ApiError(0, 'Something went wrong.');

const countByStatus = (products: Product[]): StatusCounts => ({
  all: products.length,
  active: products.filter((p) => p.status === 'active').length,
  expiring: products.filter((p) => p.status === 'expiring').length,
  expired: products.filter((p) => p.status === 'expired').length,
});

// "All" view order: most urgent first. The sort is stable, so the API's
// soonest-expiry-first order is kept within each group.
const URGENCY: Record<Status, number> = { expiring: 0, active: 1, expired: 2 };
const byUrgency = (products: Product[]): Product[] =>
  [...products].sort((a, b) => URGENCY[a.status] - URGENCY[b.status]);

function App() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status | undefined>();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [allProducts, setAllProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Bumped on every fetched result so the list remounts and fades in again.
  const [listVersion, setListVersion] = useState(0);

  // Unfiltered list, only for the counts in the status filter.
  useEffect(() => {
    let ignore = false;
    listProducts()
      .then((data) => {
        if (!ignore) setAllProducts(data);
      })
      .catch((err: unknown) => {
        if (!ignore) setError(asApiError(err));
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let ignore = false;
    listProducts({ search, status })
      .then((data) => {
        if (ignore) return;
        setProducts(status ? data : byUrgency(data));
        setListVersion((v) => v + 1);
      })
      .catch((err: unknown) => {
        if (!ignore) setError(asApiError(err));
      });
    return () => {
      ignore = true;
    };
  }, [search, status, reloadKey]);

  const retry = () => {
    setError(null);
    setProducts(null);
    setReloadKey((k) => k + 1);
  };

  let content;
  if (error) {
    content = <ErrorState message={error.message} onRetry={retry} />;
  } else if (!products) {
    content = <LoadingRows />;
  } else if (products.length === 0) {
    content = search ? (
      <EmptyState title="No matches for your search" hint="Try a different name." />
    ) : status ? (
      <EmptyState title={`No ${status} products`} />
    ) : (
      <EmptyState title="No products yet" hint="Add your first product to start tracking its warranty." />
    );
  } else {
    content = (
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {products.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
    );
  }

  return (
    <div className="mx-auto max-w-[960px] px-6 py-12 sm:py-16">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Warranty Vault</h1>
          <p className="mt-1 text-muted">Keep track of what's still covered.</p>
        </div>
        <button
          type="button"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-card transition-colors hover:bg-accent-hover"
        >
          Add product
        </button>
      </header>

      <main className="mt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <StatusFilter
            value={status}
            counts={allProducts && countByStatus(allProducts)}
            onChange={setStatus}
          />
          <SearchInput onSearch={setSearch} />
        </div>

        <div key={products ? listVersion : 'pending'} className="mt-4 animate-fade-in">
          {content}
        </div>
      </main>
    </div>
  );
}

export default App;
