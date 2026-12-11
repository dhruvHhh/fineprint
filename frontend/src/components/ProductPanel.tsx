import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, createProduct, deleteProduct, updateProduct } from '../api';
import { CATEGORIES, type Category, type Product, type ProductInput } from '../types';
import { expiryFrom, formatDate, todayISODate } from '../utils/date';

interface FormValues {
  name: string;
  category: Category;
  purchaseDate: string;
  warrantyMonths: string;
  store: string;
  notes: string;
}
type Field = keyof FormValues;
type FieldErrors = Partial<Record<Field, string>>;

const FIELDS: Field[] = ['name', 'category', 'purchaseDate', 'warrantyMonths', 'store', 'notes'];

const initialValues = (product?: Product): FormValues => ({
  name: product?.name ?? '',
  category: product?.category ?? 'Other',
  // The API stores the picked day as UTC midnight, so its UTC date is that day.
  purchaseDate: product ? product.purchaseDate.slice(0, 10) : '',
  warrantyMonths: product ? String(product.warrantyMonths) : '',
  store: product?.store ?? '',
  notes: product?.notes ?? '',
});

// Mirrors the rules and messages in backend/src/models/Product.js.
const validate = (values: FormValues): FieldErrors => {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) errors.name = 'Product name is required';
  else if (name.length > 100) errors.name = 'Product name cannot be longer than 100 characters';

  if (!values.purchaseDate) errors.purchaseDate = 'Purchase date is required';
  else if (values.purchaseDate > todayISODate()) errors.purchaseDate = 'Purchase date cannot be in the future';

  const months = Number(values.warrantyMonths);
  if (values.warrantyMonths.trim() === '') errors.warrantyMonths = 'Warranty length in months is required';
  else if (!Number.isInteger(months)) errors.warrantyMonths = 'Warranty months must be a whole number';
  else if (months < 1) errors.warrantyMonths = 'Warranty must be at least 1 month';
  else if (months > 120) errors.warrantyMonths = 'Warranty cannot be longer than 120 months';

  if (values.store.trim().length > 100) errors.store = 'Store name cannot be longer than 100 characters';
  if (values.notes.trim().length > 500) errors.notes = 'Notes cannot be longer than 500 characters';

  return errors;
};

/** "11 Dec 2027", or null until both warranty inputs are usable. */
const coveredUntil = ({ purchaseDate, warrantyMonths }: FormValues): string | null => {
  const months = Number(warrantyMonths);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)) return null;
  if (!Number.isInteger(months) || months < 1 || months > 120) return null;
  return formatDate(expiryFrom(purchaseDate, months));
};

const inputClass =
  'w-full rounded-lg border border-line bg-cream/40 px-3 py-2 text-sm text-ink placeholder:text-muted aria-[invalid=true]:border-status-expired-text';

function FormField(props: { id: string; label: string; optional?: boolean; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1.5 block text-sm font-medium">
        {props.label}
        {props.optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {props.children}
      {props.error && (
        <p id={`${props.id}-error`} className="mt-1.5 text-sm text-status-expired-text">
          {props.error}
        </p>
      )}
    </div>
  );
}

interface Props {
  /** The product to edit; omit to add a new one. */
  product?: Product;
  /** Runs after the exit animation, with a toast message if something changed. */
  onClose: (message?: string) => void;
}

export default function ProductPanel({ product, onClose }: Props) {
  const [values, setValues] = useState(() => initialValues(product));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'saving' | 'deleting' | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Set when the exit animation starts; onClose runs when it ends.
  const [closing, setClosing] = useState<{ message?: string } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const refocusDeleteButton = useRef(false);

  const close = (message?: string) => setClosing((current) => current ?? { message });

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) setClosing((current) => current ?? {});
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [busy]);

  const setField = <F extends Field>(field: F, value: FormValues[F]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const focusField = (field: Field) => {
    (formRef.current?.elements.namedItem(field) as HTMLElement | null)?.focus();
  };

  const fieldProps = (field: Field) => ({
    id: `product-${field}`,
    name: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `product-${field}-error` : undefined,
  });

  const showError = (err: unknown) => {
    if (!(err instanceof ApiError)) {
      setFormError('Something went wrong.');
      return;
    }
    if (!err.errors) {
      setFormError(err.message);
      return;
    }
    const fieldErrors: FieldErrors = {};
    const otherMessages: string[] = [];
    for (const [key, message] of Object.entries(err.errors)) {
      if ((FIELDS as string[]).includes(key)) fieldErrors[key as Field] = message;
      else otherMessages.push(message);
    }
    setErrors(fieldErrors);
    setFormError(otherMessages.length > 0 ? otherMessages.join(' ') : null);
    const firstInvalid = FIELDS.find((field) => fieldErrors[field]);
    if (firstInvalid) focusField(firstInvalid);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError(null);
    const firstInvalid = FIELDS.find((field) => found[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    const input: ProductInput = {
      name: values.name.trim(),
      category: values.category,
      purchaseDate: values.purchaseDate,
      warrantyMonths: Number(values.warrantyMonths),
      // Always sent, even when empty: "" is what clears an old value on update.
      store: values.store.trim(),
      notes: values.notes.trim(),
    };

    setBusy('saving');
    try {
      if (product) await updateProduct(product.id, input);
      else await createProduct(input);
      close(product ? 'Changes saved' : 'Product added');
    } catch (err) {
      showError(err);
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    setBusy('deleting');
    setFormError(null);
    try {
      await deleteProduct(product.id);
      close('Product deleted');
    } catch (err) {
      showError(err);
      setBusy(null);
      setConfirmingDelete(false);
    }
  };

  const cancelDelete = () => {
    refocusDeleteButton.current = true;
    setConfirmingDelete(false);
  };

  const preview = coveredUntil(values);

  return (
    <div className="fixed inset-0 z-40">
      <div
        aria-hidden="true"
        onClick={() => !busy && close()}
        className={`absolute inset-0 bg-ink/20 ${closing ? 'animate-overlay-out' : 'animate-overlay-in'}`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-panel-title"
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) onClose(closing.message);
        }}
        className={`absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-card sm:w-[420px] ${
          closing ? 'animate-slide-out' : 'animate-slide-in'
        }`}
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="product-panel-title" className="text-lg font-semibold">
            {product ? 'Edit product' : 'Add product'}
          </h2>
          <button
            type="button"
            onClick={() => !busy && close()}
            className="rounded-md px-2 py-1 text-sm text-muted transition-colors hover:text-ink"
          >
            Close
          </button>
        </header>

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {formError && (
              <p
                role="alert"
                className="rounded-lg bg-status-expired-bg px-3 py-2 text-sm text-status-expired-text"
              >
                {formError}
              </p>
            )}

            <FormField id="product-name" label="Name" error={errors.name}>
              <input
                ref={nameRef}
                type="text"
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                className={inputClass}
                {...fieldProps('name')}
              />
            </FormField>

            <FormField id="product-category" label="Category" error={errors.category}>
              <select
                value={values.category}
                onChange={(event) => setField('category', event.target.value as Category)}
                className={inputClass}
                {...fieldProps('category')}
              >
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField id="product-purchaseDate" label="Purchase date" error={errors.purchaseDate}>
                <input
                  type="date"
                  max={todayISODate()}
                  value={values.purchaseDate}
                  onChange={(event) => setField('purchaseDate', event.target.value)}
                  className={`${inputClass} tabular-nums`}
                  {...fieldProps('purchaseDate')}
                />
              </FormField>

              <FormField id="product-warrantyMonths" label="Warranty (months)" error={errors.warrantyMonths}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  step={1}
                  value={values.warrantyMonths}
                  onChange={(event) => setField('warrantyMonths', event.target.value)}
                  className={`${inputClass} tabular-nums`}
                  {...fieldProps('warrantyMonths')}
                />
              </FormField>
            </div>

            <p aria-live="polite" className="-mt-2 min-h-5 text-sm text-muted">
              {preview && (
                <>
                  Covered until <span className="font-medium text-ink tabular-nums">{preview}</span>
                </>
              )}
            </p>

            <FormField id="product-store" label="Store" optional error={errors.store}>
              <input
                type="text"
                value={values.store}
                onChange={(event) => setField('store', event.target.value)}
                className={inputClass}
                {...fieldProps('store')}
              />
            </FormField>

            <FormField id="product-notes" label="Notes" optional error={errors.notes}>
              <textarea
                rows={3}
                value={values.notes}
                onChange={(event) => setField('notes', event.target.value)}
                className={`${inputClass} resize-y`}
                {...fieldProps('notes')}
              />
            </FormField>
          </div>

          <footer className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-4">
            {confirmingDelete ? (
              <>
                <p className="w-full text-sm sm:w-auto sm:flex-1">Delete this product? This can't be undone.</p>
                <div className="ml-auto flex gap-3">
                  <button
                    type="button"
                    autoFocus
                    onClick={cancelDelete}
                    disabled={busy !== null}
                    className="rounded-lg border border-line px-3 py-2 text-sm font-medium transition-colors hover:bg-cream disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy !== null}
                    className="rounded-lg bg-status-expired-text px-3 py-2 text-sm font-medium text-card transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {busy === 'deleting' ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </>
            ) : (
              <>
                {product && (
                  <button
                    type="button"
                    ref={(button) => {
                      if (button && refocusDeleteButton.current) {
                        refocusDeleteButton.current = false;
                        button.focus();
                      }
                    }}
                    onClick={() => setConfirmingDelete(true)}
                    disabled={busy !== null}
                    className="rounded-md py-1 text-sm text-muted transition-colors hover:text-status-expired-text"
                  >
                    Delete product
                  </button>
                )}
                <div className="ml-auto flex gap-3">
                  <button
                    type="button"
                    onClick={() => !busy && close()}
                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-card transition-colors hover:bg-accent-hover disabled:opacity-70"
                  >
                    {busy === 'saving' ? 'Saving…' : product ? 'Save changes' : 'Add product'}
                  </button>
                </div>
              </>
            )}
          </footer>
        </form>
      </div>
    </div>
  );
}
