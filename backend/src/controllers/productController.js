import { STATUSES } from '../models/Product.js';
import HttpError from '../HttpError.js';
import * as productService from '../services/productService.js';

const BODY_FIELDS = ['name', 'category', 'purchaseDate', 'warrantyMonths', 'store', 'notes'];
const QUERY_PARAMS = ['search', 'status'];

// Mongoose would silently drop unknown keys; a 400 tells the client about its typo.
const rejectUnknownKeys = (input, allowed, kind) => {
  const unknown = Object.keys(input ?? {}).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    throw new HttpError(400, `Unknown ${kind}${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}`);
  }
};

export const getProducts = async (req, res) => {
  rejectUnknownKeys(req.query, QUERY_PARAMS, 'query parameter');
  const { search, status } = req.query;

  if (status !== undefined && !STATUSES.includes(status)) {
    throw new HttpError(400, `Status must be one of: ${STATUSES.join(', ')}`);
  }

  res.json(await productService.listProducts({ search, status }));
};

export const getProduct = async (req, res) => {
  res.json(await productService.getProductById(req.params.id));
};

export const createProduct = async (req, res) => {
  rejectUnknownKeys(req.body, BODY_FIELDS, 'field');
  res.status(201).json(await productService.createProduct(req.body ?? {}));
};

export const updateProduct = async (req, res) => {
  rejectUnknownKeys(req.body, BODY_FIELDS, 'field');
  res.json(await productService.updateProduct(req.params.id, req.body ?? {}));
};

export const deleteProduct = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).end();
};
