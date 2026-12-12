import path from 'node:path';
import express from 'express';
import productRoutes from './routes/productRoutes.js';
import { notFoundRoute, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/products', productRoutes);

// In production the built frontend is served from here, on the same origin as
// the API. Any other GET outside /api gets index.html so a reload on a
// client-side path still loads the app.
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(import.meta.dirname, '../../frontend/dist');
  app.use(express.static(dist));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use(notFoundRoute);
app.use(errorHandler);

export default app;
