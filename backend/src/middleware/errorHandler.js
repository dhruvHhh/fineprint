import HttpError from '../HttpError.js';

export const notFoundRoute = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, { message }] of Object.entries(err.errors)) errors[field] = message;
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON in request body' });
  }

  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
};
