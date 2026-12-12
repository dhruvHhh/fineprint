import express from 'express';
import productRoutes from './routes/productRoutes.js';
import { notFoundRoute, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/products', productRoutes);

app.use(notFoundRoute);
app.use(errorHandler);

export default app;
