import { useEffect, useRef, useState } from 'react';
import { ApiError, listProducts } from './api';
import type { Product, Status } from './types';
import StatusFilter, { type StatusCounts } from './components/StatusFilter';
import SearchInput from './components/SearchInput';
import ProductRow from './components/ProductRow';
import ProductPanel from './components/ProductPanel';
import Toast from './components/Toast';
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
  // null = closed; { product: undefined } = adding; { product } = editing.
  const [panel, setPanel] = useState<{ product?: Product } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  // Whatever had focus when the panel opened, to give focus back on close.
  const panelTrigger = useRef<HTMLElement | null>(null);

  // Search-filtered but not status-filtered, so the counts describe the same
  // products the search is showing, split by status.
  useEffect(() => {
    let ignore = false;
    const loadCounts = async () => {
      try {
        const data = await listProducts({ search });
        if (!ignore) setAllProducts(data);
      } catch {
        // The counts are decoration: if only this request fails they keep their
        // last values rather than replacing a list that loaded fine.
      }
    };
    loadCounts();
    return () => {
      ignore = true;
    };
  }, [search, reloadKey]);

  useEffect(() => {
    let ignore = false;
    const loadList = async () => {
      try {
        const data = await listProducts({ search, status });
        if (ignore) return;
        setError(null);
        setProducts(status ? data : byUrgency(data));
        setListVersion((v) => v + 1);
      } catch (err: unknown) {
        if (!ignore) setError(asApiError(err));
      }
    };
    loadList();
    return () => {
      ignore = true;
    };
  }, [search, status, reloadKey]);

  // Runs once the panel is gone and the page is no longer inert.
  useEffect(() => {
    if (!panel) panelTrigger.current?.focus();
  }, [panel]);

  const retry = () => {
    setError(null);
    setProducts(null);
    setReloadKey((k) => k + 1);
  };

  const openPanel = (product?: Product) => {
    panelTrigger.current = document.activeElement as HTMLElement | null;
    setPanel({ product });
  };

  const handlePanelClose = (message?: string) => {
    setPanel(null);
    if (message) {
      setReloadKey((k) => k + 1);
      setToast({ id: Date.now(), message });
    }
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
          <ProductRow key={product.id} product={product} onOpen={() => openPanel(product)} />
        ))}
      </ul>
    );
  }

  return (
    <>
      {/* inert while the panel is open, so keyboard focus can't wander behind it. */}
      <div inert={panel !== null} className="mx-auto max-w-[960px] px-6 py-12 sm:py-16">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Warranty Vault</h1>
            <p className="mt-1 text-muted">Keep track of what's still covered.</p>
          </div>
          <button
            type="button"
            onClick={() => openPanel()}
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

      {panel && <ProductPanel product={panel.product} onClose={handlePanelClose} />}
      {toast && <Toast key={toast.id} message={toast.message} onDone={() => setToast(null)} />}
    </>
  );
}

export default App;
