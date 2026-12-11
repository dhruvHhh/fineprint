import type { Product, ProductInput, Status } from './types';

const BASE = '/api/products';

/**
 * Every failure a caller can see: an HTTP error, a non-JSON response, or an
 * unreachable server (status 0). `errors` is the backend's field-keyed map
 * from a 400, so a form can show a message beside each input.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string>;

  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Parses the body only when there is one and it claims to be JSON. */
const parseBody = async (res: Response): Promise<unknown> => {
  if (res.status === 204) return undefined;
  if (!res.headers.get('content-type')?.includes('application/json')) return undefined;

  try {
    return await res.json();
  } catch {
    return undefined;
  }
};

const messageOf = (body: unknown, status: number): string => {
  if (isRecord(body) && typeof body.message === 'string') return body.message;
  return `The server returned an unexpected response (HTTP ${status}).`;
};

const fieldErrorsOf = (body: unknown): Record<string, string> | undefined => {
  if (!isRecord(body) || !isRecord(body.errors)) return undefined;

  const errors: Record<string, string> = {};
  for (const [field, message] of Object.entries(body.errors)) {
    if (typeof message === 'string') errors[field] = message;
  }
  return Object.keys(errors).length > 0 ? errors : undefined;
};

const UNREACHABLE = 'Could not reach the server. Check that the backend is running.';

const request = async (path: string, init?: RequestInit): Promise<unknown> => {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    // fetch only rejects on a network-level failure, e.g. the backend is down.
    throw new ApiError(0, UNREACHABLE);
  }

  const body = await parseBody(res);
  if (!res.ok) {
    // Every 5xx from Express carries a JSON `message`. One without a JSON body
    // came from the dev proxy failing to connect, not from the backend.
    if (res.status >= 500 && !isRecord(body)) throw new ApiError(0, UNREACHABLE);

    throw new ApiError(res.status, messageOf(body, res.status), fieldErrorsOf(body));
  }
  return body;
};

const sendJson = (method: string, path: string, input: ProductInput): Promise<unknown> =>
  request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

export const listProducts = async (
  filters: { search?: string; status?: Status } = {}
): Promise<Product[]> => {
  const params = new URLSearchParams();
  // Empty values are omitted deliberately: the API validates any `status` it is
  // given, so `?status=` would be a 400 rather than "no filter".
  if (filters.search) params.set('search', filters.search);
  if (filters.status) params.set('status', filters.status);

  const query = params.toString();
  const data = await request(query ? `${BASE}?${query}` : BASE);
  // A 2xx with an unparseable body reaches here as undefined; without this the
  // cast would hand the caller a non-array and strand it in a loading state.
  if (!Array.isArray(data)) throw new ApiError(0, 'The server returned an unexpected response.');

  return data as Product[];
};

export const createProduct = async (input: ProductInput): Promise<Product> =>
  (await sendJson('POST', BASE, input)) as Product;

export const updateProduct = async (id: string, input: ProductInput): Promise<Product> =>
  (await sendJson('PUT', `${BASE}/${id}`, input)) as Product;

export const deleteProduct = async (id: string): Promise<void> => {
  // The API answers 204 with no body, so there is nothing to return.
  await request(`${BASE}/${id}`, { method: 'DELETE' });
};
