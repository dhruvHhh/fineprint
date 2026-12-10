import Product, { STATUSES } from '../models/Product.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getProducts = async (req, res) => {
  const { search, status } = req.query;

  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${STATUSES.join(', ')}` });
  }

  const filter = search ? { name: { $regex: escapeRegex(String(search)), $options: 'i' } } : {};
  let products = await Product.find(filter);

  if (status) products = products.filter((p) => p.status === status);
  products.sort((a, b) => a.expiryDate - b.expiryDate);

  res.json(products);
};

export const getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
};

export const createProduct = async (req, res) => {
  const product = await Product.create(req.body ?? {});
  res.status(201).json(product);
};

export const updateProduct = async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body ?? {}, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
};

export const deleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.status(204).end();
};
