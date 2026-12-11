import Product from '../models/Product.js';
import HttpError from '../HttpError.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const foundOrThrow = (product) => {
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
};

// status and expiryDate are virtuals, not stored fields, so the status filter
// and the sort run on the loaded documents rather than in the query.
export const listProducts = async ({ search, status } = {}) => {
  const filter = search ? { name: { $regex: escapeRegex(String(search)), $options: 'i' } } : {};
  const products = await Product.find(filter);

  return products
    .filter((product) => !status || product.status === status)
    .sort((a, b) => a.expiryDate - b.expiryDate);
};

export const getProductById = async (id) => foundOrThrow(await Product.findById(id));

export const createProduct = (data) => Product.create(data);

export const updateProduct = async (id, data) =>
  foundOrThrow(
    await Product.findByIdAndUpdate(id, data, {
      returnDocument: 'after',
      runValidators: true,
    })
  );

export const deleteProduct = async (id) => {
  foundOrThrow(await Product.findByIdAndDelete(id));
};
