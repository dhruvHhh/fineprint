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

// express.json() also accepts arrays: [] would otherwise create nothing with a
// 201, or reach the update as an aggregation pipeline and fail with a 500.
const checkBody = (body) => {
  if (Array.isArray(body)) throw new HttpError(400, 'Request body must be a JSON object');
  rejectUnknownKeys(body, BODY_FIELDS, 'field');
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
  checkBody(req.body);
  res.status(201).json(await productService.createProduct(req.body ?? {}));
};

export const updateProduct = async (req, res) => {
  checkBody(req.body);
  res.json(await productService.updateProduct(req.params.id, req.body ?? {}));
};

export const deleteProduct = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).end();
};
