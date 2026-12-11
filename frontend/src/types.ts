// Mirrors backend/src/models/Product.js — CATEGORIES and STATUSES.
export type Category = 'Electronics' | 'Appliances' | 'Furniture' | 'Vehicle' | 'Other';
export const CATEGORIES: readonly Category[] = [
  'Electronics',
  'Appliances',
  'Furniture',
  'Vehicle',
  'Other',
];
export type Status = 'active' | 'expiring' | 'expired';

/**
 * A product as the API returns it. The schema serializes with
 * `toJSON: { virtuals: true }`, so `id`, `expiryDate` and `status` are all
 * present. Every date arrives as an ISO string, not a Date.
 */
export interface Product {
  id: string;
  name: string;
  category: Category;
  purchaseDate: string;
  warrantyMonths: number;
  store?: string;
  notes?: string;
  expiryDate: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
}

/** What the user submits. `category` is optional because the schema defaults it to 'Other'. */
export interface ProductInput {
  name: string;
  category?: Category;
  purchaseDate: string;
  warrantyMonths: number;
  store?: string;
  notes?: string;
}
